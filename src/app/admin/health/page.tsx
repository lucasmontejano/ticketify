'use client';

import { useEffect, useState, useCallback } from 'react';
import { api, type HealthResponse } from '@/lib/api-client';
import Card from '@/components/ui/Card';

export default function HealthPage() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchHealth = useCallback(async () => {
    try {
      const data = await api.health();
      setHealth(data);
      setError(null);
    } catch {
      setError('Não foi possível conectar à API');
      setHealth(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchHealth();
    const interval = setInterval(fetchHealth, 15000);
    return () => clearInterval(interval);
  }, [fetchHealth]);

  const statusColor = (status: string) => {
    if (status === 'up' || status === 'ok') return 'bg-green-500';
    if (status === 'degraded') return 'bg-yellow-500';
    return 'bg-red-500';
  };

  const statusLabel = (status: string) => {
    if (status === 'up' || status === 'ok') return 'Operacional';
    if (status === 'degraded') return 'Degradado';
    return 'Indisponível';
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Saúde do Sistema</h1>
        <div className="space-y-4">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-20 bg-gray-200 dark:bg-gray-700 rounded-lg animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Saúde do Sistema</h1>
        <button
          onClick={fetchHealth}
          className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
        >
          Atualizar
        </button>
      </div>

      {error ? (
        <Card>
          <div className="flex items-center gap-3">
            <span className="w-3 h-3 rounded-full bg-red-500 shrink-0" />
            <div>
              <p className="font-medium text-gray-900 dark:text-white">API</p>
              <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
            </div>
          </div>
        </Card>
      ) : health ? (
        <>
          <Card>
            <div className="flex items-center gap-3">
              <span className={`w-3 h-3 rounded-full ${statusColor(health.status)} shrink-0`} />
              <div>
                <p className="font-medium text-gray-900 dark:text-white">Status Geral</p>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {statusLabel(health.status)} — {health.service}
                </p>
              </div>
            </div>
          </Card>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {Object.entries(health.components).map(([name, component]) => (
              <Card key={name}>
                <div className="flex items-center gap-3">
                  <span className={`w-3 h-3 rounded-full ${statusColor(component.status)} shrink-0`} />
                  <div>
                    <p className="font-medium text-gray-900 dark:text-white capitalize">{name}</p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      {statusLabel(component.status)}
                    </p>
                    {component.error && (
                      <p className="text-xs text-red-500 dark:text-red-400 mt-1">{component.error}</p>
                    )}
                  </div>
                </div>
              </Card>
            ))}
          </div>

          <p className="text-xs text-gray-400 dark:text-gray-500">
            Última verificação: {new Date(health.timestamp).toLocaleString('pt-BR')}
            {' · '}Atualização automática a cada 15s
          </p>
        </>
      ) : null}
    </div>
  );
}
