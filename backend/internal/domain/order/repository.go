package order

import "context"

type ListParams struct {
	Page    int
	PerPage int
}

type Repository interface {
	Create(ctx context.Context, o *Order) error
	FindByID(ctx context.Context, id string) (*Order, error)
	ListByUser(ctx context.Context, userID string, params ListParams) ([]*Order, int, error)
	UpdateStatus(ctx context.Context, id, status string) error
	UpdateStatusAtomic(ctx context.Context, id, expectedStatus, newStatus string) (bool, error)
	UpdatePaymentInfo(ctx context.Context, id, mercadopagoID, paymentMethod string) error
	ListStaleProcessing(ctx context.Context) ([]*Order, error)
	ListConfirmedWithPayment(ctx context.Context, limit int) ([]*Order, error)
	UpdatePaymentCheckInfo(ctx context.Context, id string) error
	ExpireOldProcessing(ctx context.Context) (int64, error)
}
