package postgres

import (
	"context"
	"errors"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/ticketify/ticketify-api/internal/domain/transfer"
)

type TransferRepository struct {
	pool *pgxpool.Pool
}

func NewTransferRepository(pool *pgxpool.Pool) *TransferRepository {
	return &TransferRepository{pool: pool}
}

func (r *TransferRepository) Create(ctx context.Context, t *transfer.Transfer) error {
	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)

	// Insert transfer record
	err = tx.QueryRow(ctx,
		`INSERT INTO ticket_transfers (ticket_id, from_user_id, to_user_id)
		 VALUES ($1, $2, $3)
		 RETURNING id, transferred_at`,
		t.TicketID, t.FromUserID, t.ToUserID,
	).Scan(&t.ID, &t.TransferredAt)
	if err != nil {
		return err
	}

	// Update ticket ownership
	_, err = tx.Exec(ctx,
		`UPDATE tickets SET user_id = $2, is_transferred = true WHERE id = $1`,
		t.TicketID, t.ToUserID,
	)
	if err != nil {
		return err
	}

	return tx.Commit(ctx)
}

func (r *TransferRepository) FindByTicketID(ctx context.Context, ticketID string) (*transfer.Transfer, error) {
	query := `
		SELECT id, ticket_id, from_user_id, to_user_id, transferred_at
		FROM ticket_transfers WHERE ticket_id = $1`

	t := &transfer.Transfer{}
	err := r.pool.QueryRow(ctx, query, ticketID).Scan(
		&t.ID, &t.TicketID, &t.FromUserID, &t.ToUserID, &t.TransferredAt,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	return t, nil
}
