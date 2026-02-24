package service

import (
	"context"
	"encoding/json"
	"log/slog"

	"github.com/jackc/pgx/v5/pgxpool"
)

type AlertService struct {
	pool *pgxpool.Pool
}

func NewAlertService(pool *pgxpool.Pool) *AlertService {
	return &AlertService{pool: pool}
}

type AlertSeverity string

const (
	AlertInfo     AlertSeverity = "INFO"
	AlertWarning  AlertSeverity = "WARNING"
	AlertCritical AlertSeverity = "CRITICAL"
)

func (s *AlertService) CreateAlert(ctx context.Context, alertType string, severity AlertSeverity, title, message string, metadata map[string]interface{}) error {
	metaJSON, _ := json.Marshal(metadata)
	_, err := s.pool.Exec(ctx,
		`INSERT INTO alerts (type, severity, title, message, metadata) VALUES ($1, $2, $3, $4, $5)`,
		alertType, string(severity), title, message, metaJSON,
	)
	if err != nil {
		slog.Error("Erro ao criar alerta", "error", err)
	}
	return err
}

// Auto-trigger alerts based on fraud events
func (s *AlertService) OnHighFraudScore(ctx context.Context, userID string, score float64, reason string) {
	if score < 70 {
		return
	}
	severity := AlertWarning
	if score >= 90 {
		severity = AlertCritical
	}
	s.CreateAlert(ctx, "FRAUD_SCORE", severity,
		"Fraud score elevado detectado",
		reason,
		map[string]interface{}{"user_id": userID, "score": score},
	)
}

func (s *AlertService) OnChargeback(ctx context.Context, orderID, userID string, amount float64) {
	s.CreateAlert(ctx, "CHARGEBACK", AlertCritical,
		"Chargeback recebido",
		"Um chargeback foi registrado para um pedido.",
		map[string]interface{}{"order_id": orderID, "user_id": userID, "amount": amount},
	)
}

func (s *AlertService) OnMassRegistrations(ctx context.Context, ip string, count int) {
	s.CreateAlert(ctx, "MASS_REGISTRATION", AlertWarning,
		"Registros em massa detectados",
		"Muitos registros do mesmo IP em curto período.",
		map[string]interface{}{"ip": ip, "count": count},
	)
}

func (s *AlertService) OnHighOrderVelocity(ctx context.Context, eventID string, count int) {
	s.CreateAlert(ctx, "ORDER_VELOCITY", AlertWarning,
		"Alta velocidade de pedidos",
		"Muitos pedidos para o mesmo evento em curto período.",
		map[string]interface{}{"event_id": eventID, "count": count},
	)
}
