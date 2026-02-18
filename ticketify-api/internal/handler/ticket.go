package handler

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/ticketify/ticketify-api/internal/domain/ticket"
)

type TicketHandler struct {
	ticketRepo ticket.Repository
}

func NewTicketHandler(repo ticket.Repository) *TicketHandler {
	return &TicketHandler{ticketRepo: repo}
}

// ListMyTickets godoc
// @Summary      Listar meus ingressos
// @Tags         Tickets
// @Security     BearerAuth
// @Produce      json
// @Success      200 {object} map[string]interface{}
// @Router       /tickets/me [get]
func (h *TicketHandler) ListMyTickets(c *gin.Context) {
	userID, _ := c.Get("user_id")

	tickets, err := h.ticketRepo.ListByUser(c.Request.Context(), userID.(string))
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao buscar ingressos."})
		return
	}

	c.JSON(http.StatusOK, gin.H{"tickets": tickets})
}

// GetTicket godoc
// @Summary      Detalhes de um ingresso
// @Tags         Tickets
// @Security     BearerAuth
// @Produce      json
// @Param        id path string true "ID do ingresso"
// @Success      200 {object} map[string]interface{}
// @Router       /tickets/{id} [get]
func (h *TicketHandler) GetTicket(c *gin.Context) {
	id := c.Param("id")
	userID, _ := c.Get("user_id")

	t, err := h.ticketRepo.FindByID(c.Request.Context(), id)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao buscar ingresso."})
		return
	}
	if t == nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Ingresso não encontrado."})
		return
	}
	if t.UserID != userID.(string) {
		role, _ := c.Get("role")
		if role != "ADMIN" && role != "ORGANIZER" {
			c.JSON(http.StatusForbidden, gin.H{"error": "Acesso negado."})
			return
		}
	}

	c.JSON(http.StatusOK, gin.H{"ticket": t})
}

// ValidateTicket godoc
// @Summary      Validar ingresso na entrada (organizador)
// @Tags         Tickets
// @Security     BearerAuth
// @Produce      json
// @Param        id path string true "ID do ingresso"
// @Success      200 {object} map[string]interface{}
// @Router       /tickets/{id}/validate [post]
func (h *TicketHandler) ValidateTicket(c *gin.Context) {
	id := c.Param("id")

	t, err := h.ticketRepo.FindByID(c.Request.Context(), id)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao buscar ingresso."})
		return
	}
	if t == nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Ingresso não encontrado."})
		return
	}

	if t.IsUsed {
		c.JSON(http.StatusOK, gin.H{"valid": false, "ticket": t, "message": "Ingresso já utilizado."})
		return
	}

	if err := h.ticketRepo.MarkUsed(c.Request.Context(), id); err != nil {
		c.JSON(http.StatusConflict, gin.H{"error": "Ingresso já utilizado."})
		return
	}

	// Refresh ticket data
	t, _ = h.ticketRepo.FindByID(c.Request.Context(), id)
	c.JSON(http.StatusOK, gin.H{"valid": true, "ticket": t, "message": "Ingresso validado com sucesso!"})
}
