package order

import "time"

const (
	StatusPending    = "PENDING"
	StatusProcessing = "PROCESSING"
	StatusConfirmed  = "CONFIRMED"
	StatusRejected   = "REJECTED"
	StatusCancelled  = "CANCELLED"
	StatusRefunded   = "REFUNDED"
	StatusChargeback = "CHARGEBACK"
)

type Order struct {
	ID               string    `json:"id"`
	UserID           string    `json:"user_id"`
	EventID          string    `json:"event_id"`
	TicketTypeID     string    `json:"ticket_type_id"`
	Quantity         int       `json:"quantity"`
	Amount           float64   `json:"amount"`
	Currency         string    `json:"currency"`
	Status           string    `json:"status"`
	MercadoPagoID    *string   `json:"mercadopago_id,omitempty"`
	PaymentMethod    *string   `json:"payment_method,omitempty"`
	BuyerIP          string    `json:"-"`
	BuyerUserAgent   *string   `json:"-"`
	BuyerFingerprint *string   `json:"-"`
	FraudScore       float64   `json:"fraud_score"`
	FraudChecks      *string   `json:"-"`
	IsHighRisk       bool      `json:"is_high_risk"`
	CreatedAt        time.Time `json:"created_at"`
	UpdatedAt        time.Time `json:"updated_at"`
	TicketTypeName   string    `json:"ticket_type_name,omitempty"`
	EventName        string    `json:"event_name,omitempty"`
	EventDate        time.Time `json:"event_date,omitempty"`
	EventVenue       string    `json:"event_venue,omitempty"`
	EventCity        string    `json:"event_city,omitempty"`
	EventState       string    `json:"event_state,omitempty"`
	EventImageURL    string    `json:"event_image_url,omitempty"`
}

type CreateOrderRequest struct {
	EventID      string `json:"event_id" binding:"required" example:"550e8400-e29b-41d4-a716-446655440000"`
	TicketTypeID string `json:"ticket_type_id" binding:"required" example:"660e8400-e29b-41d4-a716-446655440000"`
	Quantity     int    `json:"quantity" binding:"required,min=1,max=4" example:"2"`
}
