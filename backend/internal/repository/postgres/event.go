package postgres

import (
	"context"
	"errors"
	"fmt"
	"strings"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/ticketify/ticketify-api/internal/domain/event"
	"github.com/ticketify/ticketify-api/internal/domain/tickettype"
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
		SELECT e.id, e.name, e.description, e.venue, e.city, e.state, e.category, e.event_date,
			COALESCE(agg.total_tickets, e.total_tickets),
			COALESCE(agg.available_tickets, e.available_tickets),
			COALESCE(agg.min_price, e.price),
			e.image_url, e.is_active, e.organizer_id,
			e.created_at, e.updated_at
		FROM events e
		LEFT JOIN LATERAL (
			SELECT SUM(total_quantity)::int AS total_tickets,
				   SUM(available_quantity)::int AS available_tickets,
				   MIN(price) AS min_price
			FROM ticket_types WHERE event_id = e.id AND is_active = true
		) agg ON true
		WHERE e.id = $1`

	ev := &event.Event{}
	err := r.pool.QueryRow(ctx, query, id).Scan(
		&ev.ID, &ev.Name, &ev.Description, &ev.Venue, &ev.City, &ev.State,
		&ev.Category, &ev.EventDate, &ev.TotalTickets, &ev.AvailableTickets,
		&ev.Price, &ev.ImageURL, &ev.IsActive, &ev.OrganizerID,
		&ev.CreatedAt, &ev.UpdatedAt,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}

	// Load ticket types
	ttQuery := `
		SELECT id, event_id, name, description, price, total_quantity, available_quantity,
			is_active, sort_order, created_at, updated_at
		FROM ticket_types WHERE event_id = $1
		ORDER BY sort_order ASC, created_at ASC`

	rows, err := r.pool.Query(ctx, ttQuery, id)
	if err != nil {
		return ev, nil // Return event even if ticket types fail
	}
	defer rows.Close()

	for rows.Next() {
		tt := &tickettype.TicketType{}
		if err := rows.Scan(
			&tt.ID, &tt.EventID, &tt.Name, &tt.Description, &tt.Price,
			&tt.TotalQuantity, &tt.AvailableQuantity, &tt.IsActive, &tt.SortOrder,
			&tt.CreatedAt, &tt.UpdatedAt,
		); err != nil {
			continue
		}
		ev.TicketTypes = append(ev.TicketTypes, tt)
	}

	return ev, nil
}

func (r *EventRepository) List(ctx context.Context, params event.ListParams) ([]*event.Event, int, error) {
	if params.Page < 1 {
		params.Page = 1
	}
	if params.PerPage < 1 || params.PerPage > 50 {
		params.PerPage = 12
	}

	where := []string{"e.is_active = true"}
	if params.Past {
		where = append(where, "e.event_date <= NOW()")
	} else {
		where = append(where, "e.event_date > NOW()")
	}
	args := []interface{}{}
	argIdx := 1

	if params.Category != "" {
		where = append(where, fmt.Sprintf("e.category = $%d::event_category", argIdx))
		args = append(args, params.Category)
		argIdx++
	}
	if params.City != "" {
		where = append(where, fmt.Sprintf("LOWER(e.city) LIKE LOWER($%d)", argIdx))
		args = append(args, "%"+params.City+"%")
		argIdx++
	}
	if params.Search != "" {
		where = append(where, fmt.Sprintf("e.search_vector @@ plainto_tsquery('portuguese', $%d)", argIdx))
		args = append(args, params.Search)
		argIdx++
	}

	whereClause := strings.Join(where, " AND ")

	// Count total
	countQuery := fmt.Sprintf("SELECT COUNT(*) FROM events e WHERE %s", whereClause)
	var total int
	if err := r.pool.QueryRow(ctx, countQuery, args...).Scan(&total); err != nil {
		return nil, 0, err
	}

	// Fetch page with aggregated ticket type data
	offset := (params.Page - 1) * params.PerPage
	listQuery := fmt.Sprintf(`
		SELECT e.id, e.name, e.description, e.venue, e.city, e.state, e.category, e.event_date,
			COALESCE(agg.total_tickets, e.total_tickets),
			COALESCE(agg.available_tickets, e.available_tickets),
			COALESCE(agg.min_price, e.price),
			e.image_url, e.is_active, e.organizer_id,
			e.created_at, e.updated_at
		FROM events e
		LEFT JOIN LATERAL (
			SELECT SUM(total_quantity)::int AS total_tickets,
				   SUM(available_quantity)::int AS available_tickets,
				   MIN(price) AS min_price
			FROM ticket_types WHERE event_id = e.id AND is_active = true
		) agg ON true
		WHERE %s
		ORDER BY e.event_date %s
		LIMIT $%d OFFSET $%d`, whereClause, func() string {
		if params.Past {
			return "DESC"
		}
		return "ASC"
	}(), argIdx, argIdx+1)
	args = append(args, params.PerPage, offset)

	rows, err := r.pool.Query(ctx, listQuery, args...)
	if err != nil {
		return nil, 0, err
	}
	defer rows.Close()

	var events []*event.Event
	for rows.Next() {
		ev := &event.Event{}
		if err := rows.Scan(
			&ev.ID, &ev.Name, &ev.Description, &ev.Venue, &ev.City, &ev.State,
			&ev.Category, &ev.EventDate, &ev.TotalTickets, &ev.AvailableTickets,
			&ev.Price, &ev.ImageURL, &ev.IsActive, &ev.OrganizerID,
			&ev.CreatedAt, &ev.UpdatedAt,
		); err != nil {
			return nil, 0, err
		}
		events = append(events, ev)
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
		SELECT e.id, e.name, e.description, e.venue, e.city, e.state, e.category, e.event_date,
			COALESCE(agg.total_tickets, e.total_tickets),
			COALESCE(agg.available_tickets, e.available_tickets),
			COALESCE(agg.min_price, e.price),
			e.image_url, e.is_active, e.organizer_id,
			e.created_at, e.updated_at
		FROM events e
		LEFT JOIN LATERAL (
			SELECT SUM(total_quantity)::int AS total_tickets,
				   SUM(available_quantity)::int AS available_tickets,
				   MIN(price) AS min_price
			FROM ticket_types WHERE event_id = e.id AND is_active = true
		) agg ON true
		WHERE e.organizer_id = $1
		ORDER BY e.created_at DESC`

	rows, err := r.pool.Query(ctx, query, organizerID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var events []*event.Event
	for rows.Next() {
		ev := &event.Event{}
		if err := rows.Scan(
			&ev.ID, &ev.Name, &ev.Description, &ev.Venue, &ev.City, &ev.State,
			&ev.Category, &ev.EventDate, &ev.TotalTickets, &ev.AvailableTickets,
			&ev.Price, &ev.ImageURL, &ev.IsActive, &ev.OrganizerID,
			&ev.CreatedAt, &ev.UpdatedAt,
		); err != nil {
			return nil, err
		}
		events = append(events, ev)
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

func (r *EventRepository) IncrementAvailableTickets(ctx context.Context, eventID string, qty int) error {
	_, err := r.pool.Exec(ctx,
		`UPDATE events SET available_tickets = available_tickets + $2, updated_at = NOW() WHERE id = $1`,
		eventID, qty,
	)
	return err
}
