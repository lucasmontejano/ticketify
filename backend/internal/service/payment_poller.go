package service

import (
	"context"
	"fmt"
	"log/slog"
	"time"

	"github.com/ticketify/ticketify-api/internal/domain/order"
	"github.com/ticketify/ticketify-api/internal/domain/user"
	"github.com/ticketify/ticketify-api/internal/fraud"
	"github.com/ticketify/ticketify-api/internal/payment"
)

type PaymentPoller struct {
	mpClient     *payment.MercadoPagoClient
	orderRepo    order.Repository
	orderService *OrderService
	userRepo     user.Repository
	fraudScorer  *fraud.AuthScorer
	maxChecks    int
	interval     time.Duration
}

func NewPaymentPoller(
	mpClient *payment.MercadoPagoClient,
	orderRepo order.Repository,
	orderService *OrderService,
	userRepo user.Repository,
	fraudScorer *fraud.AuthScorer,
	maxChecks int,
	interval time.Duration,
) *PaymentPoller {
	return &PaymentPoller{
		mpClient:     mpClient,
		orderRepo:    orderRepo,
		orderService: orderService,
		userRepo:     userRepo,
		fraudScorer:  fraudScorer,
		maxChecks:    maxChecks,
		interval:     interval,
	}
}

func (p *PaymentPoller) Start(ctx context.Context) {
	ticker := time.NewTicker(p.interval)
	defer ticker.Stop()

	slog.Info("Payment poller iniciado")

	for {
		select {
		case <-ctx.Done():
			slog.Info("Payment poller encerrado")
			return
		case <-ticker.C:
			p.poll(ctx)
		}
	}
}

func (p *PaymentPoller) poll(ctx context.Context) {
	// Poll PROCESSING orders for payment confirmation
	orders, err := p.orderRepo.ListStaleProcessing(ctx, p.maxChecks)
	if err != nil {
		slog.Error("Payment poller: erro ao listar pedidos processing", "error", err)
	} else {
		for _, o := range orders {
			p.checkOrder(ctx, o)
		}
	}

	// Poll CONFIRMED orders to detect refunds/chargebacks
	confirmed, err := p.orderRepo.ListConfirmedWithPayment(ctx, 50)
	if err != nil {
		slog.Error("Payment poller: erro ao listar pedidos confirmed", "error", err)
	} else {
		for _, o := range confirmed {
			p.checkConfirmedOrder(ctx, o)
		}
	}
}

func (p *PaymentPoller) checkOrder(ctx context.Context, o *order.Order) {
	// Update check counter
	p.orderRepo.UpdatePaymentCheckInfo(ctx, o.ID)

	var info *payment.PaymentInfo
	var err error

	if o.MercadoPagoID != nil && *o.MercadoPagoID != "" {
		info, err = p.mpClient.GetPayment(ctx, *o.MercadoPagoID)
	} else {
		// No MP payment ID — search by external_reference (order ID)
		info, err = p.mpClient.SearchPaymentByReference(ctx, o.ID)
		if err == nil && info != nil {
			// Store the discovered payment ID for future lookups
			mpID := fmt.Sprintf("%d", info.ID)
			if err := p.orderRepo.UpdatePaymentInfo(ctx, o.ID, mpID, ""); err != nil {
				slog.Error("Payment poller: erro ao salvar payment ID", "order_id", o.ID[:8], "error", err)
			}
		}
	}

	if err != nil {
		slog.Error("Payment poller: erro ao consultar pagamento", "order_id", o.ID[:8], "error", err)
		return
	}

	switch info.Status {
	case "approved":
		if updated, err := p.orderRepo.UpdateStatusAtomic(ctx, o.ID, order.StatusProcessing, order.StatusConfirmed); err != nil {
			slog.Error("Payment poller: erro ao confirmar", "order_id", o.ID[:8], "error", err)
		} else if updated {
			if _, err := p.orderService.GenerateTickets(ctx, o); err != nil {
				slog.Error("Payment poller: erro ao gerar ingressos", "order_id", o.ID[:8], "error", err)
			} else {
				slog.Info("Payment poller: pedido confirmado", "order_id", o.ID[:8])
			}
		}
	case "rejected", "cancelled":
		if updated, err := p.orderRepo.UpdateStatusAtomic(ctx, o.ID, order.StatusProcessing, order.StatusRejected); err != nil {
			slog.Error("Payment poller: erro ao rejeitar", "order_id", o.ID[:8], "error", err)
		} else if updated {
			slog.Info("Payment poller: pedido rejeitado", "order_id", o.ID[:8])
		}
	case "refunded":
		if updated, err := p.orderRepo.UpdateStatusAtomic(ctx, o.ID, order.StatusProcessing, order.StatusRefunded); err != nil {
			slog.Error("Payment poller: erro ao reembolsar", "order_id", o.ID[:8], "error", err)
		} else if updated {
			p.recordFraudLog(ctx, &o.ID, &o.UserID, "HIGH", 70, "Reembolso detectado via pagamento")
			if err := p.orderService.RefundOrder(ctx, o.ID); err != nil {
				slog.Error("Payment poller: erro ao restaurar ingressos", "order_id", o.ID[:8], "error", err)
			}
			slog.Info("Payment poller: pedido reembolsado", "order_id", o.ID[:8])
		}
	case "charged_back":
		if updated, err := p.orderRepo.UpdateStatusAtomic(ctx, o.ID, order.StatusProcessing, order.StatusChargeback); err != nil {
			slog.Error("Payment poller: erro ao registrar chargeback", "order_id", o.ID[:8], "error", err)
		} else if updated {
			p.recordFraudLog(ctx, &o.ID, &o.UserID, "CRITICAL", 100, "Chargeback detectado via pagamento")
			if err := p.orderService.RefundOrder(ctx, o.ID); err != nil {
				slog.Error("Payment poller: erro ao restaurar ingressos (chargeback)", "order_id", o.ID[:8], "error", err)
			}
			if err := p.userRepo.UpdateTrustScore(ctx, o.UserID, 0); err != nil {
				slog.Error("Payment poller: erro ao atualizar trust score", "order_id", o.ID[:8], "error", err)
			}
			slog.Warn("Payment poller: pedido chargeback", "order_id", o.ID[:8])
		}
	default:
		// Still pending/in_process — leave as PROCESSING
	}
}

// checkConfirmedOrder re-checks a confirmed order against MercadoPago to detect refunds/chargebacks.
func (p *PaymentPoller) checkConfirmedOrder(ctx context.Context, o *order.Order) {
	if o.MercadoPagoID == nil || *o.MercadoPagoID == "" {
		return
	}

	info, err := p.mpClient.GetPayment(ctx, *o.MercadoPagoID)
	if err != nil {
		return
	}

	switch info.Status {
	case "refunded":
		if updated, err := p.orderRepo.UpdateStatusAtomic(ctx, o.ID, order.StatusConfirmed, order.StatusRefunded); err != nil {
			slog.Error("Payment poller: pedido confirmado erro ao reembolsar", "order_id", o.ID[:8], "error", err)
		} else if updated {
			p.recordFraudLog(ctx, &o.ID, &o.UserID, "HIGH", 70, "Reembolso detectado via pagamento")
			if err := p.orderService.RefundOrder(ctx, o.ID); err != nil {
				slog.Error("Payment poller: pedido confirmado erro ao restaurar ingressos", "order_id", o.ID[:8], "error", err)
			}
			slog.Info("Payment poller: pedido confirmado reembolsado", "order_id", o.ID[:8])
		}
	case "charged_back":
		if updated, err := p.orderRepo.UpdateStatusAtomic(ctx, o.ID, order.StatusConfirmed, order.StatusChargeback); err != nil {
			slog.Error("Payment poller: pedido confirmado erro ao registrar chargeback", "order_id", o.ID[:8], "error", err)
		} else if updated {
			p.recordFraudLog(ctx, &o.ID, &o.UserID, "CRITICAL", 100, "Chargeback detectado via pagamento")
			if err := p.orderService.RefundOrder(ctx, o.ID); err != nil {
				slog.Error("Payment poller: pedido confirmado erro ao restaurar ingressos", "order_id", o.ID[:8], "error", err)
			}
			if err := p.userRepo.UpdateTrustScore(ctx, o.UserID, 0); err != nil {
				slog.Error("Payment poller: pedido confirmado erro ao atualizar trust score", "order_id", o.ID[:8], "error", err)
			}
			slog.Warn("Payment poller: pedido confirmado chargeback", "order_id", o.ID[:8])
		}
	}
}

func (p *PaymentPoller) recordFraudLog(ctx context.Context, orderID, userID *string, riskLevel string, score float64, reason string) {
	if p.fraudScorer == nil {
		return
	}
	if err := p.fraudScorer.RecordFraudLog(ctx, &fraud.FraudLog{
		OrderID:   orderID,
		UserID:    userID,
		RiskLevel: riskLevel,
		Score:     score,
		Reason:    reason,
		Blocked:   false,
	}); err != nil {
		slog.Error("Payment poller: erro ao registrar fraud log", "order_id", orderID, "error", err)
	}
}
