package handler

import (
	"net/http"
	"strconv"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/ticketify/ticketify-api/internal/domain/event"
)

type EventHandler struct {
	eventRepo event.Repository
}

func NewEventHandler(repo event.Repository) *EventHandler {
	return &EventHandler{eventRepo: repo}
}

// ListEvents godoc
// @Summary      Listar eventos públicos
// @Tags         Events
// @Produce      json
// @Param        page query int false "Página"
// @Param        category query string false "Categoria"
// @Param        city query string false "Cidade"
// @Param        search query string false "Busca"
// @Success      200 {object} map[string]interface{}
// @Router       /events [get]
func (h *EventHandler) ListEvents(c *gin.Context) {
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	params := event.ListParams{
		Page:     page,
		PerPage:  12,
		Category: c.Query("category"),
		City:     c.Query("city"),
		Search:   c.Query("search"),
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
// @Success      200 {object} map[string]interface{}
// @Failure      404 {object} map[string]interface{}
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
// @Param        body body object true "Dados do evento"
// @Success      201 {object} map[string]interface{}
// @Failure      400 {object} map[string]interface{}
// @Router       /events [post]
func (h *EventHandler) CreateEvent(c *gin.Context) {
	var req event.CreateEventRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Dados inválidos. Verifique todos os campos obrigatórios."})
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

	e := &event.Event{
		Name:             req.Name,
		Description:      req.Description,
		Venue:            req.Venue,
		City:             req.City,
		State:            req.State,
		Category:         req.Category,
		EventDate:        eventDate,
		TotalTickets:     req.TotalTickets,
		AvailableTickets: req.TotalTickets,
		Price:            req.Price,
		ImageURL:         req.ImageURL,
		OrganizerID:      organizerID.(string),
	}

	if err := h.eventRepo.Create(c.Request.Context(), e); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao criar evento."})
		return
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
// @Param        body body object true "Dados a atualizar"
// @Success      200 {object} map[string]interface{}
// @Failure      403 {object} map[string]interface{}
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
// @Success      200 {object} map[string]interface{}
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
// @Success      200 {object} map[string]interface{}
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
