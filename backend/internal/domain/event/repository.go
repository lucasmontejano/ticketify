package event

import "context"

type Repository interface {
	Create(ctx context.Context, e *Event) error
	FindByID(ctx context.Context, id string) (*Event, error)
	List(ctx context.Context, params ListParams) ([]*Event, int, error)
	Update(ctx context.Context, e *Event) error
	Delete(ctx context.Context, id string) error
	ListByOrganizer(ctx context.Context, organizerID string) ([]*Event, error)
	DecrementAvailableTickets(ctx context.Context, eventID string, qty int) error
	IncrementAvailableTickets(ctx context.Context, eventID string, qty int) error
}
