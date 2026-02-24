package fraud

import (
	"context"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/ticketify/ticketify-api/internal/domain/device"
	"github.com/ticketify/ticketify-api/internal/domain/user"
)

type FraudService struct {
	authScorer     *AuthScorer
	purchaseScorer *PurchaseScorer
	deviceRepo     device.Repository
	pool           *pgxpool.Pool
}

func NewFraudService(authScorer *AuthScorer, purchaseScorer *PurchaseScorer, deviceRepo device.Repository, pool *pgxpool.Pool) *FraudService {
	return &FraudService{
		authScorer:     authScorer,
		purchaseScorer: purchaseScorer,
		deviceRepo:     deviceRepo,
		pool:           pool,
	}
}

func (s *FraudService) ScoreRegistration(ctx context.Context, ip, email, fingerprint string) *RiskAssessment {
	assessment := s.authScorer.ScoreRegistration(ctx, ip, email)

	if fingerprint != "" && s.deviceRepo != nil {
		// Check if fingerprint is linked to multiple accounts
		count, err := s.deviceRepo.CountUsersByFingerprint(ctx, fingerprint)
		if err == nil && count > 3 {
			assessment.Score += 60
			assessment.Reasons = append(assessment.Reasons, "fingerprint em múltiplas contas")
		}

		// Check if fingerprint linked to blocked user
		blocked, err := s.deviceRepo.HasBlockedUserWithFingerprint(ctx, fingerprint)
		if err == nil && blocked {
			assessment.Score += 80
			assessment.Block = true
			assessment.Reasons = append(assessment.Reasons, "fingerprint associado a conta bloqueada")
		}
	}

	// Recalculate risk level
	switch {
	case assessment.Score >= 70:
		assessment.RiskLevel = "CRITICAL"
		assessment.Block = true
	case assessment.Score >= 50:
		assessment.RiskLevel = "HIGH"
	case assessment.Score >= 20:
		assessment.RiskLevel = "MEDIUM"
	}

	return assessment
}

func (s *FraudService) ScorePurchase(ctx context.Context, userID, eventID, ip, fingerprint string, quantity int, trustScore float64) *RiskAssessment {
	assessment := s.purchaseScorer.ScorePurchase(ctx, userID, eventID, ip, quantity, trustScore)

	if fingerprint != "" && s.deviceRepo != nil {
		// Check fingerprint buying for same event from multiple accounts
		var fpEventOrders int
		if s.pool != nil {
			s.pool.QueryRow(ctx,
				`SELECT COUNT(DISTINCT o.user_id) FROM orders o
				 JOIN device_fingerprints df ON o.user_id = df.user_id
				 WHERE o.event_id = $1 AND df.fingerprint = $2
				 AND o.status NOT IN ('CANCELLED', 'REJECTED')`,
				eventID, fingerprint,
			).Scan(&fpEventOrders)
			if fpEventOrders > 2 {
				assessment.Score += 50
				assessment.Reasons = append(assessment.Reasons, "fingerprint comprando para mesmo evento em múltiplas contas")
			}
		}
	}

	// Recalculate risk level
	switch {
	case assessment.Score >= 70:
		assessment.RiskLevel = "CRITICAL"
		assessment.Block = true
	case assessment.Score >= 50:
		assessment.RiskLevel = "HIGH"
	case assessment.Score >= 20:
		assessment.RiskLevel = "MEDIUM"
	}

	return assessment
}

func (s *FraudService) RecordDevice(ctx context.Context, userID, fingerprint string) {
	if fingerprint != "" && s.deviceRepo != nil {
		s.deviceRepo.Upsert(ctx, userID, fingerprint)
	}
}

func (s *FraudService) RecordFraudLog(ctx context.Context, log *FraudLog) error {
	return s.authScorer.RecordFraudLog(ctx, log)
}

// GetUserRepo exposes the user repo from the auth scorer (convenience for existing code).
func (s *FraudService) AuthScorer() *AuthScorer {
	return s.authScorer
}

// Ensure FraudService doesn't require UserRepository directly;
// it delegates to the sub-scorers.
var _ interface{} = (*user.Repository)(nil) // compile-time check import is used
