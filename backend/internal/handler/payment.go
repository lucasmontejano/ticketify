package handler

import (
	"crypto/hmac"
	"crypto/sha256"
	"encoding/hex"
	"fmt"
	"net/http"
	"strings"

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
// @Success      200 {object} handler.createPreferenceResponse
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

// CreateBundlePreference godoc
// @Summary      Criar preferência de pagamento para múltiplos pedidos
// @Tags         Payments
// @Security     BearerAuth
// @Accept       json
// @Produce      json
// @Param        body body handler.bundlePreferenceRequest true "IDs dos pedidos"
// @Success      200 {object} handler.createPreferenceResponse
// @Router       /payments/bundle-preference [post]
func (h *PaymentHandler) CreateBundlePreference(c *gin.Context) {
	var req bundlePreferenceRequest
	if err := c.ShouldBindJSON(&req); err != nil || len(req.OrderIDs) == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "informe os IDs dos pedidos"})
		return
	}

	userID, _ := c.Get("user_id")

	pref, err := h.paymentService.CreateBundlePreference(c.Request.Context(), req.OrderIDs, userID.(string))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"id":         pref.ID,
		"init_point": pref.InitPoint,
	})
}

type bundlePreferenceRequest struct {
	OrderIDs []string `json:"order_ids" binding:"required"`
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
// @Success      200 {object} handler.webhookResponse
// @Router       /payments/webhook [post]
func (h *PaymentHandler) Webhook(c *gin.Context) {
	var payload webhookPayload
	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "payload inválido"})
		return
	}

	// Verify webhook signature (MercadoPago v1 x-signature format: ts=...,v1=...)
	if h.webhookSecret != "" {
		if !h.verifyWebhookSignature(c) {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "assinatura inválida"})
			return
		}
	}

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

// verifyWebhookSignature validates MercadoPago's x-signature header.
// Format: "id:<data.id>;request-id:<x-request-id>;ts:<ts>;", hashed with HMAC-SHA256.
func (h *PaymentHandler) verifyWebhookSignature(c *gin.Context) bool {
	xSignature := c.GetHeader("x-signature")
	xRequestID := c.GetHeader("x-request-id")
	dataID := c.Query("data.id")

	if xSignature == "" {
		return false
	}

	// Parse ts and v1 from "ts=...,v1=..." format
	var ts, hash string
	for _, part := range strings.Split(xSignature, ",") {
		kv := strings.SplitN(strings.TrimSpace(part), "=", 2)
		if len(kv) != 2 {
			continue
		}
		switch kv[0] {
		case "ts":
			ts = kv[1]
		case "v1":
			hash = kv[1]
		}
	}

	if ts == "" || hash == "" {
		return false
	}

	// Build the manifest string per MercadoPago docs
	manifest := fmt.Sprintf("id:%s;request-id:%s;ts:%s;", dataID, xRequestID, ts)

	// Compute HMAC-SHA256
	mac := hmac.New(sha256.New, []byte(h.webhookSecret))
	mac.Write([]byte(manifest))
	expected := hex.EncodeToString(mac.Sum(nil))

	return hmac.Equal([]byte(expected), []byte(hash))
}
