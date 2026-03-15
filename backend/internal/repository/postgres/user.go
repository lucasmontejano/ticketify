package postgres

import (
	"context"
	"errors"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/ticketify/ticketify-api/internal/domain/user"
)

type UserRepository struct {
	pool *pgxpool.Pool
}

func NewUserRepository(pool *pgxpool.Pool) *UserRepository {
	return &UserRepository{pool: pool}
}

func (r *UserRepository) Create(ctx context.Context, u *user.User) error {
	query := `
		INSERT INTO users (name, email, password_hash, cpf, role, trust_score, registration_ip, registration_user_agent, phone_number)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
		RETURNING id, created_at, updated_at`

	return r.pool.QueryRow(ctx, query,
		u.Name, u.Email, u.PasswordHash, u.CPF, u.Role,
		u.TrustScore, u.RegistrationIP, u.RegistrationUA, u.PhoneNumber,
	).Scan(&u.ID, &u.CreatedAt, &u.UpdatedAt)
}

func (r *UserRepository) FindByEmail(ctx context.Context, email string) (*user.User, error) {
	query := `
		SELECT id, name, email, password_hash, cpf, role,
		       email_verified, phone_number, phone_verified,
		       trust_score, fraud_flags, is_blocked, block_reason,
		       failed_login_attempts, locked_until,
		       totp_secret, totp_enabled, totp_backup_codes,
		       registration_ip, registration_user_agent,
		       last_login_ip, last_login_at,
		       created_at, updated_at
		FROM users WHERE email = $1`

	u := &user.User{}
	err := r.pool.QueryRow(ctx, query, email).Scan(
		&u.ID, &u.Name, &u.Email, &u.PasswordHash, &u.CPF, &u.Role,
		&u.EmailVerified, &u.PhoneNumber, &u.PhoneVerified,
		&u.TrustScore, &u.FraudFlags, &u.IsBlocked, &u.BlockReason,
		&u.FailedLoginAttempts, &u.LockedUntil,
		&u.TOTPSecret, &u.TOTPEnabled, &u.TOTPBackupCodes,
		&u.RegistrationIP, &u.RegistrationUA,
		&u.LastLoginIP, &u.LastLoginAt,
		&u.CreatedAt, &u.UpdatedAt,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	return u, nil
}

func (r *UserRepository) FindByID(ctx context.Context, id string) (*user.User, error) {
	query := `
		SELECT id, name, email, password_hash, cpf, role,
		       email_verified, phone_number, phone_verified,
		       trust_score, fraud_flags, is_blocked, block_reason,
		       failed_login_attempts, locked_until,
		       totp_secret, totp_enabled, totp_backup_codes,
		       registration_ip, registration_user_agent,
		       last_login_ip, last_login_at,
		       created_at, updated_at
		FROM users WHERE id = $1`

	u := &user.User{}
	err := r.pool.QueryRow(ctx, query, id).Scan(
		&u.ID, &u.Name, &u.Email, &u.PasswordHash, &u.CPF, &u.Role,
		&u.EmailVerified, &u.PhoneNumber, &u.PhoneVerified,
		&u.TrustScore, &u.FraudFlags, &u.IsBlocked, &u.BlockReason,
		&u.FailedLoginAttempts, &u.LockedUntil,
		&u.TOTPSecret, &u.TOTPEnabled, &u.TOTPBackupCodes,
		&u.RegistrationIP, &u.RegistrationUA,
		&u.LastLoginIP, &u.LastLoginAt,
		&u.CreatedAt, &u.UpdatedAt,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	return u, nil
}

func (r *UserRepository) FindByCPF(ctx context.Context, cpf string) (*user.User, error) {
	query := `
		SELECT id, name, email, password_hash, cpf, role,
		       email_verified, phone_number, phone_verified,
		       trust_score, fraud_flags, is_blocked, block_reason,
		       failed_login_attempts, locked_until,
		       totp_secret, totp_enabled, totp_backup_codes,
		       registration_ip, registration_user_agent,
		       last_login_ip, last_login_at,
		       created_at, updated_at
		FROM users WHERE cpf = $1`

	u := &user.User{}
	err := r.pool.QueryRow(ctx, query, cpf).Scan(
		&u.ID, &u.Name, &u.Email, &u.PasswordHash, &u.CPF, &u.Role,
		&u.EmailVerified, &u.PhoneNumber, &u.PhoneVerified,
		&u.TrustScore, &u.FraudFlags, &u.IsBlocked, &u.BlockReason,
		&u.FailedLoginAttempts, &u.LockedUntil,
		&u.TOTPSecret, &u.TOTPEnabled, &u.TOTPBackupCodes,
		&u.RegistrationIP, &u.RegistrationUA,
		&u.LastLoginIP, &u.LastLoginAt,
		&u.CreatedAt, &u.UpdatedAt,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	return u, nil
}

func (r *UserRepository) UpdateLoginSuccess(ctx context.Context, userID, ip string) error {
	query := `
		UPDATE users
		SET failed_login_attempts = 0, locked_until = NULL,
		    last_login_ip = $2, last_login_at = NOW(), updated_at = NOW()
		WHERE id = $1`

	_, err := r.pool.Exec(ctx, query, userID, ip)
	return err
}

func (r *UserRepository) IncrementFailedLogins(ctx context.Context, userID string) error {
	// Increment counter and lock after 5 consecutive failures (30 min lockout)
	query := `
		UPDATE users
		SET failed_login_attempts = failed_login_attempts + 1,
		    locked_until = CASE
		        WHEN failed_login_attempts + 1 >= 5 THEN NOW() + INTERVAL '30 minutes'
		        ELSE locked_until
		    END,
		    updated_at = NOW()
		WHERE id = $1`

	_, err := r.pool.Exec(ctx, query, userID)
	return err
}

func (r *UserRepository) RecordLoginAttempt(ctx context.Context, attempt *user.LoginAttempt) error {
	query := `
		INSERT INTO login_attempts (user_id, email, ip, user_agent, success, fail_reason)
		VALUES ($1, $2, $3, $4, $5, $6)`

	_, err := r.pool.Exec(ctx, query,
		attempt.UserID, attempt.Email, attempt.IP,
		attempt.UserAgent, attempt.Success, attempt.FailReason,
	)
	return err
}

func (r *UserRepository) CountRecentRegistrationsByIP(ctx context.Context, ip string, window time.Duration) (int, error) {
	query := `SELECT COUNT(*) FROM users WHERE registration_ip = $1 AND created_at > $2`
	var count int
	err := r.pool.QueryRow(ctx, query, ip, time.Now().Add(-window)).Scan(&count)
	return count, err
}

func (r *UserRepository) CountRecentFailedLoginsByIP(ctx context.Context, ip string, window time.Duration) (int, error) {
	query := `SELECT COUNT(*) FROM login_attempts WHERE ip = $1 AND success = FALSE AND created_at > $2`
	var count int
	err := r.pool.QueryRow(ctx, query, ip, time.Now().Add(-window)).Scan(&count)
	return count, err
}

func (r *UserRepository) UpdateTrustScore(ctx context.Context, userID string, score float64) error {
	query := `UPDATE users SET trust_score = $2, updated_at = NOW() WHERE id = $1`
	_, err := r.pool.Exec(ctx, query, userID, score)
	return err
}

func (r *UserRepository) SetTOTPSecret(ctx context.Context, userID string, secret string, backupCodes []string) error {
	query := `UPDATE users SET totp_secret = $2, totp_backup_codes = $3, updated_at = NOW() WHERE id = $1`
	_, err := r.pool.Exec(ctx, query, userID, secret, backupCodes)
	return err
}

func (r *UserRepository) EnableTOTP(ctx context.Context, userID string) error {
	query := `UPDATE users SET totp_enabled = true, updated_at = NOW() WHERE id = $1`
	_, err := r.pool.Exec(ctx, query, userID)
	return err
}

func (r *UserRepository) DisableTOTP(ctx context.Context, userID string) error {
	query := `UPDATE users SET totp_enabled = false, totp_secret = NULL, totp_backup_codes = NULL, updated_at = NOW() WHERE id = $1`
	_, err := r.pool.Exec(ctx, query, userID)
	return err
}

func (r *UserRepository) SetEmailVerified(ctx context.Context, userID string) error {
	_, err := r.pool.Exec(ctx,
		`UPDATE users SET email_verified = true, updated_at = NOW() WHERE id = $1`,
		userID,
	)
	return err
}

func (r *UserRepository) UpdateName(ctx context.Context, userID, name string) error {
	_, err := r.pool.Exec(ctx,
		`UPDATE users SET name = $2, updated_at = NOW() WHERE id = $1`,
		userID, name,
	)
	return err
}

func (r *UserRepository) UpdatePassword(ctx context.Context, userID, passwordHash string) error {
	_, err := r.pool.Exec(ctx,
		`UPDATE users SET password_hash = $2, password_changed_at = NOW(), updated_at = NOW() WHERE id = $1`,
		userID, passwordHash,
	)
	return err
}

func (r *UserRepository) SetPhoneVerified(ctx context.Context, userID string) error {
	_, err := r.pool.Exec(ctx,
		`UPDATE users SET phone_verified = true, updated_at = NOW() WHERE id = $1`,
		userID,
	)
	return err
}

func (r *UserRepository) UpdatePhoneNumber(ctx context.Context, userID, phone string) error {
	_, err := r.pool.Exec(ctx,
		`UPDATE users SET phone_number = $2, phone_verified = false, updated_at = NOW() WHERE id = $1`,
		userID, phone,
	)
	return err
}
