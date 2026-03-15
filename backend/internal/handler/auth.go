package handler

import (
	"crypto/rand"
	"encoding/hex"
	"fmt"
	"math/big"
	"net/http"
	"regexp"
	"strings"
	"time"
	"unicode"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
	"github.com/google/uuid"
	"github.com/pquerna/otp/totp"
	"github.com/redis/go-redis/v9"
	"github.com/ticketify/ticketify-api/internal/domain/user"
	"github.com/ticketify/ticketify-api/internal/fraud"
	"github.com/ticketify/ticketify-api/internal/middleware"
	"github.com/ticketify/ticketify-api/internal/service"
	"github.com/ticketify/ticketify-api/internal/sms"
	"golang.org/x/crypto/bcrypt"
)

type AuthHandler struct {
	userRepo     user.Repository
	fraudScorer  *fraud.AuthScorer
	jwtSecret    string
	bcryptCost   int
	rdb          *redis.Client
	smsService   *sms.Service
	emailService *service.EmailService
	frontendURL  string
}

func NewAuthHandler(repo user.Repository, scorer *fraud.AuthScorer, jwtSecret string, bcryptCost int, rdb *redis.Client, smsService *sms.Service, emailService *service.EmailService, frontendURL string) *AuthHandler {
	return &AuthHandler{
		userRepo:     repo,
		fraudScorer:  scorer,
		jwtSecret:    jwtSecret,
		bcryptCost:   bcryptCost,
		rdb:          rdb,
		smsService:   smsService,
		emailService: emailService,
		frontendURL:  frontendURL,
	}
}

var phoneRegex = regexp.MustCompile(`^\+55\d{10,11}$`)

type registerRequest struct {
	Name        string `json:"name" binding:"required" example:"João Silva"`
	Email       string `json:"email" binding:"required,email" example:"joao@email.com"`
	CPF         string `json:"cpf" binding:"required,len=11" example:"12345678909"`
	Password    string `json:"password" binding:"required,min=8" example:"Senha123"`
	PhoneNumber string `json:"phone_number" binding:"required" example:"+5511999999999"`
}

type loginRequest struct {
	Email    string `json:"email" binding:"required,email" example:"joao@email.com"`
	Password string `json:"password" binding:"required" example:"Senha123"`
}

// Swagger-only request types for inline structs
type codeRequest struct {
	Code string `json:"code" binding:"required" example:"123456"`
}

type passwordRequest struct {
	Password string `json:"password" binding:"required" example:"Senha123"`
}

type partialTokenRequest struct {
	PartialToken string `json:"partial_token" binding:"required" example:"eyJhbGciOiJIUzI1NiIs..."`
	Code         string `json:"code" binding:"required" example:"123456"`
}

type emailRequest struct {
	Email string `json:"email" binding:"required,email" example:"joao@email.com"`
}

type resetPasswordRequest struct {
	Token    string `json:"token" binding:"required" example:"eyJhbGciOiJIUzI1NiIs..."`
	Password string `json:"password" binding:"required,min=8" example:"NovaSenha123"`
}

type updateNameRequest struct {
	Name string `json:"name" binding:"required" example:"Novo Nome"`
}

type changePasswordRequest struct {
	CurrentPassword string `json:"current_password" binding:"required" example:"Senha123"`
	NewPassword     string `json:"new_password" binding:"required,min=8" example:"NovaSenha456"`
}

type verifyPhoneRequest struct {
	Code string `json:"code" binding:"required" example:"123456"`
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
// @Param        body body handler.registerRequest true "Dados do registro"
// @Success      201 {object} handler.registerResponse
// @Failure      400 {object} handler.errorResponse
// @Failure      429 {object} handler.errorResponse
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

	// Validate phone number format (+55XXXXXXXXXXX)
	if !phoneRegex.MatchString(req.PhoneNumber) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Número de celular inválido. Use o formato +55XXXXXXXXXXX."})
		return
	}

	// Validate email domain (MX records + disposable email blocking)
	if errMsg := ValidateEmailDomain(req.Email); errMsg != "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": errMsg})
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
	phone := req.PhoneNumber
	newUser := &user.User{
		Name:           req.Name,
		Email:          req.Email,
		PasswordHash:   string(hash),
		CPF:            &cpf,
		PhoneNumber:    &phone,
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

	// Auto-send verification email (async — don't block registration response)
	if token, err := h.generateEmailToken(newUser.ID, "verify_email"); err == nil {
		verifyURL := fmt.Sprintf("%s/verify-email?token=%s", h.frontendURL, token)
		go h.emailService.SendVerificationEmail(newUser.Email, newUser.Name, verifyURL)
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
// @Param        body body handler.loginRequest true "Credenciais"
// @Success      200 {object} handler.loginResponse
// @Failure      401 {object} handler.errorResponse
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

	// If 2FA is enabled, return a partial token that requires TOTP validation
	if u.TOTPEnabled {
		partialToken, err := h.generatePartialToken(u)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao gerar token."})
			return
		}
		c.JSON(http.StatusOK, gin.H{
			"requires_2fa": true,
			"partial_token": partialToken,
		})
		return
	}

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
// @Success      200 {object} handler.messageResponse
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
// @Success      200 {object} handler.loginResponse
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

// Setup2FA godoc
// @Summary      Gerar segredo TOTP para 2FA
// @Tags         Auth
// @Security     BearerAuth
// @Produce      json
// @Success      200 {object} handler.setup2FAResponse
// @Router       /auth/2fa/setup [post]
func (h *AuthHandler) Setup2FA(c *gin.Context) {
	userID, _ := c.Get("user_id")
	u, err := h.userRepo.FindByID(c.Request.Context(), userID.(string))
	if err != nil || u == nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Usuário não encontrado."})
		return
	}

	if u.TOTPEnabled {
		c.JSON(http.StatusBadRequest, gin.H{"error": "2FA já está ativado."})
		return
	}

	key, err := totp.Generate(totp.GenerateOpts{
		Issuer:      "Ticketify",
		AccountName: u.Email,
	})
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao gerar segredo 2FA."})
		return
	}

	// Generate backup codes
	backupCodes := make([]string, 8)
	for i := range backupCodes {
		b := make([]byte, 4)
		rand.Read(b)
		backupCodes[i] = hex.EncodeToString(b)
	}

	// Store the secret (not yet enabled)
	if err := h.userRepo.SetTOTPSecret(c.Request.Context(), u.ID, key.Secret(), backupCodes); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao salvar segredo 2FA."})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"secret":       key.Secret(),
		"url":          key.URL(),
		"backup_codes": backupCodes,
	})
}

// Verify2FA godoc
// @Summary      Verificar código TOTP e ativar 2FA
// @Tags         Auth
// @Security     BearerAuth
// @Accept       json
// @Produce      json
// @Param        body body handler.codeRequest true "Código TOTP"
// @Success      200 {object} handler.messageResponse
// @Router       /auth/2fa/verify [post]
func (h *AuthHandler) Verify2FA(c *gin.Context) {
	userID, _ := c.Get("user_id")
	var req struct {
		Code string `json:"code" binding:"required"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Código é obrigatório."})
		return
	}

	u, err := h.userRepo.FindByID(c.Request.Context(), userID.(string))
	if err != nil || u == nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Usuário não encontrado."})
		return
	}

	if u.TOTPSecret == nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Configure o 2FA primeiro."})
		return
	}

	if !totp.Validate(req.Code, *u.TOTPSecret) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Código inválido."})
		return
	}

	if err := h.userRepo.EnableTOTP(c.Request.Context(), u.ID); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao ativar 2FA."})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "2FA ativado com sucesso."})
}

// Disable2FA godoc
// @Summary      Desativar 2FA
// @Tags         Auth
// @Security     BearerAuth
// @Accept       json
// @Produce      json
// @Param        body body handler.passwordRequest true "Senha para confirmação"
// @Success      200 {object} handler.messageResponse
// @Router       /auth/2fa/disable [post]
func (h *AuthHandler) Disable2FA(c *gin.Context) {
	userID, _ := c.Get("user_id")
	var req struct {
		Password string `json:"password" binding:"required"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Senha é obrigatória."})
		return
	}

	u, err := h.userRepo.FindByID(c.Request.Context(), userID.(string))
	if err != nil || u == nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Usuário não encontrado."})
		return
	}

	if err := bcrypt.CompareHashAndPassword([]byte(u.PasswordHash), []byte(req.Password)); err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Senha incorreta."})
		return
	}

	if err := h.userRepo.DisableTOTP(c.Request.Context(), u.ID); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao desativar 2FA."})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "2FA desativado com sucesso."})
}

// Validate2FA godoc
// @Summary      Validar código TOTP durante login
// @Tags         Auth
// @Accept       json
// @Produce      json
// @Param        body body handler.partialTokenRequest true "Token parcial e código TOTP"
// @Success      200 {object} handler.loginResponse
// @Router       /auth/2fa/validate [post]
func (h *AuthHandler) Validate2FA(c *gin.Context) {
	var req struct {
		PartialToken string `json:"partial_token" binding:"required"`
		Code         string `json:"code" binding:"required"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Token parcial e código são obrigatórios."})
		return
	}

	// Parse partial token
	token, err := jwt.Parse(req.PartialToken, func(t *jwt.Token) (interface{}, error) {
		if _, ok := t.Method.(*jwt.SigningMethodHMAC); !ok {
			return nil, jwt.ErrSignatureInvalid
		}
		return []byte(h.jwtSecret), nil
	})
	if err != nil || !token.Valid {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Token parcial inválido."})
		return
	}

	claims, ok := token.Claims.(jwt.MapClaims)
	if !ok {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Token inválido."})
		return
	}

	// Check this is a partial 2FA token
	if purpose, _ := claims["purpose"].(string); purpose != "2fa" {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Token não é um token 2FA."})
		return
	}

	userID, _ := claims["sub"].(string)
	u, err := h.userRepo.FindByID(c.Request.Context(), userID)
	if err != nil || u == nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Usuário não encontrado."})
		return
	}

	if u.TOTPSecret == nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "2FA não configurado."})
		return
	}

	// Try TOTP code
	valid := totp.Validate(req.Code, *u.TOTPSecret)

	// If not valid, try backup codes
	if !valid {
		for i, bc := range u.TOTPBackupCodes {
			if bc == req.Code {
				valid = true
				// Remove used backup code
				u.TOTPBackupCodes = append(u.TOTPBackupCodes[:i], u.TOTPBackupCodes[i+1:]...)
				h.userRepo.SetTOTPSecret(c.Request.Context(), u.ID, *u.TOTPSecret, u.TOTPBackupCodes)
				break
			}
		}
	}

	if !valid {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Código 2FA inválido."})
		return
	}

	// Generate full JWT
	fullToken, err := h.generateToken(u)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao gerar token."})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"token": fullToken,
		"user":  u.ToResponse(),
	})
}

// SendVerificationEmail godoc
// @Summary      Enviar email de verificação
// @Tags         Auth
// @Security     BearerAuth
// @Produce      json
// @Success      200 {object} handler.sendEmailResponse
// @Router       /auth/verify-email/send [post]
func (h *AuthHandler) SendVerificationEmail(c *gin.Context) {
	userID, _ := c.Get("user_id")
	u, err := h.userRepo.FindByID(c.Request.Context(), userID.(string))
	if err != nil || u == nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Usuário não encontrado."})
		return
	}
	if u.EmailVerified {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Email já verificado."})
		return
	}

	// Rate limit: 1 email per minute per user
	rateLimitKey := fmt.Sprintf("email_verify_rate:%s", u.ID)
	exists, _ := h.rdb.Exists(c.Request.Context(), rateLimitKey).Result()
	if exists > 0 {
		c.JSON(http.StatusTooManyRequests, gin.H{"error": "Aguarde 1 minuto antes de solicitar outro email de verificação."})
		return
	}

	token, err := h.generateEmailToken(u.ID, "verify_email")
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao gerar token."})
		return
	}

	// Set rate limit (1 minute)
	h.rdb.Set(c.Request.Context(), rateLimitKey, "1", 1*time.Minute)

	// Send verification email (async — don't block the response)
	verifyURL := fmt.Sprintf("%s/verify-email?token=%s", h.frontendURL, token)
	go h.emailService.SendVerificationEmail(u.Email, u.Name, verifyURL)

	resp := gin.H{"message": "Email de verificação enviado."}
	// In dev mode (email not configured), return the token directly
	if !h.emailService.IsConfigured() {
		resp["token"] = token
	}
	c.JSON(http.StatusOK, resp)
}

// VerifyEmail godoc
// @Summary      Verificar email com token
// @Tags         Auth
// @Produce      json
// @Param        token query string true "Token de verificação"
// @Success      200 {object} handler.messageResponse
// @Failure      400 {object} handler.errorResponse
// @Router       /auth/verify-email [get]
func (h *AuthHandler) VerifyEmail(c *gin.Context) {
	tokenStr := c.Query("token")
	if tokenStr == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Token é obrigatório."})
		return
	}

	userID, err := h.parseEmailToken(tokenStr, "verify_email")
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Token inválido ou expirado."})
		return
	}

	if err := h.userRepo.SetEmailVerified(c.Request.Context(), userID); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao verificar email."})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Email verificado com sucesso."})
}

// ForgotPassword godoc
// @Summary      Solicitar reset de senha
// @Tags         Auth
// @Accept       json
// @Produce      json
// @Param        body body handler.emailRequest true "Email do usuário"
// @Success      200 {object} handler.forgotPasswordResponse
// @Router       /auth/forgot-password [post]
func (h *AuthHandler) ForgotPassword(c *gin.Context) {
	var req struct {
		Email string `json:"email" binding:"required,email"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Email é obrigatório."})
		return
	}

	u, err := h.userRepo.FindByEmail(c.Request.Context(), req.Email)
	if err != nil || u == nil {
		// Always return success to prevent email enumeration
		c.JSON(http.StatusOK, gin.H{"message": "Se o email estiver cadastrado, você receberá instruções para redefinir sua senha."})
		return
	}

	token, err := h.generateEmailToken(u.ID, "reset_password")
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao gerar token."})
		return
	}

	// In a real implementation, send email via EmailService
	c.JSON(http.StatusOK, gin.H{
		"message": "Se o email estiver cadastrado, você receberá instruções para redefinir sua senha.",
		"token":   token,
	})
}

// ResetPassword godoc
// @Summary      Redefinir senha com token
// @Tags         Auth
// @Accept       json
// @Produce      json
// @Param        body body handler.resetPasswordRequest true "Token e nova senha"
// @Success      200 {object} handler.messageResponse
// @Failure      400 {object} handler.errorResponse
// @Router       /auth/reset-password [post]
func (h *AuthHandler) ResetPassword(c *gin.Context) {
	var req struct {
		Token    string `json:"token" binding:"required"`
		Password string `json:"password" binding:"required,min=8"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Token e nova senha são obrigatórios."})
		return
	}

	if !validatePasswordStrength(req.Password) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Senha deve ter no mínimo 8 caracteres, incluindo maiúscula, minúscula e número."})
		return
	}

	userID, err := h.parseEmailToken(req.Token, "reset_password")
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Token inválido ou expirado."})
		return
	}

	hash, err := bcrypt.GenerateFromPassword([]byte(req.Password), h.bcryptCost)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro interno do servidor."})
		return
	}

	if err := h.userRepo.UpdatePassword(c.Request.Context(), userID, string(hash)); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao redefinir senha."})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Senha redefinida com sucesso."})
}

// UpdateProfile godoc
// @Summary      Atualizar nome do perfil
// @Tags         Auth
// @Security     BearerAuth
// @Accept       json
// @Produce      json
// @Param        body body handler.updateNameRequest true "Novo nome"
// @Success      200 {object} handler.updateProfileResponse
// @Failure      400 {object} handler.errorResponse
// @Router       /auth/profile [put]
func (h *AuthHandler) UpdateProfile(c *gin.Context) {
	userID, _ := c.Get("user_id")
	var req struct {
		Name string `json:"name" binding:"required"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Nome é obrigatório."})
		return
	}

	if len(strings.TrimSpace(req.Name)) < 2 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Nome deve ter pelo menos 2 caracteres."})
		return
	}

	if err := h.userRepo.UpdateName(c.Request.Context(), userID.(string), strings.TrimSpace(req.Name)); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao atualizar perfil."})
		return
	}

	u, err := h.userRepo.FindByID(c.Request.Context(), userID.(string))
	if err != nil || u == nil {
		c.JSON(http.StatusOK, gin.H{"message": "Perfil atualizado."})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"message": "Perfil atualizado com sucesso.",
		"user":    u.ToResponse(),
	})
}

// ChangePassword godoc
// @Summary      Alterar senha (autenticado)
// @Tags         Auth
// @Security     BearerAuth
// @Accept       json
// @Produce      json
// @Param        body body handler.changePasswordRequest true "Senha atual e nova"
// @Success      200 {object} handler.messageResponse
// @Failure      400 {object} handler.errorResponse
// @Failure      401 {object} handler.errorResponse
// @Router       /auth/change-password [post]
func (h *AuthHandler) ChangePassword(c *gin.Context) {
	userID, _ := c.Get("user_id")
	var req struct {
		CurrentPassword string `json:"current_password" binding:"required"`
		NewPassword     string `json:"new_password" binding:"required,min=8"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Senha atual e nova senha são obrigatórias."})
		return
	}

	if !validatePasswordStrength(req.NewPassword) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Nova senha deve ter no mínimo 8 caracteres, incluindo maiúscula, minúscula e número."})
		return
	}

	u, err := h.userRepo.FindByID(c.Request.Context(), userID.(string))
	if err != nil || u == nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Usuário não encontrado."})
		return
	}

	if err := bcrypt.CompareHashAndPassword([]byte(u.PasswordHash), []byte(req.CurrentPassword)); err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Senha atual incorreta."})
		return
	}

	hash, err := bcrypt.GenerateFromPassword([]byte(req.NewPassword), h.bcryptCost)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro interno do servidor."})
		return
	}

	if err := h.userRepo.UpdatePassword(c.Request.Context(), u.ID, string(hash)); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao alterar senha."})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Senha alterada com sucesso."})
}

// SendPhoneVerification godoc
// @Summary      Enviar código de verificação por SMS
// @Description  Gera um código de 6 dígitos, armazena no Redis (5 min TTL) e envia via SMS. Rate limit: 1 por minuto.
// @Tags         Auth
// @Security     BearerAuth
// @Produce      json
// @Success      200 {object} handler.messageResponse
// @Failure      400 {object} handler.errorResponse
// @Failure      429 {object} handler.errorResponse
// @Router       /auth/verify-phone/send [post]
func (h *AuthHandler) SendPhoneVerification(c *gin.Context) {
	userID, _ := c.Get("user_id")
	u, err := h.userRepo.FindByID(c.Request.Context(), userID.(string))
	if err != nil || u == nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Usuário não encontrado."})
		return
	}
	if u.PhoneVerified {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Celular já verificado."})
		return
	}
	if u.PhoneNumber == nil || *u.PhoneNumber == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Nenhum número de celular cadastrado."})
		return
	}

	// Rate limit: 1 SMS per minute per user
	rateLimitKey := fmt.Sprintf("phone_verify_rate:%s", u.ID)
	exists, _ := h.rdb.Exists(c.Request.Context(), rateLimitKey).Result()
	if exists > 0 {
		c.JSON(http.StatusTooManyRequests, gin.H{"error": "Aguarde 1 minuto antes de solicitar outro código."})
		return
	}

	// Generate 6-digit code
	code, err := generateSecureCode(6)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao gerar código."})
		return
	}

	// Store code in Redis with 5-min TTL
	codeKey := fmt.Sprintf("phone_verify_code:%s", u.ID)
	h.rdb.Set(c.Request.Context(), codeKey, code, 5*time.Minute)

	// Set rate limit (1 minute)
	h.rdb.Set(c.Request.Context(), rateLimitKey, "1", 1*time.Minute)

	// Send SMS
	msg := fmt.Sprintf("Ticketify: seu código de verificação é %s. Válido por 5 minutos.", code)
	if err := h.smsService.SendSMS(c.Request.Context(), *u.PhoneNumber, msg); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao enviar SMS."})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Código enviado por SMS."})
}

// VerifyPhone godoc
// @Summary      Verificar celular com código SMS
// @Description  Valida o código de 6 dígitos enviado por SMS e marca o celular como verificado.
// @Tags         Auth
// @Security     BearerAuth
// @Accept       json
// @Produce      json
// @Param        body body handler.verifyPhoneRequest true "Código SMS"
// @Success      200 {object} handler.messageResponse
// @Failure      400 {object} handler.errorResponse
// @Router       /auth/verify-phone [post]
func (h *AuthHandler) VerifyPhone(c *gin.Context) {
	userID, _ := c.Get("user_id")
	var req struct {
		Code string `json:"code" binding:"required"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Código é obrigatório."})
		return
	}

	codeKey := fmt.Sprintf("phone_verify_code:%s", userID.(string))
	storedCode, err := h.rdb.Get(c.Request.Context(), codeKey).Result()
	if err != nil || storedCode == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Código expirado ou inválido. Solicite um novo."})
		return
	}

	if storedCode != req.Code {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Código incorreto."})
		return
	}

	// Delete used code
	h.rdb.Del(c.Request.Context(), codeKey)

	if err := h.userRepo.SetPhoneVerified(c.Request.Context(), userID.(string)); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao verificar celular."})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Celular verificado com sucesso."})
}

// GetVerificationStatus godoc
// @Summary      Consultar status de verificação
// @Description  Retorna se o email e o celular do usuário estão verificados.
// @Tags         Auth
// @Security     BearerAuth
// @Produce      json
// @Success      200 {object} handler.verificationStatusResponse
// @Router       /auth/verification-status [get]
func (h *AuthHandler) GetVerificationStatus(c *gin.Context) {
	userID, _ := c.Get("user_id")
	u, err := h.userRepo.FindByID(c.Request.Context(), userID.(string))
	if err != nil || u == nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Usuário não encontrado."})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"email_verified": u.EmailVerified,
		"phone_verified": u.PhoneVerified,
		"phone_number":   u.PhoneNumber,
	})
}

// generateSecureCode generates a cryptographically secure numeric code of the given length.
func generateSecureCode(length int) (string, error) {
	code := ""
	for i := 0; i < length; i++ {
		n, err := rand.Int(rand.Reader, big.NewInt(10))
		if err != nil {
			return "", err
		}
		code += fmt.Sprintf("%d", n.Int64())
	}
	return code, nil
}

func (h *AuthHandler) generateEmailToken(userID, purpose string) (string, error) {
	claims := jwt.MapClaims{
		"sub":     userID,
		"purpose": purpose,
		"jti":     uuid.New().String(),
		"exp":     time.Now().Add(1 * time.Hour).Unix(),
		"iat":     time.Now().Unix(),
	}
	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	return token.SignedString([]byte(h.jwtSecret))
}

func (h *AuthHandler) parseEmailToken(tokenStr, expectedPurpose string) (string, error) {
	token, err := jwt.Parse(tokenStr, func(t *jwt.Token) (interface{}, error) {
		if _, ok := t.Method.(*jwt.SigningMethodHMAC); !ok {
			return nil, jwt.ErrSignatureInvalid
		}
		return []byte(h.jwtSecret), nil
	})
	if err != nil || !token.Valid {
		return "", fmt.Errorf("token inválido")
	}

	claims, ok := token.Claims.(jwt.MapClaims)
	if !ok {
		return "", fmt.Errorf("claims inválidos")
	}

	purpose, _ := claims["purpose"].(string)
	if purpose != expectedPurpose {
		return "", fmt.Errorf("propósito do token incorreto")
	}

	userID, _ := claims["sub"].(string)
	if userID == "" {
		return "", fmt.Errorf("usuário não encontrado no token")
	}

	return userID, nil
}

func (h *AuthHandler) generatePartialToken(u *user.User) (string, error) {
	claims := jwt.MapClaims{
		"sub":     u.ID,
		"purpose": "2fa",
		"jti":     uuid.New().String(),
		"exp":     time.Now().Add(5 * time.Minute).Unix(),
		"iat":     time.Now().Unix(),
	}
	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	return token.SignedString([]byte(h.jwtSecret))
}

func generateBackupCode() string {
	b := make([]byte, 4)
	rand.Read(b)
	return fmt.Sprintf("%s-%s", hex.EncodeToString(b[:2]), hex.EncodeToString(b[2:]))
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
