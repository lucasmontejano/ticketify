package handler

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/ticketify/ticketify-api/internal/service"
)

type WaitlistHandler struct {
	waitlistService *service.WaitlistService
}

func NewWaitlistHandler(svc *service.WaitlistService) *WaitlistHandler {
	return &WaitlistHandler{waitlistService: svc}
}

// JoinWaitlist godoc
// @Summary      Entrar na lista de espera
// @Tags         Waitlist
// @Security     BearerAuth
// @Produce      json
// @Param        id path string true "ID do evento"
// @Success      200 {object} handler.joinWaitlistResponse
// @Router       /events/{id}/waitlist [post]
func (h *WaitlistHandler) JoinWaitlist(c *gin.Context) {
	eventID := c.Param("id")
	userID, _ := c.Get("user_id")

	if err := h.waitlistService.Join(c.Request.Context(), eventID, userID.(string)); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao entrar na lista de espera."})
		return
	}

	pos, _ := h.waitlistService.GetPosition(c.Request.Context(), eventID, userID.(string))
	c.JSON(http.StatusOK, gin.H{"message": "Adicionado à lista de espera.", "position": pos})
}

// LeaveWaitlist godoc
// @Summary      Sair da lista de espera
// @Tags         Waitlist
// @Security     BearerAuth
// @Produce      json
// @Param        id path string true "ID do evento"
// @Success      200 {object} handler.messageResponse
// @Router       /events/{id}/waitlist [delete]
func (h *WaitlistHandler) LeaveWaitlist(c *gin.Context) {
	eventID := c.Param("id")
	userID, _ := c.Get("user_id")

	if err := h.waitlistService.Leave(c.Request.Context(), eventID, userID.(string)); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao sair da lista de espera."})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Removido da lista de espera."})
}

// GetWaitlistPosition godoc
// @Summary      Verificar posição na lista de espera
// @Tags         Waitlist
// @Security     BearerAuth
// @Produce      json
// @Param        id path string true "ID do evento"
// @Success      200 {object} handler.waitlistPositionResponse
// @Router       /events/{id}/waitlist/position [get]
func (h *WaitlistHandler) GetWaitlistPosition(c *gin.Context) {
	eventID := c.Param("id")
	userID, _ := c.Get("user_id")

	pos, err := h.waitlistService.GetPosition(c.Request.Context(), eventID, userID.(string))
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao buscar posição."})
		return
	}

	c.JSON(http.StatusOK, gin.H{"position": pos})
}

// GetWaitlistCount godoc
// @Summary      Contar pessoas na lista de espera (público)
// @Tags         Waitlist
// @Produce      json
// @Param        id path string true "ID do evento"
// @Success      200 {object} handler.waitlistCountResponse
// @Router       /events/{id}/waitlist/count [get]
func (h *WaitlistHandler) GetWaitlistCount(c *gin.Context) {
	eventID := c.Param("id")

	count, err := h.waitlistService.GetCount(c.Request.Context(), eventID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao buscar contagem."})
		return
	}

	c.JSON(http.StatusOK, gin.H{"count": count})
}
