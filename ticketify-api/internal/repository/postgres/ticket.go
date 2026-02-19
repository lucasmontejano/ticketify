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
		INSERT INTO tickets (order_id, event_id, user_id, code)
		VALUES ($1, $2, $3, $4)
		RETURNING id, is_used, created_at`

	return r.pool.QueryRow(ctx, query,
		t.OrderID, t.EventID, t.UserID, t.Code,
	).Scan(&t.ID, &t.IsUsed, &t.CreatedAt)
}

func (r *TicketRepository) FindByID(ctx context.Context, id string) (*ticket.Ticket, error) {
	query := `
		SELECT t.id, t.order_id, t.event_id, t.user_id, t.code, t.is_used, t.used_at, t.created_at,
		       e.name, e.event_date, e.venue
		FROM tickets t
		JOIN events e ON t.event_id = e.id
		WHERE t.id = $1`

	t := &ticket.Ticket{}
	ev := &ticket.TicketEvent{}
	err := r.pool.QueryRow(ctx, query, id).Scan(
		&t.ID, &t.OrderID, &t.EventID, &t.UserID, &t.Code, &t.IsUsed, &t.UsedAt, &t.CreatedAt,
		&ev.Name, &ev.EventDate, &ev.Venue,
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

func (r *TicketRepository) ListByUser(ctx context.Context, userID string) ([]*ticket.Ticket, error) {
	query := `
		SELECT t.id, t.order_id, t.event_id, t.user_id, t.code, t.is_used, t.used_at, t.created_at,
		       e.name, e.event_date, e.venue
		FROM tickets t
		JOIN events e ON t.event_id = e.id
		WHERE t.user_id = $1
		ORDER BY t.created_at DESC`

	rows, err := r.pool.Query(ctx, query, userID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var tickets []*ticket.Ticket
	for rows.Next() {
		t := &ticket.Ticket{}
		ev := &ticket.TicketEvent{}
		if err := rows.Scan(
			&t.ID, &t.OrderID, &t.EventID, &t.UserID, &t.Code, &t.IsUsed, &t.UsedAt, &t.CreatedAt,
			&ev.Name, &ev.EventDate, &ev.Venue,
		); err != nil {
			return nil, err
		}
		t.Event = ev
		tickets = append(tickets, t)
	}
	return tickets, nil
}

func (r *TicketRepository) ListByOrder(ctx context.Context, orderID string) ([]*ticket.Ticket, error) {
	query := `
		SELECT t.id, t.order_id, t.event_id, t.user_id, t.code, t.is_used, t.used_at, t.created_at,
		       e.name, e.event_date, e.venue
		FROM tickets t
		JOIN events e ON t.event_id = e.id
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
			&t.ID, &t.OrderID, &t.EventID, &t.UserID, &t.Code, &t.IsUsed, &t.UsedAt, &t.CreatedAt,
			&ev.Name, &ev.EventDate, &ev.Venue,
		); err != nil {
			return nil, err
		}
		t.Event = ev
		tickets = append(tickets, t)
	}
	return tickets, nil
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
