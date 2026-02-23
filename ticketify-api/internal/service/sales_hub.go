package service

import (
	"sync"
	"time"
)

// SaleEvent represents a real-time sale notification.
type SaleEvent struct {
	EventID      string  `json:"event_id"`
	OrderID      string  `json:"order_id"`
	Quantity     int     `json:"quantity"`
	Amount       float64 `json:"amount"`
	TicketType   string  `json:"ticket_type"`
	Timestamp    string  `json:"timestamp"`
}

// SalesHub manages SSE subscribers per event.
type SalesHub struct {
	mu          sync.RWMutex
	subscribers map[string]map[chan SaleEvent]struct{} // eventID -> set of channels
}

func NewSalesHub() *SalesHub {
	return &SalesHub{
		subscribers: make(map[string]map[chan SaleEvent]struct{}),
	}
}

// Subscribe adds a subscriber for a specific event. Returns the channel and an unsubscribe function.
func (h *SalesHub) Subscribe(eventID string) (chan SaleEvent, func()) {
	ch := make(chan SaleEvent, 16)

	h.mu.Lock()
	if h.subscribers[eventID] == nil {
		h.subscribers[eventID] = make(map[chan SaleEvent]struct{})
	}
	h.subscribers[eventID][ch] = struct{}{}
	h.mu.Unlock()

	unsubscribe := func() {
		h.mu.Lock()
		delete(h.subscribers[eventID], ch)
		if len(h.subscribers[eventID]) == 0 {
			delete(h.subscribers, eventID)
		}
		h.mu.Unlock()
		close(ch)
	}

	return ch, unsubscribe
}

// Publish sends a sale event to all subscribers of that event.
func (h *SalesHub) Publish(evt SaleEvent) {
	if evt.Timestamp == "" {
		evt.Timestamp = time.Now().UTC().Format(time.RFC3339)
	}

	h.mu.RLock()
	subs := h.subscribers[evt.EventID]
	h.mu.RUnlock()

	for ch := range subs {
		select {
		case ch <- evt:
		default:
			// Drop if subscriber is slow
		}
	}
}
