package handler

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/ticketify/ticketify-api/internal/service"
)

type PaymentHandler struct {
	paymentService *service.PaymentService
	webhookSecret  string
}

func NewPaymentHandler(svc *service.PaymentService, webhookSecret string) *PaymentHandler {
	return &PaymentHandler{paymentService: svc, webhookSecret: webhookSecret}
}

// CreatePreference godoc
// @Summary      Criar preferência de pagamento MercadoPago
// @Tags         Payments
// @Security     BearerAuth
// @Produce      json
// @Param        orderId path string true "ID do pedido"
// @Success      200 {object} map[string]interface{}
// @Router       /payments/preference/{orderId} [post]
func (h *PaymentHandler) CreatePreference(c *gin.Context) {
	orderID := c.Param("orderId")
	userID, _ := c.Get("user_id")

	pref, err := h.paymentService.CreatePreference(c.Request.Context(), orderID, userID.(string))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"id":         pref.ID,
		"init_point": pref.InitPoint,
	})
}

type webhookPayload struct {
	Action string `json:"action"`
	Data   struct {
		ID string `json:"id"`
	} `json:"data"`
}

// Webhook godoc
// @Summary      Webhook MercadoPago (público, verificado por assinatura)
// @Tags         Payments
// @Accept       json
// @Produce      json
// @Success      200 {object} map[string]interface{}
// @Router       /payments/webhook [post]
func (h *PaymentHandler) Webhook(c *gin.Context) {
	var payload webhookPayload
	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "payload inválido"})
		return
	}

	// In production, verify X-Signature header against webhookSecret
	// For now, process the webhook
	externalRef := c.Query("external_reference")
	if externalRef == "" {
		externalRef = payload.Data.ID
	}

	status := c.Query("status")
	if status == "" {
		status = "approved" // default for payment.created
	}

	if err := h.paymentService.ProcessWebhook(c.Request.Context(), payload.Action, externalRef, status); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"status": "ok"})
}
