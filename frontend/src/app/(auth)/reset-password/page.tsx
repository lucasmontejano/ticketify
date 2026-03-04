'use client';

import { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import { api, APIError } from '@/lib/api-client';
import { isValidPassword } from '@/lib/utils';

function ResetPasswordContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token') || '';
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [success, setSuccess] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!isValidPassword(password)) {
      setError('Senha deve ter no mínimo 8 caracteres, incluindo maiúscula, minúscula e número.');
      return;
    }

    if (password !== confirmPassword) {
      setError('As senhas não coincidem.');
      return;
    }

    setIsLoading(true);
    try {
      await api.auth.resetPassword(token, password);
      setSuccess(true);
    } catch (err) {
      setError(err instanceof APIError ? err.message : 'Erro ao redefinir senha.');
    } finally {
      setIsLoading(false);
    }
  };

  if (!token) {
    return (
      <Card>
        <p className="text-gray-600 dark:text-gray-400 mb-4">Token de redefinição não encontrado.</p>
        <Link href="/forgot-password">
          <Button className="w-full">Solicitar novo link</Button>
        </Link>
      </Card>
    );
  }

  if (success) {
    return (
      <Card>
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Senha redefinida!</h1>
          <p className="text-gray-600 dark:text-gray-400 mb-4">Sua senha foi alterada com sucesso.</p>
          <Link href="/login">
            <Button className="w-full">Fazer Login</Button>
          </Link>
        </div>
      </Card>
    );
  }

  return (
    <Card>
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">Redefinir Senha</h1>
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Nova senha"
          name="password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          minLength={8}
        />
        <Input
          label="Confirmar nova senha"
          name="confirmPassword"
          type="password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          required
          minLength={8}
        />
        {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
        <Button type="submit" className="w-full" disabled={isLoading}>
          {isLoading ? 'Redefinindo...' : 'Redefinir Senha'}
        </Button>
      </form>
    </Card>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center">
      <div className="max-w-md w-full px-4">
        <Suspense fallback={<div className="text-center text-gray-500 dark:text-gray-400">Carregando...</div>}>
          <ResetPasswordContent />
        </Suspense>
      </div>
    </div>
  );
}
