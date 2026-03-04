package event

import (
	"time"

	"github.com/ticketify/ticketify-api/internal/domain/tickettype"
)

type Event struct {
	ID               string                   `json:"id"`
	Name             string                   `json:"name"`
	Description      string                   `json:"description"`
	Venue            string                   `json:"venue"`
	City             string                   `json:"city"`
	State            string                   `json:"state"`
	Category         string                   `json:"category"`
	EventDate        time.Time                `json:"event_date"`
	TotalTickets     int                      `json:"total_tickets"`
	AvailableTickets int                      `json:"available_tickets"`
	Price            float64                  `json:"price"`
	ImageURL         *string                  `json:"image_url,omitempty"`
	IsActive         bool                     `json:"is_active"`
	OrganizerID      string                   `json:"organizer_id"`
	CreatedAt        time.Time                `json:"created_at"`
	UpdatedAt        time.Time                `json:"updated_at"`
	TicketTypes      []*tickettype.TicketType `json:"ticket_types,omitempty"`
}

type TicketTypeInput struct {
	Name          string  `json:"name" binding:"required"`
	Description   string  `json:"description"`
	Price         float64 `json:"price" binding:"required,min=0"`
	TotalQuantity int     `json:"total_quantity" binding:"required,min=1"`
	SortOrder     int     `json:"sort_order"`
}

type CreateEventRequest struct {
	Name         string            `json:"name" binding:"required"`
	Description  string            `json:"description" binding:"required"`
	Venue        string            `json:"venue" binding:"required"`
	City         string            `json:"city" binding:"required"`
	State        string            `json:"state" binding:"required,len=2"`
	Category     string            `json:"category" binding:"required"`
	EventDate    string            `json:"event_date" binding:"required"`
	TotalTickets int               `json:"total_tickets"`
	Price        float64           `json:"price"`
	ImageURL     *string           `json:"image_url"`
	TicketTypes     []TicketTypeInput `json:"ticket_types"`
	TurnstileToken  string            `json:"turnstile_token"`
}

type UpdateEventRequest struct {
	Name         *string  `json:"name"`
	Description  *string  `json:"description"`
	Venue        *string  `json:"venue"`
	City         *string  `json:"city"`
	State        *string  `json:"state"`
	Category     *string  `json:"category"`
	EventDate    *string  `json:"event_date"`
	TotalTickets *int     `json:"total_tickets"`
	Price        *float64 `json:"price"`
	ImageURL     *string  `json:"image_url"`
	IsActive     *bool    `json:"is_active"`
}

type ListParams struct {
	Page     int
	PerPage  int
	Category string
	City     string
	Search   string
	Past     bool
}
