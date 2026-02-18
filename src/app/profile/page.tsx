'use client';

import { useAuth } from '@/contexts/AuthContext';
import Card from '@/components/ui/Card';
import Link from 'next/link';

export default function ProfilePage() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="h-64 w-96 bg-gray-200 rounded-lg animate-pulse" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Card className="text-center py-8 max-w-md">
          <p className="text-gray-600 mb-4">Você precisa estar logado para ver seu perfil.</p>
          <Link href="/login" className="text-blue-600 hover:underline font-medium">Fazer Login</Link>
        </Card>
      </div>
    );
  }

  const roleLabels: Record<string, string> = {
    BUYER: 'Comprador',
    ORGANIZER: 'Organizador',
    ADMIN: 'Administrador',
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8 max-w-2xl">
        <h1 className="text-3xl font-bold text-gray-900 mb-6">Meu Perfil</h1>
        <Card>
          <dl className="space-y-4">
            <div>
              <dt className="text-xs text-gray-500 uppercase">Nome</dt>
              <dd className="text-lg font-medium text-gray-900">{user.name}</dd>
            </div>
            <div>
              <dt className="text-xs text-gray-500 uppercase">Email</dt>
              <dd className="text-gray-900">{user.email}</dd>
            </div>
            <div>
              <dt className="text-xs text-gray-500 uppercase">Papel</dt>
              <dd>
                <span className={`px-2 py-1 rounded text-xs font-medium ${
                  user.role === 'ADMIN' ? 'bg-red-100 text-red-800' :
                  user.role === 'ORGANIZER' ? 'bg-purple-100 text-purple-800' :
                  'bg-blue-100 text-blue-800'
                }`}>
                  {roleLabels[user.role] || user.role}
                </span>
              </dd>
            </div>
            <div>
              <dt className="text-xs text-gray-500 uppercase">Trust Score</dt>
              <dd className={`text-lg font-bold ${
                user.trust_score >= 80 ? 'text-green-600' :
                user.trust_score >= 50 ? 'text-yellow-600' : 'text-red-600'
              }`}>
                {user.trust_score.toFixed(0)}
              </dd>
            </div>
          </dl>
        </Card>

        <div className="mt-6 flex gap-4">
          <Link href="/orders" className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium">
            Meus Pedidos
          </Link>
          {(user.role === 'ORGANIZER' || user.role === 'ADMIN') && (
            <Link href="/dashboard" className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 text-sm font-medium">
              Dashboard
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
