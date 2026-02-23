package handler

import (
	"encoding/json"
	"fmt"
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/ticketify/ticketify-api/internal/service"
)

type SSEHandler struct {
	hub *service.SalesHub
}

func NewSSEHandler(hub *service.SalesHub) *SSEHandler {
	return &SSEHandler{hub: hub}
}

// LiveSales godoc
// @Summary      Stream de vendas em tempo real (SSE)
// @Tags         Dashboard
// @Security     BearerAuth
// @Produce      text/event-stream
// @Param        id path string true "ID do evento"
// @Router       /dashboard/events/{id}/live [get]
func (h *SSEHandler) LiveSales(c *gin.Context) {
	eventID := c.Param("id")

	c.Writer.Header().Set("Content-Type", "text/event-stream")
	c.Writer.Header().Set("Cache-Control", "no-cache")
	c.Writer.Header().Set("Connection", "keep-alive")
	c.Writer.Header().Set("X-Accel-Buffering", "no")
	c.Writer.WriteHeader(http.StatusOK)

	ch, unsubscribe := h.hub.Subscribe(eventID)
	defer unsubscribe()

	// Send initial ping
	fmt.Fprintf(c.Writer, "event: ping\ndata: {}\n\n")
	c.Writer.(http.Flusher).Flush()

	ctx := c.Request.Context()
	for {
		select {
		case <-ctx.Done():
			return
		case evt, ok := <-ch:
			if !ok {
				return
			}
			data, _ := json.Marshal(evt)
			fmt.Fprintf(c.Writer, "event: sale\ndata: %s\n\n", data)
			if f, ok := c.Writer.(http.Flusher); ok {
				f.Flush()
			}
		}
	}
}

