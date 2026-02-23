package postgres

import (
	"context"
	"errors"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/ticketify/ticketify-api/internal/domain/order"
)

type OrderRepository struct {
	pool *pgxpool.Pool
}

func NewOrderRepository(pool *pgxpool.Pool) *OrderRepository {
	return &OrderRepository{pool: pool}
}

func (r *OrderRepository) Create(ctx context.Context, o *order.Order) error {
	query := `
		INSERT INTO orders (user_id, event_id, ticket_type_id, quantity, amount, currency, status,
			buyer_ip, buyer_user_agent, buyer_fingerprint, fraud_score, is_high_risk)
		VALUES ($1, $2, $3, $4, $5, $6, $7::order_status, $8, $9, $10, $11, $12)
		RETURNING id, created_at, updated_at`

	return r.pool.QueryRow(ctx, query,
		o.UserID, o.EventID, o.TicketTypeID, o.Quantity, o.Amount, o.Currency, o.Status,
		o.BuyerIP, o.BuyerUserAgent, o.BuyerFingerprint, o.FraudScore, o.IsHighRisk,
	).Scan(&o.ID, &o.CreatedAt, &o.UpdatedAt)
}

func (r *OrderRepository) FindByID(ctx context.Context, id string) (*order.Order, error) {
	query := `
		SELECT o.id, o.user_id, o.event_id, o.ticket_type_id, o.quantity, o.amount, o.currency, o.status,
			o.mercadopago_id, o.payment_method, o.buyer_ip, o.buyer_user_agent,
			o.buyer_fingerprint, o.fraud_score, o.is_high_risk, o.created_at, o.updated_at,
			COALESCE(tt.name, '')
		FROM orders o
		LEFT JOIN ticket_types tt ON o.ticket_type_id = tt.id
		WHERE o.id = $1`

	o := &order.Order{}
	err := r.pool.QueryRow(ctx, query, id).Scan(
		&o.ID, &o.UserID, &o.EventID, &o.TicketTypeID, &o.Quantity, &o.Amount, &o.Currency, &o.Status,
		&o.MercadoPagoID, &o.PaymentMethod, &o.BuyerIP, &o.BuyerUserAgent,
		&o.BuyerFingerprint, &o.FraudScore, &o.IsHighRisk, &o.CreatedAt, &o.UpdatedAt,
		&o.TicketTypeName,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	return o, nil
}

func (r *OrderRepository) ListByUser(ctx context.Context, userID string) ([]*order.Order, error) {
	query := `
		SELECT o.id, o.user_id, o.event_id, o.ticket_type_id, o.quantity, o.amount, o.currency, o.status,
			o.mercadopago_id, o.payment_method, o.buyer_ip, o.buyer_user_agent,
			o.buyer_fingerprint, o.fraud_score, o.is_high_risk, o.created_at, o.updated_at,
			COALESCE(tt.name, '')
		FROM orders o
		LEFT JOIN ticket_types tt ON o.ticket_type_id = tt.id
		WHERE o.user_id = $1
		ORDER BY o.created_at DESC`

	rows, err := r.pool.Query(ctx, query, userID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var orders []*order.Order
	for rows.Next() {
		o := &order.Order{}
		if err := rows.Scan(
			&o.ID, &o.UserID, &o.EventID, &o.TicketTypeID, &o.Quantity, &o.Amount, &o.Currency, &o.Status,
			&o.MercadoPagoID, &o.PaymentMethod, &o.BuyerIP, &o.BuyerUserAgent,
			&o.BuyerFingerprint, &o.FraudScore, &o.IsHighRisk, &o.CreatedAt, &o.UpdatedAt,
			&o.TicketTypeName,
		); err != nil {
			return nil, err
		}
		orders = append(orders, o)
	}
	return orders, nil
}

func (r *OrderRepository) UpdateStatus(ctx context.Context, id, status string) error {
	_, err := r.pool.Exec(ctx,
		"UPDATE orders SET status = $2::order_status, updated_at = NOW() WHERE id = $1",
		id, status,
	)
	return err
}

func (r *OrderRepository) UpdatePaymentInfo(ctx context.Context, id, mercadopagoID, paymentMethod string) error {
	_, err := r.pool.Exec(ctx,
		"UPDATE orders SET mercadopago_id = $2, payment_method = $3, updated_at = NOW() WHERE id = $1",
		id, mercadopagoID, paymentMethod,
	)
	return err
}

func (r *OrderRepository) ListStaleProcessing(ctx context.Context, maxChecks int) ([]*order.Order, error) {
	query := `
		SELECT o.id, o.user_id, o.event_id, o.ticket_type_id, o.quantity, o.amount, o.currency, o.status,
			o.mercadopago_id, o.payment_method, o.buyer_ip, o.buyer_user_agent,
			o.buyer_fingerprint, o.fraud_score, o.is_high_risk, o.created_at, o.updated_at,
			COALESCE(tt.name, '')
		FROM orders o
		LEFT JOIN ticket_types tt ON o.ticket_type_id = tt.id
		WHERE o.status = 'PROCESSING'
			AND o.created_at < NOW() - INTERVAL '1 minute'
			AND COALESCE(o.payment_check_count, 0) < $1
		ORDER BY o.created_at ASC
		LIMIT 50`

	rows, err := r.pool.Query(ctx, query, maxChecks)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var orders []*order.Order
	for rows.Next() {
		o := &order.Order{}
		if err := rows.Scan(
			&o.ID, &o.UserID, &o.EventID, &o.TicketTypeID, &o.Quantity, &o.Amount, &o.Currency, &o.Status,
			&o.MercadoPagoID, &o.PaymentMethod, &o.BuyerIP, &o.BuyerUserAgent,
			&o.BuyerFingerprint, &o.FraudScore, &o.IsHighRisk, &o.CreatedAt, &o.UpdatedAt,
			&o.TicketTypeName,
		); err != nil {
			return nil, err
		}
		orders = append(orders, o)
	}
	return orders, nil
}

func (r *OrderRepository) UpdatePaymentCheckInfo(ctx context.Context, id string) error {
	_, err := r.pool.Exec(ctx,
		`UPDATE orders SET payment_checked_at = NOW(), payment_check_count = COALESCE(payment_check_count, 0) + 1, updated_at = NOW() WHERE id = $1`,
		id,
	)
	return err
}
