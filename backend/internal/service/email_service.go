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

func (s *EmailService) SendOrderConfirmationDetailed(to, orderID string, amount float64, eventName, eventDate, eventVenue, ticketType string, quantity int) {
	subject := fmt.Sprintf("Pedido confirmado - %s - Ticketify", eventName)
	body := fmt.Sprintf(`
		<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
			<div style="background-color: #534AB7; padding: 20px; text-align: center;">
				<h1 style="color: #ffffff; margin: 0;">Ticketify</h1>
			</div>
			<div style="padding: 30px; background-color: #ffffff;">
				<h2 style="color: #1a1a1a;">Pedido Confirmado!</h2>
				<p>Seu pagamento foi aprovado e seus ingressos já estão disponíveis.</p>

				<div style="background-color: #f3f4f6; border-radius: 8px; padding: 20px; margin: 20px 0;">
					<h3 style="color: #534AB7; margin-top: 0;">Detalhes do Pedido</h3>
					<table style="width: 100%%; border-collapse: collapse;">
						<tr>
							<td style="padding: 8px 0; color: #666;">Pedido:</td>
							<td style="padding: 8px 0; text-align: right; font-weight: bold;">#%s</td>
						</tr>
						<tr>
							<td style="padding: 8px 0; color: #666;">Evento:</td>
							<td style="padding: 8px 0; text-align: right; font-weight: bold;">%s</td>
						</tr>
						<tr>
							<td style="padding: 8px 0; color: #666;">Data:</td>
							<td style="padding: 8px 0; text-align: right;">%s</td>
						</tr>
						<tr>
							<td style="padding: 8px 0; color: #666;">Local:</td>
							<td style="padding: 8px 0; text-align: right;">%s</td>
						</tr>
						<tr>
							<td style="padding: 8px 0; color: #666;">Tipo:</td>
							<td style="padding: 8px 0; text-align: right;">%s</td>
						</tr>
						<tr>
							<td style="padding: 8px 0; color: #666;">Quantidade:</td>
							<td style="padding: 8px 0; text-align: right;">%d ingresso(s)</td>
						</tr>
						<tr style="border-top: 1px solid #ddd;">
							<td style="padding: 12px 0; color: #666; font-size: 16px;">Total:</td>
							<td style="padding: 12px 0; text-align: right; font-weight: bold; font-size: 16px; color: #534AB7;">R$ %.2f</td>
						</tr>
					</table>
				</div>

				<p>Você receberá um email separado com o código de cada ingresso.</p>
				<p>Acesse a plataforma Ticketify para visualizar e gerenciar seus ingressos.</p>
			</div>
			<div style="padding: 15px; text-align: center; background-color: #f9fafb;">
				<p style="color: #9ca3af; font-size: 12px; margin: 0;">Ticketify - Sua plataforma de ingressos</p>
			</div>
		</div>
	`, orderID[:8], eventName, eventDate, eventVenue, ticketType, quantity, amount)
	s.Send(to, subject, body)
}

func (s *EmailService) SendTicketEmail(to, eventName, ticketCode string) {
	subject := fmt.Sprintf("Seu ingresso para %s - Ticketify", eventName)
	body := fmt.Sprintf(`
		<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
			<div style="background-color: #534AB7; padding: 20px; text-align: center;">
				<h1 style="color: #ffffff; margin: 0;">Ticketify</h1>
			</div>
			<div style="padding: 30px; background-color: #ffffff;">
				<h2 style="color: #1a1a1a;">Seu Ingresso</h2>
				<p>Evento: <strong>%s</strong></p>
				<div style="background-color: #f3f4f6; border-radius: 8px; padding: 20px; margin: 20px 0; text-align: center;">
					<p style="color: #666; margin: 0 0 8px 0;">Código do ingresso:</p>
					<p style="font-family: monospace; font-size: 22px; font-weight: bold; color: #534AB7; margin: 0; letter-spacing: 2px;">%s</p>
				</div>
				<p>Apresente este código na entrada do evento.</p>
				<p>Você também pode acessar seus ingressos na plataforma Ticketify.</p>
			</div>
			<div style="padding: 15px; text-align: center; background-color: #f9fafb;">
				<p style="color: #9ca3af; font-size: 12px; margin: 0;">Ticketify - Sua plataforma de ingressos</p>
			</div>
		</div>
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

func (s *EmailService) SendVerificationEmail(to, name, verifyURL string) {
	subject := "Verifique seu email - Ticketify"
	firstName := strings.SplitN(name, " ", 2)[0]
	body := fmt.Sprintf(`
		<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
			<div style="background-color: #534AB7; padding: 20px; text-align: center;">
				<h1 style="color: #ffffff; margin: 0;">Ticketify</h1>
			</div>
			<div style="padding: 30px; background-color: #ffffff;">
				<h2 style="color: #1a1a1a;">Olá, %s!</h2>
				<p>Para completar seu cadastro e poder realizar compras, confirme seu endereço de email clicando no botão abaixo:</p>
				<div style="text-align: center; margin: 30px 0;">
					<a href="%s" style="background-color: #534AB7; color: #ffffff; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: bold; font-size: 16px;">Verificar Email</a>
				</div>
				<p style="color: #666; font-size: 14px;">Se o botão não funcionar, copie e cole o link abaixo no seu navegador:</p>
				<p style="color: #534AB7; font-size: 12px; word-break: break-all;">%s</p>
				<p style="color: #999; font-size: 12px;">Este link expira em 1 hora.</p>
			</div>
			<div style="padding: 15px; text-align: center; background-color: #f9fafb;">
				<p style="color: #9ca3af; font-size: 12px; margin: 0;">Ticketify - Sua plataforma de ingressos</p>
			</div>
		</div>
	`, firstName, verifyURL, verifyURL)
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
