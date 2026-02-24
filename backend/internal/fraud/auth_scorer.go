package fraud

import (
	"context"
	"strings"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/ticketify/ticketify-api/internal/domain/user"
)

type RiskAssessment struct {
	Score     float64
	RiskLevel string // LOW, MEDIUM, HIGH, CRITICAL
	Block     bool
	Reasons   []string
}

type FraudLog struct {
	OrderID   *string
	UserID    *string
	RiskLevel string
	Score     float64
	Reason    string
	Details   map[string]interface{}
	Blocked   bool
}

var disposableDomains = map[string]bool{
	"tempmail.com":     true,
	"throwaway.email":  true,
	"guerrillamail.com": true,
	"mailinator.com":   true,
	"yopmail.com":      true,
	"trashmail.com":    true,
	"fakeinbox.com":    true,
	"sharklasers.com":  true,
	"guerrillamailblock.com": true,
	"grr.la":           true,
	"dispostable.com":  true,
	"maildrop.cc":      true,
	"10minutemail.com": true,
}

type AuthScorer struct {
	userRepo user.Repository
	pool     *pgxpool.Pool
}

func NewAuthScorer(userRepo user.Repository, pool *pgxpool.Pool) *AuthScorer {
	return &AuthScorer{userRepo: userRepo, pool: pool}
}

func (s *AuthScorer) ScoreRegistration(ctx context.Context, ip, email string) *RiskAssessment {
	assessment := &RiskAssessment{
		Score:     0,
		RiskLevel: "LOW",
	}

	// Check how many accounts registered from this IP in last 1h
	count, err := s.userRepo.CountRecentRegistrationsByIP(ctx, ip, 1*time.Hour)
	if err == nil {
		if count > 5 {
			assessment.Score += 80
			assessment.Reasons = append(assessment.Reasons, "muitas contas do mesmo IP")
			assessment.Block = true
		} else if count > 3 {
			assessment.Score += 50
			assessment.Reasons = append(assessment.Reasons, "várias contas do mesmo IP")
		} else if count > 1 {
			assessment.Score += 20
			assessment.Reasons = append(assessment.Reasons, "IP com registros recentes")
		}
	}

	// Check if email domain is disposable
	parts := strings.SplitN(email, "@", 2)
	if len(parts) == 2 {
		domain := strings.ToLower(parts[1])
		if disposableDomains[domain] {
			assessment.Score += 40
			assessment.Reasons = append(assessment.Reasons, "email descartável")
		}
	}

	// Determine risk level
	switch {
	case assessment.Score >= 70:
		assessment.RiskLevel = "CRITICAL"
		assessment.Block = true
	case assessment.Score >= 50:
		assessment.RiskLevel = "HIGH"
	case assessment.Score >= 20:
		assessment.RiskLevel = "MEDIUM"
	default:
		assessment.RiskLevel = "LOW"
	}

	return assessment
}

func (s *AuthScorer) ScoreLogin(ctx context.Context, ip string) *RiskAssessment {
	assessment := &RiskAssessment{
		Score:     0,
		RiskLevel: "LOW",
	}

	// Check failed login attempts from this IP in last 1h
	count, err := s.userRepo.CountRecentFailedLoginsByIP(ctx, ip, 1*time.Hour)
	if err == nil {
		if count > 20 {
			assessment.Score += 90
			assessment.Reasons = append(assessment.Reasons, "possível credential stuffing")
			assessment.Block = true
		} else if count > 10 {
			assessment.Score += 60
			assessment.Reasons = append(assessment.Reasons, "muitas tentativas falhas do IP")
		} else if count > 5 {
			assessment.Score += 30
			assessment.Reasons = append(assessment.Reasons, "tentativas falhas elevadas do IP")
		}
	}

	switch {
	case assessment.Score >= 70:
		assessment.RiskLevel = "CRITICAL"
		assessment.Block = true
	case assessment.Score >= 50:
		assessment.RiskLevel = "HIGH"
	case assessment.Score >= 20:
		assessment.RiskLevel = "MEDIUM"
	default:
		assessment.RiskLevel = "LOW"
	}

	return assessment
}

func (s *AuthScorer) RecordFraudLog(ctx context.Context, log *FraudLog) error {
	if s.pool == nil {
		return nil
	}
	query := `
		INSERT INTO fraud_logs (order_id, user_id, risk_level, score, reason, details, blocked)
		VALUES ($1, $2, $3::risk_level, $4, $5, $6, $7)`

	_, err := s.pool.Exec(ctx, query,
		log.OrderID, log.UserID, log.RiskLevel, log.Score,
		log.Reason, log.Details, log.Blocked,
	)
	return err
}
