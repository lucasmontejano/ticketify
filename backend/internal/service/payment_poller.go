package service

import (
	"context"
	"fmt"
	"log/slog"
	"strings"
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
	interval     time.Duration
}

func NewPaymentPoller(
	mpClient *payment.MercadoPagoClient,
	orderRepo order.Repository,
	orderService *OrderService,
	userRepo user.Repository,
	fraudScorer *fraud.AuthScorer,
	interval time.Duration,
) *PaymentPoller {
	return &PaymentPoller{
		mpClient:     mpClient,
		orderRepo:    orderRepo,
		orderService: orderService,
		userRepo:     userRepo,
		fraudScorer:  fraudScorer,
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
	orders, err := p.orderRepo.ListStaleProcessing(ctx)
	if err != nil {
		slog.Error("Payment poller: erro ao listar pedidos processing", "error", err)
	} else {
		if len(orders) > 0 {
			slog.Info("Payment poller: pedidos PROCESSING encontrados", "count", len(orders))
		}
		for _, o := range orders {
			p.checkOrder(ctx, o)
		}
	}

	// Auto-expire PROCESSING orders older than 24 hours
	p.expireOldOrders(ctx)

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

	pmVal := ""
	if o.PaymentMethod != nil {
		pmVal = *o.PaymentMethod
	}
	slog.Info("Payment poller: verificando pedido",
		"order_id", o.ID[:8],
		"has_mp_id", o.MercadoPagoID != nil && *o.MercadoPagoID != "",
		"payment_method", pmVal,
	)

	if o.MercadoPagoID != nil && *o.MercadoPagoID != "" {
		info, err = p.mpClient.GetPayment(ctx, *o.MercadoPagoID)
	} else {
		// Try searching by individual order ID first
		info, err = p.mpClient.SearchPaymentByReference(ctx, o.ID)
		slog.Info("Payment poller: busca por order ID",
			"order_id", o.ID[:8],
			"found", err == nil && info != nil,
		)

		// If not found and order has a bundle ref (stored in payment_method),
		// search by the full bundle external reference
		if err != nil && o.PaymentMethod != nil && *o.PaymentMethod != "" && strings.Contains(*o.PaymentMethod, "|") {
			slog.Info("Payment poller: tentando busca por bundle ref (exact)",
				"order_id", o.ID[:8],
				"bundle_ref", *o.PaymentMethod,
			)
			info, err = p.mpClient.SearchPaymentByReference(ctx, *o.PaymentMethod)
		}

		// Last resort: search recent payments containing our order ID as substring
		// Handles cases where bundle ref wasn't stored or pipe chars break exact search
		if err != nil {
			slog.Info("Payment poller: tentando busca em pagamentos recentes",
				"order_id", o.ID[:8],
			)
			info, err = p.mpClient.SearchRecentPaymentsContaining(ctx, o.ID)
			if err == nil && info != nil {
				slog.Info("Payment poller: encontrado via busca recente",
					"order_id", o.ID[:8],
					"payment_id", info.ID,
					"status", info.Status,
					"ext_ref", info.ExternalReference,
				)
			}
		}

		if err == nil && info != nil {
			slog.Info("Payment poller: pagamento encontrado",
				"order_id", o.ID[:8],
				"payment_id", info.ID,
				"status", info.Status,
				"ext_ref", info.ExternalReference,
			)
			// Store the discovered payment ID for future lookups
			mpID := fmt.Sprintf("%d", info.ID)
			if err := p.orderRepo.UpdatePaymentInfo(ctx, o.ID, mpID, ""); err != nil {
				slog.Error("Payment poller: erro ao salvar payment ID", "order_id", o.ID[:8], "error", err)
			}
			// Store payment ID on sibling orders in the bundle
			// Use ExternalReference from MercadoPago (more reliable than local payment_method)
			extRef := info.ExternalReference
			if strings.Contains(extRef, "|") {
				for _, siblingID := range strings.Split(extRef, "|") {
					if siblingID != o.ID {
						p.orderRepo.UpdatePaymentInfo(ctx, siblingID, mpID, "")
					}
				}
			}
		}
	}

	if err != nil {
		// "no recent payment" is expected for orders where the user hasn't paid yet
		if strings.Contains(err.Error(), "nenhum pagamento recente") {
			slog.Debug("Payment poller: aguardando pagamento", "order_id", o.ID[:8])
		} else {
			slog.Error("Payment poller: erro ao consultar pagamento", "order_id", o.ID[:8], "error", err)
		}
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

func (p *PaymentPoller) expireOldOrders(ctx context.Context) {
	count, err := p.orderRepo.ExpireOldProcessing(ctx)
	if err != nil {
		slog.Error("Payment poller: erro ao expirar pedidos antigos", "error", err)
	} else if count > 0 {
		slog.Info("Payment poller: pedidos expirados", "count", count)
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
