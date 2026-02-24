package postgres

import (
	"context"
	"errors"
	"fmt"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/ticketify/ticketify-api/internal/domain/tickettype"
)

type TicketTypeRepository struct {
	pool *pgxpool.Pool
}

func NewTicketTypeRepository(pool *pgxpool.Pool) *TicketTypeRepository {
	return &TicketTypeRepository{pool: pool}
}

func (r *TicketTypeRepository) Create(ctx context.Context, tt *tickettype.TicketType) error {
	query := `
		INSERT INTO ticket_types (event_id, name, description, price, total_quantity, available_quantity, is_active, sort_order)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
		RETURNING id, created_at, updated_at`

	return r.pool.QueryRow(ctx, query,
		tt.EventID, tt.Name, tt.Description, tt.Price,
		tt.TotalQuantity, tt.AvailableQuantity, tt.IsActive, tt.SortOrder,
	).Scan(&tt.ID, &tt.CreatedAt, &tt.UpdatedAt)
}

func (r *TicketTypeRepository) FindByID(ctx context.Context, id string) (*tickettype.TicketType, error) {
	query := `
		SELECT id, event_id, name, description, price, total_quantity, available_quantity,
			is_active, sort_order, created_at, updated_at
		FROM ticket_types WHERE id = $1`

	tt := &tickettype.TicketType{}
	err := r.pool.QueryRow(ctx, query, id).Scan(
		&tt.ID, &tt.EventID, &tt.Name, &tt.Description, &tt.Price,
		&tt.TotalQuantity, &tt.AvailableQuantity, &tt.IsActive, &tt.SortOrder,
		&tt.CreatedAt, &tt.UpdatedAt,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	return tt, nil
}

func (r *TicketTypeRepository) ListByEvent(ctx context.Context, eventID string) ([]*tickettype.TicketType, error) {
	query := `
		SELECT id, event_id, name, description, price, total_quantity, available_quantity,
			is_active, sort_order, created_at, updated_at
		FROM ticket_types WHERE event_id = $1
		ORDER BY sort_order ASC, created_at ASC`

	rows, err := r.pool.Query(ctx, query, eventID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var types []*tickettype.TicketType
	for rows.Next() {
		tt := &tickettype.TicketType{}
		if err := rows.Scan(
			&tt.ID, &tt.EventID, &tt.Name, &tt.Description, &tt.Price,
			&tt.TotalQuantity, &tt.AvailableQuantity, &tt.IsActive, &tt.SortOrder,
			&tt.CreatedAt, &tt.UpdatedAt,
		); err != nil {
			return nil, err
		}
		types = append(types, tt)
	}
	return types, nil
}

func (r *TicketTypeRepository) Update(ctx context.Context, tt *tickettype.TicketType) error {
	query := `
		UPDATE ticket_types SET
			name = $2, description = $3, price = $4, is_active = $5, sort_order = $6, updated_at = NOW()
		WHERE id = $1
		RETURNING updated_at`

	return r.pool.QueryRow(ctx, query,
		tt.ID, tt.Name, tt.Description, tt.Price, tt.IsActive, tt.SortOrder,
	).Scan(&tt.UpdatedAt)
}

func (r *TicketTypeRepository) Delete(ctx context.Context, id string) error {
	_, err := r.pool.Exec(ctx, "UPDATE ticket_types SET is_active = false, updated_at = NOW() WHERE id = $1", id)
	return err
}

func (r *TicketTypeRepository) DecrementAvailable(ctx context.Context, id string, qty int) error {
	result, err := r.pool.Exec(ctx,
		`UPDATE ticket_types SET available_quantity = available_quantity - $2, updated_at = NOW()
		 WHERE id = $1 AND available_quantity >= $2 AND is_active = true`,
		id, qty,
	)
	if err != nil {
		return err
	}
	if result.RowsAffected() == 0 {
		return fmt.Errorf("ingressos insuficientes para este tipo")
	}
	return nil
}

func (r *TicketTypeRepository) IncrementAvailable(ctx context.Context, id string, qty int) error {
	_, err := r.pool.Exec(ctx,
		`UPDATE ticket_types SET available_quantity = available_quantity + $2, updated_at = NOW()
		 WHERE id = $1`,
		id, qty,
	)
	return err
}
