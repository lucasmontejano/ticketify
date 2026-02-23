package middleware

import (
	"context"
	"fmt"
	"net/http"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
	"github.com/redis/go-redis/v9"
)

func AuthRequired(jwtSecret string, rdb *redis.Client) gin.HandlerFunc {
	return func(c *gin.Context) {
		authHeader := c.GetHeader("Authorization")
		var tokenString string

		if authHeader != "" {
			parts := strings.SplitN(authHeader, " ", 2)
			if len(parts) != 2 || parts[0] != "Bearer" {
				c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "Formato de token inválido."})
				return
			}
			tokenString = parts[1]
		} else if qToken := c.Query("token"); qToken != "" {
			// Fallback to query param (for SSE connections)
			tokenString = qToken
		} else {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "Token não fornecido."})
			return
		}
		token, err := jwt.Parse(tokenString, func(t *jwt.Token) (interface{}, error) {
			if _, ok := t.Method.(*jwt.SigningMethodHMAC); !ok {
				return nil, jwt.ErrSignatureInvalid
			}
			return []byte(jwtSecret), nil
		})

		if err != nil || !token.Valid {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "Token inválido ou expirado."})
			return
		}

		claims, ok := token.Claims.(jwt.MapClaims)
		if !ok {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "Token inválido."})
			return
		}

		// Check JWT blacklist
		if jti, ok := claims["jti"].(string); ok && rdb != nil {
			blacklisted, err := rdb.Exists(c.Request.Context(), "blacklist:"+jti).Result()
			if err == nil && blacklisted > 0 {
				c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "Token revogado."})
				return
			}
		}

		c.Set("user_id", claims["sub"])
		c.Set("role", claims["role"])
		if ts, ok := claims["trust_score"].(float64); ok {
			c.Set("trust_score", ts)
		}
		if jti, ok := claims["jti"].(string); ok {
			c.Set("jti", jti)
		}
		if exp, ok := claims["exp"].(float64); ok {
			c.Set("token_exp", int64(exp))
		}

		c.Next()
	}
}

func RoleRequired(roles ...string) gin.HandlerFunc {
	return func(c *gin.Context) {
		role, exists := c.Get("role")
		if !exists {
			c.AbortWithStatusJSON(http.StatusForbidden, gin.H{"error": "Acesso negado."})
			return
		}

		roleStr, ok := role.(string)
		if !ok {
			c.AbortWithStatusJSON(http.StatusForbidden, gin.H{"error": "Acesso negado."})
			return
		}

		for _, r := range roles {
			if r == roleStr {
				c.Next()
				return
			}
		}

		c.AbortWithStatusJSON(http.StatusForbidden, gin.H{"error": "Você não tem permissão para acessar este recurso."})
	}
}

// BlacklistToken adds a JWT to the Redis blacklist until its expiration.
func BlacklistToken(ctx context.Context, rdb *redis.Client, jti string, expUnix int64) error {
	ttl := time.Until(time.Unix(expUnix, 0))
	if ttl <= 0 {
		return nil // Already expired
	}
	return rdb.Set(ctx, fmt.Sprintf("blacklist:%s", jti), "1", ttl).Err()
}
