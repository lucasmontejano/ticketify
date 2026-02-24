'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import { api } from '@/lib/api-client';

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token');
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');

  useEffect(() => {
    if (!token) {
      setStatus('error');
      return;
    }
    api.auth.verifyEmail(token)
      .then(() => setStatus('success'))
      .catch(() => setStatus('error'));
  }, [token]);

  return (
    <Card className="text-center">
      {status === 'loading' && (
        <p className="text-gray-600 dark:text-gray-400">Verificando email...</p>
      )}
      {status === 'success' && (
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Email verificado!</h1>
          <p className="text-gray-600 dark:text-gray-400 mb-4">Seu email foi confirmado com sucesso.</p>
          <Link href="/profile">
            <Button className="w-full">Ir para o Perfil</Button>
          </Link>
        </div>
      )}
      {status === 'error' && (
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Erro na verificação</h1>
          <p className="text-gray-600 dark:text-gray-400 mb-4">Token inválido ou expirado.</p>
          <Link href="/profile">
            <Button className="w-full">Ir para o Perfil</Button>
          </Link>
        </div>
      )}
    </Card>
  );
}

export default function VerifyEmailPage() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center">
      <div className="max-w-md w-full px-4">
        <Suspense fallback={<div className="text-center text-gray-500 dark:text-gray-400">Carregando...</div>}>
          <VerifyEmailContent />
        </Suspense>
      </div>
    </div>
  );
}
