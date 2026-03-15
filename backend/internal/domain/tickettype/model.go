package tickettype

import "time"

type TicketType struct {
	ID                string    `json:"id"`
	EventID           string    `json:"event_id"`
	Name              string    `json:"name"`
	Description       string    `json:"description"`
	Price             float64   `json:"price"`
	TotalQuantity     int       `json:"total_quantity"`
	AvailableQuantity int       `json:"available_quantity"`
	IsActive          bool      `json:"is_active"`
	SortOrder         int       `json:"sort_order"`
	CreatedAt         time.Time `json:"created_at"`
	UpdatedAt         time.Time `json:"updated_at"`
}

type CreateTicketTypeRequest struct {
	Name          string  `json:"name" binding:"required" example:"Camarote"`
	Description   string  `json:"description" example:"Área VIP com vista privilegiada"`
	Price         float64 `json:"price" binding:"required,min=0" example:"250.00"`
	TotalQuantity int     `json:"total_quantity" binding:"required,min=1" example:"50"`
	SortOrder     int     `json:"sort_order" example:"2"`
}

type UpdateTicketTypeRequest struct {
	Name        *string  `json:"name" example:"Camarote Premium"`
	Description *string  `json:"description" example:"Área VIP atualizada"`
	Price       *float64 `json:"price" example:"300.00"`
	IsActive    *bool    `json:"is_active" example:"true"`
	SortOrder   *int     `json:"sort_order" example:"2"`
}
