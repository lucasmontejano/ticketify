package handler

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"strconv"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/ticketify/ticketify-api/internal/domain/event"
	"github.com/ticketify/ticketify-api/internal/domain/tickettype"
)

type EventHandler struct {
	eventRepo          event.Repository
	ticketTypeRepo     tickettype.Repository
	turnstileSecretKey string
}

func NewEventHandler(repo event.Repository, ttRepo tickettype.Repository, turnstileSecretKey string) *EventHandler {
	return &EventHandler{eventRepo: repo, ticketTypeRepo: ttRepo, turnstileSecretKey: turnstileSecretKey}
}

func (h *EventHandler) verifyTurnstile(token string) error {
	if h.turnstileSecretKey == "" {
		return nil // Turnstile not configured, skip verification
	}
	if token == "" {
		return fmt.Errorf("token de verificação é obrigatório")
	}

	payload, _ := json.Marshal(map[string]string{
		"secret":   h.turnstileSecretKey,
		"response": token,
	})

	resp, err := http.Post("https://challenges.cloudflare.com/turnstile/v0/siteverify", "application/json", bytes.NewReader(payload))
	if err != nil {
		return fmt.Errorf("erro ao verificar captcha")
	}
	defer resp.Body.Close()

	body, err := io.ReadAll(resp.Body)
	if err != nil {
		return fmt.Errorf("erro ao verificar captcha")
	}

	var result struct {
		Success bool `json:"success"`
	}
	if err := json.Unmarshal(body, &result); err != nil {
		return fmt.Errorf("erro ao verificar captcha")
	}

	if !result.Success {
		return fmt.Errorf("verificação de segurança falhou")
	}

	return nil
}

// ListEvents godoc
// @Summary      Listar eventos públicos
// @Tags         Events
// @Produce      json
// @Param        page query int false "Página"
// @Param        category query string false "Categoria"
// @Param        city query string false "Cidade"
// @Param        search query string false "Busca"
// @Success      200 {object} handler.listEventsResponse
// @Router       /events [get]
func (h *EventHandler) ListEvents(c *gin.Context) {
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	params := event.ListParams{
		Page:     page,
		PerPage:  12,
		Category: c.Query("category"),
		City:     c.Query("city"),
		Search:   c.Query("search"),
		Past:     c.Query("past") == "true",
	}

	events, total, err := h.eventRepo.List(c.Request.Context(), params)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao buscar eventos."})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"events":   events,
		"total":    total,
		"page":     params.Page,
		"per_page": params.PerPage,
	})
}

// GetEvent godoc
// @Summary      Detalhes de um evento
// @Tags         Events
// @Produce      json
// @Param        id path string true "ID do evento"
// @Success      200 {object} handler.singleEventResponse
// @Failure      404 {object} handler.errorResponse
// @Router       /events/{id} [get]
func (h *EventHandler) GetEvent(c *gin.Context) {
	id := c.Param("id")

	e, err := h.eventRepo.FindByID(c.Request.Context(), id)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao buscar evento."})
		return
	}
	if e == nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Evento não encontrado."})
		return
	}

	c.JSON(http.StatusOK, gin.H{"event": e})
}

// CreateEvent godoc
// @Summary      Criar evento (organizador)
// @Tags         Events
// @Security     BearerAuth
// @Accept       json
// @Produce      json
// @Param        body body event.CreateEventRequest true "Dados do evento"
// @Success      201 {object} handler.singleEventResponse
// @Failure      400 {object} handler.errorResponse
// @Router       /events [post]
func (h *EventHandler) CreateEvent(c *gin.Context) {
	var req event.CreateEventRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Dados inválidos. Verifique todos os campos obrigatórios."})
		return
	}

	// Verify Turnstile captcha
	if err := h.verifyTurnstile(req.TurnstileToken); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	eventDate, err := time.Parse(time.RFC3339, req.EventDate)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Data do evento inválida. Use o formato ISO 8601."})
		return
	}

	if eventDate.Before(time.Now()) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Data do evento deve ser no futuro."})
		return
	}

	organizerID, _ := c.Get("user_id")

	// Compute totals from ticket types if provided
	totalTickets := req.TotalTickets
	price := req.Price
	if len(req.TicketTypes) > 0 {
		totalTickets = 0
		price = 0
		first := true
		for _, tt := range req.TicketTypes {
			totalTickets += tt.TotalQuantity
			if first || tt.Price < price {
				price = tt.Price
				first = false
			}
		}
	}

	if totalTickets < 1 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "O evento deve ter pelo menos 1 ingresso."})
		return
	}

	e := &event.Event{
		Name:             req.Name,
		Description:      req.Description,
		Venue:            req.Venue,
		City:             req.City,
		State:            req.State,
		Category:         req.Category,
		EventDate:        eventDate,
		TotalTickets:     totalTickets,
		AvailableTickets: totalTickets,
		Price:            price,
		ImageURL:         req.ImageURL,
		OrganizerID:      organizerID.(string),
	}

	if err := h.eventRepo.Create(c.Request.Context(), e); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao criar evento."})
		return
	}

	// Create ticket types
	if len(req.TicketTypes) > 0 {
		for _, ttReq := range req.TicketTypes {
			tt := &tickettype.TicketType{
				EventID:           e.ID,
				Name:              ttReq.Name,
				Description:       ttReq.Description,
				Price:             ttReq.Price,
				TotalQuantity:     ttReq.TotalQuantity,
				AvailableQuantity: ttReq.TotalQuantity,
				IsActive:          true,
				SortOrder:         ttReq.SortOrder,
			}
			if err := h.ticketTypeRepo.Create(c.Request.Context(), tt); err != nil {
				c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao criar tipo de ingresso."})
				return
			}
			e.TicketTypes = append(e.TicketTypes, tt)
		}
	} else {
		// Create a default ticket type if none provided (backward compatibility)
		tt := &tickettype.TicketType{
			EventID:           e.ID,
			Name:              "Ingresso",
			Description:       "Ingresso padrão",
			Price:             price,
			TotalQuantity:     totalTickets,
			AvailableQuantity: totalTickets,
			IsActive:          true,
			SortOrder:         0,
		}
		if err := h.ticketTypeRepo.Create(c.Request.Context(), tt); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao criar tipo de ingresso."})
			return
		}
		e.TicketTypes = append(e.TicketTypes, tt)
	}

	c.JSON(http.StatusCreated, gin.H{"event": e})
}

// UpdateEvent godoc
// @Summary      Atualizar evento (organizador/dono)
// @Tags         Events
// @Security     BearerAuth
// @Accept       json
// @Produce      json
// @Param        id path string true "ID do evento"
// @Param        body body event.UpdateEventRequest true "Dados a atualizar"
// @Success      200 {object} handler.singleEventResponse
// @Failure      403 {object} handler.errorResponse
// @Router       /events/{id} [put]
func (h *EventHandler) UpdateEvent(c *gin.Context) {
	id := c.Param("id")

	e, err := h.eventRepo.FindByID(c.Request.Context(), id)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao buscar evento."})
		return
	}
	if e == nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Evento não encontrado."})
		return
	}

	// Check ownership
	organizerID, _ := c.Get("user_id")
	if e.OrganizerID != organizerID.(string) {
		role, _ := c.Get("role")
		if role != "ADMIN" {
			c.JSON(http.StatusForbidden, gin.H{"error": "Você só pode editar seus próprios eventos."})
			return
		}
	}

	var req event.UpdateEventRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Dados inválidos."})
		return
	}

	if req.Name != nil {
		e.Name = *req.Name
	}
	if req.Description != nil {
		e.Description = *req.Description
	}
	if req.Venue != nil {
		e.Venue = *req.Venue
	}
	if req.City != nil {
		e.City = *req.City
	}
	if req.State != nil {
		e.State = *req.State
	}
	if req.Category != nil {
		e.Category = *req.Category
	}
	if req.EventDate != nil {
		eventDate, err := time.Parse(time.RFC3339, *req.EventDate)
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Data do evento inválida."})
			return
		}
		e.EventDate = eventDate
	}
	if req.TotalTickets != nil {
		e.TotalTickets = *req.TotalTickets
	}
	if req.Price != nil {
		e.Price = *req.Price
	}
	if req.ImageURL != nil {
		e.ImageURL = req.ImageURL
	}
	if req.IsActive != nil {
		e.IsActive = *req.IsActive
	}

	if err := h.eventRepo.Update(c.Request.Context(), e); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao atualizar evento."})
		return
	}

	c.JSON(http.StatusOK, gin.H{"event": e})
}

// DeleteEvent godoc
// @Summary      Desativar evento (organizador/dono)
// @Tags         Events
// @Security     BearerAuth
// @Produce      json
// @Param        id path string true "ID do evento"
// @Success      200 {object} handler.messageResponse
// @Router       /events/{id} [delete]
func (h *EventHandler) DeleteEvent(c *gin.Context) {
	id := c.Param("id")

	e, err := h.eventRepo.FindByID(c.Request.Context(), id)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao buscar evento."})
		return
	}
	if e == nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Evento não encontrado."})
		return
	}

	organizerID, _ := c.Get("user_id")
	if e.OrganizerID != organizerID.(string) {
		role, _ := c.Get("role")
		if role != "ADMIN" {
			c.JSON(http.StatusForbidden, gin.H{"error": "Você só pode deletar seus próprios eventos."})
			return
		}
	}

	if err := h.eventRepo.Delete(c.Request.Context(), id); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao deletar evento."})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Evento removido com sucesso."})
}

// ListMyEvents godoc
// @Summary      Listar meus eventos (organizador)
// @Tags         Dashboard
// @Security     BearerAuth
// @Produce      json
// @Success      200 {object} handler.myEventsResponse
// @Router       /dashboard/events [get]
func (h *EventHandler) ListMyEvents(c *gin.Context) {
	organizerID, _ := c.Get("user_id")

	events, err := h.eventRepo.ListByOrganizer(c.Request.Context(), organizerID.(string))
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao buscar eventos."})
		return
	}

	c.JSON(http.StatusOK, gin.H{"events": events})
}

// Ticket Type CRUD

// ListTicketTypes godoc
// @Summary      Listar tipos de ingresso de um evento
// @Tags         TicketTypes
// @Produce      json
// @Param        id path string true "ID do evento"
// @Success      200 {object} handler.listTicketTypesResponse
// @Router       /events/{id}/ticket-types [get]
func (h *EventHandler) ListTicketTypes(c *gin.Context) {
	eventID := c.Param("id")

	types, err := h.ticketTypeRepo.ListByEvent(c.Request.Context(), eventID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao buscar tipos de ingresso."})
		return
	}

	c.JSON(http.StatusOK, gin.H{"ticket_types": types})
}

// CreateTicketType godoc
// @Summary      Criar tipo de ingresso para evento
// @Tags         TicketTypes
// @Security     BearerAuth
// @Accept       json
// @Produce      json
// @Param        id path string true "ID do evento"
// @Param        body body tickettype.CreateTicketTypeRequest true "Dados do tipo de ingresso"
// @Success      201 {object} handler.singleTicketTypeResponse
// @Router       /events/{id}/ticket-types [post]
func (h *EventHandler) CreateTicketType(c *gin.Context) {
	eventID := c.Param("id")

	// Verify event exists and check ownership
	ev, err := h.eventRepo.FindByID(c.Request.Context(), eventID)
	if err != nil || ev == nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Evento não encontrado."})
		return
	}

	organizerID, _ := c.Get("user_id")
	if ev.OrganizerID != organizerID.(string) {
		role, _ := c.Get("role")
		if role != "ADMIN" {
			c.JSON(http.StatusForbidden, gin.H{"error": "Acesso negado."})
			return
		}
	}

	var req tickettype.CreateTicketTypeRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Dados inválidos."})
		return
	}

	tt := &tickettype.TicketType{
		EventID:           eventID,
		Name:              req.Name,
		Description:       req.Description,
		Price:             req.Price,
		TotalQuantity:     req.TotalQuantity,
		AvailableQuantity: req.TotalQuantity,
		IsActive:          true,
		SortOrder:         req.SortOrder,
	}

	if err := h.ticketTypeRepo.Create(c.Request.Context(), tt); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao criar tipo de ingresso."})
		return
	}

	c.JSON(http.StatusCreated, gin.H{"ticket_type": tt})
}

// UpdateTicketType godoc
// @Summary      Atualizar tipo de ingresso
// @Tags         TicketTypes
// @Security     BearerAuth
// @Accept       json
// @Produce      json
// @Param        id path string true "ID do evento"
// @Param        typeId path string true "ID do tipo"
// @Param        body body tickettype.UpdateTicketTypeRequest true "Dados a atualizar"
// @Success      200 {object} handler.singleTicketTypeResponse
// @Router       /events/{id}/ticket-types/{typeId} [put]
func (h *EventHandler) UpdateTicketType(c *gin.Context) {
	eventID := c.Param("id")
	typeID := c.Param("typeId")

	ev, err := h.eventRepo.FindByID(c.Request.Context(), eventID)
	if err != nil || ev == nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Evento não encontrado."})
		return
	}

	organizerID, _ := c.Get("user_id")
	if ev.OrganizerID != organizerID.(string) {
		role, _ := c.Get("role")
		if role != "ADMIN" {
			c.JSON(http.StatusForbidden, gin.H{"error": "Acesso negado."})
			return
		}
	}

	tt, err := h.ticketTypeRepo.FindByID(c.Request.Context(), typeID)
	if err != nil || tt == nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Tipo de ingresso não encontrado."})
		return
	}

	var req tickettype.UpdateTicketTypeRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Dados inválidos."})
		return
	}

	if req.Name != nil {
		tt.Name = *req.Name
	}
	if req.Description != nil {
		tt.Description = *req.Description
	}
	if req.Price != nil {
		tt.Price = *req.Price
	}
	if req.IsActive != nil {
		tt.IsActive = *req.IsActive
	}
	if req.SortOrder != nil {
		tt.SortOrder = *req.SortOrder
	}

	if err := h.ticketTypeRepo.Update(c.Request.Context(), tt); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao atualizar tipo de ingresso."})
		return
	}

	c.JSON(http.StatusOK, gin.H{"ticket_type": tt})
}

// DeleteTicketType godoc
// @Summary      Desativar tipo de ingresso
// @Tags         TicketTypes
// @Security     BearerAuth
// @Produce      json
// @Param        id path string true "ID do evento"
// @Param        typeId path string true "ID do tipo"
// @Success      200 {object} handler.messageResponse
// @Router       /events/{id}/ticket-types/{typeId} [delete]
func (h *EventHandler) DeleteTicketType(c *gin.Context) {
	eventID := c.Param("id")
	typeID := c.Param("typeId")

	ev, err := h.eventRepo.FindByID(c.Request.Context(), eventID)
	if err != nil || ev == nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Evento não encontrado."})
		return
	}

	organizerID, _ := c.Get("user_id")
	if ev.OrganizerID != organizerID.(string) {
		role, _ := c.Get("role")
		if role != "ADMIN" {
			c.JSON(http.StatusForbidden, gin.H{"error": "Acesso negado."})
			return
		}
	}

	if err := h.ticketTypeRepo.Delete(c.Request.Context(), typeID); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao remover tipo de ingresso."})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Tipo de ingresso removido."})
}
