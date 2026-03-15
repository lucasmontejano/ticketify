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
	Name          string  `json:"name" binding:"required" example:"Pista"`
	Description   string  `json:"description" example:"Acesso à pista"`
	Price         float64 `json:"price" binding:"required,min=0" example:"150.00"`
	TotalQuantity int     `json:"total_quantity" binding:"required,min=1" example:"400"`
	SortOrder     int     `json:"sort_order" example:"0"`
}

type CreateEventRequest struct {
	Name         string            `json:"name" binding:"required" example:"Rock in Rio 2026"`
	Description  string            `json:"description" binding:"required" example:"O maior festival de música do Brasil"`
	Venue        string            `json:"venue" binding:"required" example:"Parque Olímpico"`
	City         string            `json:"city" binding:"required" example:"Rio de Janeiro"`
	State        string            `json:"state" binding:"required,len=2" example:"RJ"`
	Category     string            `json:"category" binding:"required" example:"show"`
	EventDate    string            `json:"event_date" binding:"required" example:"2026-09-15T18:00:00Z"`
	TotalTickets int               `json:"total_tickets" example:"500"`
	Price        float64           `json:"price" example:"150.00"`
	ImageURL     *string           `json:"image_url" example:"https://exemplo.com/imagem.jpg"`
	TicketTypes     []TicketTypeInput `json:"ticket_types"`
	TurnstileToken  string            `json:"turnstile_token" example:"0.abc123"`
}

type UpdateEventRequest struct {
	Name         *string  `json:"name" example:"Rock in Rio 2026"`
	Description  *string  `json:"description" example:"Festival atualizado"`
	Venue        *string  `json:"venue" example:"Parque Olímpico"`
	City         *string  `json:"city" example:"Rio de Janeiro"`
	State        *string  `json:"state" example:"RJ"`
	Category     *string  `json:"category" example:"show"`
	EventDate    *string  `json:"event_date" example:"2026-09-16T18:00:00Z"`
	TotalTickets *int     `json:"total_tickets" example:"600"`
	Price        *float64 `json:"price" example:"180.00"`
	ImageURL     *string  `json:"image_url" example:"https://exemplo.com/imagem.jpg"`
	IsActive     *bool    `json:"is_active" example:"true"`
}

type ListParams struct {
	Page     int
	PerPage  int
	Category string
	City     string
	Search   string
	Past     bool
}
