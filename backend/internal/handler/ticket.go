package handler

import (
	"net/http"
	"strconv"
	"strings"

	"github.com/gin-gonic/gin"
	"github.com/ticketify/ticketify-api/internal/domain/ticket"
	"github.com/ticketify/ticketify-api/internal/domain/transfer"
	"github.com/ticketify/ticketify-api/internal/domain/user"
	"github.com/ticketify/ticketify-api/internal/service"
)

type TicketHandler struct {
	ticketRepo      ticket.Repository
	transferService *service.TransferService
	pdfService      *service.PDFService
	userRepo        user.Repository
}

func NewTicketHandler(repo ticket.Repository, transferService *service.TransferService, pdfService *service.PDFService, userRepo user.Repository) *TicketHandler {
	return &TicketHandler{
		ticketRepo:      repo,
		transferService: transferService,
		pdfService:      pdfService,
		userRepo:        userRepo,
	}
}

// ListMyTickets godoc
// @Summary      Listar meus ingressos
// @Tags         Tickets
// @Security     BearerAuth
// @Produce      json
// @Param        page query int false "Página" default(1)
// @Param        per_page query int false "Itens por página" default(20)
// @Success      200 {object} handler.listTicketsResponse
// @Router       /tickets/me [get]
func (h *TicketHandler) ListMyTickets(c *gin.Context) {
	userID, _ := c.Get("user_id")
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	perPage, _ := strconv.Atoi(c.DefaultQuery("per_page", "20"))

	tickets, total, err := h.ticketRepo.ListByUser(c.Request.Context(), userID.(string), ticket.ListParams{Page: page, PerPage: perPage})
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao buscar ingressos."})
		return
	}

	c.JSON(http.StatusOK, gin.H{"tickets": tickets, "total": total, "page": page, "per_page": perPage})
}

// GetTicket godoc
// @Summary      Detalhes de um ingresso
// @Tags         Tickets
// @Security     BearerAuth
// @Produce      json
// @Param        id path string true "ID do ingresso"
// @Success      200 {object} handler.singleTicketResponse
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
// @Success      200 {object} handler.validateTicketResponse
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

// ValidateByCode godoc
// @Summary      Validar ingresso pelo QR code (organizador)
// @Tags         Tickets
// @Security     BearerAuth
// @Accept       json
// @Produce      json
// @Param        body body object true "QR data" example({"qr_data":"TICKETIFY:uuid:code"})
// @Success      200 {object} handler.validateTicketResponse
// @Router       /tickets/validate-by-code [post]
func (h *TicketHandler) ValidateByCode(c *gin.Context) {
	var req struct {
		QRData string `json:"qr_data" binding:"required"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Campo qr_data é obrigatório."})
		return
	}

	// Parse QR data: TICKETIFY:{id}:{code} or raw code
	var code string
	var expectedID string
	if strings.HasPrefix(req.QRData, "TICKETIFY:") {
		parts := strings.SplitN(req.QRData, ":", 3)
		if len(parts) == 3 {
			expectedID = parts[1]
			code = parts[2]
		} else {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Formato de QR code inválido."})
			return
		}
	} else {
		code = req.QRData
	}

	t, err := h.ticketRepo.FindByCode(c.Request.Context(), code)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao buscar ingresso."})
		return
	}
	if t == nil {
		c.JSON(http.StatusNotFound, gin.H{"valid": false, "message": "Ingresso não encontrado."})
		return
	}

	// If QR contained an ID, verify it matches
	if expectedID != "" && t.ID != expectedID {
		c.JSON(http.StatusNotFound, gin.H{"valid": false, "message": "Ingresso não encontrado."})
		return
	}

	if t.IsUsed {
		c.JSON(http.StatusOK, gin.H{"valid": false, "ticket": t, "message": "Ingresso já utilizado."})
		return
	}

	if err := h.ticketRepo.MarkUsed(c.Request.Context(), t.ID); err != nil {
		c.JSON(http.StatusConflict, gin.H{"error": "Ingresso já utilizado."})
		return
	}

	// Refresh ticket data
	t, _ = h.ticketRepo.FindByID(c.Request.Context(), t.ID)
	c.JSON(http.StatusOK, gin.H{"valid": true, "ticket": t, "message": "Ingresso validado com sucesso!"})
}

// TransferTicket godoc
// @Summary      Transferir ingresso para outro usuário
// @Tags         Tickets
// @Security     BearerAuth
// @Accept       json
// @Produce      json
// @Param        id path string true "ID do ingresso"
// @Param        body body transfer.TransferRequest true "CPF do destinatário"
// @Success      200 {object} handler.transferTicketResponse
// @Router       /tickets/{id}/transfer [post]
func (h *TicketHandler) TransferTicket(c *gin.Context) {
	id := c.Param("id")
	userID, _ := c.Get("user_id")

	var req transfer.TransferRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "CPF do destinatário é obrigatório."})
		return
	}

	tr, err := h.transferService.TransferTicket(c.Request.Context(), id, userID.(string), req.CPF)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"transfer": tr, "message": "Ingresso transferido com sucesso!"})
}

// DownloadPDF godoc
// @Summary      Baixar PDF do ingresso
// @Tags         Tickets
// @Security     BearerAuth
// @Produce      application/pdf
// @Param        id path string true "ID do ingresso"
// @Success      200 {file} binary
// @Router       /tickets/{id}/pdf [get]
func (h *TicketHandler) DownloadPDF(c *gin.Context) {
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
		c.JSON(http.StatusForbidden, gin.H{"error": "Acesso negado."})
		return
	}

	// Get holder name
	u, err := h.userRepo.FindByID(c.Request.Context(), userID.(string))
	holderName := "Portador"
	if err == nil && u != nil {
		holderName = u.Name
	}

	data := service.TicketPDFData{
		EventName:      "",
		EventDate:      t.CreatedAt,
		Venue:          "",
		City:           "",
		State:          "",
		TicketTypeName: t.TicketTypeName,
		HolderName:     holderName,
		TicketID:       t.ID,
		TicketCode:     t.Code,
		IsTransferred:  t.IsTransferred,
	}
	if t.Event != nil {
		data.EventName = t.Event.Name
		data.EventDate = t.Event.EventDate
		data.Venue = t.Event.Venue
		data.City = t.Event.City
		data.State = t.Event.State
	}

	pdfBytes, err := h.pdfService.GenerateTicketPDF(data)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao gerar PDF."})
		return
	}

	c.Header("Content-Disposition", "attachment; filename=ingresso.pdf")
	c.Data(http.StatusOK, "application/pdf", pdfBytes)
}
