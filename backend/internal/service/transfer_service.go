package service

import (
	"context"
	"fmt"
	"time"

	"github.com/ticketify/ticketify-api/internal/domain/ticket"
	"github.com/ticketify/ticketify-api/internal/domain/transfer"
	"github.com/ticketify/ticketify-api/internal/domain/user"
)

type TransferService struct {
	transferRepo transfer.Repository
	ticketRepo   ticket.Repository
	userRepo     user.Repository
}

func NewTransferService(transferRepo transfer.Repository, ticketRepo ticket.Repository, userRepo user.Repository) *TransferService {
	return &TransferService{
		transferRepo: transferRepo,
		ticketRepo:   ticketRepo,
		userRepo:     userRepo,
	}
}

func (s *TransferService) TransferTicket(ctx context.Context, ticketID, senderID, recipientCPF string) (*transfer.Transfer, error) {
	// Verify ticket exists
	t, err := s.ticketRepo.FindByID(ctx, ticketID)
	if err != nil {
		return nil, fmt.Errorf("erro ao buscar ingresso: %w", err)
	}
	if t == nil {
		return nil, fmt.Errorf("ingresso não encontrado")
	}

	// Verify ownership
	if t.UserID != senderID {
		return nil, fmt.Errorf("ingresso não pertence ao usuário")
	}

	// Verify not already used
	if t.IsUsed {
		return nil, fmt.Errorf("ingresso já foi utilizado")
	}

	// Verify not already transferred
	if t.IsTransferred {
		return nil, fmt.Errorf("ingresso já foi transferido")
	}

	// Verify event is in the future
	if t.Event != nil && t.Event.EventDate.Before(time.Now()) {
		return nil, fmt.Errorf("não é possível transferir ingresso de evento passado")
	}

	// Find recipient by CPF
	recipient, err := s.userRepo.FindByCPF(ctx, recipientCPF)
	if err != nil {
		return nil, fmt.Errorf("erro ao buscar destinatário: %w", err)
	}
	if recipient == nil {
		return nil, fmt.Errorf("destinatário não encontrado com o CPF informado")
	}

	// Prevent self-transfer
	if recipient.ID == senderID {
		return nil, fmt.Errorf("não é possível transferir para si mesmo")
	}

	// Create transfer
	tr := &transfer.Transfer{
		TicketID:   ticketID,
		FromUserID: senderID,
		ToUserID:   recipient.ID,
	}

	if err := s.transferRepo.Create(ctx, tr); err != nil {
		return nil, fmt.Errorf("erro ao transferir ingresso: %w", err)
	}

	return tr, nil
}
