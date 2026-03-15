package handler

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/ticketify/ticketify-api/internal/domain/application"
)

type ApplicationHandler struct {
	repo application.Repository
	pool *pgxpool.Pool
}

func NewApplicationHandler(repo application.Repository, pool *pgxpool.Pool) *ApplicationHandler {
	return &ApplicationHandler{repo: repo, pool: pool}
}

// SubmitApplication godoc
// @Summary      Enviar solicitação para se tornar organizador
// @Tags         Organizer Applications
// @Security     BearerAuth
// @Accept       json
// @Produce      json
// @Param        body body application.CreateRequest true "Dados da solicitação"
// @Success      201 {object} handler.submitApplicationResponse
// @Router       /organizer-applications [post]
func (h *ApplicationHandler) SubmitApplication(c *gin.Context) {
	userID := c.GetString("userID")
	userRole := c.GetString("userRole")

	if userRole == "ORGANIZER" || userRole == "ADMIN" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Você já é um organizador."})
		return
	}

	// Check for existing application
	existing, err := h.repo.FindByUserID(c.Request.Context(), userID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao verificar solicitação existente."})
		return
	}
	if existing != nil {
		if existing.Status == application.StatusPending {
			c.JSON(http.StatusConflict, gin.H{"error": "Você já possui uma solicitação pendente."})
			return
		}
		if existing.Status == application.StatusApproved {
			c.JSON(http.StatusConflict, gin.H{"error": "Sua solicitação já foi aprovada."})
			return
		}
		// REJECTED: allow resubmission by deleting the old one
		_, _ = h.pool.Exec(c.Request.Context(), "DELETE FROM organizer_applications WHERE id = $1", existing.ID)
	}

	var req application.CreateRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Dados inválidos. Preencha todos os campos obrigatórios."})
		return
	}

	app := &application.OrganizerApplication{
		UserID:         userID,
		Phone:          req.Phone,
		Description:    req.Description,
		SocialMediaURL: req.SocialMediaURL,
		WebsiteURL:     req.WebsiteURL,
		City:           req.City,
		State:          req.State,
		Categories:     req.Categories,
	}

	if err := h.repo.Create(c.Request.Context(), app); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao enviar solicitação."})
		return
	}

	c.JSON(http.StatusCreated, gin.H{"application": app, "message": "Solicitação enviada com sucesso!"})
}

// GetMyApplication godoc
// @Summary      Ver status da minha solicitação
// @Tags         Organizer Applications
// @Security     BearerAuth
// @Produce      json
// @Success      200 {object} handler.getApplicationResponse
// @Router       /organizer-applications/me [get]
func (h *ApplicationHandler) GetMyApplication(c *gin.Context) {
	userID := c.GetString("userID")

	app, err := h.repo.FindByUserID(c.Request.Context(), userID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao buscar solicitação."})
		return
	}
	if app == nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Nenhuma solicitação encontrada."})
		return
	}

	c.JSON(http.StatusOK, gin.H{"application": app})
}

// ListApplications godoc
// @Summary      Listar solicitações de organizadores (admin)
// @Tags         Admin
// @Security     BearerAuth
// @Produce      json
// @Param        status query string false "Filtrar por status (PENDING, APPROVED, REJECTED)"
// @Param        page query int false "Página" default(1)
// @Param        per_page query int false "Itens por página" default(20)
// @Success      200 {object} handler.listApplicationsResponse
// @Router       /admin/organizer-applications [get]
func (h *ApplicationHandler) ListApplications(c *gin.Context) {
	page, perPage, offset := parsePagination(c)
	status := c.Query("status")

	apps, total, err := h.repo.List(c.Request.Context(), status, perPage, offset)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao buscar solicitações."})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"applications": apps,
		"total":        total,
		"page":         page,
		"per_page":     perPage,
	})
}

// ApproveApplication godoc
// @Summary      Aprovar solicitação de organizador (admin)
// @Tags         Admin
// @Security     BearerAuth
// @Produce      json
// @Param        id path string true "ID da solicitação"
// @Success      200 {object} handler.messageResponse
// @Router       /admin/organizer-applications/{id}/approve [put]
func (h *ApplicationHandler) ApproveApplication(c *gin.Context) {
	id := c.Param("id")
	adminID := c.GetString("userID")

	app, err := h.repo.FindByID(c.Request.Context(), id)
	if err != nil || app == nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Solicitação não encontrada."})
		return
	}
	if app.Status != application.StatusPending {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Esta solicitação já foi processada."})
		return
	}

	if err := h.repo.UpdateStatus(c.Request.Context(), id, application.StatusApproved, nil, adminID); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao aprovar solicitação."})
		return
	}

	// Promote user to ORGANIZER
	_, err = h.pool.Exec(c.Request.Context(),
		"UPDATE users SET role = 'ORGANIZER', updated_at = NOW() WHERE id = $1", app.UserID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao atualizar papel do usuário."})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Solicitação aprovada. Usuário promovido a organizador."})
}

// RejectApplication godoc
// @Summary      Rejeitar solicitação de organizador (admin)
// @Tags         Admin
// @Security     BearerAuth
// @Accept       json
// @Produce      json
// @Param        id path string true "ID da solicitação"
// @Param        body body application.RejectRequest true "Motivo da rejeição"
// @Success      200 {object} handler.messageResponse
// @Router       /admin/organizer-applications/{id}/reject [put]
func (h *ApplicationHandler) RejectApplication(c *gin.Context) {
	id := c.Param("id")
	adminID := c.GetString("userID")

	app, err := h.repo.FindByID(c.Request.Context(), id)
	if err != nil || app == nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Solicitação não encontrada."})
		return
	}
	if app.Status != application.StatusPending {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Esta solicitação já foi processada."})
		return
	}

	var req application.RejectRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Informe o motivo da rejeição."})
		return
	}

	if err := h.repo.UpdateStatus(c.Request.Context(), id, application.StatusRejected, &req.Reason, adminID); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao rejeitar solicitação."})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Solicitação rejeitada."})
}
