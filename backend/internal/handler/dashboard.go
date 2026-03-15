package handler

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/jackc/pgx/v5/pgxpool"
)

type DashboardHandler struct {
	pool *pgxpool.Pool
}

func NewDashboardHandler(pool *pgxpool.Pool) *DashboardHandler {
	return &DashboardHandler{pool: pool}
}

// GetEventStats godoc
// @Summary      Estatísticas de um evento (organizador)
// @Tags         Dashboard
// @Security     BearerAuth
// @Produce      json
// @Param        id path string true "ID do evento"
// @Success      200 {object} handler.eventStatsResponse
// @Router       /dashboard/events/{id}/stats [get]
func (h *DashboardHandler) GetEventStats(c *gin.Context) {
	eventID := c.Param("id")
	organizerID, _ := c.Get("user_id")

	// Verify ownership
	var ownerID string
	err := h.pool.QueryRow(c.Request.Context(),
		"SELECT organizer_id FROM events WHERE id = $1", eventID,
	).Scan(&ownerID)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Evento não encontrado."})
		return
	}
	if ownerID != organizerID.(string) {
		role, _ := c.Get("role")
		if role != "ADMIN" {
			c.JSON(http.StatusForbidden, gin.H{"error": "Acesso negado."})
			return
		}
	}

	var ticketsSold, totalOrders int
	var revenue float64
	h.pool.QueryRow(c.Request.Context(),
		"SELECT COUNT(*) FROM tickets WHERE event_id = $1", eventID,
	).Scan(&ticketsSold)
	h.pool.QueryRow(c.Request.Context(),
		"SELECT COUNT(*) FROM orders WHERE event_id = $1 AND status = 'CONFIRMED'", eventID,
	).Scan(&totalOrders)
	h.pool.QueryRow(c.Request.Context(),
		"SELECT COALESCE(SUM(amount), 0) FROM orders WHERE event_id = $1 AND status = 'CONFIRMED'", eventID,
	).Scan(&revenue)

	c.JSON(http.StatusOK, gin.H{
		"stats": gin.H{
			"tickets_sold": ticketsSold,
			"total_orders": totalOrders,
			"revenue":      revenue,
		},
	})
}

// GetAttendees godoc
// @Summary      Lista de participantes de um evento
// @Tags         Dashboard
// @Security     BearerAuth
// @Produce      json
// @Param        id path string true "ID do evento"
// @Success      200 {object} handler.attendeesResponse
// @Router       /dashboard/events/{id}/attendees [get]
func (h *DashboardHandler) GetAttendees(c *gin.Context) {
	eventID := c.Param("id")
	organizerID, _ := c.Get("user_id")

	var ownerID string
	err := h.pool.QueryRow(c.Request.Context(),
		"SELECT organizer_id FROM events WHERE id = $1", eventID,
	).Scan(&ownerID)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Evento não encontrado."})
		return
	}
	if ownerID != organizerID.(string) {
		role, _ := c.Get("role")
		if role != "ADMIN" {
			c.JSON(http.StatusForbidden, gin.H{"error": "Acesso negado."})
			return
		}
	}

	rows, err := h.pool.Query(c.Request.Context(),
		`SELECT t.id, t.code, t.is_used, t.used_at, u.name, u.email
		 FROM tickets t JOIN users u ON t.user_id = u.id
		 WHERE t.event_id = $1 ORDER BY t.created_at DESC`, eventID,
	)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao buscar participantes."})
		return
	}
	defer rows.Close()

	var attendees []gin.H
	for rows.Next() {
		var id, code, name, email string
		var isUsed bool
		var usedAt interface{}
		if err := rows.Scan(&id, &code, &isUsed, &usedAt, &name, &email); err != nil {
			continue
		}
		attendees = append(attendees, gin.H{
			"ticket_id": id, "code": code, "is_used": isUsed,
			"used_at": usedAt, "name": name, "email": email,
		})
	}

	c.JSON(http.StatusOK, gin.H{"attendees": attendees})
}

// GetRevenue godoc
// @Summary      Receita total do organizador
// @Tags         Dashboard
// @Security     BearerAuth
// @Produce      json
// @Success      200 {object} handler.revenueResponse
// @Router       /dashboard/revenue [get]
func (h *DashboardHandler) GetRevenue(c *gin.Context) {
	organizerID, _ := c.Get("user_id")

	var totalRevenue float64
	var totalTickets, totalEvents int
	h.pool.QueryRow(c.Request.Context(),
		`SELECT COALESCE(SUM(o.amount), 0) FROM orders o
		 JOIN events e ON o.event_id = e.id
		 WHERE e.organizer_id = $1 AND o.status = 'CONFIRMED'`, organizerID,
	).Scan(&totalRevenue)
	h.pool.QueryRow(c.Request.Context(),
		`SELECT COUNT(*) FROM tickets t
		 JOIN events e ON t.event_id = e.id
		 WHERE e.organizer_id = $1`, organizerID,
	).Scan(&totalTickets)
	h.pool.QueryRow(c.Request.Context(),
		"SELECT COUNT(*) FROM events WHERE organizer_id = $1", organizerID,
	).Scan(&totalEvents)

	c.JSON(http.StatusOK, gin.H{
		"revenue": gin.H{
			"total_revenue": totalRevenue,
			"total_tickets": totalTickets,
			"total_events":  totalEvents,
		},
	})
}
