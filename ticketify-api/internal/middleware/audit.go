package middleware

import (
	"encoding/json"
	"strings"

	"github.com/gin-gonic/gin"
	"github.com/jackc/pgx/v5/pgxpool"
)

// AuditLog logs admin actions to the audit_logs table.
func AuditLog(pool *pgxpool.Pool) gin.HandlerFunc {
	return func(c *gin.Context) {
		// Only audit mutating requests
		method := c.Request.Method
		if method == "GET" || method == "OPTIONS" || method == "HEAD" {
			c.Next()
			return
		}

		c.Next()

		// Only log successful actions (2xx)
		if c.Writer.Status() < 200 || c.Writer.Status() >= 300 {
			return
		}

		userID, exists := c.Get("user_id")
		if !exists {
			return
		}

		action, entityType, entityID := parseAdminAction(c)
		if action == "" {
			return
		}

		details := map[string]interface{}{
			"method": method,
			"path":   c.Request.URL.Path,
			"status": c.Writer.Status(),
		}
		detailsJSON, _ := json.Marshal(details)

		pool.Exec(c.Request.Context(),
			`INSERT INTO audit_logs (admin_user_id, action, entity_type, entity_id, details, ip_address)
			 VALUES ($1, $2, $3, $4, $5, $6)`,
			userID.(string), action, entityType, entityID, detailsJSON, c.ClientIP(),
		)
	}
}

func parseAdminAction(c *gin.Context) (action, entityType, entityID string) {
	path := c.Request.URL.Path
	method := c.Request.Method

	// Remove /v1/admin/ prefix
	trimmed := strings.TrimPrefix(path, "/v1/admin/")

	parts := strings.Split(trimmed, "/")
	if len(parts) == 0 {
		return "", "", ""
	}

	entityType = parts[0]

	if len(parts) >= 2 {
		entityID = parts[1]
	}

	// Determine action from method + path
	if len(parts) >= 3 {
		// e.g., /admin/users/:id/block
		action = parts[2] + "_" + entityType[:len(entityType)-1] // "block_user"
	} else {
		switch method {
		case "POST":
			action = "create_" + entityType
		case "PUT", "PATCH":
			action = "update_" + entityType
		case "DELETE":
			action = "delete_" + entityType
		default:
			action = method + "_" + entityType
		}
	}

	return action, entityType, entityID
}
