package main

import (
	"context"
	"log"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
	"github.com/joho/godotenv"
	swaggerFiles "github.com/swaggo/files"
	ginSwagger "github.com/swaggo/gin-swagger"
	_ "github.com/ticketify/ticketify-api/docs"
	"github.com/ticketify/ticketify-api/internal/config"
	"github.com/ticketify/ticketify-api/internal/fraud"
	"github.com/ticketify/ticketify-api/internal/handler"
	"github.com/ticketify/ticketify-api/internal/middleware"
	"github.com/ticketify/ticketify-api/internal/payment"
	"github.com/ticketify/ticketify-api/internal/repository/postgres"
	redisRepo "github.com/ticketify/ticketify-api/internal/repository/redis"
	"github.com/ticketify/ticketify-api/internal/service"
)

// @title           Ticketify API
// @version         1.0
// @description     API da plataforma de venda de ingressos Ticketify
// @host            localhost:8080
// @BasePath        /v1
// @securityDefinitions.apikey BearerAuth
// @in header
// @name Authorization
// @description JWT token no formato "Bearer {token}"
func main() {
	// Carregar .env
	if err := godotenv.Load(); err != nil {
		log.Println("Arquivo .env não encontrado, usando variáveis do sistema")
	}

	// Carregar configuração
	cfg, err := config.Load()
	if err != nil {
		log.Fatalf("Erro ao carregar configuração: %v", err)
	}

	// Configurar modo do Gin
	if cfg.Env == "production" {
		gin.SetMode(gin.ReleaseMode)
	}

	// Conectar ao banco de dados
	ctx := context.Background()
	pool, err := postgres.Connect(ctx, cfg.DatabaseURL)
	if err != nil {
		log.Fatalf("Erro ao conectar ao banco: %v", err)
	}
	defer pool.Close()
	log.Println("Conectado ao PostgreSQL")

	// Conectar ao Redis
	rdb, err := redisRepo.Connect(ctx, cfg.RedisURL)
	if err != nil {
		log.Fatalf("Erro ao conectar ao Redis: %v", err)
	}
	defer rdb.Close()
	log.Println("Conectado ao Redis")

	// Inicializar repositórios
	userRepo := postgres.NewUserRepository(pool)
	eventRepo := postgres.NewEventRepository(pool)
	orderRepo := postgres.NewOrderRepository(pool)
	ticketRepo := postgres.NewTicketRepository(pool)
	rateLimiter := redisRepo.NewRateLimiter(rdb)

	// Inicializar serviços
	fraudScorer := fraud.NewAuthScorer(userRepo, pool)
	orderService := service.NewOrderService(pool, orderRepo, ticketRepo, eventRepo)
	mpClient := payment.NewMercadoPagoClient(cfg.MercadoPagoAccessToken)
	paymentService := service.NewPaymentService(mpClient, orderRepo, orderService, userRepo, cfg.FrontendURL)

	// Inicializar handlers
	authHandler := handler.NewAuthHandler(userRepo, fraudScorer, cfg.JWTSecret, cfg.BcryptCost, rdb)
	eventHandler := handler.NewEventHandler(eventRepo)
	orderHandler := handler.NewOrderHandler(orderRepo, orderService)
	ticketHandler := handler.NewTicketHandler(ticketRepo)
	paymentHandler := handler.NewPaymentHandler(paymentService, cfg.MercadoPagoWebhookSecret)
	adminHandler := handler.NewAdminHandler(pool)
	dashboardHandler := handler.NewDashboardHandler(pool)
	alertHandler := handler.NewAlertHandler(pool)
	_ = service.NewAlertService(pool)
	_ = service.NewEmailService(cfg.SMTPHost, cfg.SMTPPort, cfg.SMTPUsername, cfg.SMTPPassword, cfg.SMTPFrom)

	// Criar router
	r := gin.Default()

	// CORS - permite chamadas do Next.js
	r.Use(cors.New(cors.Config{
		AllowOrigins:     []string{cfg.FrontendURL},
		AllowMethods:     []string{"GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"},
		AllowHeaders:     []string{"Origin", "Content-Type", "Authorization", "X-Device-Fingerprint"},
		ExposeHeaders:    []string{"Content-Length"},
		AllowCredentials: true,
	}))

	// Global middleware
	r.Use(middleware.SecurityHeaders())
	r.Use(middleware.RequestID())

	// Swagger docs
	r.GET("/swagger/*any", ginSwagger.WrapHandler(swaggerFiles.Handler))

	// Health check
	r.GET("/health", func(c *gin.Context) {
		c.JSON(200, gin.H{"status": "ok", "service": "ticketify-api"})
	})

	// Rotas da API (versão 1)
	v1 := r.Group("/v1")
	v1.Use(middleware.RateLimit(rateLimiter, 60, 1*time.Minute))
	{
		v1.GET("/ping", func(c *gin.Context) {
			c.JSON(200, gin.H{"message": "pong"})
		})

		// Auth (rate limit mais restritivo)
		auth := v1.Group("/auth")
		auth.Use(middleware.RateLimit(rateLimiter, 10, 1*time.Minute))
		{
			auth.POST("/register", authHandler.Register)
			auth.POST("/login", authHandler.Login)
			auth.POST("/logout", middleware.AuthRequired(cfg.JWTSecret, rdb), authHandler.Logout)
			auth.POST("/refresh", middleware.AuthRequired(cfg.JWTSecret, rdb), authHandler.Refresh)
		}

		// Events (public)
		events := v1.Group("/events")
		{
			events.GET("", eventHandler.ListEvents)
			events.GET("/:id", eventHandler.GetEvent)
		}

		// Events (organizer-only)
		eventsAuth := v1.Group("/events")
		eventsAuth.Use(middleware.AuthRequired(cfg.JWTSecret, rdb))
		eventsAuth.Use(middleware.RoleRequired("ORGANIZER", "ADMIN"))
		eventsAuth.Use(middleware.RateLimitByUser(rateLimiter, 30, 1*time.Minute))
		{
			eventsAuth.POST("", eventHandler.CreateEvent)
			eventsAuth.PUT("/:id", eventHandler.UpdateEvent)
			eventsAuth.DELETE("/:id", eventHandler.DeleteEvent)
		}

		// Dashboard (organizer)
		dashboard := v1.Group("/dashboard")
		dashboard.Use(middleware.AuthRequired(cfg.JWTSecret, rdb))
		dashboard.Use(middleware.RoleRequired("ORGANIZER", "ADMIN"))
		{
			dashboard.GET("/events", eventHandler.ListMyEvents)
			dashboard.GET("/events/:id/stats", dashboardHandler.GetEventStats)
			dashboard.GET("/events/:id/attendees", dashboardHandler.GetAttendees)
			dashboard.GET("/revenue", dashboardHandler.GetRevenue)
		}

		// Admin
		admin := v1.Group("/admin")
		admin.Use(middleware.AuthRequired(cfg.JWTSecret, rdb))
		admin.Use(middleware.RoleRequired("ADMIN"))
		{
			admin.GET("/users", adminHandler.ListUsers)
			admin.GET("/users/:id", adminHandler.GetUser)
			admin.POST("/users/:id/block", adminHandler.BlockUser)
			admin.POST("/users/:id/unblock", adminHandler.UnblockUser)
			admin.GET("/fraud-logs", adminHandler.GetFraudLogs)
			admin.GET("/stats", adminHandler.GetStats)
			admin.GET("/orders", adminHandler.ListOrders)
			admin.GET("/alerts", alertHandler.ListAlerts)
			admin.POST("/alerts/:id/acknowledge", alertHandler.AcknowledgeAlert)
			admin.GET("/alerts/count", alertHandler.GetUnacknowledgedCount)
		}

		// Orders (authenticated)
		orders := v1.Group("/orders")
		orders.Use(middleware.AuthRequired(cfg.JWTSecret, rdb))
		orders.Use(middleware.RateLimitByUser(rateLimiter, 30, 1*time.Minute))
		{
			orders.POST("", orderHandler.CreateOrder)
			orders.GET("/me", orderHandler.ListMyOrders)
			orders.GET("/:id", orderHandler.GetOrder)
			orders.POST("/:id/cancel", orderHandler.CancelOrder)
		}

		// Tickets (authenticated)
		tickets := v1.Group("/tickets")
		tickets.Use(middleware.AuthRequired(cfg.JWTSecret, rdb))
		{
			tickets.GET("/me", ticketHandler.ListMyTickets)
			tickets.GET("/:id", ticketHandler.GetTicket)
			tickets.POST("/:id/validate", middleware.RoleRequired("ORGANIZER", "ADMIN"), ticketHandler.ValidateTicket)
		}

		// Payments
		payments := v1.Group("/payments")
		{
			payments.POST("/preference/:orderId", middleware.AuthRequired(cfg.JWTSecret, rdb), paymentHandler.CreatePreference)
			payments.POST("/webhook", paymentHandler.Webhook)
		}
	}

	// Iniciar servidor com graceful shutdown
	srv := &http.Server{
		Addr:    ":" + cfg.Port,
		Handler: r,
	}

	go func() {
		log.Printf("Servidor rodando na porta %s", cfg.Port)
		if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			log.Fatalf("Erro ao iniciar servidor: %v", err)
		}
	}()

	// Aguardar sinal de shutdown
	quit := make(chan os.Signal, 1)
	signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)
	<-quit
	log.Println("Desligando servidor...")

	shutdownCtx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	if err := srv.Shutdown(shutdownCtx); err != nil {
		log.Fatalf("Erro ao desligar servidor: %v", err)
	}
	log.Println("Servidor desligado")
}
