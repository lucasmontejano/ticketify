const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';

export class APIError extends Error {
  constructor(public status: number, public data: Record<string, unknown>) {
    super(data?.error ? String(data.error) : `API Error ${status}`);
  }
}

function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('token');
}

function handleUnauthorized() {
  if (typeof window === 'undefined') return;
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  window.location.href = '/login';
}

async function apiRequest<T>(
  endpoint: string,
  options?: RequestInit & { skipAuth?: boolean }
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (!options?.skipAuth) {
    const token = getToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
  }

  // Attach device fingerprint if available
  if (typeof window !== 'undefined') {
    const fp = sessionStorage.getItem('device_fp');
    if (fp) {
      headers['X-Device-Fingerprint'] = fp;
    }
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      ...headers,
      ...options?.headers,
    },
  });

  if (response.status === 401 && !options?.skipAuth) {
    handleUnauthorized();
    throw new APIError(401, { error: 'Sessão expirada' });
  }

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new APIError(response.status, error);
  }

  return response.json();
}

async function apiFetchBlob(
  endpoint: string,
): Promise<Blob> {
  const headers: Record<string, string> = {};

  const token = getToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  if (typeof window !== 'undefined') {
    const fp = sessionStorage.getItem('device_fp');
    if (fp) {
      headers['X-Device-Fingerprint'] = fp;
    }
  }

  const response = await fetch(`${API_URL}${endpoint}`, { headers });

  if (response.status === 401) {
    handleUnauthorized();
    throw new APIError(401, { error: 'Sessão expirada' });
  }

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new APIError(response.status, error);
  }

  return response.blob();
}

// Auth types
interface AuthResponse {
  token: string;
  user: {
    id: string;
    name: string;
    email: string;
    cpf?: string;
    role: 'BUYER' | 'ORGANIZER' | 'ADMIN';
    email_verified: boolean;
    phone_number?: string;
    phone_verified: boolean;
    trust_score: number;
    totp_enabled: boolean;
  };
}

interface RegisterResponse {
  user: AuthResponse['user'];
}

interface RegisterData {
  name: string;
  email: string;
  cpf: string;
  password: string;
  phone_number: string;
}

interface LoginData {
  email: string;
  password: string;
}

// Ticket Type
export interface TicketType {
  id: string;
  event_id: string;
  name: string;
  description: string;
  price: number;
  total_quantity: number;
  available_quantity: number;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

// Event types
export interface Event {
  id: string;
  name: string;
  description: string;
  venue: string;
  city: string;
  state: string;
  category: string;
  event_date: string;
  total_tickets: number;
  available_tickets: number;
  price: number;
  image_url?: string;
  is_active: boolean;
  organizer_id: string;
  created_at: string;
  ticket_types?: TicketType[];
}

export interface EventListResponse {
  events: Event[];
  total: number;
  page: number;
  per_page: number;
}

interface TicketTypeInput {
  name: string;
  description: string;
  price: number;
  total_quantity: number;
  sort_order: number;
}

interface CreateEventData {
  name: string;
  description: string;
  venue: string;
  city: string;
  state: string;
  category: string;
  event_date: string;
  total_tickets?: number;
  price?: number;
  image_url?: string;
  turnstile_token?: string;
  ticket_types?: TicketTypeInput[];
}

// Order types
export interface Order {
  id: string;
  event_id: string;
  user_id: string;
  ticket_type_id: string;
  ticket_type_name?: string;
  quantity: number;
  amount: number;
  status: string;
  created_at: string;
  event_name?: string;
  event_date?: string;
  event_venue?: string;
  event_city?: string;
  event_state?: string;
  event_image_url?: string;
  event?: Event;
}

export interface Ticket {
  id: string;
  order_id: string;
  event_id: string;
  user_id: string;
  ticket_type_id: string;
  ticket_type_name?: string;
  code: string;
  is_used: boolean;
  is_transferred: boolean;
  original_user_id?: string;
  used_at?: string;
  created_at: string;
  event?: {
    name: string;
    event_date: string;
    venue: string;
    city?: string;
    state?: string;
  };
}

export interface Attendee {
  ticket_id: string;
  code: string;
  is_used: boolean;
  used_at: string | null;
  name: string;
  email: string;
}

export interface AdminStats {
  total_users: number;
  total_events: number;
  total_orders: number;
  total_tickets: number;
  total_revenue: number;
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: string;
  trust_score: number;
  is_blocked: boolean;
  fraud_flags: number;
  created_at: string;
  updated_at?: string;
}

export interface FraudLog {
  id: string;
  order_id: string | null;
  user_id: string | null;
  risk_level: string;
  score: number;
  reason: string;
  blocked: boolean;
  created_at: string;
  user_name: string | null;
  user_email: string | null;
  order_status: string | null;
  order_amount: number | null;
}

export interface Alert {
  id: string;
  type: string;
  severity: string;
  title: string;
  message: string;
  metadata: Record<string, unknown>;
  acknowledged: boolean;
  acknowledged_by: string | null;
  acknowledged_at: string | null;
  created_at: string;
}

export interface AuditLog {
  id: string;
  admin_user_id: string;
  admin_name: string;
  action: string;
  entity_type: string;
  entity_id: string | null;
  details: Record<string, unknown>;
  ip_address: string | null;
  created_at: string;
}

export interface OrganizerApplication {
  id: string;
  user_id: string;
  phone: string;
  description: string;
  social_media_url: string | null;
  website_url: string | null;
  city: string;
  state: string;
  categories: string[];
  status: string;
  rejection_reason: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
  user_name?: string;
  user_email?: string;
}

export interface AdminOrder {
  id: string;
  user_id: string;
  event_id: string;
  quantity: number;
  amount: number;
  status: string;
  fraud_score: number;
  is_high_risk: boolean;
  created_at: string;
}

export interface HealthComponent {
  status: 'up' | 'down';
  error?: string;
}

export interface HealthResponse {
  status: 'ok' | 'degraded';
  service: string;
  components: Record<string, HealthComponent>;
  timestamp: string;
}

export const api = {
  health: () => apiRequest<HealthResponse>('/health', { skipAuth: true }),

  auth: {
    register: (data: RegisterData) =>
      apiRequest<RegisterResponse>('/v1/auth/register', {
        method: 'POST',
        body: JSON.stringify(data),
        skipAuth: true,
      }),
    login: (data: LoginData) =>
      apiRequest<AuthResponse & { requires_2fa?: boolean; partial_token?: string }>('/v1/auth/login', {
        method: 'POST',
        body: JSON.stringify(data),
        skipAuth: true,
      }),
    logout: () =>
      apiRequest<{ message: string }>('/v1/auth/logout', {
        method: 'POST',
      }),
    refresh: () =>
      apiRequest<AuthResponse>('/v1/auth/refresh', {
        method: 'POST',
      }),
    setup2FA: () =>
      apiRequest<{ secret: string; url: string; backup_codes: string[] }>('/v1/auth/2fa/setup', {
        method: 'POST',
      }),
    verify2FA: (code: string) =>
      apiRequest<{ message: string }>('/v1/auth/2fa/verify', {
        method: 'POST',
        body: JSON.stringify({ code }),
      }),
    disable2FA: (password: string) =>
      apiRequest<{ message: string }>('/v1/auth/2fa/disable', {
        method: 'POST',
        body: JSON.stringify({ password }),
      }),
    validate2FA: (partialToken: string, code: string) =>
      apiRequest<AuthResponse>('/v1/auth/2fa/validate', {
        method: 'POST',
        body: JSON.stringify({ partial_token: partialToken, code }),
        skipAuth: true,
      }),
    sendVerificationEmail: () =>
      apiRequest<{ message: string; token: string }>('/v1/auth/verify-email/send', {
        method: 'POST',
      }),
    verifyEmail: (token: string) =>
      apiRequest<{ message: string }>(`/v1/auth/verify-email?token=${encodeURIComponent(token)}`, {
        skipAuth: true,
      }),
    forgotPassword: (email: string) =>
      apiRequest<{ message: string; token?: string }>('/v1/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
        skipAuth: true,
      }),
    resetPassword: (token: string, password: string) =>
      apiRequest<{ message: string }>('/v1/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token, password }),
        skipAuth: true,
      }),
    updateProfile: (name: string) =>
      apiRequest<{ message: string; user: AuthResponse['user'] }>('/v1/auth/profile', {
        method: 'PUT',
        body: JSON.stringify({ name }),
      }),
    changePassword: (currentPassword: string, newPassword: string) =>
      apiRequest<{ message: string }>('/v1/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ current_password: currentPassword, new_password: newPassword }),
      }),
    sendPhoneVerification: () =>
      apiRequest<{ message: string }>('/v1/auth/verify-phone/send', {
        method: 'POST',
      }),
    verifyPhone: (code: string) =>
      apiRequest<{ message: string }>('/v1/auth/verify-phone', {
        method: 'POST',
        body: JSON.stringify({ code }),
      }),
    getVerificationStatus: () =>
      apiRequest<{ email_verified: boolean; phone_verified: boolean; phone_number?: string }>('/v1/auth/verification-status'),
  },

  events: {
    list: (params?: { page?: number; category?: string; city?: string; search?: string; past?: boolean }) => {
      const searchParams = new URLSearchParams();
      if (params?.page) searchParams.set('page', String(params.page));
      if (params?.category) searchParams.set('category', params.category);
      if (params?.city) searchParams.set('city', params.city);
      if (params?.search) searchParams.set('search', params.search);
      if (params?.past) searchParams.set('past', 'true');
      const qs = searchParams.toString();
      return apiRequest<EventListResponse>(`/v1/events${qs ? `?${qs}` : ''}`, { skipAuth: true });
    },
    getById: (id: string) =>
      apiRequest<{ event: Event }>(`/v1/events/${id}`, { skipAuth: true }),
    create: (data: CreateEventData) =>
      apiRequest<{ event: Event }>('/v1/events', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    update: (id: string, data: Partial<CreateEventData>) =>
      apiRequest<{ event: Event }>(`/v1/events/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      }),
    delete: (id: string) =>
      apiRequest<{ message: string }>(`/v1/events/${id}`, {
        method: 'DELETE',
      }),
    listMine: () =>
      apiRequest<EventListResponse>('/v1/dashboard/events'),
  },

  ticketTypes: {
    listByEvent: (eventId: string) =>
      apiRequest<{ ticket_types: TicketType[] }>(`/v1/events/${eventId}/ticket-types`, { skipAuth: true }),
    create: (eventId: string, data: TicketTypeInput) =>
      apiRequest<{ ticket_type: TicketType }>(`/v1/events/${eventId}/ticket-types`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    update: (eventId: string, typeId: string, data: Partial<TicketTypeInput & { is_active: boolean }>) =>
      apiRequest<{ ticket_type: TicketType }>(`/v1/events/${eventId}/ticket-types/${typeId}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      }),
    delete: (eventId: string, typeId: string) =>
      apiRequest<{ message: string }>(`/v1/events/${eventId}/ticket-types/${typeId}`, {
        method: 'DELETE',
      }),
  },

  orders: {
    create: (data: { event_id: string; ticket_type_id: string; quantity: number }) =>
      apiRequest<{ order: Order }>('/v1/orders', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    listMine: (params?: { page?: number; per_page?: number }) => {
      const searchParams = new URLSearchParams();
      if (params?.page) searchParams.set('page', String(params.page));
      if (params?.per_page) searchParams.set('per_page', String(params.per_page));
      const qs = searchParams.toString();
      return apiRequest<{ orders: Order[]; total: number; page: number; per_page: number }>(`/v1/orders/me${qs ? `?${qs}` : ''}`);
    },
    getById: (id: string) =>
      apiRequest<{ order: Order }>(`/v1/orders/${id}`),
    getStatus: (id: string) =>
      apiRequest<{ status: string }>(`/v1/orders/${id}/status`),
    cancel: (id: string) =>
      apiRequest<{ order: Order }>(`/v1/orders/${id}/cancel`, {
        method: 'POST',
      }),
  },

  tickets: {
    listMine: (params?: { page?: number; per_page?: number }) => {
      const searchParams = new URLSearchParams();
      if (params?.page) searchParams.set('page', String(params.page));
      if (params?.per_page) searchParams.set('per_page', String(params.per_page));
      const qs = searchParams.toString();
      return apiRequest<{ tickets: Ticket[]; total: number; page: number; per_page: number }>(`/v1/tickets/me${qs ? `?${qs}` : ''}`);
    },
    getById: (id: string) =>
      apiRequest<{ ticket: Ticket }>(`/v1/tickets/${id}`),
    validate: (id: string) =>
      apiRequest<{ valid: boolean; ticket: Ticket; message: string }>(`/v1/tickets/${id}/validate`, {
        method: 'POST',
      }),
    validateByCode: (qrData: string) =>
      apiRequest<{ valid: boolean; ticket: Ticket; message: string }>('/v1/tickets/validate-by-code', {
        method: 'POST',
        body: JSON.stringify({ qr_data: qrData }),
      }),
    transfer: (id: string, cpf: string) =>
      apiRequest<{ transfer: unknown; message: string }>(`/v1/tickets/${id}/transfer`, {
        method: 'POST',
        body: JSON.stringify({ cpf }),
      }),
    downloadPDF: (id: string) => apiFetchBlob(`/v1/tickets/${id}/pdf`),
  },

  payments: {
    createPreference: (orderId: string) =>
      apiRequest<{ init_point: string }>(`/v1/payments/preference/${orderId}`, {
        method: 'POST',
      }),
    createBundlePreference: (orderIds: string[]) =>
      apiRequest<{ init_point: string }>(`/v1/payments/bundle-preference`, {
        method: 'POST',
        body: JSON.stringify({ order_ids: orderIds }),
      }),
  },

  waitlist: {
    join: (eventId: string) =>
      apiRequest<{ message: string; position: number }>(`/v1/events/${eventId}/waitlist`, {
        method: 'POST',
      }),
    leave: (eventId: string) =>
      apiRequest<{ message: string }>(`/v1/events/${eventId}/waitlist`, {
        method: 'DELETE',
      }),
    getPosition: (eventId: string) =>
      apiRequest<{ position: number }>(`/v1/events/${eventId}/waitlist/position`),
    getCount: (eventId: string) =>
      apiRequest<{ count: number }>(`/v1/events/${eventId}/waitlist/count`, { skipAuth: true }),
  },

  uploads: {
    image: async (file: File): Promise<{ url: string }> => {
      const formData = new FormData();
      formData.append('file', file);
      const headers: Record<string, string> = {};
      const token = getToken();
      if (token) headers['Authorization'] = `Bearer ${token}`;
      const response = await fetch(`${API_URL}/v1/uploads/image`, {
        method: 'POST',
        headers,
        body: formData,
      });
      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new APIError(response.status, error);
      }
      return response.json();
    },
  },

  organizerApplications: {
    submit: (data: {
      phone: string;
      description: string;
      social_media_url?: string;
      website_url?: string;
      city: string;
      state: string;
      categories: string[];
    }) =>
      apiRequest<{ application: OrganizerApplication; message: string }>('/v1/organizer-applications', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    getMine: () =>
      apiRequest<{ application: OrganizerApplication }>('/v1/organizer-applications/me'),
  },

  dashboard: {
    getRevenue: () =>
      apiRequest<{ revenue: { total_revenue: number; total_tickets: number; total_events: number } }>('/v1/dashboard/revenue'),
    getEventStats: (eventId: string) =>
      apiRequest<{ stats: { tickets_sold: number; total_orders: number; revenue: number } }>(`/v1/dashboard/events/${eventId}/stats`),
    getAttendees: (eventId: string) =>
      apiRequest<{ attendees: Attendee[] }>(`/v1/dashboard/events/${eventId}/attendees`),
  },

  admin: {
    getStats: () =>
      apiRequest<{ stats: AdminStats }>('/v1/admin/stats'),
    listUsers: () =>
      apiRequest<{ users: AdminUser[] }>('/v1/admin/users'),
    getUser: (id: string) =>
      apiRequest<{ user: AdminUser }>(`/v1/admin/users/${id}`),
    blockUser: (id: string, reason: string) =>
      apiRequest<{ message: string }>(`/v1/admin/users/${id}/block`, {
        method: 'POST',
        body: JSON.stringify({ reason }),
      }),
    unblockUser: (id: string) =>
      apiRequest<{ message: string }>(`/v1/admin/users/${id}/unblock`, {
        method: 'POST',
      }),
    getFraudLogs: (params?: { risk_level?: string }) => {
      const searchParams = new URLSearchParams();
      if (params?.risk_level) searchParams.set('risk_level', params.risk_level);
      const qs = searchParams.toString();
      return apiRequest<{ fraud_logs: FraudLog[]; total: number }>(`/v1/admin/fraud-logs${qs ? `?${qs}` : ''}`);
    },
    listOrders: () =>
      apiRequest<{ orders: AdminOrder[] }>('/v1/admin/orders'),
    getAlerts: (params?: { severity?: string; acknowledged?: string }) => {
      const searchParams = new URLSearchParams();
      if (params?.severity) searchParams.set('severity', params.severity);
      if (params?.acknowledged) searchParams.set('acknowledged', params.acknowledged);
      const qs = searchParams.toString();
      return apiRequest<{ alerts: Alert[] }>(`/v1/admin/alerts${qs ? `?${qs}` : ''}`);
    },
    acknowledgeAlert: (id: string) =>
      apiRequest<{ message: string }>(`/v1/admin/alerts/${id}/acknowledge`, { method: 'POST' }),
    getAlertCount: () =>
      apiRequest<{ count: number }>('/v1/admin/alerts/count'),
    getAuditLogs: (params?: { entity_type?: string; action?: string }) => {
      const searchParams = new URLSearchParams();
      if (params?.entity_type) searchParams.set('entity_type', params.entity_type);
      if (params?.action) searchParams.set('action', params.action);
      const qs = searchParams.toString();
      return apiRequest<{ audit_logs: AuditLog[] }>(`/v1/admin/audit-logs${qs ? `?${qs}` : ''}`);
    },
    listOrganizerApplications: (params?: { status?: string }) => {
      const searchParams = new URLSearchParams();
      if (params?.status) searchParams.set('status', params.status);
      const qs = searchParams.toString();
      return apiRequest<{ applications: OrganizerApplication[]; total: number }>(
        `/v1/admin/organizer-applications${qs ? `?${qs}` : ''}`
      );
    },
    approveApplication: (id: string) =>
      apiRequest<{ message: string }>(`/v1/admin/organizer-applications/${id}/approve`, { method: 'PUT' }),
    rejectApplication: (id: string, reason: string) =>
      apiRequest<{ message: string }>(`/v1/admin/organizer-applications/${id}/reject`, {
        method: 'PUT',
        body: JSON.stringify({ reason }),
      }),
  },
};
