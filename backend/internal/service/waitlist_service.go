package service

import (
	"context"
	"fmt"
	"log/slog"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/redis/go-redis/v9"
)

type WaitlistService struct {
	rdb          *redis.Client
	pool         *pgxpool.Pool
	emailService *EmailService
}

func NewWaitlistService(rdb *redis.Client, pool *pgxpool.Pool, emailService *EmailService) *WaitlistService {
	return &WaitlistService{rdb: rdb, pool: pool, emailService: emailService}
}

func waitlistKey(eventID string) string {
	return fmt.Sprintf("waitlist:event:%s", eventID)
}

func (s *WaitlistService) Join(ctx context.Context, eventID, userID string) error {
	score := float64(time.Now().UnixMilli())
	return s.rdb.ZAddNX(ctx, waitlistKey(eventID), redis.Z{Score: score, Member: userID}).Err()
}

func (s *WaitlistService) Leave(ctx context.Context, eventID, userID string) error {
	return s.rdb.ZRem(ctx, waitlistKey(eventID), userID).Err()
}

func (s *WaitlistService) GetPosition(ctx context.Context, eventID, userID string) (int64, error) {
	rank, err := s.rdb.ZRank(ctx, waitlistKey(eventID), userID).Result()
	if err == redis.Nil {
		return -1, nil
	}
	if err != nil {
		return -1, err
	}
	return rank + 1, nil // 1-indexed position
}

func (s *WaitlistService) GetCount(ctx context.Context, eventID string) (int64, error) {
	return s.rdb.ZCard(ctx, waitlistKey(eventID)).Result()
}

func (s *WaitlistService) NotifyNext(ctx context.Context, eventID string, count int) {
	key := waitlistKey(eventID)

	// Pop the first N users from the sorted set
	members, err := s.rdb.ZRange(ctx, key, 0, int64(count-1)).Result()
	if err != nil || len(members) == 0 {
		return
	}

	// Remove them from the waitlist
	membersIface := make([]interface{}, len(members))
	for i, m := range members {
		membersIface[i] = m
	}
	s.rdb.ZRem(ctx, key, membersIface...)

	// Insert notification records and send emails
	for _, userID := range members {
		_, err := s.pool.Exec(ctx,
			`INSERT INTO waitlist_notifications (event_id, user_id) VALUES ($1, $2)`,
			eventID, userID,
		)
		if err != nil {
			slog.Error("Waitlist: erro ao criar notificação", "error", err)
			continue
		}

		// Get user email for notification
		var email string
		err = s.pool.QueryRow(ctx, "SELECT email FROM users WHERE id = $1", userID).Scan(&email)
		if err != nil {
			continue
		}

		s.emailService.SendWaitlistNotification(email, eventID)
	}
}
