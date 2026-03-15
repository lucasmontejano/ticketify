package service

import (
	"context"
	"fmt"
	"testing"
	"time"

	"github.com/ticketify/ticketify-api/internal/domain/order"
	"github.com/ticketify/ticketify-api/internal/domain/user"
)

// ---------------------------------------------------------------------------
// Mock: order.Repository
// ---------------------------------------------------------------------------

type mockOrderRepo struct {
	orders              map[string]*order.Order
	updateStatusCalls   []updateStatusCall
	updateAtomicCalls   []updateAtomicCall
	atomicReturnUpdated bool
	atomicReturnErr     error
}

type updateStatusCall struct {
	ID, Status string
}

type updateAtomicCall struct {
	ID, Expected, New string
}

func newMockOrderRepo() *mockOrderRepo {
	return &mockOrderRepo{
		orders: make(map[string]*order.Order),
	}
}

func (m *mockOrderRepo) Create(_ context.Context, o *order.Order) error {
	m.orders[o.ID] = o
	return nil
}

func (m *mockOrderRepo) FindByID(_ context.Context, id string) (*order.Order, error) {
	o, ok := m.orders[id]
	if !ok {
		return nil, fmt.Errorf("not found")
	}
	return o, nil
}

func (m *mockOrderRepo) ListByUser(_ context.Context, _ string, _ order.ListParams) ([]*order.Order, int, error) {
	return nil, 0, nil
}

func (m *mockOrderRepo) UpdateStatus(_ context.Context, id, status string) error {
	m.updateStatusCalls = append(m.updateStatusCalls, updateStatusCall{ID: id, Status: status})
	if o, ok := m.orders[id]; ok {
		o.Status = status
	}
	return nil
}

func (m *mockOrderRepo) UpdateStatusAtomic(_ context.Context, id, expectedStatus, newStatus string) (bool, error) {
	m.updateAtomicCalls = append(m.updateAtomicCalls, updateAtomicCall{ID: id, Expected: expectedStatus, New: newStatus})
	if m.atomicReturnErr != nil {
		return false, m.atomicReturnErr
	}
	return m.atomicReturnUpdated, nil
}

func (m *mockOrderRepo) UpdatePaymentInfo(_ context.Context, _, _, _ string) error { return nil }
func (m *mockOrderRepo) ListStaleProcessing(_ context.Context) ([]*order.Order, error) {
	return nil, nil
}
func (m *mockOrderRepo) ListConfirmedWithPayment(_ context.Context, _ int) ([]*order.Order, error) {
	return nil, nil
}
func (m *mockOrderRepo) UpdatePaymentCheckInfo(_ context.Context, _ string) error { return nil }
func (m *mockOrderRepo) ExpireOldProcessing(_ context.Context) (int64, error)    { return 0, nil }

// ---------------------------------------------------------------------------
// Mock: user.Repository
// ---------------------------------------------------------------------------

type mockUserRepo struct {
	users             map[string]*user.User
	trustScoreCalls   []trustScoreCall
}

type trustScoreCall struct {
	UserID string
	Score  float64
}

func newMockUserRepo() *mockUserRepo {
	return &mockUserRepo{
		users: make(map[string]*user.User),
	}
}

func (m *mockUserRepo) Create(_ context.Context, u *user.User) error {
	m.users[u.ID] = u
	return nil
}

func (m *mockUserRepo) FindByEmail(_ context.Context, _ string) (*user.User, error) { return nil, nil }
func (m *mockUserRepo) FindByID(_ context.Context, id string) (*user.User, error) {
	u, ok := m.users[id]
	if !ok {
		return nil, nil
	}
	return u, nil
}
func (m *mockUserRepo) FindByCPF(_ context.Context, _ string) (*user.User, error) { return nil, nil }
func (m *mockUserRepo) UpdateLoginSuccess(_ context.Context, _, _ string) error    { return nil }
func (m *mockUserRepo) IncrementFailedLogins(_ context.Context, _ string) error    { return nil }
func (m *mockUserRepo) RecordLoginAttempt(_ context.Context, _ *user.LoginAttempt) error {
	return nil
}
func (m *mockUserRepo) CountRecentRegistrationsByIP(_ context.Context, _ string, _ time.Duration) (int, error) {
	return 0, nil
}
func (m *mockUserRepo) CountRecentFailedLoginsByIP(_ context.Context, _ string, _ time.Duration) (int, error) {
	return 0, nil
}
func (m *mockUserRepo) UpdateTrustScore(_ context.Context, userID string, score float64) error {
	m.trustScoreCalls = append(m.trustScoreCalls, trustScoreCall{UserID: userID, Score: score})
	return nil
}
func (m *mockUserRepo) SetTOTPSecret(_ context.Context, _ string, _ string, _ []string) error {
	return nil
}
func (m *mockUserRepo) EnableTOTP(_ context.Context, _ string) error      { return nil }
func (m *mockUserRepo) DisableTOTP(_ context.Context, _ string) error     { return nil }
func (m *mockUserRepo) SetEmailVerified(_ context.Context, _ string) error { return nil }
func (m *mockUserRepo) UpdateName(_ context.Context, _, _ string) error        { return nil }
func (m *mockUserRepo) UpdatePassword(_ context.Context, _, _ string) error   { return nil }
func (m *mockUserRepo) SetPhoneVerified(_ context.Context, _ string) error    { return nil }
func (m *mockUserRepo) UpdatePhoneNumber(_ context.Context, _, _ string) error { return nil }

// ---------------------------------------------------------------------------
// Helper to build a PaymentService for testing.
// We pass nil for mpClient, orderService, ticketTypeRepo, and fraudScorer
// since ProcessWebhook with atomicReturnUpdated=false will not invoke them.
// ---------------------------------------------------------------------------

func newTestPaymentService(orderRepo order.Repository, userRepo user.Repository) *PaymentService {
	return NewPaymentService(
		nil,          // mpClient
		orderRepo,
		nil,          // orderService (not reached when UpdateStatusAtomic returns false)
		userRepo,
		nil,          // ticketTypeRepo
		nil,          // fraudScorer (recordFraudLog has nil check)
		"http://localhost:3000",
	)
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

func TestProcessWebhook_IgnoresUnknownAction(t *testing.T) {
	repo := newMockOrderRepo()
	svc := newTestPaymentService(repo, newMockUserRepo())

	err := svc.ProcessWebhook(context.Background(), "unknown.action", "order-123", "approved")
	if err != nil {
		t.Fatalf("expected nil error for unknown action, got: %v", err)
	}

	if len(repo.updateAtomicCalls) != 0 {
		t.Fatalf("expected no UpdateStatusAtomic calls, got %d", len(repo.updateAtomicCalls))
	}
}

func TestProcessWebhook_IdempotentTerminalStates(t *testing.T) {
	terminalStatuses := []string{
		order.StatusRejected,
		order.StatusCancelled,
		order.StatusRefunded,
		order.StatusChargeback,
	}

	for _, status := range terminalStatuses {
		t.Run(status, func(t *testing.T) {
			repo := newMockOrderRepo()
			repo.orders["order-1"] = &order.Order{
				ID:     "order-1",
				UserID: "user-1",
				Status: status,
			}
			svc := newTestPaymentService(repo, newMockUserRepo())

			err := svc.ProcessWebhook(context.Background(), "payment.updated", "order-1", "approved")
			if err != nil {
				t.Fatalf("expected nil for terminal state %s, got: %v", status, err)
			}

			if len(repo.updateAtomicCalls) != 0 {
				t.Fatalf("expected no updates for terminal state %s, got %d calls", status, len(repo.updateAtomicCalls))
			}
			if len(repo.updateStatusCalls) != 0 {
				t.Fatalf("expected no status updates for terminal state %s, got %d calls", status, len(repo.updateStatusCalls))
			}
		})
	}
}

func TestProcessWebhook_ChargebackTransition(t *testing.T) {
	repo := newMockOrderRepo()
	repo.orders["order-cb"] = &order.Order{
		ID:     "order-cb",
		UserID: "user-cb",
		Status: order.StatusConfirmed,
	}
	// Return false so RefundOrder / UpdateTrustScore are not called
	// (they would require a real OrderService).
	repo.atomicReturnUpdated = false

	svc := newTestPaymentService(repo, newMockUserRepo())

	err := svc.ProcessWebhook(context.Background(), "payment.updated", "order-cb", "charged_back")
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}

	if len(repo.updateAtomicCalls) != 1 {
		t.Fatalf("expected 1 UpdateStatusAtomic call, got %d", len(repo.updateAtomicCalls))
	}

	call := repo.updateAtomicCalls[0]
	if call.ID != "order-cb" {
		t.Errorf("expected order ID 'order-cb', got %q", call.ID)
	}
	if call.Expected != order.StatusConfirmed {
		t.Errorf("expected status %s, got %s", order.StatusConfirmed, call.Expected)
	}
	if call.New != order.StatusChargeback {
		t.Errorf("expected new status %s, got %s", order.StatusChargeback, call.New)
	}
}

func TestProcessWebhook_RefundTransition(t *testing.T) {
	repo := newMockOrderRepo()
	repo.orders["order-rf"] = &order.Order{
		ID:     "order-rf",
		UserID: "user-rf",
		Status: order.StatusConfirmed,
	}
	repo.atomicReturnUpdated = false

	svc := newTestPaymentService(repo, newMockUserRepo())

	err := svc.ProcessWebhook(context.Background(), "payment.created", "order-rf", "refunded")
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}

	if len(repo.updateAtomicCalls) != 1 {
		t.Fatalf("expected 1 UpdateStatusAtomic call, got %d", len(repo.updateAtomicCalls))
	}

	call := repo.updateAtomicCalls[0]
	if call.Expected != order.StatusConfirmed {
		t.Errorf("expected status %s, got %s", order.StatusConfirmed, call.Expected)
	}
	if call.New != order.StatusRefunded {
		t.Errorf("expected new status %s, got %s", order.StatusRefunded, call.New)
	}
}

func TestProcessWebhook_ApprovedTransition(t *testing.T) {
	repo := newMockOrderRepo()
	repo.orders["order-ap"] = &order.Order{
		ID:     "order-ap",
		UserID: "user-ap",
		Status: order.StatusProcessing,
	}
	// Return false so GenerateTickets is not called.
	repo.atomicReturnUpdated = false

	svc := newTestPaymentService(repo, newMockUserRepo())

	err := svc.ProcessWebhook(context.Background(), "payment.updated", "order-ap", "approved")
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}

	if len(repo.updateAtomicCalls) != 1 {
		t.Fatalf("expected 1 UpdateStatusAtomic call, got %d", len(repo.updateAtomicCalls))
	}

	call := repo.updateAtomicCalls[0]
	if call.Expected != order.StatusProcessing {
		t.Errorf("expected status %s, got %s", order.StatusProcessing, call.Expected)
	}
	if call.New != order.StatusConfirmed {
		t.Errorf("expected new status %s, got %s", order.StatusConfirmed, call.New)
	}
}

func TestProcessWebhook_ConfirmedIgnoresApproved(t *testing.T) {
	// A CONFIRMED order receiving "approved" again should be a no-op.
	repo := newMockOrderRepo()
	repo.orders["order-dup"] = &order.Order{
		ID:     "order-dup",
		UserID: "user-dup",
		Status: order.StatusConfirmed,
	}

	svc := newTestPaymentService(repo, newMockUserRepo())

	err := svc.ProcessWebhook(context.Background(), "payment.updated", "order-dup", "approved")
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}

	if len(repo.updateAtomicCalls) != 0 {
		t.Fatalf("expected no UpdateStatusAtomic calls for CONFIRMED+approved, got %d", len(repo.updateAtomicCalls))
	}
}

func TestProcessWebhook_OrderNotFound(t *testing.T) {
	repo := newMockOrderRepo()
	svc := newTestPaymentService(repo, newMockUserRepo())

	err := svc.ProcessWebhook(context.Background(), "payment.updated", "nonexistent", "approved")
	if err == nil {
		t.Fatal("expected error for nonexistent order, got nil")
	}
}
