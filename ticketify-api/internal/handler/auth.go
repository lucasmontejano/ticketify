package handler

import (
	"net/http"
	"strings"
	"time"
	"unicode"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
	"github.com/google/uuid"
	"github.com/redis/go-redis/v9"
	"github.com/ticketify/ticketify-api/internal/domain/user"
	"github.com/ticketify/ticketify-api/internal/fraud"
	"github.com/ticketify/ticketify-api/internal/middleware"
	"golang.org/x/crypto/bcrypt"
)

type AuthHandler struct {
	userRepo    user.Repository
	fraudScorer *fraud.AuthScorer
	jwtSecret   string
	bcryptCost  int
	rdb         *redis.Client
}

func NewAuthHandler(repo user.Repository, scorer *fraud.AuthScorer, jwtSecret string, bcryptCost int, rdb *redis.Client) *AuthHandler {
	return &AuthHandler{
		userRepo:    repo,
		fraudScorer: scorer,
		jwtSecret:   jwtSecret,
		bcryptCost:  bcryptCost,
		rdb:         rdb,
	}
}

type registerRequest struct {
	Name     string `json:"name" binding:"required"`
	Email    string `json:"email" binding:"required,email"`
	CPF      string `json:"cpf" binding:"required,len=11"`
	Password string `json:"password" binding:"required,min=8"`
}

type loginRequest struct {
	Email    string `json:"email" binding:"required,email"`
	Password string `json:"password" binding:"required"`
}

func validatePasswordStrength(password string) bool {
	if len(password) < 8 {
		return false
	}
	var hasUpper, hasLower, hasDigit bool
	for _, c := range password {
		switch {
		case unicode.IsUpper(c):
			hasUpper = true
		case unicode.IsLower(c):
			hasLower = true
		case unicode.IsDigit(c):
			hasDigit = true
		}
	}
	return hasUpper && hasLower && hasDigit
}

// Register godoc
// @Summary      Registrar novo usuário
// @Tags         Auth
// @Accept       json
// @Produce      json
// @Param        body body object true "Dados do registro" example({"name":"João","email":"joao@email.com","cpf":"12345678909","password":"Senha123"})
// @Success      201 {object} map[string]interface{}
// @Failure      400 {object} map[string]interface{}
// @Failure      429 {object} map[string]interface{}
// @Router       /auth/register [post]
func (h *AuthHandler) Register(c *gin.Context) {
	var req registerRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Dados inválidos. Verifique nome, email, CPF e senha."})
		return
	}

	if !validatePasswordStrength(req.Password) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Senha deve ter no mínimo 8 caracteres, incluindo maiúscula, minúscula e número."})
		return
	}

	// Server-side CPF validation
	if !user.ValidateCPF(req.CPF) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "CPF inválido."})
		return
	}

	ip := c.ClientIP()
	ua := c.GetHeader("User-Agent")

	// Fraud scoring
	risk := h.fraudScorer.ScoreRegistration(c.Request.Context(), ip, req.Email)
	if risk.Block {
		c.JSON(http.StatusTooManyRequests, gin.H{"error": "Muitas tentativas. Tente novamente mais tarde."})

		h.fraudScorer.RecordFraudLog(c.Request.Context(), &fraud.FraudLog{
			RiskLevel: risk.RiskLevel,
			Score:     risk.Score,
			Reason:    strings.Join(risk.Reasons, "; "),
			Details:   map[string]interface{}{"ip": ip, "email": req.Email, "action": "register"},
			Blocked:   true,
		})
		return
	}

	// Check existing email
	existing, err := h.userRepo.FindByEmail(c.Request.Context(), req.Email)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro interno do servidor."})
		return
	}
	if existing != nil {
		c.JSON(http.StatusConflict, gin.H{"error": "Email já cadastrado."})
		return
	}

	// Hash password
	hash, err := bcrypt.GenerateFromPassword([]byte(req.Password), h.bcryptCost)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro interno do servidor."})
		return
	}

	trustScore := 50.0
	if risk.RiskLevel == "HIGH" {
		trustScore = 30.0
	}

	cpf := req.CPF
	newUser := &user.User{
		Name:           req.Name,
		Email:          req.Email,
		PasswordHash:   string(hash),
		CPF:            &cpf,
		Role:           user.RoleBuyer,
		TrustScore:     trustScore,
		RegistrationIP: &ip,
		RegistrationUA: &ua,
	}

	if err := h.userRepo.Create(c.Request.Context(), newUser); err != nil {
		if strings.Contains(err.Error(), "duplicate key") || strings.Contains(err.Error(), "unique") {
			c.JSON(http.StatusConflict, gin.H{"error": "Email ou CPF já cadastrado."})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao criar conta."})
		return
	}

	// Log fraud if risk >= MEDIUM
	if risk.RiskLevel == "MEDIUM" || risk.RiskLevel == "HIGH" {
		userID := newUser.ID
		h.fraudScorer.RecordFraudLog(c.Request.Context(), &fraud.FraudLog{
			UserID:    &userID,
			RiskLevel: risk.RiskLevel,
			Score:     risk.Score,
			Reason:    strings.Join(risk.Reasons, "; "),
			Details:   map[string]interface{}{"ip": ip, "email": req.Email, "action": "register"},
			Blocked:   false,
		})
	}

	c.JSON(http.StatusCreated, gin.H{
		"user": newUser.ToResponse(),
	})
}

// Login godoc
// @Summary      Autenticar usuário
// @Tags         Auth
// @Accept       json
// @Produce      json
// @Param        body body object true "Credenciais" example({"email":"joao@email.com","password":"Senha123"})
// @Success      200 {object} map[string]interface{}
// @Failure      401 {object} map[string]interface{}
// @Router       /auth/login [post]
func (h *AuthHandler) Login(c *gin.Context) {
	var req loginRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Email e senha são obrigatórios."})
		return
	}

	ip := c.ClientIP()
	ua := c.GetHeader("User-Agent")

	// Fraud scoring on login (IP-based brute-force check)
	risk := h.fraudScorer.ScoreLogin(c.Request.Context(), ip)
	if risk.Block {
		c.JSON(http.StatusTooManyRequests, gin.H{"error": "Muitas tentativas. Tente novamente mais tarde."})

		h.fraudScorer.RecordFraudLog(c.Request.Context(), &fraud.FraudLog{
			RiskLevel: risk.RiskLevel,
			Score:     risk.Score,
			Reason:    strings.Join(risk.Reasons, "; "),
			Details:   map[string]interface{}{"ip": ip, "email": req.Email, "action": "login"},
			Blocked:   true,
		})
		return
	}

	// Find user
	u, err := h.userRepo.FindByEmail(c.Request.Context(), req.Email)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro interno do servidor."})
		return
	}
	if u == nil {
		failReason := "not_found"
		h.userRepo.RecordLoginAttempt(c.Request.Context(), &user.LoginAttempt{
			Email: req.Email, IP: ip, UserAgent: &ua, Success: false, FailReason: &failReason,
		})
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Email ou senha incorretos."})
		return
	}

	// Check if blocked
	if u.IsBlocked {
		failReason := "blocked"
		h.userRepo.RecordLoginAttempt(c.Request.Context(), &user.LoginAttempt{
			UserID: &u.ID, Email: req.Email, IP: ip, UserAgent: &ua, Success: false, FailReason: &failReason,
		})
		c.JSON(http.StatusForbidden, gin.H{"error": "Conta bloqueada. Entre em contato com o suporte."})
		return
	}

	// Check if locked
	if u.LockedUntil != nil && u.LockedUntil.After(time.Now()) {
		failReason := "locked"
		h.userRepo.RecordLoginAttempt(c.Request.Context(), &user.LoginAttempt{
			UserID: &u.ID, Email: req.Email, IP: ip, UserAgent: &ua, Success: false, FailReason: &failReason,
		})
		remaining := time.Until(*u.LockedUntil).Minutes()
		c.JSON(http.StatusLocked, gin.H{
			"error":       "Conta temporariamente bloqueada. Tente novamente em alguns minutos.",
			"retry_after": int(remaining) + 1,
		})
		return
	}

	// Verify password
	if err := bcrypt.CompareHashAndPassword([]byte(u.PasswordHash), []byte(req.Password)); err != nil {
		failReason := "invalid_password"
		h.userRepo.RecordLoginAttempt(c.Request.Context(), &user.LoginAttempt{
			UserID: &u.ID, Email: req.Email, IP: ip, UserAgent: &ua, Success: false, FailReason: &failReason,
		})
		h.userRepo.IncrementFailedLogins(c.Request.Context(), u.ID)
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Email ou senha incorretos."})
		return
	}

	// Success - reset failed attempts, update login info
	h.userRepo.UpdateLoginSuccess(c.Request.Context(), u.ID, ip)

	// Record successful login attempt
	h.userRepo.RecordLoginAttempt(c.Request.Context(), &user.LoginAttempt{
		UserID: &u.ID, Email: req.Email, IP: ip, UserAgent: &ua, Success: true,
	})

	// Generate JWT
	token, err := h.generateToken(u)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao gerar token."})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"token": token,
		"user":  u.ToResponse(),
	})
}

// Logout godoc
// @Summary      Encerrar sessão
// @Tags         Auth
// @Security     BearerAuth
// @Produce      json
// @Success      200 {object} map[string]interface{}
// @Router       /auth/logout [post]
func (h *AuthHandler) Logout(c *gin.Context) {
	jti, exists := c.Get("jti")
	if !exists {
		c.JSON(http.StatusOK, gin.H{"message": "Logout realizado."})
		return
	}

	exp, _ := c.Get("token_exp")
	expInt, ok := exp.(int64)
	if !ok {
		c.JSON(http.StatusOK, gin.H{"message": "Logout realizado."})
		return
	}

	middleware.BlacklistToken(c.Request.Context(), h.rdb, jti.(string), expInt)

	c.JSON(http.StatusOK, gin.H{"message": "Logout realizado."})
}

// Refresh godoc
// @Summary      Renovar token JWT
// @Tags         Auth
// @Security     BearerAuth
// @Produce      json
// @Success      200 {object} map[string]interface{}
// @Router       /auth/refresh [post]
func (h *AuthHandler) Refresh(c *gin.Context) {
	userID, _ := c.Get("user_id")
	userIDStr, ok := userID.(string)
	if !ok {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Token inválido."})
		return
	}

	u, err := h.userRepo.FindByID(c.Request.Context(), userIDStr)
	if err != nil || u == nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Usuário não encontrado."})
		return
	}

	if u.IsBlocked {
		c.JSON(http.StatusForbidden, gin.H{"error": "Conta bloqueada."})
		return
	}

	// Blacklist old token
	if jti, exists := c.Get("jti"); exists {
		if exp, exists := c.Get("token_exp"); exists {
			if expInt, ok := exp.(int64); ok {
				middleware.BlacklistToken(c.Request.Context(), h.rdb, jti.(string), expInt)
			}
		}
	}

	token, err := h.generateToken(u)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao gerar token."})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"token": token,
		"user":  u.ToResponse(),
	})
}

func (h *AuthHandler) generateToken(u *user.User) (string, error) {
	claims := jwt.MapClaims{
		"sub":         u.ID,
		"role":        u.Role,
		"trust_score": u.TrustScore,
		"jti":         uuid.New().String(),
		"exp":         time.Now().Add(24 * time.Hour).Unix(),
		"iat":         time.Now().Unix(),
	}

	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	return token.SignedString([]byte(h.jwtSecret))
}
