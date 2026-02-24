package service

import (
	"fmt"
	"log/slog"
	"net/smtp"
	"strings"
)

type EmailService struct {
	host     string
	port     string
	username string
	password string
	from     string
}

func NewEmailService(host, port, username, password, from string) *EmailService {
	return &EmailService{
		host:     host,
		port:     port,
		username: username,
		password: password,
		from:     from,
	}
}

func (s *EmailService) IsConfigured() bool {
	return s.host != "" && s.username != "" && s.password != ""
}

func (s *EmailService) Send(to, subject, htmlBody string) error {
	if !s.IsConfigured() {
		slog.Info("Email não configurado, pulando envio", "to", to)
		return nil
	}

	headers := []string{
		"MIME-Version: 1.0",
		"Content-Type: text/html; charset=UTF-8",
		fmt.Sprintf("From: Ticketify <%s>", s.from),
		fmt.Sprintf("To: %s", to),
		fmt.Sprintf("Subject: %s", subject),
	}

	msg := []byte(strings.Join(headers, "\r\n") + "\r\n\r\n" + htmlBody)

	auth := smtp.PlainAuth("", s.username, s.password, s.host)
	addr := fmt.Sprintf("%s:%s", s.host, s.port)

	if err := smtp.SendMail(addr, auth, s.from, []string{to}, msg); err != nil {
		slog.Error("Erro ao enviar email", "to", to, "error", err)
		return err
	}

	slog.Info("Email enviado", "to", to, "subject", subject)
	return nil
}

func (s *EmailService) SendOrderConfirmation(to, orderID string, amount float64) {
	subject := "Pedido confirmado - Ticketify"
	body := fmt.Sprintf(`
		<h2>Pedido Confirmado!</h2>
		<p>Seu pedido <strong>%s</strong> foi aprovado.</p>
		<p>Valor: <strong>R$ %.2f</strong></p>
		<p>Acesse seus ingressos na plataforma Ticketify.</p>
		<hr>
		<p style="color: #666; font-size: 12px;">Ticketify - Sua plataforma de ingressos</p>
	`, orderID[:8], amount)
	s.Send(to, subject, body)
}

func (s *EmailService) SendTicketEmail(to, eventName, ticketCode string) {
	subject := fmt.Sprintf("Seu ingresso para %s - Ticketify", eventName)
	body := fmt.Sprintf(`
		<h2>Seu Ingresso</h2>
		<p>Evento: <strong>%s</strong></p>
		<p>Código: <strong style="font-family: monospace; font-size: 18px;">%s</strong></p>
		<p>Apresente este código na entrada do evento.</p>
		<hr>
		<p style="color: #666; font-size: 12px;">Ticketify - Sua plataforma de ingressos</p>
	`, eventName, ticketCode)
	s.Send(to, subject, body)
}

func (s *EmailService) SendWaitlistNotification(to, eventID string) {
	subject := "Vaga disponível na Lista de Espera - Ticketify"
	body := fmt.Sprintf(`
		<h2>Boa notícia!</h2>
		<p>Uma vaga se abriu para o evento que você está na lista de espera.</p>
		<p>Acesse a plataforma Ticketify para garantir seu ingresso.</p>
		<p><em>Esta oferta é válida por 24 horas.</em></p>
		<hr>
		<p style="color: #666; font-size: 12px;">Ticketify - Sua plataforma de ingressos</p>
	`)
	_ = eventID // Used for link in production
	s.Send(to, subject, body)
}

func (s *EmailService) SendAlertNotification(to, title, message, severity string) {
	subject := fmt.Sprintf("[%s] %s - Ticketify Admin", severity, title)
	body := fmt.Sprintf(`
		<h2>Alerta: %s</h2>
		<p><strong>Severidade:</strong> %s</p>
		<p>%s</p>
		<hr>
		<p style="color: #666; font-size: 12px;">Ticketify Admin Alert</p>
	`, title, severity, message)
	s.Send(to, subject, body)
}
