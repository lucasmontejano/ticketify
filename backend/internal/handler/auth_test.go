package handler

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"github.com/alicebob/miniredis/v2"
	"github.com/gin-gonic/gin"
	"github.com/pquerna/otp/totp"
	"github.com/redis/go-redis/v9"
	"github.com/ticketify/ticketify-api/internal/domain/user"
	"github.com/ticketify/ticketify-api/internal/fraud"
	"github.com/ticketify/ticketify-api/internal/middleware"
	"github.com/ticketify/ticketify-api/internal/service"
	"github.com/ticketify/ticketify-api/internal/sms"
	"github.com/ticketify/ticketify-api/internal/testutil"
	"golang.org/x/crypto/bcrypt"
)

func setupTestRouter() (*gin.Engine, *testutil.MockUserRepo, *miniredis.Miniredis) {
	gin.SetMode(gin.TestMode)

	mr, _ := miniredis.Run()
	rdb := redis.NewClient(&redis.Options{Addr: mr.Addr()})

	mockRepo := testutil.NewMockUserRepo()
	scorer := fraud.NewAuthScorer(mockRepo, nil)
	smsService := sms.NewService("", "", "")
	handler := NewAuthHandler(mockRepo, scorer, "test-secret", 4, rdb, smsService, service.NewEmailService("", "", "", "", ""), "http://localhost:3000")

	r := gin.New()
	auth := r.Group("/v1/auth")
	{
		auth.POST("/register", handler.Register)
		auth.POST("/login", handler.Login)
	}

	return r, mockRepo, mr
}

func TestRegister_Valid(t *testing.T) {
	r, _, mr := setupTestRouter()
	defer mr.Close()

	body := `{"name":"João Silva","email":"joao@test.com","cpf":"52998224725","password":"Senha123","phone_number":"+5511999999999"}`
	req := httptest.NewRequest(http.MethodPost, "/v1/auth/register", bytes.NewBufferString(body))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()

	r.ServeHTTP(w, req)

	if w.Code != http.StatusCreated {
		t.Errorf("expected 201, got %d: %s", w.Code, w.Body.String())
	}

	var resp map[string]interface{}
	json.Unmarshal(w.Body.Bytes(), &resp)
	userResp, ok := resp["user"].(map[string]interface{})
	if !ok {
		t.Fatal("expected user in response")
	}
	if userResp["email"] != "joao@test.com" {
		t.Errorf("expected email joao@test.com, got %v", userResp["email"])
	}
}

func TestRegister_DuplicateEmail(t *testing.T) {
	r, mockRepo, mr := setupTestRouter()
	defer mr.Close()

	mockRepo.AddUser(&user.User{
		ID:    "existing-user",
		Email: "joao@test.com",
	})

	body := `{"name":"João Silva","email":"joao@test.com","cpf":"52998224725","password":"Senha123","phone_number":"+5511999999999"}`
	req := httptest.NewRequest(http.MethodPost, "/v1/auth/register", bytes.NewBufferString(body))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()

	r.ServeHTTP(w, req)

	if w.Code != http.StatusConflict {
		t.Errorf("expected 409, got %d: %s", w.Code, w.Body.String())
	}
}

func TestRegister_InvalidCPF(t *testing.T) {
	r, _, mr := setupTestRouter()
	defer mr.Close()

	body := `{"name":"João Silva","email":"joao@test.com","cpf":"00000000000","password":"Senha123","phone_number":"+5511999999999"}`
	req := httptest.NewRequest(http.MethodPost, "/v1/auth/register", bytes.NewBufferString(body))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()

	r.ServeHTTP(w, req)

	if w.Code != http.StatusBadRequest {
		t.Errorf("expected 400, got %d: %s", w.Code, w.Body.String())
	}
}

func TestRegister_WeakPassword(t *testing.T) {
	r, _, mr := setupTestRouter()
	defer mr.Close()

	body := `{"name":"João Silva","email":"joao@test.com","cpf":"52998224725","password":"senhafraca","phone_number":"+5511999999999"}`
	req := httptest.NewRequest(http.MethodPost, "/v1/auth/register", bytes.NewBufferString(body))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()

	r.ServeHTTP(w, req)

	if w.Code != http.StatusBadRequest {
		t.Errorf("expected 400, got %d: %s", w.Code, w.Body.String())
	}
}

func TestRegister_FraudBlock(t *testing.T) {
	r, mockRepo, mr := setupTestRouter()
	defer mr.Close()

	// Simulate too many registrations from same IP
	mockRepo.RegistrationsByIP["192.0.2.1"] = 10

	body := `{"name":"Bot","email":"bot@test.com","cpf":"52998224725","password":"Senha123","phone_number":"+5511999999999"}`
	req := httptest.NewRequest(http.MethodPost, "/v1/auth/register", bytes.NewBufferString(body))
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("X-Forwarded-For", "192.0.2.1")
	w := httptest.NewRecorder()

	r.ServeHTTP(w, req)

	if w.Code != http.StatusTooManyRequests {
		t.Errorf("expected 429, got %d: %s", w.Code, w.Body.String())
	}
}

func TestLogin_Valid(t *testing.T) {
	r, mockRepo, mr := setupTestRouter()
	defer mr.Close()

	hash, _ := bcrypt.GenerateFromPassword([]byte("Senha123"), 4)
	mockRepo.AddUser(&user.User{
		ID:           "user-1",
		Name:         "João",
		Email:        "joao@test.com",
		PasswordHash: string(hash),
		Role:         user.RoleBuyer,
		TrustScore:   50.0,
	})

	body := `{"email":"joao@test.com","password":"Senha123"}`
	req := httptest.NewRequest(http.MethodPost, "/v1/auth/login", bytes.NewBufferString(body))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()

	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Errorf("expected 200, got %d: %s", w.Code, w.Body.String())
	}

	var resp map[string]interface{}
	json.Unmarshal(w.Body.Bytes(), &resp)
	if resp["token"] == nil {
		t.Error("expected token in response")
	}
}

func TestLogin_WrongPassword(t *testing.T) {
	r, mockRepo, mr := setupTestRouter()
	defer mr.Close()

	hash, _ := bcrypt.GenerateFromPassword([]byte("Senha123"), 4)
	mockRepo.AddUser(&user.User{
		ID:           "user-1",
		Email:        "joao@test.com",
		PasswordHash: string(hash),
		Role:         user.RoleBuyer,
		TrustScore:   50.0,
	})

	body := `{"email":"joao@test.com","password":"WrongPass1"}`
	req := httptest.NewRequest(http.MethodPost, "/v1/auth/login", bytes.NewBufferString(body))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()

	r.ServeHTTP(w, req)

	if w.Code != http.StatusUnauthorized {
		t.Errorf("expected 401, got %d", w.Code)
	}
}

func TestLogin_BlockedUser(t *testing.T) {
	r, mockRepo, mr := setupTestRouter()
	defer mr.Close()

	hash, _ := bcrypt.GenerateFromPassword([]byte("Senha123"), 4)
	mockRepo.AddUser(&user.User{
		ID:           "user-1",
		Email:        "blocked@test.com",
		PasswordHash: string(hash),
		Role:         user.RoleBuyer,
		IsBlocked:    true,
	})

	body := `{"email":"blocked@test.com","password":"Senha123"}`
	req := httptest.NewRequest(http.MethodPost, "/v1/auth/login", bytes.NewBufferString(body))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()

	r.ServeHTTP(w, req)

	if w.Code != http.StatusForbidden {
		t.Errorf("expected 403, got %d", w.Code)
	}
}

// setup2FARouter creates a router with auth middleware and 2FA routes.
func setup2FARouter() (*gin.Engine, *testutil.MockUserRepo, *miniredis.Miniredis) {
	gin.SetMode(gin.TestMode)

	mr, _ := miniredis.Run()
	rdb := redis.NewClient(&redis.Options{Addr: mr.Addr()})

	mockRepo := testutil.NewMockUserRepo()
	scorer := fraud.NewAuthScorer(mockRepo, nil)
	smsService := sms.NewService("", "", "")
	h := NewAuthHandler(mockRepo, scorer, "test-secret", 4, rdb, smsService, service.NewEmailService("", "", "", "", ""), "http://localhost:3000")

	r := gin.New()
	auth := r.Group("/v1/auth")
	{
		auth.POST("/login", h.Login)
		auth.POST("/2fa/validate", h.Validate2FA)

		authed := auth.Group("", middleware.AuthRequired("test-secret", rdb))
		authed.POST("/2fa/setup", h.Setup2FA)
		authed.POST("/2fa/verify", h.Verify2FA)
		authed.POST("/2fa/disable", h.Disable2FA)
	}

	return r, mockRepo, mr
}

// login2FAAndGetToken logs in and returns the JWT token (for users without 2FA).
func login2FAAndGetToken(t *testing.T, r *gin.Engine, email, password string) string {
	t.Helper()
	body := fmt.Sprintf(`{"email":"%s","password":"%s"}`, email, password)
	req := httptest.NewRequest(http.MethodPost, "/v1/auth/login", bytes.NewBufferString(body))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)
	if w.Code != http.StatusOK {
		t.Fatalf("login failed: %d %s", w.Code, w.Body.String())
	}
	var resp map[string]interface{}
	json.Unmarshal(w.Body.Bytes(), &resp)
	return resp["token"].(string)
}

// login2FAAndComplete logs in a user with 2FA enabled, validates with TOTP, and returns the full JWT.
func login2FAAndComplete(t *testing.T, r *gin.Engine, email, password, totpSecret string) string {
	t.Helper()
	body := fmt.Sprintf(`{"email":"%s","password":"%s"}`, email, password)
	req := httptest.NewRequest(http.MethodPost, "/v1/auth/login", bytes.NewBufferString(body))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)
	if w.Code != http.StatusOK {
		t.Fatalf("login failed: %d %s", w.Code, w.Body.String())
	}
	var loginResp map[string]interface{}
	json.Unmarshal(w.Body.Bytes(), &loginResp)
	partialToken, ok := loginResp["partial_token"].(string)
	if !ok {
		t.Fatal("expected partial_token in login response")
	}
	code, err := totp.GenerateCode(totpSecret, time.Now())
	if err != nil {
		t.Fatalf("failed to generate TOTP code: %v", err)
	}
	body = fmt.Sprintf(`{"partial_token":"%s","code":"%s"}`, partialToken, code)
	req = httptest.NewRequest(http.MethodPost, "/v1/auth/2fa/validate", bytes.NewBufferString(body))
	req.Header.Set("Content-Type", "application/json")
	w = httptest.NewRecorder()
	r.ServeHTTP(w, req)
	if w.Code != http.StatusOK {
		t.Fatalf("2fa validate failed: %d %s", w.Code, w.Body.String())
	}
	var resp map[string]interface{}
	json.Unmarshal(w.Body.Bytes(), &resp)
	return resp["token"].(string)
}

func TestSetup2FA_Success(t *testing.T) {
	r, mockRepo, mr := setup2FARouter()
	defer mr.Close()

	hash, _ := bcrypt.GenerateFromPassword([]byte("Senha123"), 4)
	mockRepo.AddUser(&user.User{
		ID:           "user-2fa-1",
		Name:         "Test",
		Email:        "2fa@test.com",
		PasswordHash: string(hash),
		Role:         user.RoleBuyer,
		TrustScore:   50.0,
	})

	token := login2FAAndGetToken(t, r, "2fa@test.com", "Senha123")

	req := httptest.NewRequest(http.MethodPost, "/v1/auth/2fa/setup", nil)
	req.Header.Set("Authorization", "Bearer "+token)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d: %s", w.Code, w.Body.String())
	}

	var resp map[string]interface{}
	json.Unmarshal(w.Body.Bytes(), &resp)
	if resp["secret"] == nil || resp["secret"] == "" {
		t.Error("expected secret in response")
	}
	if resp["url"] == nil || resp["url"] == "" {
		t.Error("expected url in response")
	}
	codes, ok := resp["backup_codes"].([]interface{})
	if !ok || len(codes) != 8 {
		t.Errorf("expected 8 backup codes, got %v", resp["backup_codes"])
	}
}

func TestSetup2FA_AlreadyEnabled(t *testing.T) {
	r, mockRepo, mr := setup2FARouter()
	defer mr.Close()

	hash, _ := bcrypt.GenerateFromPassword([]byte("Senha123"), 4)
	secret := "JBSWY3DPEHPK3PXP"
	mockRepo.AddUser(&user.User{
		ID:           "user-2fa-2",
		Name:         "Test",
		Email:        "2fa2@test.com",
		PasswordHash: string(hash),
		Role:         user.RoleBuyer,
		TrustScore:   50.0,
		TOTPEnabled:  true,
		TOTPSecret:   &secret,
	})

	// Login returns partial token since 2FA is enabled, so we complete the 2FA flow
	token := login2FAAndComplete(t, r, "2fa2@test.com", "Senha123", secret)

	req := httptest.NewRequest(http.MethodPost, "/v1/auth/2fa/setup", nil)
	req.Header.Set("Authorization", "Bearer "+token)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusBadRequest {
		t.Errorf("expected 400, got %d: %s", w.Code, w.Body.String())
	}
}

func TestVerify2FA_ValidCode(t *testing.T) {
	r, mockRepo, mr := setup2FARouter()
	defer mr.Close()

	hash, _ := bcrypt.GenerateFromPassword([]byte("Senha123"), 4)
	mockRepo.AddUser(&user.User{
		ID:           "user-2fa-3",
		Name:         "Test",
		Email:        "2fa3@test.com",
		PasswordHash: string(hash),
		Role:         user.RoleBuyer,
		TrustScore:   50.0,
	})

	token := login2FAAndGetToken(t, r, "2fa3@test.com", "Senha123")

	// Setup 2FA first
	req := httptest.NewRequest(http.MethodPost, "/v1/auth/2fa/setup", nil)
	req.Header.Set("Authorization", "Bearer "+token)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)
	if w.Code != http.StatusOK {
		t.Fatalf("setup failed: %d %s", w.Code, w.Body.String())
	}

	var setupResp map[string]interface{}
	json.Unmarshal(w.Body.Bytes(), &setupResp)
	secret := setupResp["secret"].(string)

	// Generate valid TOTP code
	code, err := totp.GenerateCode(secret, time.Now())
	if err != nil {
		t.Fatalf("failed to generate TOTP code: %v", err)
	}

	// Verify with valid code
	body := fmt.Sprintf(`{"code":"%s"}`, code)
	req = httptest.NewRequest(http.MethodPost, "/v1/auth/2fa/verify", bytes.NewBufferString(body))
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Authorization", "Bearer "+token)
	w = httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Errorf("expected 200, got %d: %s", w.Code, w.Body.String())
	}
}

func TestVerify2FA_InvalidCode(t *testing.T) {
	r, mockRepo, mr := setup2FARouter()
	defer mr.Close()

	hash, _ := bcrypt.GenerateFromPassword([]byte("Senha123"), 4)
	mockRepo.AddUser(&user.User{
		ID:           "user-2fa-4",
		Name:         "Test",
		Email:        "2fa4@test.com",
		PasswordHash: string(hash),
		Role:         user.RoleBuyer,
		TrustScore:   50.0,
	})

	token := login2FAAndGetToken(t, r, "2fa4@test.com", "Senha123")

	// Setup 2FA
	req := httptest.NewRequest(http.MethodPost, "/v1/auth/2fa/setup", nil)
	req.Header.Set("Authorization", "Bearer "+token)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)
	if w.Code != http.StatusOK {
		t.Fatalf("setup failed: %d", w.Code)
	}

	// Verify with invalid code
	body := `{"code":"000000"}`
	req = httptest.NewRequest(http.MethodPost, "/v1/auth/2fa/verify", bytes.NewBufferString(body))
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Authorization", "Bearer "+token)
	w = httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusBadRequest {
		t.Errorf("expected 400, got %d: %s", w.Code, w.Body.String())
	}
}

func TestVerify2FA_NoSetup(t *testing.T) {
	r, mockRepo, mr := setup2FARouter()
	defer mr.Close()

	hash, _ := bcrypt.GenerateFromPassword([]byte("Senha123"), 4)
	mockRepo.AddUser(&user.User{
		ID:           "user-2fa-5",
		Name:         "Test",
		Email:        "2fa5@test.com",
		PasswordHash: string(hash),
		Role:         user.RoleBuyer,
		TrustScore:   50.0,
	})

	token := login2FAAndGetToken(t, r, "2fa5@test.com", "Senha123")

	body := `{"code":"123456"}`
	req := httptest.NewRequest(http.MethodPost, "/v1/auth/2fa/verify", bytes.NewBufferString(body))
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Authorization", "Bearer "+token)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusBadRequest {
		t.Errorf("expected 400, got %d: %s", w.Code, w.Body.String())
	}
}

func TestDisable2FA_CorrectPassword(t *testing.T) {
	r, mockRepo, mr := setup2FARouter()
	defer mr.Close()

	hash, _ := bcrypt.GenerateFromPassword([]byte("Senha123"), 4)
	secret := "JBSWY3DPEHPK3PXP"
	mockRepo.AddUser(&user.User{
		ID:           "user-2fa-6",
		Name:         "Test",
		Email:        "2fa6@test.com",
		PasswordHash: string(hash),
		Role:         user.RoleBuyer,
		TrustScore:   50.0,
		TOTPEnabled:  true,
		TOTPSecret:   &secret,
	})

	token := login2FAAndComplete(t, r, "2fa6@test.com", "Senha123", secret)

	body := `{"password":"Senha123"}`
	req := httptest.NewRequest(http.MethodPost, "/v1/auth/2fa/disable", bytes.NewBufferString(body))
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Authorization", "Bearer "+token)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Errorf("expected 200, got %d: %s", w.Code, w.Body.String())
	}
}

func TestDisable2FA_WrongPassword(t *testing.T) {
	r, mockRepo, mr := setup2FARouter()
	defer mr.Close()

	hash, _ := bcrypt.GenerateFromPassword([]byte("Senha123"), 4)
	secret := "JBSWY3DPEHPK3PXP"
	mockRepo.AddUser(&user.User{
		ID:           "user-2fa-7",
		Name:         "Test",
		Email:        "2fa7@test.com",
		PasswordHash: string(hash),
		Role:         user.RoleBuyer,
		TrustScore:   50.0,
		TOTPEnabled:  true,
		TOTPSecret:   &secret,
	})

	token := login2FAAndComplete(t, r, "2fa7@test.com", "Senha123", secret)

	body := `{"password":"WrongPass1"}`
	req := httptest.NewRequest(http.MethodPost, "/v1/auth/2fa/disable", bytes.NewBufferString(body))
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Authorization", "Bearer "+token)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusUnauthorized {
		t.Errorf("expected 401, got %d: %s", w.Code, w.Body.String())
	}
}

func TestLogin_With2FA_ReturnsPartialToken(t *testing.T) {
	r, mockRepo, mr := setup2FARouter()
	defer mr.Close()

	hash, _ := bcrypt.GenerateFromPassword([]byte("Senha123"), 4)
	secret := "JBSWY3DPEHPK3PXP" // A valid base32 secret
	mockRepo.AddUser(&user.User{
		ID:              "user-2fa-8",
		Name:            "Test",
		Email:           "2fa8@test.com",
		PasswordHash:    string(hash),
		Role:            user.RoleBuyer,
		TrustScore:      50.0,
		TOTPEnabled:     true,
		TOTPSecret:      &secret,
		TOTPBackupCodes: []string{"backup01", "backup02"},
	})

	body := `{"email":"2fa8@test.com","password":"Senha123"}`
	req := httptest.NewRequest(http.MethodPost, "/v1/auth/login", bytes.NewBufferString(body))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d: %s", w.Code, w.Body.String())
	}

	var resp map[string]interface{}
	json.Unmarshal(w.Body.Bytes(), &resp)
	if resp["requires_2fa"] != true {
		t.Error("expected requires_2fa=true")
	}
	if resp["partial_token"] == nil || resp["partial_token"] == "" {
		t.Error("expected partial_token in response")
	}
	if resp["token"] != nil {
		t.Error("expected no full token when 2FA is required")
	}
}

func TestValidate2FA_ValidTOTPCode(t *testing.T) {
	r, mockRepo, mr := setup2FARouter()
	defer mr.Close()

	hash, _ := bcrypt.GenerateFromPassword([]byte("Senha123"), 4)
	secret := "JBSWY3DPEHPK3PXP"
	mockRepo.AddUser(&user.User{
		ID:              "user-2fa-9",
		Name:            "Test",
		Email:           "2fa9@test.com",
		PasswordHash:    string(hash),
		Role:            user.RoleBuyer,
		TrustScore:      50.0,
		TOTPEnabled:     true,
		TOTPSecret:      &secret,
		TOTPBackupCodes: []string{"backup01"},
	})

	// Login to get partial token
	body := `{"email":"2fa9@test.com","password":"Senha123"}`
	req := httptest.NewRequest(http.MethodPost, "/v1/auth/login", bytes.NewBufferString(body))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	var loginResp map[string]interface{}
	json.Unmarshal(w.Body.Bytes(), &loginResp)
	partialToken := loginResp["partial_token"].(string)

	// Generate valid TOTP code
	code, err := totp.GenerateCode(secret, time.Now())
	if err != nil {
		t.Fatalf("failed to generate TOTP code: %v", err)
	}

	// Validate 2FA
	body = fmt.Sprintf(`{"partial_token":"%s","code":"%s"}`, partialToken, code)
	req = httptest.NewRequest(http.MethodPost, "/v1/auth/2fa/validate", bytes.NewBufferString(body))
	req.Header.Set("Content-Type", "application/json")
	w = httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d: %s", w.Code, w.Body.String())
	}

	var resp map[string]interface{}
	json.Unmarshal(w.Body.Bytes(), &resp)
	if resp["token"] == nil || resp["token"] == "" {
		t.Error("expected full JWT token")
	}
	if resp["user"] == nil {
		t.Error("expected user in response")
	}
}

func TestValidate2FA_InvalidCode(t *testing.T) {
	r, mockRepo, mr := setup2FARouter()
	defer mr.Close()

	hash, _ := bcrypt.GenerateFromPassword([]byte("Senha123"), 4)
	secret := "JBSWY3DPEHPK3PXP"
	mockRepo.AddUser(&user.User{
		ID:           "user-2fa-10",
		Name:         "Test",
		Email:        "2fa10@test.com",
		PasswordHash: string(hash),
		Role:         user.RoleBuyer,
		TrustScore:   50.0,
		TOTPEnabled:  true,
		TOTPSecret:   &secret,
	})

	// Login to get partial token
	body := `{"email":"2fa10@test.com","password":"Senha123"}`
	req := httptest.NewRequest(http.MethodPost, "/v1/auth/login", bytes.NewBufferString(body))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	var loginResp map[string]interface{}
	json.Unmarshal(w.Body.Bytes(), &loginResp)
	partialToken := loginResp["partial_token"].(string)

	// Validate with wrong code
	body = fmt.Sprintf(`{"partial_token":"%s","code":"000000"}`, partialToken)
	req = httptest.NewRequest(http.MethodPost, "/v1/auth/2fa/validate", bytes.NewBufferString(body))
	req.Header.Set("Content-Type", "application/json")
	w = httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusUnauthorized {
		t.Errorf("expected 401, got %d: %s", w.Code, w.Body.String())
	}
}

func TestValidate2FA_InvalidPartialToken(t *testing.T) {
	r, _, mr := setup2FARouter()
	defer mr.Close()

	body := `{"partial_token":"invalid.token.here","code":"123456"}`
	req := httptest.NewRequest(http.MethodPost, "/v1/auth/2fa/validate", bytes.NewBufferString(body))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusUnauthorized {
		t.Errorf("expected 401, got %d: %s", w.Code, w.Body.String())
	}
}

func TestValidate2FA_BackupCode(t *testing.T) {
	r, mockRepo, mr := setup2FARouter()
	defer mr.Close()

	hash, _ := bcrypt.GenerateFromPassword([]byte("Senha123"), 4)
	secret := "JBSWY3DPEHPK3PXP"
	mockRepo.AddUser(&user.User{
		ID:              "user-2fa-11",
		Name:            "Test",
		Email:           "2fa11@test.com",
		PasswordHash:    string(hash),
		Role:            user.RoleBuyer,
		TrustScore:      50.0,
		TOTPEnabled:     true,
		TOTPSecret:      &secret,
		TOTPBackupCodes: []string{"abc12345", "def67890"},
	})

	// Login to get partial token
	body := `{"email":"2fa11@test.com","password":"Senha123"}`
	req := httptest.NewRequest(http.MethodPost, "/v1/auth/login", bytes.NewBufferString(body))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	var loginResp map[string]interface{}
	json.Unmarshal(w.Body.Bytes(), &loginResp)
	partialToken := loginResp["partial_token"].(string)

	// Validate with backup code
	body = fmt.Sprintf(`{"partial_token":"%s","code":"abc12345"}`, partialToken)
	req = httptest.NewRequest(http.MethodPost, "/v1/auth/2fa/validate", bytes.NewBufferString(body))
	req.Header.Set("Content-Type", "application/json")
	w = httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d: %s", w.Code, w.Body.String())
	}

	var resp map[string]interface{}
	json.Unmarshal(w.Body.Bytes(), &resp)
	if resp["token"] == nil {
		t.Error("expected full JWT token")
	}

	// Verify backup code was consumed — try same code again
	// Need to login again to get a new partial token
	body = `{"email":"2fa11@test.com","password":"Senha123"}`
	req = httptest.NewRequest(http.MethodPost, "/v1/auth/login", bytes.NewBufferString(body))
	req.Header.Set("Content-Type", "application/json")
	w = httptest.NewRecorder()
	r.ServeHTTP(w, req)

	json.Unmarshal(w.Body.Bytes(), &loginResp)
	partialToken = loginResp["partial_token"].(string)

	body = fmt.Sprintf(`{"partial_token":"%s","code":"abc12345"}`, partialToken)
	req = httptest.NewRequest(http.MethodPost, "/v1/auth/2fa/validate", bytes.NewBufferString(body))
	req.Header.Set("Content-Type", "application/json")
	w = httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusUnauthorized {
		t.Errorf("expected 401 for consumed backup code, got %d: %s", w.Code, w.Body.String())
	}
}

func TestPasswordValidation(t *testing.T) {
	tests := []struct {
		password string
		valid    bool
	}{
		{"short", false},
		{"nouppercase1", false},
		{"NOLOWERCASE1", false},
		{"NoDigitsHere", false},
		{"Valid1Pass", true},
		{"Abc12345", true},
	}

	for _, tc := range tests {
		result := validatePasswordStrength(tc.password)
		if result != tc.valid {
			t.Errorf("validatePasswordStrength(%q) = %v, want %v", tc.password, result, tc.valid)
		}
	}
}

// setupVerificationRouter creates a router with auth middleware and all verification routes.
func setupVerificationRouter() (*gin.Engine, *testutil.MockUserRepo, *miniredis.Miniredis, *redis.Client) {
	gin.SetMode(gin.TestMode)

	mr, _ := miniredis.Run()
	rdb := redis.NewClient(&redis.Options{Addr: mr.Addr()})

	mockRepo := testutil.NewMockUserRepo()
	scorer := fraud.NewAuthScorer(mockRepo, nil)
	smsService := sms.NewService("", "", "")
	h := NewAuthHandler(mockRepo, scorer, "test-secret", 4, rdb, smsService, service.NewEmailService("", "", "", "", ""), "http://localhost:3000")

	r := gin.New()
	auth := r.Group("/v1/auth")
	{
		auth.POST("/register", h.Register)
		auth.POST("/login", h.Login)
		auth.POST("/verify-email/send", middleware.AuthRequired("test-secret", rdb), h.SendVerificationEmail)
		auth.GET("/verify-email", h.VerifyEmail)
		auth.POST("/verify-phone/send", middleware.AuthRequired("test-secret", rdb), h.SendPhoneVerification)
		auth.POST("/verify-phone", middleware.AuthRequired("test-secret", rdb), h.VerifyPhone)
		auth.GET("/verification-status", middleware.AuthRequired("test-secret", rdb), h.GetVerificationStatus)
	}

	return r, mockRepo, mr, rdb
}

// loginAndGetToken logs in a user and returns the JWT token.
func loginAndGetToken(t *testing.T, r *gin.Engine, email, password string) string {
	t.Helper()
	body := fmt.Sprintf(`{"email":"%s","password":"%s"}`, email, password)
	req := httptest.NewRequest(http.MethodPost, "/v1/auth/login", bytes.NewBufferString(body))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)
	if w.Code != http.StatusOK {
		t.Fatalf("login failed: %d %s", w.Code, w.Body.String())
	}
	var resp map[string]interface{}
	json.Unmarshal(w.Body.Bytes(), &resp)
	return resp["token"].(string)
}

func TestRegister_IncludesPhoneInResponse(t *testing.T) {
	r, _, mr := setupTestRouter()
	defer mr.Close()

	body := `{"name":"Maria","email":"maria@test.com","cpf":"52998224725","password":"Senha123","phone_number":"+5511988887777"}`
	req := httptest.NewRequest(http.MethodPost, "/v1/auth/register", bytes.NewBufferString(body))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusCreated {
		t.Fatalf("expected 201, got %d: %s", w.Code, w.Body.String())
	}

	var resp map[string]interface{}
	json.Unmarshal(w.Body.Bytes(), &resp)
	userResp := resp["user"].(map[string]interface{})
	if userResp["phone_number"] != "+5511988887777" {
		t.Errorf("expected phone_number +5511988887777, got %v", userResp["phone_number"])
	}
	if userResp["phone_verified"] != false {
		t.Errorf("expected phone_verified false, got %v", userResp["phone_verified"])
	}
}

func TestRegister_InvalidPhone(t *testing.T) {
	r, _, mr := setupTestRouter()
	defer mr.Close()

	body := `{"name":"João","email":"joao2@test.com","cpf":"52998224725","password":"Senha123","phone_number":"11999999999"}`
	req := httptest.NewRequest(http.MethodPost, "/v1/auth/register", bytes.NewBufferString(body))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusBadRequest {
		t.Errorf("expected 400 for invalid phone, got %d: %s", w.Code, w.Body.String())
	}
}

func TestVerificationStatus(t *testing.T) {
	r, mockRepo, mr, _ := setupVerificationRouter()
	defer mr.Close()

	phone := "+5511999999999"
	hash, _ := bcrypt.GenerateFromPassword([]byte("Senha123"), 4)
	mockRepo.AddUser(&user.User{
		ID:           "user-v1",
		Name:         "Test",
		Email:        "verify@test.com",
		PasswordHash: string(hash),
		Role:         user.RoleBuyer,
		TrustScore:   50.0,
		PhoneNumber:  &phone,
	})

	token := loginAndGetToken(t, r, "verify@test.com", "Senha123")

	req := httptest.NewRequest(http.MethodGet, "/v1/auth/verification-status", nil)
	req.Header.Set("Authorization", "Bearer "+token)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d: %s", w.Code, w.Body.String())
	}

	var resp map[string]interface{}
	json.Unmarshal(w.Body.Bytes(), &resp)
	if resp["email_verified"] != false {
		t.Errorf("expected email_verified false, got %v", resp["email_verified"])
	}
	if resp["phone_verified"] != false {
		t.Errorf("expected phone_verified false, got %v", resp["phone_verified"])
	}
}

func TestSendVerificationEmail_And_VerifyEmail(t *testing.T) {
	r, mockRepo, mr, _ := setupVerificationRouter()
	defer mr.Close()

	hash, _ := bcrypt.GenerateFromPassword([]byte("Senha123"), 4)
	mockRepo.AddUser(&user.User{
		ID:           "user-e1",
		Name:         "Test",
		Email:        "email@test.com",
		PasswordHash: string(hash),
		Role:         user.RoleBuyer,
		TrustScore:   50.0,
	})

	token := loginAndGetToken(t, r, "email@test.com", "Senha123")

	// Send verification email
	req := httptest.NewRequest(http.MethodPost, "/v1/auth/verify-email/send", nil)
	req.Header.Set("Authorization", "Bearer "+token)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("send email: expected 200, got %d: %s", w.Code, w.Body.String())
	}

	var sendResp map[string]interface{}
	json.Unmarshal(w.Body.Bytes(), &sendResp)
	verifyToken, ok := sendResp["token"].(string)
	if !ok || verifyToken == "" {
		t.Fatal("expected token in send email response")
	}

	// Verify email with the token
	req = httptest.NewRequest(http.MethodGet, "/v1/auth/verify-email?token="+verifyToken, nil)
	w = httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Errorf("verify email: expected 200, got %d: %s", w.Code, w.Body.String())
	}
}

func TestSendVerificationEmail_AlreadyVerified(t *testing.T) {
	r, mockRepo, mr, _ := setupVerificationRouter()
	defer mr.Close()

	hash, _ := bcrypt.GenerateFromPassword([]byte("Senha123"), 4)
	mockRepo.AddUser(&user.User{
		ID:            "user-e2",
		Name:          "Test",
		Email:         "verified@test.com",
		PasswordHash:  string(hash),
		Role:          user.RoleBuyer,
		TrustScore:    50.0,
		EmailVerified: true,
	})

	token := loginAndGetToken(t, r, "verified@test.com", "Senha123")

	req := httptest.NewRequest(http.MethodPost, "/v1/auth/verify-email/send", nil)
	req.Header.Set("Authorization", "Bearer "+token)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusBadRequest {
		t.Errorf("expected 400 for already verified, got %d: %s", w.Code, w.Body.String())
	}
}

func TestSendPhoneVerification_And_VerifyPhone(t *testing.T) {
	r, mockRepo, mr, rdb := setupVerificationRouter()
	defer mr.Close()

	phone := "+5511999999999"
	hash, _ := bcrypt.GenerateFromPassword([]byte("Senha123"), 4)
	mockRepo.AddUser(&user.User{
		ID:           "user-p1",
		Name:         "Test",
		Email:        "phone@test.com",
		PasswordHash: string(hash),
		Role:         user.RoleBuyer,
		TrustScore:   50.0,
		PhoneNumber:  &phone,
	})

	token := loginAndGetToken(t, r, "phone@test.com", "Senha123")

	// Send SMS code
	req := httptest.NewRequest(http.MethodPost, "/v1/auth/verify-phone/send", nil)
	req.Header.Set("Authorization", "Bearer "+token)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("send SMS: expected 200, got %d: %s", w.Code, w.Body.String())
	}

	// Retrieve the code from Redis directly (since SMS is in dev mode, code is stored in Redis)
	codeKey := fmt.Sprintf("phone_verify_code:%s", "user-p1")
	code, err := rdb.Get(context.Background(), codeKey).Result()
	if err != nil {
		t.Fatalf("failed to get code from redis: %v", err)
	}
	if len(code) != 6 {
		t.Fatalf("expected 6-digit code, got %q", code)
	}

	// Verify phone with the code
	body := fmt.Sprintf(`{"code":"%s"}`, code)
	req = httptest.NewRequest(http.MethodPost, "/v1/auth/verify-phone", bytes.NewBufferString(body))
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Authorization", "Bearer "+token)
	w = httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Errorf("verify phone: expected 200, got %d: %s", w.Code, w.Body.String())
	}
}

func TestVerifyPhone_WrongCode(t *testing.T) {
	r, mockRepo, mr, _ := setupVerificationRouter()
	defer mr.Close()

	phone := "+5511999999999"
	hash, _ := bcrypt.GenerateFromPassword([]byte("Senha123"), 4)
	mockRepo.AddUser(&user.User{
		ID:           "user-p2",
		Name:         "Test",
		Email:        "phone2@test.com",
		PasswordHash: string(hash),
		Role:         user.RoleBuyer,
		TrustScore:   50.0,
		PhoneNumber:  &phone,
	})

	token := loginAndGetToken(t, r, "phone2@test.com", "Senha123")

	// Send SMS code first
	req := httptest.NewRequest(http.MethodPost, "/v1/auth/verify-phone/send", nil)
	req.Header.Set("Authorization", "Bearer "+token)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("send SMS: expected 200, got %d", w.Code)
	}

	// Try wrong code
	body := `{"code":"000000"}`
	req = httptest.NewRequest(http.MethodPost, "/v1/auth/verify-phone", bytes.NewBufferString(body))
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Authorization", "Bearer "+token)
	w = httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusBadRequest {
		t.Errorf("wrong code: expected 400, got %d: %s", w.Code, w.Body.String())
	}
}

func TestSendPhoneVerification_RateLimit(t *testing.T) {
	r, mockRepo, mr, _ := setupVerificationRouter()
	defer mr.Close()

	phone := "+5511999999999"
	hash, _ := bcrypt.GenerateFromPassword([]byte("Senha123"), 4)
	mockRepo.AddUser(&user.User{
		ID:           "user-p3",
		Name:         "Test",
		Email:        "phone3@test.com",
		PasswordHash: string(hash),
		Role:         user.RoleBuyer,
		TrustScore:   50.0,
		PhoneNumber:  &phone,
	})

	token := loginAndGetToken(t, r, "phone3@test.com", "Senha123")

	// First SMS — should succeed
	req := httptest.NewRequest(http.MethodPost, "/v1/auth/verify-phone/send", nil)
	req.Header.Set("Authorization", "Bearer "+token)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("first send: expected 200, got %d", w.Code)
	}

	// Second SMS immediately — should be rate limited
	req = httptest.NewRequest(http.MethodPost, "/v1/auth/verify-phone/send", nil)
	req.Header.Set("Authorization", "Bearer "+token)
	w = httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusTooManyRequests {
		t.Errorf("rate limit: expected 429, got %d: %s", w.Code, w.Body.String())
	}
}

func TestSendPhoneVerification_AlreadyVerified(t *testing.T) {
	r, mockRepo, mr, _ := setupVerificationRouter()
	defer mr.Close()

	phone := "+5511999999999"
	hash, _ := bcrypt.GenerateFromPassword([]byte("Senha123"), 4)
	mockRepo.AddUser(&user.User{
		ID:            "user-p4",
		Name:          "Test",
		Email:         "phone4@test.com",
		PasswordHash:  string(hash),
		Role:          user.RoleBuyer,
		TrustScore:    50.0,
		PhoneNumber:   &phone,
		PhoneVerified: true,
	})

	token := loginAndGetToken(t, r, "phone4@test.com", "Senha123")

	req := httptest.NewRequest(http.MethodPost, "/v1/auth/verify-phone/send", nil)
	req.Header.Set("Authorization", "Bearer "+token)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusBadRequest {
		t.Errorf("already verified: expected 400, got %d: %s", w.Code, w.Body.String())
	}
}

func TestVerifyPhone_ExpiredCode(t *testing.T) {
	r, mockRepo, mr, _ := setupVerificationRouter()
	defer mr.Close()

	phone := "+5511999999999"
	hash, _ := bcrypt.GenerateFromPassword([]byte("Senha123"), 4)
	mockRepo.AddUser(&user.User{
		ID:           "user-p5",
		Name:         "Test",
		Email:        "phone5@test.com",
		PasswordHash: string(hash),
		Role:         user.RoleBuyer,
		TrustScore:   50.0,
		PhoneNumber:  &phone,
	})

	token := loginAndGetToken(t, r, "phone5@test.com", "Senha123")

	// Try to verify without ever requesting a code
	body := `{"code":"123456"}`
	req := httptest.NewRequest(http.MethodPost, "/v1/auth/verify-phone", bytes.NewBufferString(body))
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Authorization", "Bearer "+token)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusBadRequest {
		t.Errorf("expired/no code: expected 400, got %d: %s", w.Code, w.Body.String())
	}
}
