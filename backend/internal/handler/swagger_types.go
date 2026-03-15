package handler

// ============================================================
// Swagger response types — used only for documentation.
// ============================================================

// --- Generic ---

type messageResponse struct {
	Message string `json:"message" example:"Operação realizada com sucesso."`
}

type errorResponse struct {
	Error string `json:"error" example:"Dados inválidos."`
}

// --- Auth ---

type userResponseSwagger struct {
	ID            string  `json:"id" example:"550e8400-e29b-41d4-a716-446655440000"`
	Name          string  `json:"name" example:"João Silva"`
	Email         string  `json:"email" example:"joao@email.com"`
	Role          string  `json:"role" example:"BUYER"`
	EmailVerified bool    `json:"email_verified" example:"false"`
	PhoneVerified bool    `json:"phone_verified" example:"false"`
	PhoneNumber   *string `json:"phone_number,omitempty" example:"+5511999999999"`
	CreatedAt     string  `json:"created_at" example:"2026-01-15T10:30:00Z"`
}

type registerResponse struct {
	User userResponseSwagger `json:"user"`
}

type loginResponse struct {
	Token string              `json:"token" example:"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."`
	User  userResponseSwagger `json:"user"`
}

type login2FAResponse struct {
	Requires2FA  bool   `json:"requires_2fa" example:"true"`
	PartialToken string `json:"partial_token" example:"eyJhbGciOiJIUzI1NiIs..."`
}

type setup2FAResponse struct {
	Secret      string   `json:"secret" example:"JBSWY3DPEHPK3PXP"`
	URL         string   `json:"url" example:"otpauth://totp/Ticketify:joao@email.com?secret=JBSWY3DPEHPK3PXP&issuer=Ticketify"`
	BackupCodes []string `json:"backup_codes"`
}

type sendEmailResponse struct {
	Message string `json:"message" example:"Email de verificação enviado."`
	Token   string `json:"token" example:"eyJhbGciOiJIUzI1NiIs..."`
}

type forgotPasswordResponse struct {
	Message string `json:"message" example:"Se o email estiver cadastrado, você receberá instruções para redefinir sua senha."`
	Token   string `json:"token" example:"eyJhbGciOiJIUzI1NiIs..."`
}

type updateProfileResponse struct {
	Message string              `json:"message" example:"Perfil atualizado com sucesso."`
	User    userResponseSwagger `json:"user"`
}

type verificationStatusResponse struct {
	EmailVerified bool    `json:"email_verified" example:"true"`
	PhoneVerified bool    `json:"phone_verified" example:"false"`
	PhoneNumber   *string `json:"phone_number,omitempty" example:"+5511999999999"`
}

// --- Events ---

type eventSwagger struct {
	ID               string `json:"id" example:"550e8400-e29b-41d4-a716-446655440000"`
	Name             string `json:"name" example:"Rock in Rio 2026"`
	Description      string `json:"description" example:"O maior festival de música do Brasil"`
	Venue            string `json:"venue" example:"Parque Olímpico"`
	City             string `json:"city" example:"Rio de Janeiro"`
	State            string `json:"state" example:"RJ"`
	Category         string `json:"category" example:"show"`
	EventDate        string `json:"event_date" example:"2026-09-15T18:00:00Z"`
	TotalTickets     int    `json:"total_tickets" example:"500"`
	AvailableTickets int    `json:"available_tickets" example:"350"`
	Price            float64 `json:"price" example:"150.00"`
	ImageURL         *string `json:"image_url,omitempty" example:"https://exemplo.com/imagem.jpg"`
	IsActive         bool    `json:"is_active" example:"true"`
	OrganizerID      string  `json:"organizer_id" example:"660e8400-e29b-41d4-a716-446655440000"`
	CreatedAt        string  `json:"created_at" example:"2026-01-15T10:30:00Z"`
}

type listEventsResponse struct {
	Events  []eventSwagger `json:"events"`
	Total   int            `json:"total" example:"42"`
	Page    int            `json:"page" example:"1"`
	PerPage int            `json:"per_page" example:"12"`
}

type singleEventResponse struct {
	Event eventSwagger `json:"event"`
}

// --- Ticket Types ---

type ticketTypeSwagger struct {
	ID                string  `json:"id" example:"770e8400-e29b-41d4-a716-446655440000"`
	EventID           string  `json:"event_id" example:"550e8400-e29b-41d4-a716-446655440000"`
	Name              string  `json:"name" example:"Pista"`
	Description       string  `json:"description" example:"Acesso à pista"`
	Price             float64 `json:"price" example:"150.00"`
	TotalQuantity     int     `json:"total_quantity" example:"400"`
	AvailableQuantity int     `json:"available_quantity" example:"320"`
	IsActive          bool    `json:"is_active" example:"true"`
	SortOrder         int     `json:"sort_order" example:"0"`
}

type listTicketTypesResponse struct {
	TicketTypes []ticketTypeSwagger `json:"ticket_types"`
}

type singleTicketTypeResponse struct {
	TicketType ticketTypeSwagger `json:"ticket_type"`
}

// --- Orders ---

type orderSwagger struct {
	ID             string  `json:"id" example:"880e8400-e29b-41d4-a716-446655440000"`
	UserID         string  `json:"user_id" example:"550e8400-e29b-41d4-a716-446655440000"`
	EventID        string  `json:"event_id" example:"660e8400-e29b-41d4-a716-446655440000"`
	TicketTypeID   string  `json:"ticket_type_id" example:"770e8400-e29b-41d4-a716-446655440000"`
	Quantity       int     `json:"quantity" example:"2"`
	Amount         float64 `json:"amount" example:"300.00"`
	Currency       string  `json:"currency" example:"BRL"`
	Status         string  `json:"status" example:"PENDING"`
	FraudScore     float64 `json:"fraud_score" example:"15.0"`
	IsHighRisk     bool    `json:"is_high_risk" example:"false"`
	EventName      string  `json:"event_name,omitempty" example:"Rock in Rio 2026"`
	TicketTypeName string  `json:"ticket_type_name,omitempty" example:"Pista"`
	CreatedAt      string  `json:"created_at" example:"2026-01-15T10:30:00Z"`
}

type listOrdersResponse struct {
	Orders  []orderSwagger `json:"orders"`
	Total   int            `json:"total" example:"5"`
	Page    int            `json:"page" example:"1"`
	PerPage int            `json:"per_page" example:"20"`
}

type singleOrderResponse struct {
	Order orderSwagger `json:"order"`
}

type orderStatusResponse struct {
	Status string `json:"status" example:"CONFIRMED"`
}

// --- Tickets ---

type ticketSwagger struct {
	ID             string `json:"id" example:"990e8400-e29b-41d4-a716-446655440000"`
	UserID         string `json:"user_id" example:"550e8400-e29b-41d4-a716-446655440000"`
	EventID        string `json:"event_id" example:"660e8400-e29b-41d4-a716-446655440000"`
	OrderID        string `json:"order_id" example:"880e8400-e29b-41d4-a716-446655440000"`
	Code           string `json:"code" example:"TKT-A1B2C3D4"`
	TicketTypeName string `json:"ticket_type_name" example:"Pista"`
	IsUsed         bool   `json:"is_used" example:"false"`
	IsTransferred  bool   `json:"is_transferred" example:"false"`
	CreatedAt      string `json:"created_at" example:"2026-01-15T10:30:00Z"`
}

type listTicketsResponse struct {
	Tickets []ticketSwagger `json:"tickets"`
	Total   int             `json:"total" example:"3"`
	Page    int             `json:"page" example:"1"`
	PerPage int             `json:"per_page" example:"20"`
}

type singleTicketResponse struct {
	Ticket ticketSwagger `json:"ticket"`
}

type validateTicketResponse struct {
	Valid   bool           `json:"valid" example:"true"`
	Ticket  ticketSwagger  `json:"ticket"`
	Message string         `json:"message" example:"Ingresso validado com sucesso!"`
}

type transferSwagger struct {
	ID            string `json:"id" example:"aa0e8400-e29b-41d4-a716-446655440000"`
	TicketID      string `json:"ticket_id" example:"990e8400-e29b-41d4-a716-446655440000"`
	FromUserID    string `json:"from_user_id" example:"550e8400-e29b-41d4-a716-446655440000"`
	ToUserID      string `json:"to_user_id" example:"bb0e8400-e29b-41d4-a716-446655440000"`
	TransferredAt string `json:"transferred_at" example:"2026-01-15T12:00:00Z"`
}

type transferTicketResponse struct {
	Transfer transferSwagger `json:"transfer"`
	Message  string          `json:"message" example:"Ingresso transferido com sucesso!"`
}

// --- Payments ---

type createPreferenceResponse struct {
	ID        string `json:"id" example:"123456789-abcdef"`
	InitPoint string `json:"init_point" example:"https://www.mercadopago.com.br/checkout/v1/redirect?pref_id=123456789-abcdef"`
}

type webhookResponse struct {
	Status string `json:"status" example:"ok"`
}

// --- Waitlist ---

type joinWaitlistResponse struct {
	Message  string `json:"message" example:"Adicionado à lista de espera."`
	Position int64  `json:"position" example:"5"`
}

type waitlistPositionResponse struct {
	Position int64 `json:"position" example:"5"`
}

type waitlistCountResponse struct {
	Count int64 `json:"count" example:"42"`
}

// --- Dashboard ---

type eventStatsResponse struct {
	Stats eventStatsSwagger `json:"stats"`
}

type eventStatsSwagger struct {
	TicketsSold int     `json:"tickets_sold" example:"150"`
	TotalOrders int     `json:"total_orders" example:"120"`
	Revenue     float64 `json:"revenue" example:"18000.00"`
}

type attendeeSwagger struct {
	TicketID string `json:"ticket_id" example:"990e8400-e29b-41d4-a716-446655440000"`
	Code     string `json:"code" example:"TKT-A1B2C3D4"`
	IsUsed   bool   `json:"is_used" example:"false"`
	UsedAt   *string `json:"used_at" example:"2026-09-15T20:00:00Z"`
	Name     string `json:"name" example:"Maria Santos"`
	Email    string `json:"email" example:"maria@email.com"`
}

type attendeesResponse struct {
	Attendees []attendeeSwagger `json:"attendees"`
}

type revenueResponse struct {
	Revenue revenueSwagger `json:"revenue"`
}

type revenueSwagger struct {
	TotalRevenue float64 `json:"total_revenue" example:"45000.00"`
	TotalTickets int     `json:"total_tickets" example:"300"`
	TotalEvents  int     `json:"total_events" example:"5"`
}

type myEventsResponse struct {
	Events []eventSwagger `json:"events"`
}

// --- Admin ---

type adminUserSwagger struct {
	ID         string  `json:"id" example:"550e8400-e29b-41d4-a716-446655440000"`
	Name       string  `json:"name" example:"João Silva"`
	Email      string  `json:"email" example:"joao@email.com"`
	Role       string  `json:"role" example:"BUYER"`
	TrustScore float64 `json:"trust_score" example:"50.0"`
	IsBlocked  bool    `json:"is_blocked" example:"false"`
	FraudFlags int     `json:"fraud_flags" example:"0"`
	CreatedAt  string  `json:"created_at" example:"2026-01-15T10:30:00Z"`
}

type listUsersResponse struct {
	Users   []adminUserSwagger `json:"users"`
	Total   int                `json:"total" example:"150"`
	Page    int                `json:"page" example:"1"`
	PerPage int                `json:"per_page" example:"20"`
}

type adminUserDetailSwagger struct {
	ID         string  `json:"id" example:"550e8400-e29b-41d4-a716-446655440000"`
	Name       string  `json:"name" example:"João Silva"`
	Email      string  `json:"email" example:"joao@email.com"`
	Role       string  `json:"role" example:"BUYER"`
	TrustScore float64 `json:"trust_score" example:"50.0"`
	IsBlocked  bool    `json:"is_blocked" example:"false"`
	FraudFlags int     `json:"fraud_flags" example:"0"`
	CreatedAt  string  `json:"created_at" example:"2026-01-15T10:30:00Z"`
	UpdatedAt  string  `json:"updated_at" example:"2026-01-16T08:00:00Z"`
}

type getUserResponse struct {
	User adminUserDetailSwagger `json:"user"`
}

type fraudLogSwagger struct {
	ID          string  `json:"id" example:"ff0e8400-e29b-41d4-a716-446655440000"`
	OrderID     *string `json:"order_id" example:"880e8400-e29b-41d4-a716-446655440000"`
	UserID      *string `json:"user_id" example:"550e8400-e29b-41d4-a716-446655440000"`
	RiskLevel   string  `json:"risk_level" example:"HIGH"`
	Score       float64 `json:"score" example:"85.0"`
	Reason      string  `json:"reason" example:"IP suspeito; múltiplas tentativas"`
	Blocked     bool    `json:"blocked" example:"true"`
	CreatedAt   string  `json:"created_at" example:"2026-01-15T10:30:00Z"`
	UserName    *string `json:"user_name" example:"João Silva"`
	UserEmail   *string `json:"user_email" example:"joao@email.com"`
	OrderStatus *string `json:"order_status" example:"REJECTED"`
	OrderAmount *float64 `json:"order_amount" example:"300.00"`
}

type fraudLogsResponse struct {
	FraudLogs []fraudLogSwagger `json:"fraud_logs"`
	Total     int               `json:"total" example:"25"`
	Page      int               `json:"page" example:"1"`
	PerPage   int               `json:"per_page" example:"20"`
}

type platformStatsSwagger struct {
	TotalUsers   int     `json:"total_users" example:"1500"`
	TotalEvents  int     `json:"total_events" example:"45"`
	TotalOrders  int     `json:"total_orders" example:"3200"`
	TotalTickets int     `json:"total_tickets" example:"8500"`
	TotalRevenue float64 `json:"total_revenue" example:"425000.00"`
}

type platformStatsResponse struct {
	Stats platformStatsSwagger `json:"stats"`
}

type auditLogSwagger struct {
	ID          string  `json:"id" example:"cc0e8400-e29b-41d4-a716-446655440000"`
	AdminUserID string  `json:"admin_user_id" example:"550e8400-e29b-41d4-a716-446655440000"`
	AdminName   string  `json:"admin_name" example:"Admin User"`
	Action      string  `json:"action" example:"BLOCK_USER"`
	EntityType  string  `json:"entity_type" example:"USER"`
	EntityID    *string `json:"entity_id" example:"660e8400-e29b-41d4-a716-446655440000"`
	IPAddress   *string `json:"ip_address" example:"192.168.1.1"`
	CreatedAt   string  `json:"created_at" example:"2026-01-15T10:30:00Z"`
}

type auditLogsResponse struct {
	AuditLogs []auditLogSwagger `json:"audit_logs"`
	Total     int               `json:"total" example:"100"`
	Page      int               `json:"page" example:"1"`
	PerPage   int               `json:"per_page" example:"20"`
}

type adminOrderSwagger struct {
	ID         string  `json:"id" example:"880e8400-e29b-41d4-a716-446655440000"`
	UserID     string  `json:"user_id" example:"550e8400-e29b-41d4-a716-446655440000"`
	EventID    string  `json:"event_id" example:"660e8400-e29b-41d4-a716-446655440000"`
	Quantity   int     `json:"quantity" example:"2"`
	Amount     float64 `json:"amount" example:"300.00"`
	Status     string  `json:"status" example:"CONFIRMED"`
	FraudScore float64 `json:"fraud_score" example:"15.0"`
	IsHighRisk bool    `json:"is_high_risk" example:"false"`
	CreatedAt  string  `json:"created_at" example:"2026-01-15T10:30:00Z"`
}

type adminListOrdersResponse struct {
	Orders  []adminOrderSwagger `json:"orders"`
	Total   int                 `json:"total" example:"3200"`
	Page    int                 `json:"page" example:"1"`
	PerPage int                 `json:"per_page" example:"20"`
}

// --- Alerts ---

type alertSwagger struct {
	ID             string  `json:"id" example:"dd0e8400-e29b-41d4-a716-446655440000"`
	Type           string  `json:"type" example:"FRAUD_SPIKE"`
	Severity       string  `json:"severity" example:"WARNING"`
	Title          string  `json:"title" example:"Pico de atividade suspeita"`
	Message        string  `json:"message" example:"Detectado aumento de 300% em tentativas de fraude na última hora."`
	Acknowledged   bool    `json:"acknowledged" example:"false"`
	AcknowledgedBy *string `json:"acknowledged_by" example:"550e8400-e29b-41d4-a716-446655440000"`
	AcknowledgedAt *string `json:"acknowledged_at" example:"2026-01-15T11:00:00Z"`
	CreatedAt      string  `json:"created_at" example:"2026-01-15T10:30:00Z"`
}

type listAlertsResponse struct {
	Alerts []alertSwagger `json:"alerts"`
}

type alertCountResponse struct {
	Count int `json:"count" example:"3"`
}

// --- Applications ---

type applicationSwagger struct {
	ID              string  `json:"id" example:"ee0e8400-e29b-41d4-a716-446655440000"`
	UserID          string  `json:"user_id" example:"550e8400-e29b-41d4-a716-446655440000"`
	Phone           string  `json:"phone" example:"+5511999999999"`
	Description     string  `json:"description" example:"Produtor de eventos musicais há 5 anos"`
	SocialMediaURL  *string `json:"social_media_url,omitempty" example:"https://instagram.com/meuevento"`
	WebsiteURL      *string `json:"website_url,omitempty" example:"https://meueventobr.com"`
	City            string  `json:"city" example:"São Paulo"`
	State           string  `json:"state" example:"SP"`
	Status          string  `json:"status" example:"PENDING"`
	CreatedAt       string  `json:"created_at" example:"2026-01-15T10:30:00Z"`
}

type submitApplicationResponse struct {
	Application applicationSwagger `json:"application"`
	Message     string             `json:"message" example:"Solicitação enviada com sucesso!"`
}

type getApplicationResponse struct {
	Application applicationSwagger `json:"application"`
}

type listApplicationsResponse struct {
	Applications []applicationSwagger `json:"applications"`
	Total        int                  `json:"total" example:"10"`
	Page         int                  `json:"page" example:"1"`
	PerPage      int                  `json:"per_page" example:"20"`
}

// --- Upload ---

type uploadResponse struct {
	URL string `json:"url" example:"https://storage.example.com/uploads/image-abc123.jpg"`
}
