package handler

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/ticketify/ticketify-api/internal/service"
)

type UploadHandler struct {
	uploadService *service.UploadService
}

func NewUploadHandler(svc *service.UploadService) *UploadHandler {
	return &UploadHandler{uploadService: svc}
}

// UploadImage godoc
// @Summary      Upload de imagem para eventos
// @Tags         Uploads
// @Security     BearerAuth
// @Accept       multipart/form-data
// @Produce      json
// @Param        file formance file true "Arquivo de imagem (max 5MB, JPG/PNG/WebP/GIF)"
// @Success      200 {object} map[string]interface{}
// @Failure      400 {object} map[string]interface{}
// @Router       /uploads/image [post]
func (h *UploadHandler) UploadImage(c *gin.Context) {
	file, header, err := c.Request.FormFile("file")
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Arquivo não encontrado no request"})
		return
	}
	defer file.Close()

	url, err := h.uploadService.Upload(file, header)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"url": url})
}
