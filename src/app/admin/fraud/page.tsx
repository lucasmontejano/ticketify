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
        <div className="h-8 bg-gray-200 rounded w-1/4 animate-pulse" />
        {[1, 2, 3].map(i => <div key={i} className="h-16 bg-gray-200 rounded-lg animate-pulse" />)}
      </div>
    );
  }

  const highRisk = logs.filter(l => l.risk_level === 'HIGH' || l.risk_level === 'CRITICAL').length;
  const blocked = logs.filter(l => l.blocked).length;

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-gray-900">Logs de Fraude</h1>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <p className="text-sm text-gray-500">Total de Logs</p>
          <p className="text-3xl font-bold text-gray-900">{logs.length}</p>
        </Card>
        <Card>
          <p className="text-sm text-gray-500">Alto Risco</p>
          <p className="text-3xl font-bold text-red-600">{highRisk}</p>
        </Card>
        <Card>
          <p className="text-sm text-gray-500">Bloqueados</p>
          <p className="text-3xl font-bold text-orange-600">{blocked}</p>
        </Card>
      </div>

      {logs.length === 0 ? (
        <Card className="text-center py-8">
          <p className="text-gray-500">Nenhum log de fraude registrado.</p>
        </Card>
      ) : (
        <Card className="overflow-x-auto p-0">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-gray-50">
                <th className="text-left p-3 font-medium text-gray-600">Data</th>
                <th className="text-left p-3 font-medium text-gray-600">Risco</th>
                <th className="text-left p-3 font-medium text-gray-600">Score</th>
                <th className="text-left p-3 font-medium text-gray-600">Motivo</th>
                <th className="text-left p-3 font-medium text-gray-600">Bloqueado</th>
              </tr>
            </thead>
            <tbody>
              {logs.map(log => (
                <tr key={log.id} className="border-b last:border-0 hover:bg-gray-50">
                  <td className="p-3 text-gray-500 whitespace-nowrap">
                    {new Date(log.created_at).toLocaleString('pt-BR')}
                  </td>
                  <td className="p-3">
                    <span className={`px-2 py-1 rounded text-xs font-medium ${
                      log.risk_level === 'CRITICAL' ? 'bg-red-200 text-red-900' :
                      log.risk_level === 'HIGH' ? 'bg-red-100 text-red-800' :
                      log.risk_level === 'MEDIUM' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-green-100 text-green-800'
                    }`}>
                      {log.risk_level}
                    </span>
                  </td>
                  <td className="p-3 font-mono text-gray-900">{log.score.toFixed(0)}</td>
                  <td className="p-3 text-gray-600 max-w-xs truncate">{log.reason}</td>
                  <td className="p-3">
                    {log.blocked ? (
                      <span className="px-2 py-1 rounded text-xs font-medium bg-red-100 text-red-800">Sim</span>
                    ) : (
                      <span className="px-2 py-1 rounded text-xs font-medium bg-gray-100 text-gray-600">Não</span>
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
