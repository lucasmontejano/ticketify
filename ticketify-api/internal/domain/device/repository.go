package device

import "context"

type Repository interface {
	Upsert(ctx context.Context, userID, fingerprint string) error
	CountUsersByFingerprint(ctx context.Context, fingerprint string) (int, error)
	HasBlockedUserWithFingerprint(ctx context.Context, fingerprint string) (bool, error)
}
