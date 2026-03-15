package handler

import (
	"fmt"
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/jackc/pgx/v5/pgxpool"
)

type AlertHandler struct {
	pool *pgxpool.Pool
}

func NewAlertHandler(pool *pgxpool.Pool) *AlertHandler {
	return &AlertHandler{pool: pool}
}

// ListAlerts godoc
// @Summary      Listar alertas (admin)
// @Tags         Admin
// @Security     BearerAuth
// @Produce      json
// @Param        severity query string false "Filtro por severidade (INFO, WARNING, CRITICAL)"
// @Param        acknowledged query string false "Filtro por status (true/false)"
// @Success      200 {object} handler.listAlertsResponse
// @Router       /admin/alerts [get]
func (h *AlertHandler) ListAlerts(c *gin.Context) {
	severity := c.Query("severity")
	acknowledged := c.Query("acknowledged")

	query := `SELECT id::text, type, severity, title, message, metadata, acknowledged, acknowledged_by::text, acknowledged_at, created_at
		FROM alerts WHERE 1=1`
	args := []interface{}{}
	argN := 1

	if severity != "" {
		query += ` AND severity = $` + itoa(argN)
		args = append(args, severity)
		argN++
	}
	if acknowledged == "true" {
		query += ` AND acknowledged = true`
	} else if acknowledged == "false" {
		query += ` AND acknowledged = false`
	}

	query += ` ORDER BY created_at DESC LIMIT 100`

	rows, err := h.pool.Query(c.Request.Context(), query, args...)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao buscar alertas."})
		return
	}
	defer rows.Close()

	var alerts []gin.H
	for rows.Next() {
		var id, alertType, sev, title, message string
		var metadata interface{}
		var acked bool
		var ackedBy, ackedAt interface{}
		var createdAt interface{}
		if err := rows.Scan(&id, &alertType, &sev, &title, &message, &metadata, &acked, &ackedBy, &ackedAt, &createdAt); err != nil {
			continue
		}
		alerts = append(alerts, gin.H{
			"id": id, "type": alertType, "severity": sev, "title": title,
			"message": message, "metadata": metadata, "acknowledged": acked,
			"acknowledged_by": ackedBy, "acknowledged_at": ackedAt, "created_at": createdAt,
		})
	}

	c.JSON(http.StatusOK, gin.H{"alerts": alerts})
}

// AcknowledgeAlert godoc
// @Summary      Reconhecer alerta (admin)
// @Tags         Admin
// @Security     BearerAuth
// @Produce      json
// @Param        id path string true "ID do alerta"
// @Success      200 {object} handler.messageResponse
// @Router       /admin/alerts/{id}/acknowledge [post]
func (h *AlertHandler) AcknowledgeAlert(c *gin.Context) {
	alertID := c.Param("id")
	userID, _ := c.Get("user_id")

	result, err := h.pool.Exec(c.Request.Context(),
		`UPDATE alerts SET acknowledged = true, acknowledged_by = $2, acknowledged_at = NOW() WHERE id = $1 AND acknowledged = false`,
		alertID, userID,
	)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao reconhecer alerta."})
		return
	}
	if result.RowsAffected() == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Alerta não encontrado ou já reconhecido."})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Alerta reconhecido."})
}

// GetUnacknowledgedCount godoc
// @Summary      Contagem de alertas pendentes (admin)
// @Tags         Admin
// @Security     BearerAuth
// @Produce      json
// @Success      200 {object} handler.alertCountResponse
// @Router       /admin/alerts/count [get]
func (h *AlertHandler) GetUnacknowledgedCount(c *gin.Context) {
	var count int
	h.pool.QueryRow(c.Request.Context(),
		`SELECT COUNT(*) FROM alerts WHERE acknowledged = false`,
	).Scan(&count)

	c.JSON(http.StatusOK, gin.H{"count": count})
}

func itoa(n int) string {
	return fmt.Sprintf("%d", n)
}
