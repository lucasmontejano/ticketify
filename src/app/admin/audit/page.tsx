'use client';

import { useEffect, useState } from 'react';
import { api, type AuditLog } from '@/lib/api-client';
import Card from '@/components/ui/Card';

export default function AuditPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [entityFilter, setEntityFilter] = useState('');

  useEffect(() => {
    const params: { entity_type?: string } = {};
    if (entityFilter) params.entity_type = entityFilter;

    api.admin.getAuditLogs(params)
      .then(res => setLogs(res.audit_logs || []))
      .catch(() => {})
      .finally(() => setIsLoading(false));
  }, [entityFilter]);

  const entityTypes = [...new Set(logs.map(l => l.entity_type))];

  const formatAction = (action: string) => {
    return action
      .replace(/_/g, ' ')
      .replace(/\b\w/g, c => c.toUpperCase());
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Auditoria</h1>
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map(i => (
            <div key={i} className="h-16 bg-gray-200 dark:bg-gray-700 rounded-lg animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Auditoria</h1>
        {entityTypes.length > 0 && (
          <select
            value={entityFilter}
            onChange={e => { setEntityFilter(e.target.value); setIsLoading(true); }}
            className="px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300"
          >
            <option value="">Todos os tipos</option>
            {entityTypes.map(t => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        )}
      </div>

      {logs.length === 0 ? (
        <Card>
          <p className="text-gray-500 dark:text-gray-400 text-center py-8">Nenhum registro de auditoria encontrado.</p>
        </Card>
      ) : (
        <div className="space-y-3">
          {logs.map(log => (
            <Card key={log.id}>
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="font-medium text-gray-900 dark:text-white">
                    {formatAction(log.action)}
                  </p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    {log.admin_name} &middot; {log.entity_type}
                    {log.entity_id && <span className="font-mono text-xs ml-1">({log.entity_id.slice(0, 8)}...)</span>}
                  </p>
                  {log.ip_address && (
                    <p className="text-xs text-gray-400 dark:text-gray-500">IP: {log.ip_address}</p>
                  )}
                </div>
                <time className="text-xs text-gray-400 dark:text-gray-500 shrink-0">
                  {new Date(log.created_at).toLocaleString('pt-BR')}
                </time>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
