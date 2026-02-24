package service

import (
	"context"
	"encoding/json"
	"fmt"
	"log/slog"
	"time"

	"github.com/redis/go-redis/v9"
)

const (
	webhookRetryQueue = "webhook:retry:queue"
	webhookRetryDLQ   = "webhook:retry:dlq"
	maxRetries        = 5
)

var retryDelays = []time.Duration{
	1 * time.Minute,
	5 * time.Minute,
	15 * time.Minute,
	1 * time.Hour,
	4 * time.Hour,
}

type WebhookRetryItem struct {
	Action      string    `json:"action"`
	ExternalRef string    `json:"external_ref"`
	Status      string    `json:"status"`
	Attempt     int       `json:"attempt"`
	NextRetry   time.Time `json:"next_retry"`
	LastError   string    `json:"last_error"`
	CreatedAt   time.Time `json:"created_at"`
}

type WebhookRetryService struct {
	rdb            *redis.Client
	paymentService *PaymentService
}

func NewWebhookRetryService(rdb *redis.Client, paymentService *PaymentService) *WebhookRetryService {
	return &WebhookRetryService{rdb: rdb, paymentService: paymentService}
}

// Enqueue adds a failed webhook to the retry queue.
func (s *WebhookRetryService) Enqueue(ctx context.Context, action, externalRef, status, errMsg string) error {
	item := WebhookRetryItem{
		Action:      action,
		ExternalRef: externalRef,
		Status:      status,
		Attempt:     0,
		NextRetry:   time.Now().Add(retryDelays[0]),
		LastError:   errMsg,
		CreatedAt:   time.Now(),
	}

	data, err := json.Marshal(item)
	if err != nil {
		return fmt.Errorf("webhook retry marshal: %w", err)
	}

	return s.rdb.RPush(ctx, webhookRetryQueue, data).Err()
}

// ProcessRetries polls the retry queue and re-processes eligible items.
func (s *WebhookRetryService) ProcessRetries(ctx context.Context) {
	length, err := s.rdb.LLen(ctx, webhookRetryQueue).Result()
	if err != nil || length == 0 {
		return
	}

	now := time.Now()
	var requeue []WebhookRetryItem

	for i := int64(0); i < length; i++ {
		data, err := s.rdb.LPop(ctx, webhookRetryQueue).Result()
		if err != nil {
			break
		}

		var item WebhookRetryItem
		if err := json.Unmarshal([]byte(data), &item); err != nil {
			slog.Error("webhook-retry: erro ao deserializar item", "error", err)
			continue
		}

		if now.Before(item.NextRetry) {
			requeue = append(requeue, item)
			continue
		}

		// Try to process
		err = s.paymentService.ProcessWebhook(ctx, item.Action, item.ExternalRef, item.Status)
		if err != nil {
			item.Attempt++
			item.LastError = err.Error()

			if item.Attempt >= maxRetries {
				// Move to dead letter queue
				dlqData, _ := json.Marshal(item)
				s.rdb.RPush(ctx, webhookRetryDLQ, dlqData)
				slog.Warn("webhook-retry: item movido para DLQ", "max_retries", maxRetries, "external_ref", item.ExternalRef)
			} else {
				item.NextRetry = now.Add(retryDelays[item.Attempt])
				requeue = append(requeue, item)
			}
		} else {
			slog.Info("webhook-retry: processado com sucesso", "attempt", item.Attempt+1, "external_ref", item.ExternalRef)
		}
	}

	// Re-enqueue items that aren't ready yet or failed and need more retries
	for _, item := range requeue {
		data, _ := json.Marshal(item)
		s.rdb.RPush(ctx, webhookRetryQueue, data)
	}
}

// Start runs the retry processor in a loop.
func (s *WebhookRetryService) Start(ctx context.Context) {
	ticker := time.NewTicker(30 * time.Second)
	defer ticker.Stop()

	slog.Info("webhook-retry: serviço de retry iniciado")
	for {
		select {
		case <-ctx.Done():
			slog.Info("webhook-retry: serviço de retry encerrado")
			return
		case <-ticker.C:
			s.ProcessRetries(ctx)
		}
	}
}
