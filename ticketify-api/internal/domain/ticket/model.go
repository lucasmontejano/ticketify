package ticket

import "time"

type TicketEvent struct {
	Name      string    `json:"name"`
	EventDate time.Time `json:"event_date"`
	Venue     string    `json:"venue"`
	City      string    `json:"city,omitempty"`
	State     string    `json:"state,omitempty"`
}

type Ticket struct {
	ID             string       `json:"id"`
	OrderID        string       `json:"order_id"`
	EventID        string       `json:"event_id"`
	UserID         string       `json:"user_id"`
	TicketTypeID   string       `json:"ticket_type_id"`
	Code           string       `json:"code"`
	IsUsed         bool         `json:"is_used"`
	UsedAt         *time.Time   `json:"used_at,omitempty"`
	IsTransferred  bool         `json:"is_transferred"`
	OriginalUserID string       `json:"original_user_id,omitempty"`
	CreatedAt      time.Time    `json:"created_at"`
	Event          *TicketEvent `json:"event,omitempty"`
	TicketTypeName string       `json:"ticket_type_name,omitempty"`
}
