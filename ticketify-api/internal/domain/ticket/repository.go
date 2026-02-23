package ticket

import "context"

type Repository interface {
	Create(ctx context.Context, t *Ticket) error
	FindByID(ctx context.Context, id string) (*Ticket, error)
	ListByUser(ctx context.Context, userID string) ([]*Ticket, error)
	ListByOrder(ctx context.Context, orderID string) ([]*Ticket, error)
	MarkUsed(ctx context.Context, id string) error
	DeleteByOrderID(ctx context.Context, orderID string) (int, error)
}
