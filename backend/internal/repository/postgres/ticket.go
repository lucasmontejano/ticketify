package postgres

import (
	"context"
	"errors"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/ticketify/ticketify-api/internal/domain/ticket"
)

type TicketRepository struct {
	pool *pgxpool.Pool
}

func NewTicketRepository(pool *pgxpool.Pool) *TicketRepository {
	return &TicketRepository{pool: pool}
}

func (r *TicketRepository) Create(ctx context.Context, t *ticket.Ticket) error {
	query := `
		INSERT INTO tickets (order_id, event_id, user_id, ticket_type_id, code, original_user_id)
		VALUES ($1, $2, $3, $4, $5, $6)
		RETURNING id, is_used, is_transferred, created_at`

	originalUserID := t.UserID
	if t.OriginalUserID != "" {
		originalUserID = t.OriginalUserID
	}

	return r.pool.QueryRow(ctx, query,
		t.OrderID, t.EventID, t.UserID, t.TicketTypeID, t.Code, originalUserID,
	).Scan(&t.ID, &t.IsUsed, &t.IsTransferred, &t.CreatedAt)
}

func (r *TicketRepository) FindByID(ctx context.Context, id string) (*ticket.Ticket, error) {
	query := `
		SELECT t.id, t.order_id, t.event_id, t.user_id, t.ticket_type_id, t.code,
			t.is_used, t.used_at, t.is_transferred, COALESCE(t.original_user_id, t.user_id),
			t.created_at,
			e.name, e.event_date, e.venue, e.city, e.state,
			COALESCE(tt.name, '')
		FROM tickets t
		JOIN events e ON t.event_id = e.id
		LEFT JOIN ticket_types tt ON t.ticket_type_id = tt.id
		WHERE t.id = $1`

	t := &ticket.Ticket{}
	ev := &ticket.TicketEvent{}
	err := r.pool.QueryRow(ctx, query, id).Scan(
		&t.ID, &t.OrderID, &t.EventID, &t.UserID, &t.TicketTypeID, &t.Code,
		&t.IsUsed, &t.UsedAt, &t.IsTransferred, &t.OriginalUserID,
		&t.CreatedAt,
		&ev.Name, &ev.EventDate, &ev.Venue, &ev.City, &ev.State,
		&t.TicketTypeName,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	t.Event = ev
	return t, nil
}

func (r *TicketRepository) FindByCode(ctx context.Context, code string) (*ticket.Ticket, error) {
	query := `
		SELECT t.id, t.order_id, t.event_id, t.user_id, t.ticket_type_id, t.code,
			t.is_used, t.used_at, t.is_transferred, COALESCE(t.original_user_id, t.user_id),
			t.created_at,
			e.name, e.event_date, e.venue, e.city, e.state,
			COALESCE(tt.name, '')
		FROM tickets t
		JOIN events e ON t.event_id = e.id
		LEFT JOIN ticket_types tt ON t.ticket_type_id = tt.id
		WHERE t.code = $1`

	t := &ticket.Ticket{}
	ev := &ticket.TicketEvent{}
	err := r.pool.QueryRow(ctx, query, code).Scan(
		&t.ID, &t.OrderID, &t.EventID, &t.UserID, &t.TicketTypeID, &t.Code,
		&t.IsUsed, &t.UsedAt, &t.IsTransferred, &t.OriginalUserID,
		&t.CreatedAt,
		&ev.Name, &ev.EventDate, &ev.Venue, &ev.City, &ev.State,
		&t.TicketTypeName,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	t.Event = ev
	return t, nil
}

func (r *TicketRepository) ListByUser(ctx context.Context, userID string, params ticket.ListParams) ([]*ticket.Ticket, int, error) {
	if params.Page < 1 {
		params.Page = 1
	}
	if params.PerPage < 1 || params.PerPage > 50 {
		params.PerPage = 20
	}

	var total int
	err := r.pool.QueryRow(ctx, "SELECT COUNT(*) FROM tickets WHERE user_id = $1", userID).Scan(&total)
	if err != nil {
		return nil, 0, err
	}

	offset := (params.Page - 1) * params.PerPage
	query := `
		SELECT t.id, t.order_id, t.event_id, t.user_id, t.ticket_type_id, t.code,
			t.is_used, t.used_at, t.is_transferred, COALESCE(t.original_user_id, t.user_id),
			t.created_at,
			e.name, e.event_date, e.venue, e.city, e.state,
			COALESCE(tt.name, '')
		FROM tickets t
		JOIN events e ON t.event_id = e.id
		LEFT JOIN ticket_types tt ON t.ticket_type_id = tt.id
		WHERE t.user_id = $1
		ORDER BY t.created_at DESC
		LIMIT $2 OFFSET $3`

	rows, err := r.pool.Query(ctx, query, userID, params.PerPage, offset)
	if err != nil {
		return nil, 0, err
	}
	defer rows.Close()

	var tickets []*ticket.Ticket
	for rows.Next() {
		t := &ticket.Ticket{}
		ev := &ticket.TicketEvent{}
		if err := rows.Scan(
			&t.ID, &t.OrderID, &t.EventID, &t.UserID, &t.TicketTypeID, &t.Code,
			&t.IsUsed, &t.UsedAt, &t.IsTransferred, &t.OriginalUserID,
			&t.CreatedAt,
			&ev.Name, &ev.EventDate, &ev.Venue, &ev.City, &ev.State,
			&t.TicketTypeName,
		); err != nil {
			return nil, 0, err
		}
		t.Event = ev
		tickets = append(tickets, t)
	}
	return tickets, total, nil
}

func (r *TicketRepository) ListByOrder(ctx context.Context, orderID string) ([]*ticket.Ticket, error) {
	query := `
		SELECT t.id, t.order_id, t.event_id, t.user_id, t.ticket_type_id, t.code,
			t.is_used, t.used_at, t.is_transferred, COALESCE(t.original_user_id, t.user_id),
			t.created_at,
			e.name, e.event_date, e.venue, e.city, e.state,
			COALESCE(tt.name, '')
		FROM tickets t
		JOIN events e ON t.event_id = e.id
		LEFT JOIN ticket_types tt ON t.ticket_type_id = tt.id
		WHERE t.order_id = $1
		ORDER BY t.created_at ASC`

	rows, err := r.pool.Query(ctx, query, orderID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var tickets []*ticket.Ticket
	for rows.Next() {
		t := &ticket.Ticket{}
		ev := &ticket.TicketEvent{}
		if err := rows.Scan(
			&t.ID, &t.OrderID, &t.EventID, &t.UserID, &t.TicketTypeID, &t.Code,
			&t.IsUsed, &t.UsedAt, &t.IsTransferred, &t.OriginalUserID,
			&t.CreatedAt,
			&ev.Name, &ev.EventDate, &ev.Venue, &ev.City, &ev.State,
			&t.TicketTypeName,
		); err != nil {
			return nil, err
		}
		t.Event = ev
		tickets = append(tickets, t)
	}
	return tickets, nil
}

func (r *TicketRepository) CountByOrderID(ctx context.Context, orderID string) (int, error) {
	var count int
	err := r.pool.QueryRow(ctx, "SELECT COUNT(*) FROM tickets WHERE order_id = $1", orderID).Scan(&count)
	return count, err
}

func (r *TicketRepository) DeleteByOrderID(ctx context.Context, orderID string) (int, error) {
	result, err := r.pool.Exec(ctx,
		"DELETE FROM tickets WHERE order_id = $1 AND is_used = false",
		orderID,
	)
	if err != nil {
		return 0, err
	}
	return int(result.RowsAffected()), nil
}

func (r *TicketRepository) MarkUsed(ctx context.Context, id string) error {
	result, err := r.pool.Exec(ctx,
		"UPDATE tickets SET is_used = true, used_at = NOW() WHERE id = $1 AND is_used = false",
		id,
	)
	if err != nil {
		return err
	}
	if result.RowsAffected() == 0 {
		return errors.New("ingresso já utilizado ou não encontrado")
	}
	return nil
}
