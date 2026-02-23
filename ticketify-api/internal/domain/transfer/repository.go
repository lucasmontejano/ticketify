package transfer

import "context"

type Repository interface {
	Create(ctx context.Context, t *Transfer) error
	FindByTicketID(ctx context.Context, ticketID string) (*Transfer, error)
}
