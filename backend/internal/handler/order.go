package handler

import (
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"
	"github.com/ticketify/ticketify-api/internal/domain/order"
	"github.com/ticketify/ticketify-api/internal/service"
)

type OrderHandler struct {
	orderRepo    order.Repository
	orderService *service.OrderService
}

func NewOrderHandler(repo order.Repository, svc *service.OrderService) *OrderHandler {
	return &OrderHandler{orderRepo: repo, orderService: svc}
}

// CreateOrder godoc
// @Summary      Criar pedido
// @Tags         Orders
// @Security     BearerAuth
// @Accept       json
// @Produce      json
// @Param        body body object true "Dados do pedido"
// @Success      201 {object} map[string]interface{}
// @Failure      400 {object} map[string]interface{}
// @Router       /orders [post]
func (h *OrderHandler) CreateOrder(c *gin.Context) {
	var req order.CreateOrderRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Dados inválidos. Tipo de ingresso e quantidade são obrigatórios."})
		return
	}

	userID, _ := c.Get("user_id")
	ip := c.ClientIP()
	ua := c.GetHeader("User-Agent")

	o := &order.Order{
		UserID:         userID.(string),
		EventID:        req.EventID,
		TicketTypeID:   req.TicketTypeID,
		Quantity:       req.Quantity,
		BuyerIP:        ip,
		BuyerUserAgent: &ua,
	}

	if err := h.orderService.CreateOrder(c.Request.Context(), o); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusCreated, gin.H{"order": o})
}

// ListMyOrders godoc
// @Summary      Listar meus pedidos
// @Tags         Orders
// @Security     BearerAuth
// @Produce      json
// @Param        page query int false "Página" default(1)
// @Param        per_page query int false "Itens por página" default(20)
// @Success      200 {object} map[string]interface{}
// @Router       /orders/me [get]
func (h *OrderHandler) ListMyOrders(c *gin.Context) {
	userID, _ := c.Get("user_id")
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	perPage, _ := strconv.Atoi(c.DefaultQuery("per_page", "20"))

	orders, total, err := h.orderRepo.ListByUser(c.Request.Context(), userID.(string), order.ListParams{Page: page, PerPage: perPage})
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao buscar pedidos."})
		return
	}

	c.JSON(http.StatusOK, gin.H{"orders": orders, "total": total, "page": page, "per_page": perPage})
}

// GetOrder godoc
// @Summary      Detalhes de um pedido
// @Tags         Orders
// @Security     BearerAuth
// @Produce      json
// @Param        id path string true "ID do pedido"
// @Success      200 {object} map[string]interface{}
// @Router       /orders/{id} [get]
func (h *OrderHandler) GetOrder(c *gin.Context) {
	id := c.Param("id")
	userID, _ := c.Get("user_id")

	o, err := h.orderRepo.FindByID(c.Request.Context(), id)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao buscar pedido."})
		return
	}
	if o == nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Pedido não encontrado."})
		return
	}
	if o.UserID != userID.(string) {
		role, _ := c.Get("role")
		if role != "ADMIN" {
			c.JSON(http.StatusForbidden, gin.H{"error": "Acesso negado."})
			return
		}
	}

	c.JSON(http.StatusOK, gin.H{"order": o})
}

// GetOrderStatus returns just the status of an order (lightweight endpoint for polling)
func (h *OrderHandler) GetOrderStatus(c *gin.Context) {
	id := c.Param("id")
	userID, _ := c.Get("user_id")

	o, err := h.orderRepo.FindByID(c.Request.Context(), id)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao buscar pedido."})
		return
	}
	if o == nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Pedido não encontrado."})
		return
	}
	if o.UserID != userID.(string) {
		role, _ := c.Get("role")
		if role != "ADMIN" {
			c.JSON(http.StatusForbidden, gin.H{"error": "Acesso negado."})
			return
		}
	}

	c.JSON(http.StatusOK, gin.H{"status": o.Status})
}

// CancelOrder godoc
// @Summary      Cancelar pedido
// @Tags         Orders
// @Security     BearerAuth
// @Produce      json
// @Param        id path string true "ID do pedido"
// @Success      200 {object} map[string]interface{}
// @Router       /orders/{id}/cancel [post]
func (h *OrderHandler) CancelOrder(c *gin.Context) {
	id := c.Param("id")
	userID, _ := c.Get("user_id")

	if err := h.orderService.CancelOrder(c.Request.Context(), id, userID.(string)); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Pedido cancelado com sucesso."})
}
