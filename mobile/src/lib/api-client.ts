import * as SecureStore from 'expo-secure-store';

// For physical device: use your PC's LAN IP
// For emulator: use 10.0.2.2
const API_URL = 'http://192.168.15.48:8080';

export class APIError extends Error {
  constructor(public status: number, public data: Record<string, unknown>) {
    super(data?.error ? String(data.error) : `API Error ${status}`);
  }
}

let _onUnauthorized: (() => void) | null = null;

export function setOnUnauthorized(fn: () => void) {
  _onUnauthorized = fn;
}

async function getToken(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync('token');
  } catch {
    return null;
  }
}

function handleUnauthorized() {
  SecureStore.deleteItemAsync('token');
  SecureStore.deleteItemAsync('user');
  _onUnauthorized?.();
}

async function apiRequest<T>(
  endpoint: string,
  options?: RequestInit & { skipAuth?: boolean }
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (!options?.skipAuth) {
    const token = await getToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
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

// Auth types
export interface AuthResponse {
  token: string;
  user: User;
}

export interface User {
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

// Ticket types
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

export const api = {
  auth: {
    register: (data: RegisterData) =>
      apiRequest<{ user: User }>('/v1/auth/register', {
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
    validate2FA: (partialToken: string, code: string) =>
      apiRequest<AuthResponse>('/v1/auth/2fa/validate', {
        method: 'POST',
        body: JSON.stringify({ partial_token: partialToken, code }),
        skipAuth: true,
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
    updateProfile: (name: string) =>
      apiRequest<{ message: string; user: User }>('/v1/auth/profile', {
        method: 'PUT',
        body: JSON.stringify({ name }),
      }),
    changePassword: (currentPassword: string, newPassword: string) =>
      apiRequest<{ message: string }>('/v1/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ current_password: currentPassword, new_password: newPassword }),
      }),
    sendVerificationEmail: () =>
      apiRequest<{ message: string; token?: string }>('/v1/auth/verify-email/send', {
        method: 'POST',
      }),
    verifyEmail: (token: string) =>
      apiRequest<{ message: string }>(`/v1/auth/verify-email?token=${encodeURIComponent(token)}`),
    getVerificationStatus: () =>
      apiRequest<{ email_verified: boolean; phone_verified: boolean; phone_number?: string }>('/v1/auth/verification-status'),
    forgotPassword: (email: string) =>
      apiRequest<{ message: string }>('/v1/auth/forgot-password', {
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
    sendPhoneVerification: () =>
      apiRequest<{ message: string }>('/v1/auth/verify-phone/send', {
        method: 'POST',
      }),
    verifyPhone: (code: string) =>
      apiRequest<{ message: string }>('/v1/auth/verify-phone', {
        method: 'POST',
        body: JSON.stringify({ code }),
      }),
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
    transfer: (id: string, cpf: string) =>
      apiRequest<{ transfer: unknown; message: string }>(`/v1/tickets/${id}/transfer`, {
        method: 'POST',
        body: JSON.stringify({ cpf }),
      }),
    validateByCode: (qrData: string) =>
      apiRequest<{ valid: boolean; ticket: Ticket; message: string }>('/v1/tickets/validate-by-code', {
        method: 'POST',
        body: JSON.stringify({ qr_data: qrData }),
      }),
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

  organizerApplications: {
    submit: (data: { phone: string; description: string; city: string; state: string; categories: string[] }) =>
      apiRequest<{ application: unknown; message: string }>('/v1/organizer-applications', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    getMine: () =>
      apiRequest<{ application: { id: string; status: string; created_at: string } | null }>('/v1/organizer-applications/me'),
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
};
