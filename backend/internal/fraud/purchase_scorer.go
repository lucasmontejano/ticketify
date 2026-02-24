package fraud

import (
	"context"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
)

type PurchaseScorer struct {
	pool *pgxpool.Pool
}

func NewPurchaseScorer(pool *pgxpool.Pool) *PurchaseScorer {
	return &PurchaseScorer{pool: pool}
}

func (s *PurchaseScorer) ScorePurchase(ctx context.Context, userID, eventID, ip string, quantity int, trustScore float64) *RiskAssessment {
	assessment := &RiskAssessment{
		Score:     0,
		RiskLevel: "LOW",
	}

	if s.pool == nil {
		return assessment
	}

	// Factor 1: Low trust score
	if trustScore < 30 {
		assessment.Score += 40
		assessment.Reasons = append(assessment.Reasons, "trust score baixo")
	} else if trustScore < 40 {
		assessment.Score += 20
		assessment.Reasons = append(assessment.Reasons, "trust score moderado")
	}

	// Factor 2: Orders from same IP in last hour
	var ipOrders int
	err := s.pool.QueryRow(ctx,
		"SELECT COUNT(*) FROM orders WHERE buyer_ip = $1 AND created_at > $2",
		ip, time.Now().Add(-1*time.Hour),
	).Scan(&ipOrders)
	if err == nil && ipOrders > 5 {
		assessment.Score += 50
		assessment.Reasons = append(assessment.Reasons, "muitos pedidos do mesmo IP")
	} else if err == nil && ipOrders > 2 {
		assessment.Score += 20
		assessment.Reasons = append(assessment.Reasons, "pedidos recentes do mesmo IP")
	}

	// Factor 3: Bulk buying detection (max 4 per order already enforced, but check across orders)
	var userEventOrders int
	err = s.pool.QueryRow(ctx,
		`SELECT COALESCE(SUM(quantity), 0) FROM orders
		 WHERE user_id = $1 AND event_id = $2 AND status NOT IN ('CANCELLED', 'REJECTED')`,
		userID, eventID,
	).Scan(&userEventOrders)
	if err == nil && userEventOrders+quantity > 8 {
		assessment.Score += 60
		assessment.Reasons = append(assessment.Reasons, "compra em massa para mesmo evento")
	}

	// Factor 4: Account age
	var accountAge time.Duration
	var createdAt time.Time
	err = s.pool.QueryRow(ctx, "SELECT created_at FROM users WHERE id = $1", userID).Scan(&createdAt)
	if err == nil {
		accountAge = time.Since(createdAt)
		if accountAge < 1*time.Hour {
			assessment.Score += 30
			assessment.Reasons = append(assessment.Reasons, "conta muito recente")
		} else if accountAge < 24*time.Hour {
			assessment.Score += 15
			assessment.Reasons = append(assessment.Reasons, "conta recente")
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
