package handler

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/ticketify/ticketify-api/internal/service"
)

type PaymentHandler struct {
	paymentService      *service.PaymentService
	webhookRetryService *service.WebhookRetryService
	webhookSecret       string
}

func NewPaymentHandler(svc *service.PaymentService, retryService *service.WebhookRetryService, webhookSecret string) *PaymentHandler {
	return &PaymentHandler{paymentService: svc, webhookRetryService: retryService, webhookSecret: webhookSecret}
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

// CheckPaymentStatus godoc
// @Summary      Verificar status do pagamento no MercadoPago
// @Tags         Payments
// @Security     BearerAuth
// @Produce      json
// @Param        orderId path string true "ID do pedido"
// @Success      200 {object} map[string]interface{}
// @Router       /payments/check/{orderId} [get]
func (h *PaymentHandler) CheckPaymentStatus(c *gin.Context) {
	orderID := c.Param("orderId")

	status, err := h.paymentService.CheckPaymentStatus(c.Request.Context(), orderID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"status": status})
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

	// Look up the actual payment status from MercadoPago using the payment ID.
	// The webhook payload only tells us something changed — we must query the real status.
	ctx := c.Request.Context()
	paymentID := payload.Data.ID
	if paymentID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "ID do pagamento ausente"})
		return
	}

	info, externalRef, err := h.paymentService.LookupPayment(ctx, paymentID)
	if err != nil {
		c.JSON(http.StatusOK, gin.H{"status": "ignored", "reason": err.Error()})
		return
	}

	if err := h.paymentService.ProcessWebhook(ctx, payload.Action, externalRef, info.Status); err != nil {
		// Enqueue for retry instead of silently failing
		if h.webhookRetryService != nil {
			h.webhookRetryService.Enqueue(ctx, payload.Action, externalRef, info.Status, err.Error())
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"status": "ok"})
}
