package tickettype

import "context"

type Repository interface {
	Create(ctx context.Context, tt *TicketType) error
	FindByID(ctx context.Context, id string) (*TicketType, error)
	ListByEvent(ctx context.Context, eventID string) ([]*TicketType, error)
	Update(ctx context.Context, tt *TicketType) error
	Delete(ctx context.Context, id string) error
	DecrementAvailable(ctx context.Context, id string, qty int) error
	IncrementAvailable(ctx context.Context, id string, qty int) error
}
