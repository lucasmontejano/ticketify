'use client';

import { useEffect, useState } from 'react';
import { api, type Alert } from '@/lib/api-client';
import Card from '@/components/ui/Card';

export default function AdminAlertsPage() {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'unread'>('unread');

  useEffect(() => {
    setIsLoading(true);
    api.admin.getAlerts({ acknowledged: filter === 'unread' ? 'false' : undefined })
      .then(res => setAlerts(res.alerts || []))
      .catch(() => {})
      .finally(() => setIsLoading(false));
  }, [filter]);

  async function handleAcknowledge(id: string) {
    try {
      await api.admin.acknowledgeAlert(id);
      setAlerts(prev => prev.map(a => a.id === id ? { ...a, acknowledged: true } : a));
    } catch {
      // ignore
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-8 bg-gray-200 rounded w-1/4 animate-pulse" />
        {[1, 2, 3].map(i => <div key={i} className="h-20 bg-gray-200 rounded-lg animate-pulse" />)}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-gray-900">Alertas</h1>
        <div className="flex gap-2">
          <button
            onClick={() => setFilter('unread')}
            className={`px-3 py-1 rounded text-sm font-medium ${
              filter === 'unread' ? 'bg-red-600 text-white' : 'bg-gray-200 text-gray-700'
            }`}
          >
            Não lidos
          </button>
          <button
            onClick={() => setFilter('all')}
            className={`px-3 py-1 rounded text-sm font-medium ${
              filter === 'all' ? 'bg-red-600 text-white' : 'bg-gray-200 text-gray-700'
            }`}
          >
            Todos
          </button>
        </div>
      </div>

      {alerts.length === 0 ? (
        <Card className="text-center py-8">
          <p className="text-gray-500">
            {filter === 'unread' ? 'Nenhum alerta pendente.' : 'Nenhum alerta encontrado.'}
          </p>
        </Card>
      ) : (
        <div className="space-y-3">
          {alerts.map(alert => (
            <Card key={alert.id} className={`${!alert.acknowledged ? 'border-l-4' : ''} ${
              alert.severity === 'CRITICAL' ? 'border-l-red-600' :
              alert.severity === 'WARNING' ? 'border-l-yellow-500' :
              'border-l-blue-500'
            }`}>
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                      alert.severity === 'CRITICAL' ? 'bg-red-100 text-red-800' :
                      alert.severity === 'WARNING' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-blue-100 text-blue-800'
                    }`}>
                      {alert.severity}
                    </span>
                    <span className="text-xs text-gray-400">
                      {new Date(alert.created_at).toLocaleString('pt-BR')}
                    </span>
                  </div>
                  <h3 className="font-bold text-gray-900">{alert.title}</h3>
                  <p className="text-sm text-gray-600 mt-1">{alert.message}</p>
                </div>
                {!alert.acknowledged && (
                  <button
                    onClick={() => handleAcknowledge(alert.id)}
                    className="ml-4 px-3 py-1 text-sm bg-gray-100 hover:bg-gray-200 rounded text-gray-700"
                  >
                    Reconhecer
                  </button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
