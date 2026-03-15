package application

import "time"

const (
	StatusPending  = "PENDING"
	StatusApproved = "APPROVED"
	StatusRejected = "REJECTED"
)

type OrganizerApplication struct {
	ID              string     `json:"id"`
	UserID          string     `json:"user_id"`
	Phone           string     `json:"phone"`
	Description     string     `json:"description"`
	SocialMediaURL  *string    `json:"social_media_url,omitempty"`
	WebsiteURL      *string    `json:"website_url,omitempty"`
	City            string     `json:"city"`
	State           string     `json:"state"`
	Categories      []string   `json:"categories"`
	Status          string     `json:"status"`
	RejectionReason *string    `json:"rejection_reason,omitempty"`
	ReviewedBy      *string    `json:"reviewed_by,omitempty"`
	ReviewedAt      *time.Time `json:"reviewed_at,omitempty"`
	CreatedAt       time.Time  `json:"created_at"`
	UpdatedAt       time.Time  `json:"updated_at"`
	// Joined fields (for admin listing)
	UserName  *string `json:"user_name,omitempty"`
	UserEmail *string `json:"user_email,omitempty"`
}

type CreateRequest struct {
	Phone          string   `json:"phone" binding:"required" example:"+5511999999999"`
	Description    string   `json:"description" binding:"required" example:"Produtor de eventos musicais há 5 anos"`
	SocialMediaURL *string  `json:"social_media_url" example:"https://instagram.com/meuevento"`
	WebsiteURL     *string  `json:"website_url" example:"https://meueventobr.com"`
	City           string   `json:"city" binding:"required" example:"São Paulo"`
	State          string   `json:"state" binding:"required,len=2" example:"SP"`
	Categories     []string `json:"categories" binding:"required,min=1"`
}

type RejectRequest struct {
	Reason string `json:"reason" binding:"required" example:"Documentação insuficiente"`
}
