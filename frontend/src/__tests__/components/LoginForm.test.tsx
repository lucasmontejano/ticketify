import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import LoginForm from '@/components/forms/LoginForm';

// Mock next/navigation
const pushMock = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock }),
}));

// Mock AuthContext
const loginMock = vi.fn();
vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ login: loginMock }),
}));

// Mock api-client
const loginApiMock = vi.fn();
vi.mock('@/lib/api-client', () => ({
  api: {
    auth: {
      login: (...args: unknown[]) => loginApiMock(...args),
    },
  },
  APIError: class APIError extends Error {
    status: number;
    data: unknown;
    constructor(status: number, data: Record<string, unknown>) {
      super(data?.error ? String(data.error) : `API Error ${status}`);
      this.status = status;
      this.data = data;
    }
  },
}));

describe('LoginForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders email and password fields', () => {
    render(<LoginForm />);
    expect(screen.getByLabelText('Email')).toBeInTheDocument();
    expect(screen.getByLabelText('Senha')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Entrar' })).toBeInTheDocument();
  });

  it('submits form and redirects BUYER to /events', async () => {
    const user = userEvent.setup();
    loginApiMock.mockResolvedValue({
      token: 'test-token',
      user: { id: '1', name: 'Test', email: 'test@test.com', role: 'BUYER', email_verified: true, phone_verified: true, trust_score: 50, totp_enabled: false },
    });

    render(<LoginForm />);

    await user.type(screen.getByLabelText('Email'), 'test@test.com');
    await user.type(screen.getByLabelText('Senha'), 'password123');
    await user.click(screen.getByRole('button', { name: 'Entrar' }));

    await waitFor(() => {
      expect(loginApiMock).toHaveBeenCalledWith({ email: 'test@test.com', password: 'password123' });
      expect(loginMock).toHaveBeenCalled();
      expect(pushMock).toHaveBeenCalledWith('/events');
    });
  });

  it('redirects ORGANIZER to /dashboard', async () => {
    const user = userEvent.setup();
    loginApiMock.mockResolvedValue({
      token: 'test-token',
      user: { id: '1', name: 'Org', email: 'org@test.com', role: 'ORGANIZER', email_verified: true, phone_verified: true, trust_score: 50, totp_enabled: false },
    });

    render(<LoginForm />);

    await user.type(screen.getByLabelText('Email'), 'org@test.com');
    await user.type(screen.getByLabelText('Senha'), 'password123');
    await user.click(screen.getByRole('button', { name: 'Entrar' }));

    await waitFor(() => {
      expect(pushMock).toHaveBeenCalledWith('/dashboard');
    });
  });

  it('shows error message on API failure', async () => {
    const user = userEvent.setup();
    const { APIError } = await import('@/lib/api-client');
    loginApiMock.mockRejectedValue(new APIError(401, { error: 'Credenciais inválidas' }));

    render(<LoginForm />);

    await user.type(screen.getByLabelText('Email'), 'test@test.com');
    await user.type(screen.getByLabelText('Senha'), 'wrong');
    await user.click(screen.getByRole('button', { name: 'Entrar' }));

    await waitFor(() => {
      expect(screen.getByText('Credenciais inválidas')).toBeInTheDocument();
    });
  });

  it('shows loading state during submit', async () => {
    const user = userEvent.setup();
    loginApiMock.mockImplementation(() => new Promise(() => {})); // Never resolves

    render(<LoginForm />);

    await user.type(screen.getByLabelText('Email'), 'test@test.com');
    await user.type(screen.getByLabelText('Senha'), 'password123');
    await user.click(screen.getByRole('button', { name: 'Entrar' }));

    await waitFor(() => {
      expect(screen.getByText('Entrando...')).toBeInTheDocument();
    });
  });
});
