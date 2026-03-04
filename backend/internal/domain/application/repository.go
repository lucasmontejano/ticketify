package application

import "context"

type Repository interface {
	Create(ctx context.Context, app *OrganizerApplication) error
	FindByUserID(ctx context.Context, userID string) (*OrganizerApplication, error)
	FindByID(ctx context.Context, id string) (*OrganizerApplication, error)
	List(ctx context.Context, status string, limit, offset int) ([]*OrganizerApplication, int, error)
	UpdateStatus(ctx context.Context, id, status string, rejectionReason *string, reviewedBy string) error
}
