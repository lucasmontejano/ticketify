package postgres

import (
	"context"
	"errors"
	"fmt"
	"strings"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/ticketify/ticketify-api/internal/domain/event"
)

type EventRepository struct {
	pool *pgxpool.Pool
}

func NewEventRepository(pool *pgxpool.Pool) *EventRepository {
	return &EventRepository{pool: pool}
}

func (r *EventRepository) Create(ctx context.Context, e *event.Event) error {
	query := `
		INSERT INTO events (name, description, venue, city, state, category, event_date,
			total_tickets, available_tickets, price, image_url, organizer_id)
		VALUES ($1, $2, $3, $4, $5, $6::event_category, $7, $8, $9, $10, $11, $12)
		RETURNING id, is_active, created_at, updated_at`

	return r.pool.QueryRow(ctx, query,
		e.Name, e.Description, e.Venue, e.City, e.State, e.Category,
		e.EventDate, e.TotalTickets, e.AvailableTickets, e.Price, e.ImageURL, e.OrganizerID,
	).Scan(&e.ID, &e.IsActive, &e.CreatedAt, &e.UpdatedAt)
}

func (r *EventRepository) FindByID(ctx context.Context, id string) (*event.Event, error) {
	query := `
		SELECT id, name, description, venue, city, state, category, event_date,
			total_tickets, available_tickets, price, image_url, is_active, organizer_id,
			created_at, updated_at
		FROM events WHERE id = $1`

	e := &event.Event{}
	err := r.pool.QueryRow(ctx, query, id).Scan(
		&e.ID, &e.Name, &e.Description, &e.Venue, &e.City, &e.State,
		&e.Category, &e.EventDate, &e.TotalTickets, &e.AvailableTickets,
		&e.Price, &e.ImageURL, &e.IsActive, &e.OrganizerID,
		&e.CreatedAt, &e.UpdatedAt,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	return e, nil
}

func (r *EventRepository) List(ctx context.Context, params event.ListParams) ([]*event.Event, int, error) {
	if params.Page < 1 {
		params.Page = 1
	}
	if params.PerPage < 1 || params.PerPage > 50 {
		params.PerPage = 12
	}

	where := []string{"is_active = true", "event_date > NOW()"}
	args := []interface{}{}
	argIdx := 1

	if params.Category != "" {
		where = append(where, fmt.Sprintf("category = $%d::event_category", argIdx))
		args = append(args, params.Category)
		argIdx++
	}
	if params.City != "" {
		where = append(where, fmt.Sprintf("LOWER(city) LIKE LOWER($%d)", argIdx))
		args = append(args, "%"+params.City+"%")
		argIdx++
	}
	if params.Search != "" {
		where = append(where, fmt.Sprintf("(LOWER(name) LIKE LOWER($%d) OR LOWER(description) LIKE LOWER($%d))", argIdx, argIdx))
		args = append(args, "%"+params.Search+"%")
		argIdx++
	}

	whereClause := strings.Join(where, " AND ")

	// Count total
	countQuery := fmt.Sprintf("SELECT COUNT(*) FROM events WHERE %s", whereClause)
	var total int
	if err := r.pool.QueryRow(ctx, countQuery, args...).Scan(&total); err != nil {
		return nil, 0, err
	}

	// Fetch page
	offset := (params.Page - 1) * params.PerPage
	listQuery := fmt.Sprintf(`
		SELECT id, name, description, venue, city, state, category, event_date,
			total_tickets, available_tickets, price, image_url, is_active, organizer_id,
			created_at, updated_at
		FROM events WHERE %s
		ORDER BY event_date ASC
		LIMIT $%d OFFSET $%d`, whereClause, argIdx, argIdx+1)
	args = append(args, params.PerPage, offset)

	rows, err := r.pool.Query(ctx, listQuery, args...)
	if err != nil {
		return nil, 0, err
	}
	defer rows.Close()

	var events []*event.Event
	for rows.Next() {
		e := &event.Event{}
		if err := rows.Scan(
			&e.ID, &e.Name, &e.Description, &e.Venue, &e.City, &e.State,
			&e.Category, &e.EventDate, &e.TotalTickets, &e.AvailableTickets,
			&e.Price, &e.ImageURL, &e.IsActive, &e.OrganizerID,
			&e.CreatedAt, &e.UpdatedAt,
		); err != nil {
			return nil, 0, err
		}
		events = append(events, e)
	}

	return events, total, nil
}

func (r *EventRepository) Update(ctx context.Context, e *event.Event) error {
	query := `
		UPDATE events SET
			name = $2, description = $3, venue = $4, city = $5, state = $6,
			category = $7::event_category, event_date = $8, total_tickets = $9,
			price = $10, image_url = $11, is_active = $12, updated_at = NOW()
		WHERE id = $1
		RETURNING updated_at`

	return r.pool.QueryRow(ctx, query,
		e.ID, e.Name, e.Description, e.Venue, e.City, e.State,
		e.Category, e.EventDate, e.TotalTickets, e.Price, e.ImageURL, e.IsActive,
	).Scan(&e.UpdatedAt)
}

func (r *EventRepository) Delete(ctx context.Context, id string) error {
	_, err := r.pool.Exec(ctx, "UPDATE events SET is_active = false, updated_at = NOW() WHERE id = $1", id)
	return err
}

func (r *EventRepository) ListByOrganizer(ctx context.Context, organizerID string) ([]*event.Event, error) {
	query := `
		SELECT id, name, description, venue, city, state, category, event_date,
			total_tickets, available_tickets, price, image_url, is_active, organizer_id,
			created_at, updated_at
		FROM events WHERE organizer_id = $1
		ORDER BY created_at DESC`

	rows, err := r.pool.Query(ctx, query, organizerID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var events []*event.Event
	for rows.Next() {
		e := &event.Event{}
		if err := rows.Scan(
			&e.ID, &e.Name, &e.Description, &e.Venue, &e.City, &e.State,
			&e.Category, &e.EventDate, &e.TotalTickets, &e.AvailableTickets,
			&e.Price, &e.ImageURL, &e.IsActive, &e.OrganizerID,
			&e.CreatedAt, &e.UpdatedAt,
		); err != nil {
			return nil, err
		}
		events = append(events, e)
	}

	return events, nil
}

func (r *EventRepository) DecrementAvailableTickets(ctx context.Context, eventID string, qty int) error {
	result, err := r.pool.Exec(ctx,
		`UPDATE events SET available_tickets = available_tickets - $2, updated_at = NOW()
		 WHERE id = $1 AND available_tickets >= $2`,
		eventID, qty,
	)
	if err != nil {
		return err
	}
	if result.RowsAffected() == 0 {
		return fmt.Errorf("ingressos insuficientes")
	}
	return nil
}
