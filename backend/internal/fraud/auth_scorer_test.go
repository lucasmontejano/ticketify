package fraud

import (
	"context"
	"testing"
	"time"

	"github.com/ticketify/ticketify-api/internal/domain/user"
)

// ---------------------------------------------------------------------------
// Mock: user.Repository (local to this test file)
// ---------------------------------------------------------------------------

type mockUserRepo struct {
	recentRegistrations int
	recentFailedLogins  int
}

func (m *mockUserRepo) Create(_ context.Context, _ *user.User) error                { return nil }
func (m *mockUserRepo) FindByEmail(_ context.Context, _ string) (*user.User, error)  { return nil, nil }
func (m *mockUserRepo) FindByID(_ context.Context, _ string) (*user.User, error)     { return nil, nil }
func (m *mockUserRepo) FindByCPF(_ context.Context, _ string) (*user.User, error)    { return nil, nil }
func (m *mockUserRepo) UpdateLoginSuccess(_ context.Context, _, _ string) error       { return nil }
func (m *mockUserRepo) IncrementFailedLogins(_ context.Context, _ string) error       { return nil }
func (m *mockUserRepo) RecordLoginAttempt(_ context.Context, _ *user.LoginAttempt) error { return nil }

func (m *mockUserRepo) CountRecentRegistrationsByIP(_ context.Context, _ string, _ time.Duration) (int, error) {
	return m.recentRegistrations, nil
}

func (m *mockUserRepo) CountRecentFailedLoginsByIP(_ context.Context, _ string, _ time.Duration) (int, error) {
	return m.recentFailedLogins, nil
}

func (m *mockUserRepo) UpdateTrustScore(_ context.Context, _ string, _ float64) error  { return nil }
func (m *mockUserRepo) SetTOTPSecret(_ context.Context, _ string, _ string, _ []string) error {
	return nil
}
func (m *mockUserRepo) EnableTOTP(_ context.Context, _ string) error       { return nil }
func (m *mockUserRepo) DisableTOTP(_ context.Context, _ string) error      { return nil }
func (m *mockUserRepo) SetEmailVerified(_ context.Context, _ string) error { return nil }
func (m *mockUserRepo) UpdateName(_ context.Context, _, _ string) error        { return nil }
func (m *mockUserRepo) UpdatePassword(_ context.Context, _, _ string) error   { return nil }
func (m *mockUserRepo) SetPhoneVerified(_ context.Context, _ string) error    { return nil }
func (m *mockUserRepo) UpdatePhoneNumber(_ context.Context, _, _ string) error { return nil }

// ---------------------------------------------------------------------------
// Tests: ScoreRegistration
// ---------------------------------------------------------------------------

func TestScoreRegistration_LowRisk(t *testing.T) {
	repo := &mockUserRepo{recentRegistrations: 0}
	scorer := NewAuthScorer(repo, nil)

	result := scorer.ScoreRegistration(context.Background(), "192.168.1.1", "user@gmail.com")

	if result.RiskLevel != "LOW" {
		t.Errorf("expected risk level LOW, got %s", result.RiskLevel)
	}
	if result.Score != 0 {
		t.Errorf("expected score 0, got %.0f", result.Score)
	}
	if result.Block {
		t.Error("expected Block to be false")
	}
}

func TestScoreRegistration_DisposableEmail(t *testing.T) {
	repo := &mockUserRepo{recentRegistrations: 0}
	scorer := NewAuthScorer(repo, nil)

	result := scorer.ScoreRegistration(context.Background(), "192.168.1.1", "test@mailinator.com")

	if result.Score < 40 {
		t.Errorf("expected score >= 40 for disposable email, got %.0f", result.Score)
	}
	if result.RiskLevel == "LOW" {
		t.Errorf("expected risk level above LOW for disposable email, got %s", result.RiskLevel)
	}

	found := false
	for _, r := range result.Reasons {
		if r == "email descartável" {
			found = true
			break
		}
	}
	if !found {
		t.Errorf("expected reason 'email descartável' in %v", result.Reasons)
	}
}

func TestScoreRegistration_HighIPCount(t *testing.T) {
	repo := &mockUserRepo{recentRegistrations: 6}
	scorer := NewAuthScorer(repo, nil)

	result := scorer.ScoreRegistration(context.Background(), "10.0.0.1", "normal@gmail.com")

	if result.Score < 70 {
		t.Errorf("expected score >= 70 for 6 registrations from same IP, got %.0f", result.Score)
	}
	if result.RiskLevel != "CRITICAL" {
		t.Errorf("expected risk level CRITICAL, got %s", result.RiskLevel)
	}
	if !result.Block {
		t.Error("expected Block to be true for high IP registration count")
	}
}

func TestScoreRegistration_MediumIPCount(t *testing.T) {
	repo := &mockUserRepo{recentRegistrations: 2}
	scorer := NewAuthScorer(repo, nil)

	result := scorer.ScoreRegistration(context.Background(), "10.0.0.1", "normal@gmail.com")

	if result.Score != 20 {
		t.Errorf("expected score 20 for 2 registrations, got %.0f", result.Score)
	}
	if result.RiskLevel != "MEDIUM" {
		t.Errorf("expected risk level MEDIUM, got %s", result.RiskLevel)
	}
}

func TestScoreRegistration_DisposableEmailPlusHighIP(t *testing.T) {
	repo := &mockUserRepo{recentRegistrations: 6}
	scorer := NewAuthScorer(repo, nil)

	result := scorer.ScoreRegistration(context.Background(), "10.0.0.1", "test@yopmail.com")

	// 80 (IP) + 40 (disposable) = 120
	if result.Score < 100 {
		t.Errorf("expected score >= 100, got %.0f", result.Score)
	}
	if result.RiskLevel != "CRITICAL" {
		t.Errorf("expected risk level CRITICAL, got %s", result.RiskLevel)
	}
	if !result.Block {
		t.Error("expected Block to be true")
	}
}

// ---------------------------------------------------------------------------
// Tests: ScoreLogin
// ---------------------------------------------------------------------------

func TestScoreLogin_LowRisk(t *testing.T) {
	repo := &mockUserRepo{recentFailedLogins: 2}
	scorer := NewAuthScorer(repo, nil)

	result := scorer.ScoreLogin(context.Background(), "192.168.1.1")

	if result.RiskLevel != "LOW" {
		t.Errorf("expected risk level LOW, got %s", result.RiskLevel)
	}
	if result.Score != 0 {
		t.Errorf("expected score 0, got %.0f", result.Score)
	}
}

func TestScoreLogin_HighFailures(t *testing.T) {
	repo := &mockUserRepo{recentFailedLogins: 25}
	scorer := NewAuthScorer(repo, nil)

	result := scorer.ScoreLogin(context.Background(), "192.168.1.1")

	if result.Score < 70 {
		t.Errorf("expected score >= 70 for 25 failed logins, got %.0f", result.Score)
	}
	if result.RiskLevel != "CRITICAL" {
		t.Errorf("expected risk level CRITICAL, got %s", result.RiskLevel)
	}
	if !result.Block {
		t.Error("expected Block to be true for credential stuffing threshold")
	}
}

func TestScoreLogin_MediumFailures(t *testing.T) {
	repo := &mockUserRepo{recentFailedLogins: 8}
	scorer := NewAuthScorer(repo, nil)

	result := scorer.ScoreLogin(context.Background(), "192.168.1.1")

	if result.Score != 30 {
		t.Errorf("expected score 30 for 8 failed logins, got %.0f", result.Score)
	}
	if result.RiskLevel != "MEDIUM" {
		t.Errorf("expected risk level MEDIUM, got %s", result.RiskLevel)
	}
}

// ---------------------------------------------------------------------------
// Tests: RecordFraudLog with nil pool
// ---------------------------------------------------------------------------

func TestRecordFraudLog_NilPool(t *testing.T) {
	repo := &mockUserRepo{}
	scorer := NewAuthScorer(repo, nil)

	err := scorer.RecordFraudLog(context.Background(), &FraudLog{
		RiskLevel: "HIGH",
		Score:     70,
		Reason:    "test fraud log with nil pool",
	})

	if err != nil {
		t.Fatalf("expected nil error with nil pool, got: %v", err)
	}
}
