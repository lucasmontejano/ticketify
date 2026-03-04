package postgres

import (
	"context"
	"errors"
	"fmt"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/ticketify/ticketify-api/internal/domain/application"
)

type ApplicationRepository struct {
	pool *pgxpool.Pool
}

func NewApplicationRepository(pool *pgxpool.Pool) *ApplicationRepository {
	return &ApplicationRepository{pool: pool}
}

func (r *ApplicationRepository) Create(ctx context.Context, app *application.OrganizerApplication) error {
	query := `
		INSERT INTO organizer_applications (user_id, phone, description, social_media_url, website_url, city, state, categories)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
		RETURNING id, status, created_at, updated_at`

	return r.pool.QueryRow(ctx, query,
		app.UserID, app.Phone, app.Description,
		app.SocialMediaURL, app.WebsiteURL,
		app.City, app.State, app.Categories,
	).Scan(&app.ID, &app.Status, &app.CreatedAt, &app.UpdatedAt)
}

func (r *ApplicationRepository) FindByUserID(ctx context.Context, userID string) (*application.OrganizerApplication, error) {
	query := `
		SELECT id, user_id, phone, description, social_media_url, website_url,
		       city, state, categories, status, rejection_reason, reviewed_by, reviewed_at,
		       created_at, updated_at
		FROM organizer_applications WHERE user_id = $1`

	app := &application.OrganizerApplication{}
	err := r.pool.QueryRow(ctx, query, userID).Scan(
		&app.ID, &app.UserID, &app.Phone, &app.Description,
		&app.SocialMediaURL, &app.WebsiteURL,
		&app.City, &app.State, &app.Categories,
		&app.Status, &app.RejectionReason, &app.ReviewedBy, &app.ReviewedAt,
		&app.CreatedAt, &app.UpdatedAt,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	return app, nil
}

func (r *ApplicationRepository) FindByID(ctx context.Context, id string) (*application.OrganizerApplication, error) {
	query := `
		SELECT oa.id, oa.user_id, oa.phone, oa.description, oa.social_media_url, oa.website_url,
		       oa.city, oa.state, oa.categories, oa.status, oa.rejection_reason, oa.reviewed_by, oa.reviewed_at,
		       oa.created_at, oa.updated_at,
		       u.name, u.email
		FROM organizer_applications oa
		JOIN users u ON u.id = oa.user_id
		WHERE oa.id = $1`

	app := &application.OrganizerApplication{}
	err := r.pool.QueryRow(ctx, query, id).Scan(
		&app.ID, &app.UserID, &app.Phone, &app.Description,
		&app.SocialMediaURL, &app.WebsiteURL,
		&app.City, &app.State, &app.Categories,
		&app.Status, &app.RejectionReason, &app.ReviewedBy, &app.ReviewedAt,
		&app.CreatedAt, &app.UpdatedAt,
		&app.UserName, &app.UserEmail,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	return app, nil
}

func (r *ApplicationRepository) List(ctx context.Context, status string, limit, offset int) ([]*application.OrganizerApplication, int, error) {
	countQuery := "SELECT COUNT(*) FROM organizer_applications WHERE 1=1"
	query := `
		SELECT oa.id, oa.user_id, oa.phone, oa.description, oa.social_media_url, oa.website_url,
		       oa.city, oa.state, oa.categories, oa.status, oa.rejection_reason, oa.reviewed_by, oa.reviewed_at,
		       oa.created_at, oa.updated_at,
		       u.name, u.email
		FROM organizer_applications oa
		JOIN users u ON u.id = oa.user_id
		WHERE 1=1`

	args := []interface{}{}
	argIdx := 1

	if status != "" {
		countQuery += fmt.Sprintf(" AND status = $%d::application_status", argIdx)
		query += fmt.Sprintf(" AND oa.status = $%d::application_status", argIdx)
		args = append(args, status)
		argIdx++
	}

	var total int
	if err := r.pool.QueryRow(ctx, countQuery, args...).Scan(&total); err != nil {
		return nil, 0, err
	}

	query += fmt.Sprintf(" ORDER BY oa.created_at DESC LIMIT $%d OFFSET $%d", argIdx, argIdx+1)
	args = append(args, limit, offset)

	rows, err := r.pool.Query(ctx, query, args...)
	if err != nil {
		return nil, 0, err
	}
	defer rows.Close()

	var apps []*application.OrganizerApplication
	for rows.Next() {
		app := &application.OrganizerApplication{}
		if err := rows.Scan(
			&app.ID, &app.UserID, &app.Phone, &app.Description,
			&app.SocialMediaURL, &app.WebsiteURL,
			&app.City, &app.State, &app.Categories,
			&app.Status, &app.RejectionReason, &app.ReviewedBy, &app.ReviewedAt,
			&app.CreatedAt, &app.UpdatedAt,
			&app.UserName, &app.UserEmail,
		); err != nil {
			continue
		}
		apps = append(apps, app)
	}

	return apps, total, nil
}

func (r *ApplicationRepository) UpdateStatus(ctx context.Context, id, status string, rejectionReason *string, reviewedBy string) error {
	query := `
		UPDATE organizer_applications
		SET status = $2::application_status, rejection_reason = $3, reviewed_by = $4, reviewed_at = NOW(), updated_at = NOW()
		WHERE id = $1`

	_, err := r.pool.Exec(ctx, query, id, status, rejectionReason, reviewedBy)
	return err
}
