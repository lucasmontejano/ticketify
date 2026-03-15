package handler

import (
	"fmt"
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"
	"github.com/jackc/pgx/v5/pgxpool"
)

type blockUserRequest struct {
	Reason string `json:"reason" example:"Fraude detectada"`
}

type AdminHandler struct {
	pool *pgxpool.Pool
}

func NewAdminHandler(pool *pgxpool.Pool) *AdminHandler {
	return &AdminHandler{pool: pool}
}

func parsePagination(c *gin.Context) (page, perPage, offset int) {
	page, _ = strconv.Atoi(c.DefaultQuery("page", "1"))
	perPage, _ = strconv.Atoi(c.DefaultQuery("per_page", "20"))
	if page < 1 {
		page = 1
	}
	if perPage < 1 || perPage > 100 {
		perPage = 20
	}
	offset = (page - 1) * perPage
	return
}

// ListUsers godoc
// @Summary      Listar usuários (admin)
// @Tags         Admin
// @Security     BearerAuth
// @Produce      json
// @Param        page query int false "Página" default(1)
// @Param        per_page query int false "Itens por página" default(20)
// @Success      200 {object} handler.listUsersResponse
// @Router       /admin/users [get]
func (h *AdminHandler) ListUsers(c *gin.Context) {
	page, perPage, offset := parsePagination(c)

	var total int
	h.pool.QueryRow(c.Request.Context(), "SELECT COUNT(*) FROM users").Scan(&total)

	query := `
		SELECT id::text, name, email, role::text, trust_score, is_blocked, fraud_flags, created_at
		FROM users ORDER BY created_at DESC LIMIT $1 OFFSET $2`

	rows, err := h.pool.Query(c.Request.Context(), query, perPage, offset)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao buscar usuários."})
		return
	}
	defer rows.Close()

	var users []gin.H
	for rows.Next() {
		var id, name, email, role string
		var trustScore float64
		var isBlocked bool
		var fraudFlags int
		var createdAt interface{}
		if err := rows.Scan(&id, &name, &email, &role, &trustScore, &isBlocked, &fraudFlags, &createdAt); err != nil {
			continue
		}
		users = append(users, gin.H{
			"id": id, "name": name, "email": email, "role": role,
			"trust_score": trustScore, "is_blocked": isBlocked,
			"fraud_flags": fraudFlags, "created_at": createdAt,
		})
	}

	c.JSON(http.StatusOK, gin.H{"users": users, "total": total, "page": page, "per_page": perPage})
}

// GetUser godoc
// @Summary      Detalhes de um usuário (admin)
// @Tags         Admin
// @Security     BearerAuth
// @Produce      json
// @Param        id path string true "ID do usuário"
// @Success      200 {object} handler.getUserResponse
// @Router       /admin/users/{id} [get]
func (h *AdminHandler) GetUser(c *gin.Context) {
	id := c.Param("id")

	var name, email, role string
	var trustScore float64
	var isBlocked bool
	var fraudFlags int
	var createdAt, updatedAt interface{}

	err := h.pool.QueryRow(c.Request.Context(),
		`SELECT name, email, role::text, trust_score, is_blocked, fraud_flags, created_at, updated_at
		 FROM users WHERE id = $1`, id,
	).Scan(&name, &email, &role, &trustScore, &isBlocked, &fraudFlags, &createdAt, &updatedAt)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Usuário não encontrado."})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"user": gin.H{
			"id": id, "name": name, "email": email, "role": role,
			"trust_score": trustScore, "is_blocked": isBlocked,
			"fraud_flags": fraudFlags, "created_at": createdAt, "updated_at": updatedAt,
		},
	})
}

// BlockUser godoc
// @Summary      Bloquear usuário (admin)
// @Tags         Admin
// @Security     BearerAuth
// @Accept       json
// @Produce      json
// @Param        id path string true "ID do usuário"
// @Param        body body handler.blockUserRequest true "Motivo"
// @Success      200 {object} handler.messageResponse
// @Router       /admin/users/{id}/block [post]
func (h *AdminHandler) BlockUser(c *gin.Context) {
	id := c.Param("id")
	var req struct {
		Reason string `json:"reason"`
	}
	c.ShouldBindJSON(&req)

	_, err := h.pool.Exec(c.Request.Context(),
		"UPDATE users SET is_blocked = true, block_reason = $2, updated_at = NOW() WHERE id = $1",
		id, req.Reason,
	)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao bloquear usuário."})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Usuário bloqueado."})
}

// UnblockUser godoc
// @Summary      Desbloquear usuário (admin)
// @Tags         Admin
// @Security     BearerAuth
// @Produce      json
// @Param        id path string true "ID do usuário"
// @Success      200 {object} handler.messageResponse
// @Router       /admin/users/{id}/unblock [post]
func (h *AdminHandler) UnblockUser(c *gin.Context) {
	id := c.Param("id")

	_, err := h.pool.Exec(c.Request.Context(),
		"UPDATE users SET is_blocked = false, block_reason = NULL, updated_at = NOW() WHERE id = $1", id,
	)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao desbloquear usuário."})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Usuário desbloqueado."})
}

// GetFraudLogs godoc
// @Summary      Logs de fraude (admin)
// @Tags         Admin
// @Security     BearerAuth
// @Produce      json
// @Param        page query int false "Página" default(1)
// @Param        per_page query int false "Itens por página" default(20)
// @Param        risk_level query string false "Filtrar por nível de risco (LOW, MEDIUM, HIGH, CRITICAL)"
// @Success      200 {object} handler.fraudLogsResponse
// @Router       /admin/fraud-logs [get]
func (h *AdminHandler) GetFraudLogs(c *gin.Context) {
	page, perPage, offset := parsePagination(c)
	riskLevel := c.Query("risk_level")

	countQuery := "SELECT COUNT(*) FROM fraud_logs WHERE 1=1"
	query := `
		SELECT fl.id::text, fl.order_id, fl.user_id::text, fl.risk_level::text, fl.score, fl.reason, fl.blocked, fl.created_at,
		       u.name, u.email,
		       o.status::text, o.amount
		FROM fraud_logs fl
		LEFT JOIN users u ON u.id = fl.user_id
		LEFT JOIN orders o ON o.id::text = fl.order_id
		WHERE 1=1`
	args := []interface{}{}
	argIdx := 1

	if riskLevel != "" {
		countQuery += fmt.Sprintf(" AND risk_level::text = $%d", argIdx)
		query += fmt.Sprintf(" AND fl.risk_level::text = $%d", argIdx)
		args = append(args, riskLevel)
		argIdx++
	}

	var total int
	h.pool.QueryRow(c.Request.Context(), countQuery, args...).Scan(&total)

	query += fmt.Sprintf(" ORDER BY fl.created_at DESC LIMIT $%d OFFSET $%d", argIdx, argIdx+1)
	args = append(args, perPage, offset)

	rows, err := h.pool.Query(c.Request.Context(), query, args...)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao buscar logs de fraude."})
		return
	}
	defer rows.Close()

	var logs []gin.H
	for rows.Next() {
		var id string
		var orderID, userID *string
		var riskLevel, reason string
		var score float64
		var blocked bool
		var createdAt interface{}
		var userName, userEmail *string
		var orderStatus *string
		var orderAmount *float64
		if err := rows.Scan(&id, &orderID, &userID, &riskLevel, &score, &reason, &blocked, &createdAt,
			&userName, &userEmail, &orderStatus, &orderAmount); err != nil {
			continue
		}
		logs = append(logs, gin.H{
			"id": id, "order_id": orderID, "user_id": userID,
			"risk_level": riskLevel, "score": score, "reason": reason,
			"blocked": blocked, "created_at": createdAt,
			"user_name": userName, "user_email": userEmail,
			"order_status": orderStatus, "order_amount": orderAmount,
		})
	}

	c.JSON(http.StatusOK, gin.H{"fraud_logs": logs, "total": total, "page": page, "per_page": perPage})
}

// GetStats godoc
// @Summary      Estatísticas da plataforma (admin)
// @Tags         Admin
// @Security     BearerAuth
// @Produce      json
// @Success      200 {object} handler.platformStatsResponse
// @Router       /admin/stats [get]
func (h *AdminHandler) GetStats(c *gin.Context) {
	var totalUsers, totalEvents, totalOrders, totalTickets int
	var totalRevenue float64

	h.pool.QueryRow(c.Request.Context(), "SELECT COUNT(*) FROM users").Scan(&totalUsers)
	h.pool.QueryRow(c.Request.Context(), "SELECT COUNT(*) FROM events WHERE is_active = true").Scan(&totalEvents)
	h.pool.QueryRow(c.Request.Context(), "SELECT COUNT(*) FROM orders").Scan(&totalOrders)
	h.pool.QueryRow(c.Request.Context(), "SELECT COUNT(*) FROM tickets").Scan(&totalTickets)
	h.pool.QueryRow(c.Request.Context(), "SELECT COALESCE(SUM(amount), 0) FROM orders WHERE status = 'CONFIRMED'").Scan(&totalRevenue)

	c.JSON(http.StatusOK, gin.H{
		"stats": gin.H{
			"total_users":   totalUsers,
			"total_events":  totalEvents,
			"total_orders":  totalOrders,
			"total_tickets": totalTickets,
			"total_revenue": totalRevenue,
		},
	})
}

// ListAuditLogs godoc
// @Summary      Listar logs de auditoria (admin)
// @Tags         Admin
// @Security     BearerAuth
// @Produce      json
// @Param        entity_type query string false "Tipo de entidade"
// @Param        action query string false "Ação"
// @Param        page query int false "Página" default(1)
// @Param        per_page query int false "Itens por página" default(20)
// @Success      200 {object} handler.auditLogsResponse
// @Router       /admin/audit-logs [get]
func (h *AdminHandler) ListAuditLogs(c *gin.Context) {
	page, perPage, offset := parsePagination(c)
	entityType := c.Query("entity_type")
	action := c.Query("action")

	countQuery := "SELECT COUNT(*) FROM audit_logs WHERE 1=1"
	query := `
		SELECT al.id::text, al.admin_user_id::text, u.name AS admin_name, al.action, al.entity_type,
		       al.entity_id, al.details, al.ip_address, al.created_at
		FROM audit_logs al
		LEFT JOIN users u ON u.id = al.admin_user_id
		WHERE 1=1`
	args := []interface{}{}
	argIdx := 1

	if entityType != "" {
		filter := fmt.Sprintf(" AND al.entity_type = $%d", argIdx)
		countFilter := fmt.Sprintf(" AND entity_type = $%d", argIdx)
		query += filter
		countQuery += countFilter
		args = append(args, entityType)
		argIdx++
	}
	if action != "" {
		filter := fmt.Sprintf(" AND al.action = $%d", argIdx)
		countFilter := fmt.Sprintf(" AND action = $%d", argIdx)
		query += filter
		countQuery += countFilter
		args = append(args, action)
		argIdx++
	}

	var total int
	h.pool.QueryRow(c.Request.Context(), countQuery, args...).Scan(&total)

	query += fmt.Sprintf(" ORDER BY al.created_at DESC LIMIT $%d OFFSET $%d", argIdx, argIdx+1)
	args = append(args, perPage, offset)

	rows, err := h.pool.Query(c.Request.Context(), query, args...)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao buscar logs de auditoria."})
		return
	}
	defer rows.Close()

	var logs []gin.H
	for rows.Next() {
		var id, adminUserID, adminName, act, entType string
		var entityID *string
		var details interface{}
		var ipAddress *string
		var createdAt interface{}
		if err := rows.Scan(&id, &adminUserID, &adminName, &act, &entType, &entityID, &details, &ipAddress, &createdAt); err != nil {
			continue
		}
		logs = append(logs, gin.H{
			"id": id, "admin_user_id": adminUserID, "admin_name": adminName,
			"action": act, "entity_type": entType, "entity_id": entityID,
			"details": details, "ip_address": ipAddress, "created_at": createdAt,
		})
	}

	c.JSON(http.StatusOK, gin.H{"audit_logs": logs, "total": total, "page": page, "per_page": perPage})
}

// ListOrders godoc
// @Summary      Listar pedidos (admin)
// @Tags         Admin
// @Security     BearerAuth
// @Produce      json
// @Param        page query int false "Página" default(1)
// @Param        per_page query int false "Itens por página" default(20)
// @Success      200 {object} handler.adminListOrdersResponse
// @Router       /admin/orders [get]
func (h *AdminHandler) ListOrders(c *gin.Context) {
	page, perPage, offset := parsePagination(c)

	var total int
	h.pool.QueryRow(c.Request.Context(), "SELECT COUNT(*) FROM orders").Scan(&total)

	rows, err := h.pool.Query(c.Request.Context(),
		`SELECT o.id::text, o.user_id::text, o.event_id::text, o.quantity, o.amount, o.status::text, o.fraud_score,
		        o.is_high_risk, o.created_at
		 FROM orders o ORDER BY o.created_at DESC LIMIT $1 OFFSET $2`, perPage, offset,
	)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao buscar pedidos."})
		return
	}
	defer rows.Close()

	var orders []gin.H
	for rows.Next() {
		var id, userID, eventID, status string
		var quantity int
		var amount, fraudScore float64
		var isHighRisk bool
		var createdAt interface{}
		if err := rows.Scan(&id, &userID, &eventID, &quantity, &amount, &status, &fraudScore, &isHighRisk, &createdAt); err != nil {
			continue
		}
		orders = append(orders, gin.H{
			"id": id, "user_id": userID, "event_id": eventID,
			"quantity": quantity, "amount": amount, "status": status,
			"fraud_score": fraudScore, "is_high_risk": isHighRisk,
			"created_at": createdAt,
		})
	}

	c.JSON(http.StatusOK, gin.H{"orders": orders, "total": total, "page": page, "per_page": perPage})
}
