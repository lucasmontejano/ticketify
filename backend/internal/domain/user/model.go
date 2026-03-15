package user

import (
	"time"
)

const (
	RoleBuyer     = "BUYER"
	RoleOrganizer = "ORGANIZER"
	RoleAdmin     = "ADMIN"
)

type User struct {
	ID                  string     `json:"id"`
	Name                string     `json:"name"`
	Email               string     `json:"email"`
	PasswordHash        string     `json:"-"`
	CPF                 *string    `json:"cpf,omitempty"`
	Role                string     `json:"role"`
	EmailVerified       bool       `json:"email_verified"`
	PhoneNumber         *string    `json:"phone_number,omitempty"`
	PhoneVerified       bool       `json:"phone_verified"`
	TrustScore          float64    `json:"trust_score"`
	FraudFlags          int        `json:"fraud_flags"`
	IsBlocked           bool       `json:"is_blocked"`
	BlockReason         *string    `json:"block_reason,omitempty"`
	FailedLoginAttempts int        `json:"-"`
	LockedUntil         *time.Time `json:"-"`
	TOTPSecret          *string    `json:"-"`
	TOTPEnabled         bool       `json:"totp_enabled"`
	TOTPBackupCodes     []string   `json:"-"`
	RegistrationIP      *string    `json:"-"`
	RegistrationUA      *string    `json:"-"`
	LastLoginIP         *string    `json:"-"`
	LastLoginAt         *time.Time `json:"-"`
	CreatedAt           time.Time  `json:"created_at"`
	UpdatedAt           time.Time  `json:"updated_at"`
}

type UserResponse struct {
	ID            string  `json:"id"`
	Name          string  `json:"name"`
	Email         string  `json:"email"`
	CPF           *string `json:"cpf,omitempty"`
	Role          string  `json:"role"`
	EmailVerified bool    `json:"email_verified"`
	PhoneNumber   *string `json:"phone_number,omitempty"`
	PhoneVerified bool    `json:"phone_verified"`
	TrustScore    float64 `json:"trust_score"`
	TOTPEnabled   bool    `json:"totp_enabled"`
}

func (u *User) ToResponse() UserResponse {
	return UserResponse{
		ID:            u.ID,
		Name:          u.Name,
		Email:         u.Email,
		CPF:           u.CPF,
		Role:          u.Role,
		EmailVerified: u.EmailVerified,
		PhoneNumber:   u.PhoneNumber,
		PhoneVerified: u.PhoneVerified,
		TrustScore:    u.TrustScore,
		TOTPEnabled:   u.TOTPEnabled,
	}
}

type LoginAttempt struct {
	ID         string    `json:"id"`
	UserID     *string   `json:"user_id,omitempty"`
	Email      string    `json:"email"`
	IP         string    `json:"ip"`
	UserAgent  *string   `json:"user_agent,omitempty"`
	Success    bool      `json:"success"`
	FailReason *string   `json:"fail_reason,omitempty"`
	CreatedAt  time.Time `json:"created_at"`
}
