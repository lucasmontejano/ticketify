package config

import (
	"fmt"
	"log/slog"
	"os"
	"strconv"
	"strings"
)

type Config struct {
	Port                    string
	DatabaseURL             string
	RedisURL                string
	JWTSecret               string
	FrontendURL             string
	Env                     string
	BcryptCost              int
	MercadoPagoAccessToken  string
	MercadoPagoWebhookSecret string
	SMTPHost                 string
	SMTPPort                 string
	SMTPUsername              string
	SMTPPassword              string
	SMTPFrom                  string
	UploadProvider            string // "local" or "s3"
	UploadLocalPath           string
	AWSS3Bucket               string
	AWSS3Region               string
	AWSS3Endpoint             string
	TurnstileSecretKey        string
	TwilioAccountSID          string
	TwilioAuthToken           string
	TwilioPhoneNumber         string
	AllowedOrigins            []string
}

func Load() (*Config, error) {
	cfg := &Config{
		Port:        getEnv("PORT", "8080"),
		DatabaseURL: os.Getenv("DATABASE_URL"),
		RedisURL:    getEnv("REDIS_URL", "redis://localhost:6379"),
		JWTSecret:   os.Getenv("JWT_SECRET"),
		FrontendURL: getEnv("FRONTEND_URL", "http://localhost:3000"),
		Env:         getEnv("ENV", "development"),
		BcryptCost:              getEnvInt("BCRYPT_COST", 12),
		MercadoPagoAccessToken:  os.Getenv("MERCADOPAGO_ACCESS_TOKEN"),
		MercadoPagoWebhookSecret: os.Getenv("MERCADOPAGO_WEBHOOK_SECRET"),
		SMTPHost:                 os.Getenv("SMTP_HOST"),
		SMTPPort:                 getEnv("SMTP_PORT", "587"),
		SMTPUsername:              os.Getenv("SMTP_USERNAME"),
		SMTPPassword:              os.Getenv("SMTP_PASSWORD"),
		SMTPFrom:                  getEnv("SMTP_FROM", "noreply@ticketify.com.br"),
		UploadProvider:            getEnv("UPLOAD_PROVIDER", "local"),
		UploadLocalPath:           getEnv("UPLOAD_LOCAL_PATH", "./uploads"),
		AWSS3Bucket:               os.Getenv("AWS_S3_BUCKET"),
		AWSS3Region:               getEnv("AWS_S3_REGION", "us-east-1"),
		AWSS3Endpoint:             os.Getenv("AWS_S3_ENDPOINT"),
		TurnstileSecretKey:        os.Getenv("TURNSTILE_SECRET_KEY"),
		TwilioAccountSID:          os.Getenv("TWILIO_ACCOUNT_SID"),
		TwilioAuthToken:           os.Getenv("TWILIO_AUTH_TOKEN"),
		TwilioPhoneNumber:         os.Getenv("TWILIO_PHONE_NUMBER"),
	}

	// Parse allowed origins from comma-separated env var
	if origins := os.Getenv("CORS_ALLOWED_ORIGINS"); origins != "" {
		for _, o := range strings.Split(origins, ",") {
			if trimmed := strings.TrimSpace(o); trimmed != "" {
				cfg.AllowedOrigins = append(cfg.AllowedOrigins, trimmed)
			}
		}
	}
	// Always include FrontendURL in allowed origins
	if cfg.FrontendURL != "" {
		found := false
		for _, o := range cfg.AllowedOrigins {
			if o == cfg.FrontendURL {
				found = true
				break
			}
		}
		if !found {
			cfg.AllowedOrigins = append(cfg.AllowedOrigins, cfg.FrontendURL)
		}
	}

	if cfg.DatabaseURL == "" {
		return nil, fmt.Errorf("DATABASE_URL é obrigatório")
	}
	if cfg.JWTSecret == "" {
		return nil, fmt.Errorf("JWT_SECRET é obrigatório")
	}

	// Production security warnings
	if cfg.Env == "production" {
		weakSecrets := []string{"troque-por-uma-chave-segura", "secret", "changeme", "123456"}
		for _, weak := range weakSecrets {
			if cfg.JWTSecret == weak {
				slog.Warn("SEGURANCA: JWT_SECRET esta usando um valor fraco/padrao. Troque por uma chave forte em producao!")
				break
			}
		}
		if len(cfg.JWTSecret) < 32 {
			slog.Warn("SEGURANCA: JWT_SECRET deve ter pelo menos 32 caracteres em producao")
		}
		if cfg.BcryptCost < 12 {
			slog.Warn("SEGURANCA: BCRYPT_COST deve ser >= 12 em producao", "current", cfg.BcryptCost)
		}
	}

	return cfg, nil
}

func getEnv(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}

func getEnvInt(key string, fallback int) int {
	if v := os.Getenv(key); v != "" {
		if i, err := strconv.Atoi(v); err == nil {
			return i
		}
	}
	return fallback
}
