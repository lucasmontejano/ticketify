package service

import (
	"context"
	"fmt"
	"log"
	"time"

	"github.com/ticketify/ticketify-api/internal/domain/order"
	"github.com/ticketify/ticketify-api/internal/payment"
)

type PaymentPoller struct {
	mpClient     *payment.MercadoPagoClient
	orderRepo    order.Repository
	orderService *OrderService
	maxChecks    int
	interval     time.Duration
}

func NewPaymentPoller(
	mpClient *payment.MercadoPagoClient,
	orderRepo order.Repository,
	orderService *OrderService,
	maxChecks int,
	interval time.Duration,
) *PaymentPoller {
	return &PaymentPoller{
		mpClient:     mpClient,
		orderRepo:    orderRepo,
		orderService: orderService,
		maxChecks:    maxChecks,
		interval:     interval,
	}
}

func (p *PaymentPoller) Start(ctx context.Context) {
	ticker := time.NewTicker(p.interval)
	defer ticker.Stop()

	log.Println("Payment poller iniciado")

	for {
		select {
		case <-ctx.Done():
			log.Println("Payment poller encerrado")
			return
		case <-ticker.C:
			p.poll(ctx)
		}
	}
}

func (p *PaymentPoller) poll(ctx context.Context) {
	orders, err := p.orderRepo.ListStaleProcessing(ctx, p.maxChecks)
	if err != nil {
		log.Printf("Payment poller: erro ao listar pedidos: %v", err)
		return
	}

	for _, o := range orders {
		p.checkOrder(ctx, o)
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
			p.orderRepo.UpdatePaymentInfo(ctx, o.ID, mpID, "")
		}
	}

	if err != nil {
		log.Printf("Payment poller: pedido %s — %v", o.ID[:8], err)
		return
	}

	switch info.Status {
	case "approved":
		if err := p.orderRepo.UpdateStatus(ctx, o.ID, order.StatusConfirmed); err == nil {
			p.orderService.GenerateTickets(ctx, o)
			log.Printf("Payment poller: pedido %s confirmado", o.ID[:8])
		}
	case "rejected", "cancelled":
		p.orderRepo.UpdateStatus(ctx, o.ID, order.StatusRejected)
		log.Printf("Payment poller: pedido %s rejeitado", o.ID[:8])
	case "refunded":
		p.orderRepo.UpdateStatus(ctx, o.ID, order.StatusRefunded)
	case "charged_back":
		p.orderRepo.UpdateStatus(ctx, o.ID, order.StatusChargeback)
	default:
		// Still pending/in_process — leave as PROCESSING
	}
}
