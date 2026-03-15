'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api, type AdminUser } from '@/lib/api-client';
import Card from '@/components/ui/Card';

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    api.admin.listUsers()
      .then(res => setUsers(res.users || []))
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

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Usuários</h1>
      <Card className="overflow-x-auto p-0">
        <table className="w-full text-sm min-w-[640px]">
          <thead>
            <tr className="border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800">
              <th className="text-left p-3 font-medium text-gray-600 dark:text-gray-400">Nome</th>
              <th className="text-left p-3 font-medium text-gray-600 dark:text-gray-400">Email</th>
              <th className="text-left p-3 font-medium text-gray-600 dark:text-gray-400">Papel</th>
              <th className="text-left p-3 font-medium text-gray-600 dark:text-gray-400">Trust Score</th>
              <th className="text-left p-3 font-medium text-gray-600 dark:text-gray-400">Status</th>
              <th className="text-left p-3 font-medium text-gray-600 dark:text-gray-400">Ações</th>
            </tr>
          </thead>
          <tbody>
            {users.map(user => (
              <tr key={user.id} className="border-b border-gray-200 dark:border-gray-700 last:border-0 hover:bg-gray-50 dark:hover:bg-gray-800">
                <td className="p-3 text-gray-900 dark:text-white font-medium">{user.name}</td>
                <td className="p-3 text-gray-500 dark:text-gray-400">{user.email}</td>
                <td className="p-3">
                  <span className={`px-2 py-1 rounded text-xs font-medium ${
                    user.role === 'ADMIN' ? 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400' :
                    user.role === 'ORGANIZER' ? 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400' :
                    'bg-violet-100 text-violet-800 dark:bg-violet-900/30 dark:text-violet-400'
                  }`}>
                    {user.role}
                  </span>
                </td>
                <td className="p-3">
                  <span className={`font-medium ${
                    user.trust_score >= 80 ? 'text-green-600 dark:text-green-400' :
                    user.trust_score >= 50 ? 'text-yellow-600 dark:text-yellow-400' : 'text-red-600 dark:text-red-400'
                  }`}>
                    {user.trust_score.toFixed(0)}
                  </span>
                </td>
                <td className="p-3">
                  {user.is_blocked ? (
                    <span className="px-2 py-1 rounded text-xs font-medium bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400">Bloqueado</span>
                  ) : user.fraud_flags > 0 ? (
                    <span className="px-2 py-1 rounded text-xs font-medium bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400">
                      {user.fraud_flags} flag(s)
                    </span>
                  ) : (
                    <span className="px-2 py-1 rounded text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400">Ativo</span>
                  )}
                </td>
                <td className="p-3">
                  <Link href={`/admin/users/${user.id}`} className="text-violet-600 dark:text-violet-400 hover:underline text-sm">
                    Detalhes
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
