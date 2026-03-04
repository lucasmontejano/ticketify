package service

import (
	"context"
	"fmt"
	"log/slog"

	"github.com/ticketify/ticketify-api/internal/domain/order"
	"github.com/ticketify/ticketify-api/internal/domain/tickettype"
	"github.com/ticketify/ticketify-api/internal/domain/user"
	"github.com/ticketify/ticketify-api/internal/fraud"
	"github.com/ticketify/ticketify-api/internal/payment"
)

type PaymentService struct {
	mpClient       *payment.MercadoPagoClient
	orderRepo      order.Repository
	orderService   *OrderService
	userRepo       user.Repository
	ticketTypeRepo tickettype.Repository
	fraudScorer    *fraud.AuthScorer
	frontendURL    string
}

func NewPaymentService(
	mpClient *payment.MercadoPagoClient,
	orderRepo order.Repository,
	orderService *OrderService,
	userRepo user.Repository,
	ticketTypeRepo tickettype.Repository,
	fraudScorer *fraud.AuthScorer,
	frontendURL string,
) *PaymentService {
	return &PaymentService{
		mpClient:       mpClient,
		orderRepo:      orderRepo,
		orderService:   orderService,
		userRepo:       userRepo,
		ticketTypeRepo: ticketTypeRepo,
		fraudScorer:    fraudScorer,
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
	if o.Status != order.StatusPending && o.Status != order.StatusProcessing {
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

	// Update order status (only if still pending)
	if o.Status == order.StatusPending {
		if err := s.orderRepo.UpdateStatus(ctx, orderID, order.StatusProcessing); err != nil {
			return nil, fmt.Errorf("erro ao atualizar status do pedido: %w", err)
		}
	}

	return pref, nil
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
	if err := s.orderRepo.UpdatePaymentInfo(ctx, extRef, mpID, ""); err != nil {
		slog.Error("LookupPayment: erro ao salvar payment ID", "payment_id", mpID, "order_id", extRef, "error", err)
	}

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
		updated, err := s.orderRepo.UpdateStatusAtomic(ctx, o.ID, order.StatusProcessing, order.StatusConfirmed)
		if err != nil {
			return err
		}
		if updated {
			// Only generate tickets if we won the race
			_, err = s.orderService.GenerateTickets(ctx, o)
			return err
		}
		return nil

	case "rejected", "cancelled":
		_, err := s.orderRepo.UpdateStatusAtomic(ctx, o.ID, order.StatusProcessing, order.StatusRejected)
		return err

	case "in_process", "pending":
		return s.orderRepo.UpdateStatus(ctx, o.ID, order.StatusProcessing)

	case "refunded":
		updated, err := s.orderRepo.UpdateStatusAtomic(ctx, o.ID, order.StatusConfirmed, order.StatusRefunded)
		if err != nil {
			return err
		}
		if updated {
			s.recordFraudLog(ctx, &o.ID, &o.UserID, "HIGH", 70, "Reembolso detectado via pagamento")
			return s.orderService.RefundOrder(ctx, o.ID)
		}
		return nil

	case "charged_back":
		updated, err := s.orderRepo.UpdateStatusAtomic(ctx, o.ID, order.StatusConfirmed, order.StatusChargeback)
		if err != nil {
			return err
		}
		if updated {
			s.recordFraudLog(ctx, &o.ID, &o.UserID, "CRITICAL", 100, "Chargeback detectado via pagamento")
			if err := s.orderService.RefundOrder(ctx, o.ID); err != nil {
				return fmt.Errorf("chargeback: erro ao reembolsar pedido %s: %w", o.ID, err)
			}
			if err := s.userRepo.UpdateTrustScore(ctx, o.UserID, 0); err != nil {
				return fmt.Errorf("chargeback: erro ao atualizar trust score do usuário %s: %w", o.UserID, err)
			}
		}
		return nil
	}

	return nil
}

func (s *PaymentService) recordFraudLog(ctx context.Context, orderID, userID *string, riskLevel string, score float64, reason string) {
	if s.fraudScorer == nil {
		return
	}
	if err := s.fraudScorer.RecordFraudLog(ctx, &fraud.FraudLog{
		OrderID:   orderID,
		UserID:    userID,
		RiskLevel: riskLevel,
		Score:     score,
		Reason:    reason,
		Blocked:   false,
	}); err != nil {
		slog.Error("Erro ao registrar fraud log", "order_id", orderID, "error", err)
	}
}
