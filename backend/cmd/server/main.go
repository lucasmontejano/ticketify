package main

import (
	"context"
	"log"
	"log/slog"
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
	"github.com/ticketify/ticketify-api/internal/sms"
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
		slog.Info("Arquivo .env não encontrado, usando variáveis do sistema")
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
	slog.Info("Conectado ao PostgreSQL")

	// Conectar ao Redis
	rdb, err := redisRepo.Connect(ctx, cfg.RedisURL)
	if err != nil {
		log.Fatalf("Erro ao conectar ao Redis: %v", err)
	}
	defer rdb.Close()
	slog.Info("Conectado ao Redis")

	// Inicializar repositórios
	userRepo := postgres.NewUserRepository(pool)
	eventRepo := postgres.NewEventRepository(pool)
	orderRepo := postgres.NewOrderRepository(pool)
	ticketRepo := postgres.NewTicketRepository(pool)
	ticketTypeRepo := postgres.NewTicketTypeRepository(pool)
	transferRepo := postgres.NewTransferRepository(pool)
	applicationRepo := postgres.NewApplicationRepository(pool)
	rateLimiter := redisRepo.NewRateLimiter(rdb)

	// Inicializar serviços
	fraudScorer := fraud.NewAuthScorer(userRepo, pool)
	orderService := service.NewOrderService(orderRepo, ticketRepo, eventRepo, ticketTypeRepo)
	mpClient := payment.NewMercadoPagoClient(cfg.MercadoPagoAccessToken)
	paymentService := service.NewPaymentService(mpClient, orderRepo, orderService, userRepo, ticketTypeRepo, fraudScorer, cfg.FrontendURL)
	transferService := service.NewTransferService(transferRepo, ticketRepo, userRepo)
	pdfService := service.NewPDFService()
	emailService := service.NewEmailService(cfg.SMTPHost, cfg.SMTPPort, cfg.SMTPUsername, cfg.SMTPPassword, cfg.SMTPFrom)
	waitlistService := service.NewWaitlistService(rdb, pool, emailService)

	// Wire email service into order service for confirmation emails
	orderService.SetEmailService(emailService, userRepo)

	// Wire waitlist into order service for cancel notifications
	orderService.SetWaitlistService(waitlistService)

	// Wire sales hub for SSE
	salesHub := service.NewSalesHub()
	orderService.SetSalesHub(salesHub)

	// Start payment poller
	pollerCtx, pollerCancel := context.WithCancel(ctx)
	defer pollerCancel()
	poller := service.NewPaymentPoller(mpClient, orderRepo, orderService, userRepo, fraudScorer, 30*time.Second)
	go poller.Start(pollerCtx)

	// Inicializar upload service
	uploadService := service.NewUploadService(cfg.UploadProvider, cfg.UploadLocalPath, "http://localhost:"+cfg.Port)
	uploadHandler := handler.NewUploadHandler(uploadService)

	// Inicializar webhook retry
	webhookRetryService := service.NewWebhookRetryService(rdb, paymentService)
	retryCtx, retryCancel := context.WithCancel(ctx)
	defer retryCancel()
	go webhookRetryService.Start(retryCtx)

	// Inicializar SMS service
	smsService := sms.NewService(cfg.TwilioAccountSID, cfg.TwilioAuthToken, cfg.TwilioPhoneNumber)

	// Inicializar handlers
	authHandler := handler.NewAuthHandler(userRepo, fraudScorer, cfg.JWTSecret, cfg.BcryptCost, rdb, smsService, emailService, cfg.FrontendURL)
	eventHandler := handler.NewEventHandler(eventRepo, ticketTypeRepo, cfg.TurnstileSecretKey)
	orderHandler := handler.NewOrderHandler(orderRepo, orderService, userRepo)
	ticketHandler := handler.NewTicketHandler(ticketRepo, transferService, pdfService, userRepo)
	paymentHandler := handler.NewPaymentHandler(paymentService, webhookRetryService, cfg.MercadoPagoWebhookSecret)
	adminHandler := handler.NewAdminHandler(pool)
	applicationHandler := handler.NewApplicationHandler(applicationRepo, pool)
	dashboardHandler := handler.NewDashboardHandler(pool)
	alertHandler := handler.NewAlertHandler(pool)
	waitlistHandler := handler.NewWaitlistHandler(waitlistService)
	sseHandler := handler.NewSSEHandler(salesHub)
	_ = service.NewAlertService(pool)

	// Criar router
	r := gin.Default()

	// CORS - permite chamadas do Next.js e apps mobile
	r.Use(cors.New(cors.Config{
		AllowOrigins:     cfg.AllowedOrigins,
		AllowMethods:     []string{"GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"},
		AllowHeaders:     []string{"Origin", "Content-Type", "Authorization", "X-Device-Fingerprint", "X-Request-ID"},
		ExposeHeaders:    []string{"Content-Length", "X-Request-ID"},
		AllowCredentials: true,
		AllowOriginFunc: func(origin string) bool {
			// Allow requests with no Origin header (mobile apps, server-to-server)
			if origin == "" {
				return true
			}
			for _, allowed := range cfg.AllowedOrigins {
				if allowed == origin {
					return true
				}
			}
			return false
		},
	}))

	// Global middleware
	r.Use(middleware.SecurityHeaders())
	r.Use(middleware.RequestID())

	// Swagger docs
	r.GET("/swagger/*any", ginSwagger.WrapHandler(swaggerFiles.Handler))

	// Health check with component status
	r.GET("/health", func(c *gin.Context) {
		components := make(map[string]gin.H)
		overall := "ok"

		// Check PostgreSQL
		if err := pool.Ping(ctx); err != nil {
			components["postgresql"] = gin.H{"status": "down", "error": err.Error()}
			overall = "degraded"
		} else {
			components["postgresql"] = gin.H{"status": "up"}
		}

		// Check Redis
		if err := rdb.Ping(ctx).Err(); err != nil {
			components["redis"] = gin.H{"status": "down", "error": err.Error()}
			overall = "degraded"
		} else {
			components["redis"] = gin.H{"status": "up"}
		}

		statusCode := 200
		if overall != "ok" {
			statusCode = 503
		}

		c.JSON(statusCode, gin.H{
			"status":     overall,
			"service":    "ticketify-api",
			"components": components,
			"timestamp":  time.Now().UTC().Format(time.RFC3339),
		})
	})

	// Serve uploaded files
	r.Static("/uploads", cfg.UploadLocalPath)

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
			auth.POST("/2fa/setup", middleware.AuthRequired(cfg.JWTSecret, rdb), authHandler.Setup2FA)
			auth.POST("/2fa/verify", middleware.AuthRequired(cfg.JWTSecret, rdb), authHandler.Verify2FA)
			auth.POST("/2fa/disable", middleware.AuthRequired(cfg.JWTSecret, rdb), authHandler.Disable2FA)
			auth.POST("/2fa/validate", authHandler.Validate2FA)
			auth.GET("/verify-email", authHandler.VerifyEmail)
			auth.POST("/verify-email/send", middleware.AuthRequired(cfg.JWTSecret, rdb), authHandler.SendVerificationEmail)
			auth.POST("/verify-phone/send", middleware.AuthRequired(cfg.JWTSecret, rdb), authHandler.SendPhoneVerification)
			auth.POST("/verify-phone", middleware.AuthRequired(cfg.JWTSecret, rdb), authHandler.VerifyPhone)
			auth.POST("/forgot-password", authHandler.ForgotPassword)
			auth.POST("/reset-password", authHandler.ResetPassword)
			auth.PUT("/profile", middleware.AuthRequired(cfg.JWTSecret, rdb), authHandler.UpdateProfile)
			auth.POST("/change-password", middleware.AuthRequired(cfg.JWTSecret, rdb), authHandler.ChangePassword)
		}

		// Verification status (outside auth rate limit — polled frequently)
		v1.GET("/auth/verification-status", middleware.AuthRequired(cfg.JWTSecret, rdb), authHandler.GetVerificationStatus)

		// Events (public)
		events := v1.Group("/events")
		{
			events.GET("", eventHandler.ListEvents)
			events.GET("/:id", eventHandler.GetEvent)
			events.GET("/:id/ticket-types", eventHandler.ListTicketTypes)
			events.GET("/:id/waitlist/count", waitlistHandler.GetWaitlistCount)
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
			eventsAuth.POST("/:id/ticket-types", eventHandler.CreateTicketType)
			eventsAuth.PUT("/:id/ticket-types/:typeId", eventHandler.UpdateTicketType)
			eventsAuth.DELETE("/:id/ticket-types/:typeId", eventHandler.DeleteTicketType)
		}

		// Uploads (organizer/admin)
		uploads := v1.Group("/uploads")
		uploads.Use(middleware.AuthRequired(cfg.JWTSecret, rdb))
		uploads.Use(middleware.RoleRequired("ORGANIZER", "ADMIN"))
		{
			uploads.POST("/image", uploadHandler.UploadImage)
		}

		// Waitlist (authenticated)
		waitlist := v1.Group("/events")
		waitlist.Use(middleware.AuthRequired(cfg.JWTSecret, rdb))
		{
			waitlist.POST("/:id/waitlist", waitlistHandler.JoinWaitlist)
			waitlist.DELETE("/:id/waitlist", waitlistHandler.LeaveWaitlist)
			waitlist.GET("/:id/waitlist/position", waitlistHandler.GetWaitlistPosition)
		}

		// Organizer Applications (authenticated)
		orgApps := v1.Group("/organizer-applications")
		orgApps.Use(middleware.AuthRequired(cfg.JWTSecret, rdb))
		{
			orgApps.POST("", applicationHandler.SubmitApplication)
			orgApps.GET("/me", applicationHandler.GetMyApplication)
		}

		// Dashboard (organizer)
		dashboard := v1.Group("/dashboard")
		dashboard.Use(middleware.AuthRequired(cfg.JWTSecret, rdb))
		dashboard.Use(middleware.RoleRequired("ORGANIZER", "ADMIN"))
		{
			dashboard.GET("/events", eventHandler.ListMyEvents)
			dashboard.GET("/events/:id/stats", dashboardHandler.GetEventStats)
			dashboard.GET("/events/:id/attendees", dashboardHandler.GetAttendees)
			dashboard.GET("/events/:id/live", sseHandler.LiveSales)
			dashboard.GET("/revenue", dashboardHandler.GetRevenue)
		}

		// Admin
		admin := v1.Group("/admin")
		admin.Use(middleware.AuthRequired(cfg.JWTSecret, rdb))
		admin.Use(middleware.RoleRequired("ADMIN"))
		admin.Use(middleware.AuditLog(pool))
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
			admin.GET("/audit-logs", adminHandler.ListAuditLogs)
			admin.GET("/organizer-applications", applicationHandler.ListApplications)
			admin.PUT("/organizer-applications/:id/approve", applicationHandler.ApproveApplication)
			admin.PUT("/organizer-applications/:id/reject", applicationHandler.RejectApplication)
		}

		// Orders (authenticated)
		orders := v1.Group("/orders")
		orders.Use(middleware.AuthRequired(cfg.JWTSecret, rdb))
		orders.Use(middleware.RateLimitByUser(rateLimiter, 30, 1*time.Minute))
		{
			orders.POST("", orderHandler.CreateOrder)
			orders.GET("/me", orderHandler.ListMyOrders)
			orders.GET("/:id", orderHandler.GetOrder)
			orders.GET("/:id/status", orderHandler.GetOrderStatus)
			orders.POST("/:id/cancel", orderHandler.CancelOrder)
		}

		// Tickets (authenticated)
		tickets := v1.Group("/tickets")
		tickets.Use(middleware.AuthRequired(cfg.JWTSecret, rdb))
		{
			tickets.GET("/me", ticketHandler.ListMyTickets)
			tickets.GET("/:id", ticketHandler.GetTicket)
			tickets.GET("/:id/pdf", ticketHandler.DownloadPDF)
			tickets.POST("/:id/transfer", ticketHandler.TransferTicket)
			tickets.POST("/:id/validate", middleware.RoleRequired("ORGANIZER", "ADMIN"), ticketHandler.ValidateTicket)
			tickets.POST("/validate-by-code", middleware.RoleRequired("ORGANIZER", "ADMIN"), ticketHandler.ValidateByCode)
		}

		// Payments
		payments := v1.Group("/payments")
		{
			payments.POST("/preference/:orderId", middleware.AuthRequired(cfg.JWTSecret, rdb), paymentHandler.CreatePreference)
			payments.POST("/bundle-preference", middleware.AuthRequired(cfg.JWTSecret, rdb), paymentHandler.CreateBundlePreference)
			payments.POST("/webhook", paymentHandler.Webhook)
		}
	}

	// Iniciar servidor com graceful shutdown
	srv := &http.Server{
		Addr:    ":" + cfg.Port,
		Handler: r,
	}

	go func() {
		slog.Info("Servidor rodando", "port", cfg.Port)
		if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			log.Fatalf("Erro ao iniciar servidor: %v", err)
		}
	}()

	// Aguardar sinal de shutdown
	quit := make(chan os.Signal, 1)
	signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)
	<-quit
	slog.Info("Desligando servidor...")

	pollerCancel()
	retryCancel()

	shutdownCtx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	if err := srv.Shutdown(shutdownCtx); err != nil {
		log.Fatalf("Erro ao desligar servidor: %v", err)
	}
	slog.Info("Servidor desligado")
}
