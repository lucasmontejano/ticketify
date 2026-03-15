package ticket

import "context"

type ListParams struct {
	Page    int
	PerPage int
}

type Repository interface {
	Create(ctx context.Context, t *Ticket) error
	FindByID(ctx context.Context, id string) (*Ticket, error)
	FindByCode(ctx context.Context, code string) (*Ticket, error)
	ListByUser(ctx context.Context, userID string, params ListParams) ([]*Ticket, int, error)
	ListByOrder(ctx context.Context, orderID string) ([]*Ticket, error)
	CountByOrderID(ctx context.Context, orderID string) (int, error)
	MarkUsed(ctx context.Context, id string) error
	DeleteByOrderID(ctx context.Context, orderID string) (int, error)
}
