package service

import (
	"context"
	"fmt"

	"github.com/ticketify/ticketify-api/internal/domain/order"
	"github.com/ticketify/ticketify-api/internal/domain/user"
	"github.com/ticketify/ticketify-api/internal/payment"
)

type PaymentService struct {
	mpClient     *payment.MercadoPagoClient
	orderRepo    order.Repository
	orderService *OrderService
	userRepo     user.Repository
	frontendURL  string
}

func NewPaymentService(
	mpClient *payment.MercadoPagoClient,
	orderRepo order.Repository,
	orderService *OrderService,
	userRepo user.Repository,
	frontendURL string,
) *PaymentService {
	return &PaymentService{
		mpClient:     mpClient,
		orderRepo:    orderRepo,
		orderService: orderService,
		userRepo:     userRepo,
		frontendURL:  frontendURL,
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

	pref, err := s.mpClient.CreatePreference(ctx, &payment.PreferenceRequest{
		OrderID:     orderID,
		Title:       fmt.Sprintf("Ticketify - %d ingresso(s)", o.Quantity),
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

func (s *PaymentService) ProcessWebhook(ctx context.Context, action string, externalRef string, paymentStatus string) error {
	if action != "payment.created" && action != "payment.updated" {
		return nil
	}

	o, err := s.orderRepo.FindByID(ctx, externalRef)
	if err != nil || o == nil {
		return fmt.Errorf("pedido não encontrado: %s", externalRef)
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
		return s.orderRepo.UpdateStatus(ctx, o.ID, order.StatusRefunded)

	case "charged_back":
		if err := s.orderRepo.UpdateStatus(ctx, o.ID, order.StatusChargeback); err != nil {
			return err
		}
		// Flag user
		s.userRepo.UpdateTrustScore(ctx, o.UserID, 0)
		return nil
	}

	return nil
}
