const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';

class APIError extends Error {
  constructor(public status: number, public data: unknown) {
    super(`API Error ${status}`);
  }
}

async function apiRequest<T>(
  endpoint: string,
  token?: string,
  options?: RequestInit
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      ...headers,
      ...options?.headers,
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new APIError(response.status, error);
  }

  return response.json();
}

export const api = {
  health: () => apiRequest<{ status: string }>('/health'),

  events: {
    list: (token?: string) =>
      apiRequest<unknown[]>('/v1/events', token),
    getById: (id: string, token?: string) =>
      apiRequest<unknown>(`/v1/events/${id}`, token),
  },

  orders: {
    create: (data: unknown, token: string) =>
      apiRequest<unknown>('/v1/orders', token, {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    listMine: (token: string) =>
      apiRequest<unknown[]>('/v1/orders/me', token),
  },

  payments: {
    createPreference: (orderId: string, token: string) =>
      apiRequest<unknown>(`/v1/payments/preference/${orderId}`, token, {
        method: 'POST',
      }),
  },
};
