package postgres

import (
	"context"

	"github.com/jackc/pgx/v5/pgxpool"
)

type DeviceRepository struct {
	pool *pgxpool.Pool
}

func NewDeviceRepository(pool *pgxpool.Pool) *DeviceRepository {
	return &DeviceRepository{pool: pool}
}

func (r *DeviceRepository) Upsert(ctx context.Context, userID, fingerprint string) error {
	query := `
		INSERT INTO device_fingerprints (user_id, fingerprint)
		VALUES ($1, $2)
		ON CONFLICT (user_id, fingerprint)
		DO UPDATE SET last_seen = NOW(), times_seen = device_fingerprints.times_seen + 1`

	_, err := r.pool.Exec(ctx, query, userID, fingerprint)
	return err
}

func (r *DeviceRepository) CountUsersByFingerprint(ctx context.Context, fingerprint string) (int, error) {
	var count int
	err := r.pool.QueryRow(ctx,
		"SELECT COUNT(DISTINCT user_id) FROM device_fingerprints WHERE fingerprint = $1",
		fingerprint,
	).Scan(&count)
	return count, err
}

func (r *DeviceRepository) HasBlockedUserWithFingerprint(ctx context.Context, fingerprint string) (bool, error) {
	var exists bool
	err := r.pool.QueryRow(ctx,
		`SELECT EXISTS(
			SELECT 1 FROM device_fingerprints df
			JOIN users u ON df.user_id = u.id
			WHERE df.fingerprint = $1 AND u.is_blocked = true
		)`,
		fingerprint,
	).Scan(&exists)
	return exists, err
}
