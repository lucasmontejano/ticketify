'use client';

import { useEffect, useState } from 'react';
import { api, type FraudLog } from '@/lib/api-client';
import Card from '@/components/ui/Card';

export default function AdminFraudPage() {
  const [logs, setLogs] = useState<FraudLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    api.admin.getFraudLogs()
      .then(res => setLogs(res.fraud_logs || []))
      .catch(() => {})
      .finally(() => setIsLoading(false));
  }, []);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-1/4 animate-pulse" />
        {[1, 2, 3].map(i => <div key={i} className="h-16 bg-gray-200 dark:bg-gray-700 rounded-lg animate-pulse" />)}
      </div>
    );
  }

  const highRisk = logs.filter(l => l.risk_level === 'HIGH' || l.risk_level === 'CRITICAL').length;
  const blocked = logs.filter(l => l.blocked).length;

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Logs de Fraude</h1>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <p className="text-sm text-gray-500 dark:text-gray-400">Total de Logs</p>
          <p className="text-3xl font-bold text-gray-900 dark:text-white">{logs.length}</p>
        </Card>
        <Card>
          <p className="text-sm text-gray-500 dark:text-gray-400">Alto Risco</p>
          <p className="text-3xl font-bold text-red-600 dark:text-red-400">{highRisk}</p>
        </Card>
        <Card>
          <p className="text-sm text-gray-500 dark:text-gray-400">Bloqueados</p>
          <p className="text-3xl font-bold text-amber-600 dark:text-amber-400">{blocked}</p>
        </Card>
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
