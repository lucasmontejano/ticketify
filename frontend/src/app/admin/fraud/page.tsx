'use client';

import { useEffect, useState, useCallback } from 'react';
import { api, type FraudLog } from '@/lib/api-client';
import Card from '@/components/ui/Card';

const RISK_LEVELS = ['Todos', 'CRITICAL', 'HIGH', 'MEDIUM', 'LOW'] as const;

export default function AdminFraudPage() {
  const [logs, setLogs] = useState<FraudLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState<string>('Todos');

  const fetchLogs = useCallback((riskLevel?: string) => {
    setIsLoading(true);
    const params = riskLevel && riskLevel !== 'Todos' ? { risk_level: riskLevel } : undefined;
    api.admin.getFraudLogs(params)
      .then(res => setLogs(res.fraud_logs || []))
      .catch(() => {})
      .finally(() => setIsLoading(false));
  }, []);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const handleFilterChange = (level: string) => {
    setActiveFilter(level);
    fetchLogs(level);
  };

  const chargebacks = logs.filter(l => l.reason?.toLowerCase().includes('chargeback')).length;
  const refunds = logs.filter(l => l.reason?.toLowerCase().includes('reembolso')).length;
  const highRisk = logs.filter(l => l.risk_level === 'HIGH' || l.risk_level === 'CRITICAL').length;
  const blocked = logs.filter(l => l.blocked).length;

  const formatCurrency = (value: number | null) => {
    if (value == null) return '—';
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-1/4 animate-pulse" />
        {[1, 2, 3].map(i => <div key={i} className="h-16 bg-gray-200 dark:bg-gray-700 rounded-lg animate-pulse" />)}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Logs de Fraude</h1>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <p className="text-sm text-gray-500 dark:text-gray-400">Total de Logs</p>
          <p className="text-3xl font-bold text-gray-900 dark:text-white">{logs.length}</p>
        </Card>
        <Card>
          <p className="text-sm text-gray-500 dark:text-gray-400">Alto Risco</p>
          <p className="text-3xl font-bold text-red-600 dark:text-red-400">{highRisk}</p>
        </Card>
        <Card>
          <p className="text-sm text-gray-500 dark:text-gray-400">Chargebacks</p>
          <p className="text-3xl font-bold text-red-700 dark:text-red-300">{chargebacks}</p>
        </Card>
        <Card>
          <p className="text-sm text-gray-500 dark:text-gray-400">Reembolsos</p>
          <p className="text-3xl font-bold text-amber-600 dark:text-amber-400">{refunds}</p>
        </Card>
      </div>

      {/* Risk level filter pills */}
      <div className="flex flex-wrap gap-2">
        {RISK_LEVELS.map(level => (
          <button
            key={level}
            onClick={() => handleFilterChange(level)}
            className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
              activeFilter === level
                ? 'bg-indigo-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700'
            }`}
          >
            {level === 'Todos' ? 'Todos' : level}
          </button>
        ))}
      </div>

      {logs.length === 0 ? (
        <Card className="text-center py-8">
          <p className="text-gray-500 dark:text-gray-400">Nenhum log de fraude registrado.</p>
        </Card>
      ) : (
        <Card className="overflow-x-auto p-0">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800">
                <th className="text-left p-3 font-medium text-gray-600 dark:text-gray-400">Data</th>
                <th className="text-left p-3 font-medium text-gray-600 dark:text-gray-400">Risco</th>
                <th className="text-left p-3 font-medium text-gray-600 dark:text-gray-400">Score</th>
                <th className="text-left p-3 font-medium text-gray-600 dark:text-gray-400">Motivo</th>
                <th className="text-left p-3 font-medium text-gray-600 dark:text-gray-400">Usuário</th>
                <th className="text-left p-3 font-medium text-gray-600 dark:text-gray-400">Pedido</th>
                <th className="text-left p-3 font-medium text-gray-600 dark:text-gray-400">Valor</th>
                <th className="text-left p-3 font-medium text-gray-600 dark:text-gray-400">Bloqueado</th>
              </tr>
            </thead>
            <tbody>
              {logs.map(log => (
                <tr key={log.id} className="border-b border-gray-200 dark:border-gray-700 last:border-0 hover:bg-gray-50 dark:hover:bg-gray-800">
                  <td className="p-3 text-gray-500 dark:text-gray-400 whitespace-nowrap">
                    {new Date(log.created_at).toLocaleString('pt-BR')}
                  </td>
                  <td className="p-3">
                    <span className={`px-2 py-1 rounded text-xs font-medium ${
                      log.risk_level === 'CRITICAL' ? 'bg-red-200 text-red-900 dark:bg-red-900/40 dark:text-red-300' :
                      log.risk_level === 'HIGH' ? 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400' :
                      log.risk_level === 'MEDIUM' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400' :
                      'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
                    }`}>
                      {log.risk_level}
                    </span>
                  </td>
                  <td className="p-3 font-mono text-gray-900 dark:text-white">{log.score.toFixed(0)}</td>
                  <td className="p-3 text-gray-600 dark:text-gray-400 max-w-xs truncate">{log.reason}</td>
                  <td className="p-3 text-gray-600 dark:text-gray-400">
                    {log.user_name ? (
                      <div>
                        <div className="font-medium text-gray-900 dark:text-white">{log.user_name}</div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">{log.user_email}</div>
                      </div>
                    ) : (
                      <span className="text-gray-400">—</span>
                    )}
                  </td>
                  <td className="p-3">
                    {log.order_status ? (
                      <span className={`px-2 py-1 rounded text-xs font-medium ${
                        log.order_status === 'CHARGEBACK' ? 'bg-red-200 text-red-900 dark:bg-red-900/40 dark:text-red-300' :
                        log.order_status === 'REFUNDED' ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400' :
                        log.order_status === 'CONFIRMED' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' :
                        'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400'
                      }`}>
                        {log.order_status}
                      </span>
                    ) : (
                      <span className="text-gray-400">—</span>
                    )}
                  </td>
                  <td className="p-3 font-mono text-gray-900 dark:text-white whitespace-nowrap">
                    {formatCurrency(log.order_amount)}
                  </td>
                  <td className="p-3">
                    {log.blocked ? (
                      <span className="px-2 py-1 rounded text-xs font-medium bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400">Sim</span>
                    ) : (
                      <span className="px-2 py-1 rounded text-xs font-medium bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400">Não</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
