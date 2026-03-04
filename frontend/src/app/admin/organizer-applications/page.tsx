'use client';

import { useEffect, useState, useCallback } from 'react';
import { api, type OrganizerApplication } from '@/lib/api-client';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';

const STATUS_FILTERS = ['Todos', 'PENDING', 'APPROVED', 'REJECTED'] as const;

const STATUS_LABELS: Record<string, string> = {
  PENDING: 'Pendente',
  APPROVED: 'Aprovada',
  REJECTED: 'Rejeitada',
};

export default function AdminOrganizerApplicationsPage() {
  const [applications, setApplications] = useState<OrganizerApplication[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState<string>('Todos');
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [rejectId, setRejectId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const fetchApplications = useCallback((status?: string) => {
    setIsLoading(true);
    const params = status && status !== 'Todos' ? { status } : undefined;
    api.admin.listOrganizerApplications(params)
      .then(res => setApplications(res.applications || []))
      .catch(() => {})
      .finally(() => setIsLoading(false));
  }, []);

  useEffect(() => {
    fetchApplications();
  }, [fetchApplications]);

  const handleFilterChange = (status: string) => {
    setActiveFilter(status);
    fetchApplications(status);
  };

  const handleApprove = async (id: string) => {
    setActionLoading(id);
    try {
      await api.admin.approveApplication(id);
      fetchApplications(activeFilter);
    } catch {
      // silently fail
    } finally {
      setActionLoading(null);
    }
  };

  const handleReject = async (id: string) => {
    if (!rejectReason.trim()) return;
    setActionLoading(id);
    try {
      await api.admin.rejectApplication(id, rejectReason);
      setRejectId(null);
      setRejectReason('');
      fetchApplications(activeFilter);
    } catch {
      // silently fail
    } finally {
      setActionLoading(null);
    }
  };

  const pending = applications.filter(a => a.status === 'PENDING').length;

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-1/3 animate-pulse" />
        {[1, 2, 3].map(i => <div key={i} className="h-24 bg-gray-200 dark:bg-gray-700 rounded-lg animate-pulse" />)}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Solicitações de Organizadores</h1>
        {pending > 0 && (
          <span className="px-3 py-1 bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400 rounded-full text-sm font-medium">
            {pending} pendente{pending > 1 ? 's' : ''}
          </span>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {STATUS_FILTERS.map(status => (
          <button
            key={status}
            onClick={() => handleFilterChange(status)}
            className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
              activeFilter === status
                ? 'bg-indigo-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700'
            }`}
          >
            {status === 'Todos' ? 'Todos' : STATUS_LABELS[status] || status}
          </button>
        ))}
      </div>

      {applications.length === 0 ? (
        <Card className="text-center py-8">
          <p className="text-gray-500 dark:text-gray-400">Nenhuma solicitação encontrada.</p>
        </Card>
      ) : (
        <div className="space-y-4">
          {applications.map(app => (
            <Card key={app.id}>
              <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                <div className="flex-1 space-y-3">
                  <div className="flex items-center gap-3">
                    <div>
                      <p className="font-semibold text-gray-900 dark:text-white">{app.user_name}</p>
                      <p className="text-sm text-gray-500 dark:text-gray-400">{app.user_email}</p>
                    </div>
                    <span className={`px-2 py-1 rounded text-xs font-medium ${
                      app.status === 'PENDING' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400' :
                      app.status === 'APPROVED' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' :
                      'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
                    }`}>
                      {STATUS_LABELS[app.status] || app.status}
                    </span>
                  </div>

                  <p className="text-sm text-gray-700 dark:text-gray-300">{app.description}</p>

                  <div className="flex flex-wrap gap-4 text-sm text-gray-500 dark:text-gray-400">
                    <span>{app.city}, {app.state}</span>
                    <span>{app.phone}</span>
                    {app.social_media_url && (
                      <a href={app.social_media_url} target="_blank" rel="noopener noreferrer" className="text-violet-600 dark:text-violet-400 hover:underline">
                        Rede social
                      </a>
                    )}
                    {app.website_url && (
                      <a href={app.website_url} target="_blank" rel="noopener noreferrer" className="text-violet-600 dark:text-violet-400 hover:underline">
                        Website
                      </a>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-1">
                    {app.categories.map(cat => (
                      <span key={cat} className="px-2 py-0.5 bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 rounded text-xs">
                        {cat}
                      </span>
                    ))}
                  </div>

                  <p className="text-xs text-gray-400 dark:text-gray-500">
                    Enviado em {new Date(app.created_at).toLocaleString('pt-BR')}
                  </p>

                  {app.rejection_reason && (
                    <div className="bg-red-50 dark:bg-red-900/20 rounded p-3">
                      <p className="text-xs font-medium text-red-800 dark:text-red-300">Motivo da rejeição:</p>
                      <p className="text-sm text-red-700 dark:text-red-400">{app.rejection_reason}</p>
                    </div>
                  )}
                </div>

                {app.status === 'PENDING' && (
                  <div className="flex flex-col gap-2 lg:min-w-[200px]">
                    <Button
                      variant="primary"
                      onClick={() => handleApprove(app.id)}
                      disabled={actionLoading === app.id}
                      className="w-full"
                    >
                      {actionLoading === app.id ? 'Processando...' : 'Aprovar'}
                    </Button>

                    {rejectId === app.id ? (
                      <div className="space-y-2">
                        <textarea
                          className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-3 py-2 text-sm text-gray-900 dark:text-white"
                          rows={2}
                          placeholder="Motivo da rejeição..."
                          value={rejectReason}
                          onChange={e => setRejectReason(e.target.value)}
                        />
                        <div className="flex gap-2">
                          <Button
                            variant="secondary"
                            onClick={() => handleReject(app.id)}
                            disabled={actionLoading === app.id || !rejectReason.trim()}
                            className="flex-1 text-sm"
                          >
                            Confirmar
                          </Button>
                          <Button
                            variant="secondary"
                            onClick={() => { setRejectId(null); setRejectReason(''); }}
                            className="flex-1 text-sm"
                          >
                            Cancelar
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <Button
                        variant="secondary"
                        onClick={() => setRejectId(app.id)}
                        className="w-full"
                      >
                        Rejeitar
                      </Button>
                    )}
                  </div>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
