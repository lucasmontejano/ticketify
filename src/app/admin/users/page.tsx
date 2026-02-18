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
        <div className="h-8 bg-gray-200 rounded w-1/4 animate-pulse" />
        {[1, 2, 3].map(i => <div key={i} className="h-16 bg-gray-200 rounded-lg animate-pulse" />)}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-gray-900">Usuários</h1>
      <Card className="overflow-x-auto p-0">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-gray-50">
              <th className="text-left p-3 font-medium text-gray-600">Nome</th>
              <th className="text-left p-3 font-medium text-gray-600">Email</th>
              <th className="text-left p-3 font-medium text-gray-600">Papel</th>
              <th className="text-left p-3 font-medium text-gray-600">Trust Score</th>
              <th className="text-left p-3 font-medium text-gray-600">Status</th>
              <th className="text-left p-3 font-medium text-gray-600">Ações</th>
            </tr>
          </thead>
          <tbody>
            {users.map(user => (
              <tr key={user.id} className="border-b last:border-0 hover:bg-gray-50">
                <td className="p-3 text-gray-900 font-medium">{user.name}</td>
                <td className="p-3 text-gray-500">{user.email}</td>
                <td className="p-3">
                  <span className={`px-2 py-1 rounded text-xs font-medium ${
                    user.role === 'ADMIN' ? 'bg-red-100 text-red-800' :
                    user.role === 'ORGANIZER' ? 'bg-purple-100 text-purple-800' :
                    'bg-blue-100 text-blue-800'
                  }`}>
                    {user.role}
                  </span>
                </td>
                <td className="p-3">
                  <span className={`font-medium ${
                    user.trust_score >= 80 ? 'text-green-600' :
                    user.trust_score >= 50 ? 'text-yellow-600' : 'text-red-600'
                  }`}>
                    {user.trust_score.toFixed(0)}
                  </span>
                </td>
                <td className="p-3">
                  {user.is_blocked ? (
                    <span className="px-2 py-1 rounded text-xs font-medium bg-red-100 text-red-800">Bloqueado</span>
                  ) : user.fraud_flags > 0 ? (
                    <span className="px-2 py-1 rounded text-xs font-medium bg-yellow-100 text-yellow-800">
                      {user.fraud_flags} flag(s)
                    </span>
                  ) : (
                    <span className="px-2 py-1 rounded text-xs font-medium bg-green-100 text-green-800">Ativo</span>
                  )}
                </td>
                <td className="p-3">
                  <Link href={`/admin/users/${user.id}`} className="text-blue-600 hover:underline text-sm">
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
