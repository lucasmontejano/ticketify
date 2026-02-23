package service

import (
	"context"
	"fmt"

	"github.com/ticketify/ticketify-api/internal/domain/order"
	"github.com/ticketify/ticketify-api/internal/domain/tickettype"
	"github.com/ticketify/ticketify-api/internal/domain/user"
	"github.com/ticketify/ticketify-api/internal/payment"
)

type PaymentService struct {
	mpClient       *payment.MercadoPagoClient
	orderRepo      order.Repository
	orderService   *OrderService
	userRepo       user.Repository
	ticketTypeRepo tickettype.Repository
	frontendURL    string
}

func NewPaymentService(
	mpClient *payment.MercadoPagoClient,
	orderRepo order.Repository,
	orderService *OrderService,
	userRepo user.Repository,
	ticketTypeRepo tickettype.Repository,
	frontendURL string,
) *PaymentService {
	return &PaymentService{
		mpClient:       mpClient,
		orderRepo:      orderRepo,
		orderService:   orderService,
		userRepo:       userRepo,
		ticketTypeRepo: ticketTypeRepo,
		frontendURL:    frontendURL,
	}
}

func (s *PaymentService) CreatePreference(ctx context.Context, orderID, userID string) (*payment.PreferenceResponse, error) {
	o, err := s.orderRepo.FindByID(ctx, orderID)
	if err != nil {
		return nil, fmt.Errorf("erro ao buscar pedido: %w", err)
	}
	if o == nil {
		return nil, fmt.Errorf("pedido não encontrado")
	}
	if o.UserID != userID {
		return nil, fmt.Errorf("pedido não pertence ao usuário")
	}
	if o.Status != order.StatusPending {
		return nil, fmt.Errorf("pedido não está pendente")
	}

	u, err := s.userRepo.FindByID(ctx, userID)
	if err != nil || u == nil {
		return nil, fmt.Errorf("usuário não encontrado")
	}

	// Build title with ticket type name
	title := fmt.Sprintf("Ticketify - %d ingresso(s)", o.Quantity)
	if tt, err := s.ticketTypeRepo.FindByID(ctx, o.TicketTypeID); err == nil && tt != nil {
		title = fmt.Sprintf("Ticketify - %s (%d ingresso(s))", tt.Name, o.Quantity)
	}

	pref, err := s.mpClient.CreatePreference(ctx, &payment.PreferenceRequest{
		OrderID:     orderID,
		Title:       title,
		Description: fmt.Sprintf("Pedido #%s", orderID[:8]),
		Quantity:    o.Quantity,
		UnitPrice:   o.Amount / float64(o.Quantity),
		BuyerEmail:  u.Email,
		BackURLs: payment.BackURLs{
			Success: fmt.Sprintf("%s/payment/success?order_id=%s", s.frontendURL, orderID),
			Failure: fmt.Sprintf("%s/payment/failure?order_id=%s", s.frontendURL, orderID),
			Pending: fmt.Sprintf("%s/payment/pending?order_id=%s", s.frontendURL, orderID),
		},
	})
	if err != nil {
		return nil, err
	}

	// Update order status
	s.orderRepo.UpdateStatus(ctx, orderID, order.StatusProcessing)

	return pref, nil
}

// CheckPaymentStatus actively queries MercadoPago for the payment status of an order.
// Uses search by external_reference when no payment ID is stored yet.
// Also re-checks CONFIRMED orders to detect refunds/chargebacks.
func (s *PaymentService) CheckPaymentStatus(ctx context.Context, orderID string) (string, error) {
	o, err := s.orderRepo.FindByID(ctx, orderID)
	if err != nil || o == nil {
		return "", fmt.Errorf("pedido não encontrado")
	}

	// Truly terminal states — no further changes possible
	switch o.Status {
	case "REJECTED", "CANCELLED", "REFUNDED", "CHARGEBACK":
		return o.Status, nil
	}

	// For PENDING, PROCESSING, and CONFIRMED orders, query MercadoPago for current status.
	// CONFIRMED orders need re-checking to detect refunds/chargebacks.
	var info *payment.PaymentInfo

	// Try by stored payment ID first, then search by reference
	if o.MercadoPagoID != nil && *o.MercadoPagoID != "" {
		info, err = s.mpClient.GetPayment(ctx, *o.MercadoPagoID)
	} else {
		info, err = s.mpClient.SearchPaymentByReference(ctx, orderID)
	}

	if err != nil {
		return o.Status, nil // No payment found yet, return current status
	}

	// Store the payment ID if we didn't have it
	if o.MercadoPagoID == nil || *o.MercadoPagoID == "" {
		mpID := fmt.Sprintf("%d", info.ID)
		s.orderRepo.UpdatePaymentInfo(ctx, orderID, mpID, "")
	}

	// Process the status change (idempotency is handled inside ProcessWebhook)
	s.ProcessWebhook(ctx, "payment.updated", orderID, info.Status)

	// Return the new status
	updated, err := s.orderRepo.FindByID(ctx, orderID)
	if err != nil || updated == nil {
		return info.Status, nil
	}
	return updated.Status, nil
}

// LookupPayment fetches a payment from MercadoPago by its ID and returns
// the payment info along with the external reference (order ID).
// Used by the webhook handler to get the real status instead of trusting query params.
func (s *PaymentService) LookupPayment(ctx context.Context, paymentID string) (*payment.PaymentInfo, string, error) {
	info, err := s.mpClient.GetPayment(ctx, paymentID)
	if err != nil {
		return nil, "", fmt.Errorf("erro ao consultar pagamento %s: %w", paymentID, err)
	}

	extRef := info.ExternalReference
	if extRef == "" {
		return nil, "", fmt.Errorf("pagamento %s sem referência externa", paymentID)
	}

	// Store the payment ID on the order
	mpID := fmt.Sprintf("%d", info.ID)
	s.orderRepo.UpdatePaymentInfo(ctx, extRef, mpID, "")

	return info, extRef, nil
}

func (s *PaymentService) ProcessWebhook(ctx context.Context, action string, externalRef string, paymentStatus string) error {
	if action != "payment.created" && action != "payment.updated" {
		return nil
	}

	o, err := s.orderRepo.FindByID(ctx, externalRef)
	if err != nil || o == nil {
		return fmt.Errorf("pedido não encontrado: %s", externalRef)
	}

	// Idempotency: truly terminal states block all updates
	switch o.Status {
	case order.StatusRejected, order.StatusCancelled, order.StatusRefunded, order.StatusChargeback:
		return nil
	}

	// CONFIRMED orders can only transition to refunded/chargeback
	if o.Status == order.StatusConfirmed {
		if paymentStatus != "refunded" && paymentStatus != "charged_back" {
			return nil
		}
	}

	switch paymentStatus {
	case "approved":
		if err := s.orderRepo.UpdateStatus(ctx, o.ID, order.StatusConfirmed); err != nil {
			return err
		}
		// Generate tickets
		_, err := s.orderService.GenerateTickets(ctx, o)
		return err

	case "rejected", "cancelled":
		return s.orderRepo.UpdateStatus(ctx, o.ID, order.StatusRejected)

	case "in_process", "pending":
		return s.orderRepo.UpdateStatus(ctx, o.ID, order.StatusProcessing)

	case "refunded":
		if err := s.orderRepo.UpdateStatus(ctx, o.ID, order.StatusRefunded); err != nil {
			return err
		}
		// Clean up tickets and restore availability
		return s.orderService.RefundOrder(ctx, o.ID)

	case "charged_back":
		if err := s.orderRepo.UpdateStatus(ctx, o.ID, order.StatusChargeback); err != nil {
			return err
		}
		// Clean up tickets and restore availability
		s.orderService.RefundOrder(ctx, o.ID)
		// Flag user
		s.userRepo.UpdateTrustScore(ctx, o.UserID, 0)
		return nil
	}

	return nil
}
