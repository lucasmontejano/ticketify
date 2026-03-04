import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import AdminFraudPage from '../page';

// Mock the api-client module
const mockGetFraudLogs = vi.fn();

vi.mock('@/lib/api-client', () => ({
  api: {
    admin: {
      getFraudLogs: (...args: unknown[]) => mockGetFraudLogs(...args),
    },
  },
}));

const fakeLogs = [
  {
    id: '1',
    order_id: 'order-1',
    user_id: 'user-1',
    risk_level: 'CRITICAL',
    score: 100,
    reason: 'Chargeback detectado via pagamento',
    blocked: false,
    created_at: '2026-01-15T10:00:00Z',
    user_name: 'João Silva',
    user_email: 'joao@email.com',
    order_status: 'CHARGEBACK',
    order_amount: 250.0,
  },
  {
    id: '2',
    order_id: 'order-2',
    user_id: 'user-2',
    risk_level: 'HIGH',
    score: 70,
    reason: 'Reembolso detectado via pagamento',
    blocked: false,
    created_at: '2026-01-14T09:00:00Z',
    user_name: 'Maria Souza',
    user_email: 'maria@email.com',
    order_status: 'REFUNDED',
    order_amount: 150.0,
  },
  {
    id: '3',
    order_id: null,
    user_id: 'user-3',
    risk_level: 'MEDIUM',
    score: 40,
    reason: 'email descartável',
    blocked: true,
    created_at: '2026-01-13T08:00:00Z',
    user_name: 'Carlos Test',
    user_email: 'carlos@mailinator.com',
    order_status: null,
    order_amount: null,
  },
];

describe('AdminFraudPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders fraud logs table with data', async () => {
    mockGetFraudLogs.mockResolvedValue({ fraud_logs: fakeLogs, total: 3 });

    render(<AdminFraudPage />);

    await waitFor(() => {
      expect(screen.getByText('Logs de Fraude')).toBeInTheDocument();
    });

    expect(screen.getByText('João Silva')).toBeInTheDocument();
    expect(screen.getByText('joao@email.com')).toBeInTheDocument();
    expect(screen.getByText('Maria Souza')).toBeInTheDocument();
    expect(screen.getByText('Chargeback detectado via pagamento')).toBeInTheDocument();
    expect(screen.getByText('Reembolso detectado via pagamento')).toBeInTheDocument();
  });

  it('shows correct summary card counts', async () => {
    mockGetFraudLogs.mockResolvedValue({ fraud_logs: fakeLogs, total: 3 });

    render(<AdminFraudPage />);

    await waitFor(() => {
      expect(screen.getByText('Logs de Fraude')).toBeInTheDocument();
    });

    // Total logs
    expect(screen.getByText('3')).toBeInTheDocument();
    // Alto Risco: CRITICAL(1) + HIGH(1) = 2
    expect(screen.getByText('2')).toBeInTheDocument();
    // Chargebacks: 1
    expect(screen.getByText('Chargebacks')).toBeInTheDocument();
    // Reembolsos: 1
    expect(screen.getByText('Reembolsos')).toBeInTheDocument();
  });

  it('renders filter pills and filters on click', async () => {
    mockGetFraudLogs.mockResolvedValue({ fraud_logs: fakeLogs, total: 3 });

    render(<AdminFraudPage />);

    await waitFor(() => {
      expect(screen.getByText('Logs de Fraude')).toBeInTheDocument();
    });

    // Filter pills should be visible
    expect(screen.getByRole('button', { name: 'Todos' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'CRITICAL' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'HIGH' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'MEDIUM' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'LOW' })).toBeInTheDocument();

    // Click CRITICAL filter
    mockGetFraudLogs.mockResolvedValue({
      fraud_logs: [fakeLogs[0]],
      total: 1,
    });

    fireEvent.click(screen.getByRole('button', { name: 'CRITICAL' }));

    await waitFor(() => {
      expect(mockGetFraudLogs).toHaveBeenCalledWith({ risk_level: 'CRITICAL' });
    });
  });

  it('renders empty state when no logs', async () => {
    mockGetFraudLogs.mockResolvedValue({ fraud_logs: [], total: 0 });

    render(<AdminFraudPage />);

    await waitFor(() => {
      expect(screen.getByText('Nenhum log de fraude registrado.')).toBeInTheDocument();
    });
  });

  it('shows order status badges', async () => {
    mockGetFraudLogs.mockResolvedValue({ fraud_logs: fakeLogs, total: 3 });

    render(<AdminFraudPage />);

    await waitFor(() => {
      expect(screen.getByText('CHARGEBACK')).toBeInTheDocument();
      expect(screen.getByText('REFUNDED')).toBeInTheDocument();
    });
  });
});
