package transfer

import "time"

type Transfer struct {
	ID            string    `json:"id"`
	TicketID      string    `json:"ticket_id"`
	FromUserID    string    `json:"from_user_id"`
	ToUserID      string    `json:"to_user_id"`
	TransferredAt time.Time `json:"transferred_at"`
}

type TransferRequest struct {
	CPF string `json:"cpf" binding:"required" example:"12345678909"`
}
