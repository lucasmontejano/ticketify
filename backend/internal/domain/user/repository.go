package user

import (
	"context"
	"time"
)

type Repository interface {
	Create(ctx context.Context, u *User) error
	FindByEmail(ctx context.Context, email string) (*User, error)
	FindByID(ctx context.Context, id string) (*User, error)
	FindByCPF(ctx context.Context, cpf string) (*User, error)
	UpdateLoginSuccess(ctx context.Context, userID, ip string) error
	IncrementFailedLogins(ctx context.Context, userID string) error
	RecordLoginAttempt(ctx context.Context, attempt *LoginAttempt) error
	CountRecentRegistrationsByIP(ctx context.Context, ip string, window time.Duration) (int, error)
	CountRecentFailedLoginsByIP(ctx context.Context, ip string, window time.Duration) (int, error)
	UpdateTrustScore(ctx context.Context, userID string, score float64) error
	SetTOTPSecret(ctx context.Context, userID string, secret string, backupCodes []string) error
	EnableTOTP(ctx context.Context, userID string) error
	DisableTOTP(ctx context.Context, userID string) error
	SetEmailVerified(ctx context.Context, userID string) error
	UpdateName(ctx context.Context, userID, name string) error
	UpdatePassword(ctx context.Context, userID, passwordHash string) error
	SetPhoneVerified(ctx context.Context, userID string) error
	UpdatePhoneNumber(ctx context.Context, userID, phone string) error
}
