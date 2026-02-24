package fraud

import (
	"context"
	"testing"

	"github.com/ticketify/ticketify-api/internal/testutil"
)

func TestScoreRegistration_LowRisk(t *testing.T) {
	repo := testutil.NewMockUserRepo()
	scorer := NewAuthScorer(repo, nil)

	result := scorer.ScoreRegistration(context.Background(), "1.2.3.4", "user@gmail.com")

	if result.RiskLevel != "LOW" {
		t.Errorf("expected LOW, got %s", result.RiskLevel)
	}
	if result.Block {
		t.Error("should not block")
	}
}

func TestScoreRegistration_DisposableEmail(t *testing.T) {
	repo := testutil.NewMockUserRepo()
	scorer := NewAuthScorer(repo, nil)

	result := scorer.ScoreRegistration(context.Background(), "1.2.3.4", "user@tempmail.com")

	if result.Score < 40 {
		t.Errorf("expected score >= 40 for disposable email, got %f", result.Score)
	}
}

func TestScoreRegistration_ManyFromSameIP(t *testing.T) {
	repo := testutil.NewMockUserRepo()
	repo.RegistrationsByIP["1.2.3.4"] = 6
	scorer := NewAuthScorer(repo, nil)

	result := scorer.ScoreRegistration(context.Background(), "1.2.3.4", "user@gmail.com")

	if !result.Block {
		t.Error("should block when >5 registrations from same IP")
	}
	if result.RiskLevel != "CRITICAL" {
		t.Errorf("expected CRITICAL, got %s", result.RiskLevel)
	}
}

func TestScoreLogin_LowRisk(t *testing.T) {
	repo := testutil.NewMockUserRepo()
	scorer := NewAuthScorer(repo, nil)

	result := scorer.ScoreLogin(context.Background(), "1.2.3.4")

	if result.RiskLevel != "LOW" {
		t.Errorf("expected LOW, got %s", result.RiskLevel)
	}
	if result.Block {
		t.Error("should not block")
	}
}

func TestScoreLogin_CredentialStuffing(t *testing.T) {
	repo := testutil.NewMockUserRepo()
	repo.FailedLoginsByIP["1.2.3.4"] = 25
	scorer := NewAuthScorer(repo, nil)

	result := scorer.ScoreLogin(context.Background(), "1.2.3.4")

	if !result.Block {
		t.Error("should block credential stuffing attempts")
	}
}
