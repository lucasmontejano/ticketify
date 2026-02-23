package order

import "context"

type Repository interface {
	Create(ctx context.Context, o *Order) error
	FindByID(ctx context.Context, id string) (*Order, error)
	ListByUser(ctx context.Context, userID string) ([]*Order, error)
	UpdateStatus(ctx context.Context, id, status string) error
	UpdatePaymentInfo(ctx context.Context, id, mercadopagoID, paymentMethod string) error
	ListStaleProcessing(ctx context.Context, maxChecks int) ([]*Order, error)
	ListConfirmedWithPayment(ctx context.Context, limit int) ([]*Order, error)
	UpdatePaymentCheckInfo(ctx context.Context, id string) error
}
