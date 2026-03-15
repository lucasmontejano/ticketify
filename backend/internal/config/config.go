package config

import (
	"fmt"
	"os"
	"strconv"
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

	if cfg.DatabaseURL == "" {
		return nil, fmt.Errorf("DATABASE_URL é obrigatório")
	}
	if cfg.JWTSecret == "" {
		return nil, fmt.Errorf("JWT_SECRET é obrigatório")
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
