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
		SELECT id, order_id, event_id, user_id, code, is_used, used_at, created_at
		FROM tickets WHERE id = $1`

	t := &ticket.Ticket{}
	err := r.pool.QueryRow(ctx, query, id).Scan(
		&t.ID, &t.OrderID, &t.EventID, &t.UserID, &t.Code, &t.IsUsed, &t.UsedAt, &t.CreatedAt,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	return t, nil
}

func (r *TicketRepository) ListByUser(ctx context.Context, userID string) ([]*ticket.Ticket, error) {
	query := `
		SELECT id, order_id, event_id, user_id, code, is_used, used_at, created_at
		FROM tickets WHERE user_id = $1
		ORDER BY created_at DESC`

	rows, err := r.pool.Query(ctx, query, userID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var tickets []*ticket.Ticket
	for rows.Next() {
		t := &ticket.Ticket{}
		if err := rows.Scan(
			&t.ID, &t.OrderID, &t.EventID, &t.UserID, &t.Code, &t.IsUsed, &t.UsedAt, &t.CreatedAt,
		); err != nil {
			return nil, err
		}
		tickets = append(tickets, t)
	}
	return tickets, nil
}

func (r *TicketRepository) ListByOrder(ctx context.Context, orderID string) ([]*ticket.Ticket, error) {
	query := `
		SELECT id, order_id, event_id, user_id, code, is_used, used_at, created_at
		FROM tickets WHERE order_id = $1
		ORDER BY created_at ASC`

	rows, err := r.pool.Query(ctx, query, orderID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var tickets []*ticket.Ticket
	for rows.Next() {
		t := &ticket.Ticket{}
		if err := rows.Scan(
			&t.ID, &t.OrderID, &t.EventID, &t.UserID, &t.Code, &t.IsUsed, &t.UsedAt, &t.CreatedAt,
		); err != nil {
			return nil, err
		}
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
