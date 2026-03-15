package testutil

import (
	"context"
	"sync"
	"time"

	"github.com/ticketify/ticketify-api/internal/domain/user"
)

type MockUserRepo struct {
	mu                    sync.Mutex
	Users                 []*user.User
	LoginAttempts         []*user.LoginAttempt
	FailedLoginsByIP      map[string]int
	RegistrationsByIP     map[string]int
	CreateErr             error
	FindByEmailErr        error
	FindByIDErr           error
}

func NewMockUserRepo() *MockUserRepo {
	return &MockUserRepo{
		Users:             make([]*user.User, 0),
		LoginAttempts:     make([]*user.LoginAttempt, 0),
		FailedLoginsByIP:  make(map[string]int),
		RegistrationsByIP: make(map[string]int),
	}
}

func (m *MockUserRepo) Create(ctx context.Context, u *user.User) error {
	if m.CreateErr != nil {
		return m.CreateErr
	}
	m.mu.Lock()
	defer m.mu.Unlock()
	u.ID = "mock-uuid-" + u.Email
	u.CreatedAt = time.Now()
	u.UpdatedAt = time.Now()
	m.Users = append(m.Users, u)
	return nil
}

func (m *MockUserRepo) FindByEmail(ctx context.Context, email string) (*user.User, error) {
	if m.FindByEmailErr != nil {
		return nil, m.FindByEmailErr
	}
	m.mu.Lock()
	defer m.mu.Unlock()
	for _, u := range m.Users {
		if u.Email == email {
			return u, nil
		}
	}
	return nil, nil
}

func (m *MockUserRepo) FindByID(ctx context.Context, id string) (*user.User, error) {
	if m.FindByIDErr != nil {
		return nil, m.FindByIDErr
	}
	m.mu.Lock()
	defer m.mu.Unlock()
	for _, u := range m.Users {
		if u.ID == id {
			return u, nil
		}
	}
	return nil, nil
}

func (m *MockUserRepo) UpdateLoginSuccess(ctx context.Context, userID, ip string) error {
	return nil
}

func (m *MockUserRepo) IncrementFailedLogins(ctx context.Context, userID string) error {
	return nil
}

func (m *MockUserRepo) RecordLoginAttempt(ctx context.Context, attempt *user.LoginAttempt) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	m.LoginAttempts = append(m.LoginAttempts, attempt)
	return nil
}

func (m *MockUserRepo) CountRecentRegistrationsByIP(ctx context.Context, ip string, window time.Duration) (int, error) {
	return m.RegistrationsByIP[ip], nil
}

func (m *MockUserRepo) CountRecentFailedLoginsByIP(ctx context.Context, ip string, window time.Duration) (int, error) {
	return m.FailedLoginsByIP[ip], nil
}

func (m *MockUserRepo) UpdateTrustScore(ctx context.Context, userID string, score float64) error {
	return nil
}

func (m *MockUserRepo) FindByCPF(ctx context.Context, cpf string) (*user.User, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	for _, u := range m.Users {
		if u.CPF != nil && *u.CPF == cpf {
			return u, nil
		}
	}
	return nil, nil
}

func (m *MockUserRepo) SetTOTPSecret(ctx context.Context, userID string, secret string, backupCodes []string) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	for _, u := range m.Users {
		if u.ID == userID {
			u.TOTPSecret = &secret
			u.TOTPBackupCodes = backupCodes
			return nil
		}
	}
	return nil
}

func (m *MockUserRepo) EnableTOTP(ctx context.Context, userID string) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	for _, u := range m.Users {
		if u.ID == userID {
			u.TOTPEnabled = true
			return nil
		}
	}
	return nil
}

func (m *MockUserRepo) DisableTOTP(ctx context.Context, userID string) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	for _, u := range m.Users {
		if u.ID == userID {
			u.TOTPEnabled = false
			u.TOTPSecret = nil
			u.TOTPBackupCodes = nil
			return nil
		}
	}
	return nil
}

func (m *MockUserRepo) SetEmailVerified(ctx context.Context, userID string) error {
	return nil
}

func (m *MockUserRepo) UpdateName(ctx context.Context, userID, name string) error {
	return nil
}

func (m *MockUserRepo) UpdatePassword(ctx context.Context, userID, passwordHash string) error {
	return nil
}

func (m *MockUserRepo) SetPhoneVerified(ctx context.Context, userID string) error {
	return nil
}

func (m *MockUserRepo) UpdatePhoneNumber(ctx context.Context, userID, phone string) error {
	return nil
}

// AddUser adds a pre-existing user to the mock.
func (m *MockUserRepo) AddUser(u *user.User) {
	m.mu.Lock()
	defer m.mu.Unlock()
	m.Users = append(m.Users, u)
}
