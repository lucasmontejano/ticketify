package redis

import (
	"context"
	"fmt"
	"time"

	"github.com/redis/go-redis/v9"
)

type RateLimiter struct {
	client *redis.Client
}

func NewRateLimiter(client *redis.Client) *RateLimiter {
	return &RateLimiter{client: client}
}

// Allow checks if the key has exceeded the limit within the given window.
// Uses a sliding window counter with Redis INCR + EXPIRE.
// Returns (allowed bool, remaining int, retryAfter time.Duration).
func (r *RateLimiter) Allow(ctx context.Context, key string, limit int, window time.Duration) (bool, int, time.Duration) {
	now := time.Now()
	windowKey := fmt.Sprintf("rl:%s:%d", key, now.UnixNano()/int64(window))

	pipe := r.client.Pipeline()
	incrCmd := pipe.Incr(ctx, windowKey)
	pipe.Expire(ctx, windowKey, window)
	_, err := pipe.Exec(ctx)
	if err != nil {
		// On Redis error, allow the request (fail-open)
		return true, limit, 0
	}

	count := int(incrCmd.Val())
	remaining := limit - count
	if remaining < 0 {
		remaining = 0
	}

	if count > limit {
		ttl := r.client.TTL(ctx, windowKey).Val()
		if ttl < 0 {
			ttl = window
		}
		return false, 0, ttl
	}

	return true, remaining, 0
}
