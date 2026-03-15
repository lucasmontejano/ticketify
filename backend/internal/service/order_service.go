package service

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"fmt"
	"log/slog"
	"time"

	"github.com/ticketify/ticketify-api/internal/domain/event"
	"github.com/ticketify/ticketify-api/internal/domain/order"
	"github.com/ticketify/ticketify-api/internal/domain/ticket"
	"github.com/ticketify/ticketify-api/internal/domain/tickettype"
	"github.com/ticketify/ticketify-api/internal/domain/user"
)

type OrderService struct {
	orderRepo        order.Repository
	ticketRepo       ticket.Repository
	eventRepo        event.Repository
	ticketTypeRepo   tickettype.Repository
	userRepo         user.Repository
	emailService     *EmailService
	waitlistService  *WaitlistService
	salesHub         *SalesHub
}

func NewOrderService(orderRepo order.Repository, ticketRepo ticket.Repository, eventRepo event.Repository, ticketTypeRepo tickettype.Repository) *OrderService {
	return &OrderService{
		orderRepo:      orderRepo,
		ticketRepo:     ticketRepo,
		eventRepo:      eventRepo,
		ticketTypeRepo: ticketTypeRepo,
	}
}

func (s *OrderService) SetEmailService(es *EmailService, ur user.Repository) {
	s.emailService = es
	s.userRepo = ur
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
const maxOrderQuantity = 4

func (s *OrderService) CreateOrder(ctx context.Context, o *order.Order) error {
	if o.Quantity < 1 || o.Quantity > maxOrderQuantity {
		return fmt.Errorf("quantidade deve ser entre 1 e %d ingressos por pedido", maxOrderQuantity)
	}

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
	if err := s.eventRepo.DecrementAvailableTickets(ctx, o.EventID, o.Quantity); err != nil {
		slog.Error("CreateOrder: erro ao decrementar ingressos do evento", "event_id", o.EventID, "error", err)
	}

	// Create order
	if err := s.orderRepo.Create(ctx, o); err != nil {
		// Try to rollback the ticket decrement
		s.ticketTypeRepo.IncrementAvailable(ctx, o.TicketTypeID, o.Quantity)
		return fmt.Errorf("erro ao criar pedido: %w", err)
	}

	return nil
}

// GenerateTickets creates ticket records after payment confirmation.
// Idempotent: skips if tickets already exist for the order.
func (s *OrderService) GenerateTickets(ctx context.Context, o *order.Order) ([]*ticket.Ticket, error) {
	existing, err := s.ticketRepo.CountByOrderID(ctx, o.ID)
	if err != nil {
		return nil, fmt.Errorf("erro ao verificar ingressos existentes: %w", err)
	}
	if existing > 0 {
		return nil, nil
	}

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

	// Fetch event and ticket type info for SSE + email
	var ev *event.Event
	var ttName string
	if tt, err := s.ticketTypeRepo.FindByID(ctx, o.TicketTypeID); err == nil && tt != nil {
		ttName = tt.Name
	}
	ev, _ = s.eventRepo.FindByID(ctx, o.EventID)

	// Publish sale event to SSE subscribers
	if s.salesHub != nil {
		s.salesHub.Publish(SaleEvent{
			EventID:    o.EventID,
			OrderID:    o.ID,
			Quantity:   o.Quantity,
			Amount:     o.Amount,
			TicketType: ttName,
		})
	}

	// Send confirmation emails asynchronously
	if s.emailService != nil && s.userRepo != nil {
		go s.sendConfirmationEmails(o, ev, ttName, tickets)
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
		if err := s.ticketTypeRepo.IncrementAvailable(ctx, o.TicketTypeID, deleted); err != nil {
			slog.Error("RefundOrder: erro ao restaurar ingressos tipo", "ticket_type_id", o.TicketTypeID, "error", err)
		}

		// Restore on event level
		if err := s.eventRepo.IncrementAvailableTickets(ctx, o.EventID, deleted); err != nil {
			slog.Error("RefundOrder: erro ao restaurar ingressos evento", "event_id", o.EventID, "error", err)
		}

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

	updated, err := s.orderRepo.UpdateStatusAtomic(ctx, orderID, order.StatusPending, order.StatusCancelled)
	if err != nil {
		return err
	}
	if !updated {
		return fmt.Errorf("pedido já foi alterado por outra operação")
	}

	// Restore available tickets on ticket type
	if err := s.ticketTypeRepo.IncrementAvailable(ctx, o.TicketTypeID, o.Quantity); err != nil {
		slog.Error("CancelOrder: erro ao restaurar ingressos tipo", "ticket_type_id", o.TicketTypeID, "error", err)
	}

	// Restore on event level
	if err := s.eventRepo.IncrementAvailableTickets(ctx, o.EventID, o.Quantity); err != nil {
		slog.Error("CancelOrder: erro ao restaurar ingressos evento", "event_id", o.EventID, "error", err)
	}

	// Notify waitlist
	if s.waitlistService != nil {
		go s.waitlistService.NotifyNext(context.Background(), o.EventID, o.Quantity)
	}

	return nil
}

// sendConfirmationEmails sends order and ticket confirmation emails.
// Runs in a goroutine — errors are logged, never propagated.
func (s *OrderService) sendConfirmationEmails(o *order.Order, ev *event.Event, ttName string, tickets []*ticket.Ticket) {
	ctx := context.Background()

	u, err := s.userRepo.FindByID(ctx, o.UserID)
	if err != nil || u == nil {
		slog.Error("sendConfirmationEmails: usuário não encontrado", "user_id", o.UserID, "error", err)
		return
	}

	// Build event details for the email
	eventName := "Evento"
	eventDate := ""
	eventVenue := ""
	if ev != nil {
		eventName = ev.Name
		eventDate = ev.EventDate.Format("02/01/2006 às 15:04")
		eventVenue = fmt.Sprintf("%s - %s/%s", ev.Venue, ev.City, ev.State)
	}

	// 1. Order confirmation email
	s.emailService.SendOrderConfirmationDetailed(u.Email, o.ID, o.Amount, eventName, eventDate, eventVenue, ttName, o.Quantity)

	// 2. Ticket emails — one per ticket with individual code
	for _, t := range tickets {
		s.emailService.SendTicketEmail(u.Email, eventName, t.Code)
		// Small delay between emails to avoid SMTP rate limits
		time.Sleep(200 * time.Millisecond)
	}
}
