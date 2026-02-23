'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { api, type AdminUser } from '@/lib/api-client';
import Card from '@/components/ui/Card';

export default function AdminUserDetailPage() {
  const params = useParams();
  const router = useRouter();
  const userId = params.id as string;

  const [user, setUser] = useState<AdminUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [blockReason, setBlockReason] = useState('');

  useEffect(() => {
    api.admin.getUser(userId)
      .then(res => setUser(res.user))
      .catch(() => router.push('/admin/users'))
      .finally(() => setIsLoading(false));
  }, [userId, router]);

  async function handleBlock() {
    if (!blockReason.trim()) return;
    setActionLoading(true);
    try {
      await api.admin.blockUser(userId, blockReason);
      setUser(prev => prev ? { ...prev, is_blocked: true } : null);
      setBlockReason('');
    } catch {
      // ignore
    } finally {
      setActionLoading(false);
    }
  }

  async function handleUnblock() {
    setActionLoading(true);
    try {
      await api.admin.unblockUser(userId);
      setUser(prev => prev ? { ...prev, is_blocked: false } : null);
    } catch {
      // ignore
    } finally {
      setActionLoading(false);
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-1/3 animate-pulse" />
        <div className="h-48 bg-gray-200 dark:bg-gray-700 rounded-lg animate-pulse" />
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="space-y-6">
      <Link href="/admin/users" className="text-sm text-violet-600 dark:text-violet-400 hover:underline">
        &larr; Voltar aos Usuários
      </Link>

      <div className="flex items-center gap-4">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{user.name}</h1>
        <span className={`px-2 py-1 rounded text-xs font-medium ${
          user.role === 'ADMIN' ? 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400' :
          user.role === 'ORGANIZER' ? 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400' :
          'bg-violet-100 text-violet-800 dark:bg-violet-900/30 dark:text-violet-400'
        }`}>
          {user.role}
        </span>
        {user.is_blocked && (
          <span className="px-2 py-1 rounded text-xs font-medium bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400">Bloqueado</span>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Informações</h2>
          <dl className="space-y-3">
            <div>
              <dt className="text-xs text-gray-500 dark:text-gray-400">Email</dt>
              <dd className="text-gray-900 dark:text-gray-200">{user.email}</dd>
            </div>
            <div>
              <dt className="text-xs text-gray-500 dark:text-gray-400">Trust Score</dt>
              <dd className={`text-lg font-bold ${
                user.trust_score >= 80 ? 'text-green-600 dark:text-green-400' :
                user.trust_score >= 50 ? 'text-yellow-600 dark:text-yellow-400' : 'text-red-600 dark:text-red-400'
              }`}>
                {user.trust_score.toFixed(1)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-gray-500 dark:text-gray-400">Fraud Flags</dt>
              <dd className="text-gray-900 dark:text-gray-200">{user.fraud_flags}</dd>
            </div>
            <div>
              <dt className="text-xs text-gray-500 dark:text-gray-400">Cadastro</dt>
              <dd className="text-gray-900 dark:text-gray-200">{new Date(user.created_at).toLocaleString('pt-BR')}</dd>
            </div>
          </dl>
        </Card>

        <Card>
          <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Ações</h2>
          {user.is_blocked ? (
            <button
              onClick={handleUnblock}
              disabled={actionLoading}
              className="w-full py-2 px-4 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
            >
              {actionLoading ? 'Processando...' : 'Desbloquear Usuário'}
            </button>
          ) : (
            <div className="space-y-3">
              <input
                type="text"
                placeholder="Motivo do bloqueio..."
                value={blockReason}
                onChange={e => setBlockReason(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm text-gray-900 dark:text-gray-100 bg-white dark:bg-gray-800 placeholder:text-gray-400 dark:placeholder:text-gray-500"
              />
              <button
                onClick={handleBlock}
                disabled={actionLoading || !blockReason.trim()}
                className="w-full py-2 px-4 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50"
              >
                {actionLoading ? 'Processando...' : 'Bloquear Usuário'}
              </button>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
