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
)

type OrderService struct {
	pool      *pgxpool.Pool
	orderRepo order.Repository
	ticketRepo ticket.Repository
	eventRepo  event.Repository
}

func NewOrderService(pool *pgxpool.Pool, orderRepo order.Repository, ticketRepo ticket.Repository, eventRepo event.Repository) *OrderService {
	return &OrderService{
		pool:       pool,
		orderRepo:  orderRepo,
		ticketRepo: ticketRepo,
		eventRepo:  eventRepo,
	}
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

	// Calculate amount
	o.Amount = ev.Price * float64(o.Quantity)
	o.Currency = "BRL"
	o.Status = order.StatusPending

	// Decrement available tickets (atomic - prevents overselling)
	if err := s.eventRepo.DecrementAvailableTickets(ctx, o.EventID, o.Quantity); err != nil {
		return fmt.Errorf("ingressos insuficientes")
	}

	// Create order
	if err := s.orderRepo.Create(ctx, o); err != nil {
		// Try to rollback the ticket decrement
		// In production, this should be in a DB transaction
		return fmt.Errorf("erro ao criar pedido: %w", err)
	}

	return nil
}

// GenerateTickets creates ticket records after payment confirmation.
func (s *OrderService) GenerateTickets(ctx context.Context, o *order.Order) ([]*ticket.Ticket, error) {
	var tickets []*ticket.Ticket
	for i := 0; i < o.Quantity; i++ {
		t := &ticket.Ticket{
			OrderID: o.ID,
			EventID: o.EventID,
			UserID:  o.UserID,
			Code:    generateTicketCode(),
		}
		if err := s.ticketRepo.Create(ctx, t); err != nil {
			return nil, fmt.Errorf("erro ao gerar ingresso: %w", err)
		}
		tickets = append(tickets, t)
	}
	return tickets, nil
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

	// Restore available tickets
	// Using negative decrement to increment
	_, err = s.pool.Exec(ctx,
		"UPDATE events SET available_tickets = available_tickets + $2, updated_at = NOW() WHERE id = $1",
		o.EventID, o.Quantity,
	)
	return err
}
