package handler

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/alicebob/miniredis/v2"
	"github.com/gin-gonic/gin"
	"github.com/redis/go-redis/v9"
	"github.com/ticketify/ticketify-api/internal/domain/user"
	"github.com/ticketify/ticketify-api/internal/fraud"
	"github.com/ticketify/ticketify-api/internal/testutil"
	"golang.org/x/crypto/bcrypt"
)

func setupTestRouter() (*gin.Engine, *testutil.MockUserRepo, *miniredis.Miniredis) {
	gin.SetMode(gin.TestMode)

	mr, _ := miniredis.Run()
	rdb := redis.NewClient(&redis.Options{Addr: mr.Addr()})

	mockRepo := testutil.NewMockUserRepo()
	scorer := fraud.NewAuthScorer(mockRepo, nil)
	handler := NewAuthHandler(mockRepo, scorer, "test-secret", 4, rdb)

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

	body := `{"name":"João Silva","email":"joao@test.com","cpf":"52998224725","password":"Senha123"}`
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

	body := `{"name":"João Silva","email":"joao@test.com","cpf":"52998224725","password":"Senha123"}`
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

	body := `{"name":"João Silva","email":"joao@test.com","cpf":"00000000000","password":"Senha123"}`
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

	body := `{"name":"João Silva","email":"joao@test.com","cpf":"52998224725","password":"senhafraca"}`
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

	body := `{"name":"Bot","email":"bot@test.com","cpf":"52998224725","password":"Senha123"}`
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
