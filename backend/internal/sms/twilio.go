package sms

import (
	"context"
	"fmt"
	"log/slog"
	"net/http"
	"net/url"
	"strings"
)

type Service struct {
	accountSID  string
	authToken   string
	phoneNumber string
	devMode     bool
}

func NewService(accountSID, authToken, phoneNumber string) *Service {
	devMode := accountSID == "" || authToken == ""
	if devMode {
		slog.Info("SMS Service em modo desenvolvimento (sem credenciais Twilio)")
	}
	return &Service{
		accountSID:  accountSID,
		authToken:   authToken,
		phoneNumber: phoneNumber,
		devMode:     devMode,
	}
}

func (s *Service) SendSMS(ctx context.Context, to, body string) error {
	if s.devMode {
		slog.Info("SMS (dev mode)", "to", to, "body", body)
		fmt.Printf("\n========== SMS para %s ==========\n%s\n==================================\n\n", to, body)
		return nil
	}

	apiURL := fmt.Sprintf("https://api.twilio.com/2010-04-01/Accounts/%s/Messages.json", s.accountSID)

	data := url.Values{}
	data.Set("To", to)
	data.Set("From", s.phoneNumber)
	data.Set("Body", body)

	req, err := http.NewRequestWithContext(ctx, http.MethodPost, apiURL, strings.NewReader(data.Encode()))
	if err != nil {
		return fmt.Errorf("erro ao criar requisição SMS: %w", err)
	}

	req.SetBasicAuth(s.accountSID, s.authToken)
	req.Header.Set("Content-Type", "application/x-www-form-urlencoded")

	resp, err := http.DefaultClient.Do(req)
	if err != nil {
		return fmt.Errorf("erro ao enviar SMS: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode >= 400 {
		return fmt.Errorf("erro Twilio: status %d", resp.StatusCode)
	}

	return nil
}
