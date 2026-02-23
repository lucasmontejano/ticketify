package service

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"fmt"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/ticketify/ticketify-api/internal/domain/event"
	"github.com/ticketify/ticketify-api/internal/domain/order"
	"github.com/ticketify/ticketify-api/internal/domain/ticket"
	"github.com/ticketify/ticketify-api/internal/domain/tickettype"
)

type OrderService struct {
	pool             *pgxpool.Pool
	orderRepo        order.Repository
	ticketRepo       ticket.Repository
	eventRepo        event.Repository
	ticketTypeRepo   tickettype.Repository
	waitlistService  *WaitlistService
	salesHub         *SalesHub
}

func NewOrderService(pool *pgxpool.Pool, orderRepo order.Repository, ticketRepo ticket.Repository, eventRepo event.Repository, ticketTypeRepo tickettype.Repository) *OrderService {
	return &OrderService{
		pool:           pool,
		orderRepo:      orderRepo,
		ticketRepo:     ticketRepo,
		eventRepo:      eventRepo,
		ticketTypeRepo: ticketTypeRepo,
	}
}

func (s *OrderService) SetWaitlistService(ws *WaitlistService) {
	s.waitlistService = ws
}

func (s *OrderService) SetSalesHub(hub *SalesHub) {
	s.salesHub = hub
}

func generateTicketCode() string {
	b := make([]byte, 16)
	rand.Read(b)
	return hex.EncodeToString(b)
}

// CreateOrder creates an order and decrements available tickets in a single operation.
// Tickets are NOT generated here - they are created after payment is confirmed.
func (s *OrderService) CreateOrder(ctx context.Context, o *order.Order) error {
	// Verify event exists and is active
	ev, err := s.eventRepo.FindByID(ctx, o.EventID)
	if err != nil {
		return fmt.Errorf("erro ao buscar evento: %w", err)
	}
	if ev == nil {
		return fmt.Errorf("evento não encontrado")
	}
	if !ev.IsActive {
		return fmt.Errorf("evento não está ativo")
	}

	// Verify ticket type exists and belongs to event
	tt, err := s.ticketTypeRepo.FindByID(ctx, o.TicketTypeID)
	if err != nil {
		return fmt.Errorf("erro ao buscar tipo de ingresso: %w", err)
	}
	if tt == nil {
		return fmt.Errorf("tipo de ingresso não encontrado")
	}
	if tt.EventID != o.EventID {
		return fmt.Errorf("tipo de ingresso não pertence ao evento")
	}
	if !tt.IsActive {
		return fmt.Errorf("tipo de ingresso não está ativo")
	}

	// Calculate amount from ticket type price
	o.Amount = tt.Price * float64(o.Quantity)
	o.Currency = "BRL"
	o.Status = order.StatusPending

	// Decrement available tickets on ticket type (atomic - prevents overselling)
	if err := s.ticketTypeRepo.DecrementAvailable(ctx, o.TicketTypeID, o.Quantity); err != nil {
		return fmt.Errorf("ingressos insuficientes para este tipo")
	}

	// Also decrement on the event level for backward compatibility
	s.eventRepo.DecrementAvailableTickets(ctx, o.EventID, o.Quantity)

	// Create order
	if err := s.orderRepo.Create(ctx, o); err != nil {
		// Try to rollback the ticket decrement
		s.ticketTypeRepo.IncrementAvailable(ctx, o.TicketTypeID, o.Quantity)
		return fmt.Errorf("erro ao criar pedido: %w", err)
	}

	return nil
}

// GenerateTickets creates ticket records after payment confirmation.
func (s *OrderService) GenerateTickets(ctx context.Context, o *order.Order) ([]*ticket.Ticket, error) {
	var tickets []*ticket.Ticket
	for i := 0; i < o.Quantity; i++ {
		t := &ticket.Ticket{
			OrderID:      o.ID,
			EventID:      o.EventID,
			UserID:       o.UserID,
			TicketTypeID: o.TicketTypeID,
			Code:         generateTicketCode(),
		}
		if err := s.ticketRepo.Create(ctx, t); err != nil {
			return nil, fmt.Errorf("erro ao gerar ingresso: %w", err)
		}
		tickets = append(tickets, t)
	}

	// Publish sale event to SSE subscribers
	if s.salesHub != nil {
		ttName := ""
		if tt, err := s.ticketTypeRepo.FindByID(ctx, o.TicketTypeID); err == nil && tt != nil {
			ttName = tt.Name
		}
		s.salesHub.Publish(SaleEvent{
			EventID:    o.EventID,
			OrderID:    o.ID,
			Quantity:   o.Quantity,
			Amount:     o.Amount,
			TicketType: ttName,
		})
	}

	return tickets, nil
}

// RefundOrder cleans up tickets and restores availability after a refund or chargeback.
func (s *OrderService) RefundOrder(ctx context.Context, orderID string) error {
	o, err := s.orderRepo.FindByID(ctx, orderID)
	if err != nil {
		return fmt.Errorf("erro ao buscar pedido: %w", err)
	}
	if o == nil {
		return fmt.Errorf("pedido não encontrado")
	}

	// Delete unused tickets for this order
	deleted, err := s.ticketRepo.DeleteByOrderID(ctx, orderID)
	if err != nil {
		return fmt.Errorf("erro ao remover ingressos: %w", err)
	}

	if deleted > 0 {
		// Restore available tickets on ticket type
		s.ticketTypeRepo.IncrementAvailable(ctx, o.TicketTypeID, deleted)

		// Restore on event level
		s.pool.Exec(ctx,
			"UPDATE events SET available_tickets = available_tickets + $2, updated_at = NOW() WHERE id = $1",
			o.EventID, deleted,
		)

		// Notify waitlist
		if s.waitlistService != nil {
			go s.waitlistService.NotifyNext(context.Background(), o.EventID, deleted)
		}
	}

	return nil
}

// CancelOrder cancels an order and restores available tickets.
func (s *OrderService) CancelOrder(ctx context.Context, orderID, userID string) error {
	o, err := s.orderRepo.FindByID(ctx, orderID)
	if err != nil {
		return fmt.Errorf("erro ao buscar pedido: %w", err)
	}
	if o == nil {
		return fmt.Errorf("pedido não encontrado")
	}
	if o.UserID != userID {
		return fmt.Errorf("pedido não pertence ao usuário")
	}
	if o.Status != order.StatusPending {
		return fmt.Errorf("apenas pedidos pendentes podem ser cancelados")
	}

	if err := s.orderRepo.UpdateStatus(ctx, orderID, order.StatusCancelled); err != nil {
		return err
	}

	// Restore available tickets on ticket type
	s.ticketTypeRepo.IncrementAvailable(ctx, o.TicketTypeID, o.Quantity)

	// Also restore on event level
	s.pool.Exec(ctx,
		"UPDATE events SET available_tickets = available_tickets + $2, updated_at = NOW() WHERE id = $1",
		o.EventID, o.Quantity,
	)

	// Notify waitlist
	if s.waitlistService != nil {
		go s.waitlistService.NotifyNext(context.Background(), o.EventID, o.Quantity)
	}

	return nil
}
