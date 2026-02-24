package fraud

import (
	"context"
	"fmt"
	"time"

	"github.com/redis/go-redis/v9"
)

type VelocityChecker struct {
	rdb *redis.Client
}

func NewVelocityChecker(rdb *redis.Client) *VelocityChecker {
	return &VelocityChecker{rdb: rdb}
}

// RecordEvent adds a timestamped entry to a Redis sorted set for velocity tracking.
func (v *VelocityChecker) RecordEvent(ctx context.Context, key string, window time.Duration) {
	if v.rdb == nil {
		return
	}
	now := float64(time.Now().UnixNano())
	pipe := v.rdb.Pipeline()
	pipe.ZAdd(ctx, key, redis.Z{Score: now, Member: fmt.Sprintf("%d", time.Now().UnixNano())})
	pipe.ZRemRangeByScore(ctx, key, "-inf", fmt.Sprintf("%f", float64(time.Now().Add(-window).UnixNano())))
	pipe.Expire(ctx, key, window+time.Minute)
	pipe.Exec(ctx)
}

// CountEvents returns the number of events in the window for the given key.
func (v *VelocityChecker) CountEvents(ctx context.Context, key string, window time.Duration) int {
	if v.rdb == nil {
		return 0
	}
	min := fmt.Sprintf("%f", float64(time.Now().Add(-window).UnixNano()))
	max := "+inf"
	count, err := v.rdb.ZCount(ctx, key, min, max).Result()
	if err != nil {
		return 0
	}
	return int(count)
}

// CheckOrderVelocity checks orders per hour per user.
func (v *VelocityChecker) CheckOrderVelocity(ctx context.Context, userID string) int {
	return v.CountEvents(ctx, fmt.Sprintf("vel:orders:user:%s", userID), 1*time.Hour)
}

// CheckOrderVelocityByFingerprint checks orders per hour per fingerprint.
func (v *VelocityChecker) CheckOrderVelocityByFingerprint(ctx context.Context, fingerprint string) int {
	return v.CountEvents(ctx, fmt.Sprintf("vel:orders:fp:%s", fingerprint), 1*time.Hour)
}

// CheckRegistrationVelocity checks registrations per fingerprint.
func (v *VelocityChecker) CheckRegistrationVelocity(ctx context.Context, fingerprint string) int {
	return v.CountEvents(ctx, fmt.Sprintf("vel:reg:fp:%s", fingerprint), 1*time.Hour)
}

// RecordOrder records an order event for velocity tracking.
func (v *VelocityChecker) RecordOrder(ctx context.Context, userID, fingerprint string) {
	v.RecordEvent(ctx, fmt.Sprintf("vel:orders:user:%s", userID), 1*time.Hour)
	if fingerprint != "" {
		v.RecordEvent(ctx, fmt.Sprintf("vel:orders:fp:%s", fingerprint), 1*time.Hour)
	}
}

// RecordRegistration records a registration event for velocity tracking.
func (v *VelocityChecker) RecordRegistration(ctx context.Context, fingerprint string) {
	if fingerprint != "" {
		v.RecordEvent(ctx, fmt.Sprintf("vel:reg:fp:%s", fingerprint), 1*time.Hour)
	}
}
