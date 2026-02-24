'use client';

import { useState } from 'react';
import Link from 'next/link';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import { api, APIError } from '@/lib/api-client';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    try {
      await api.auth.forgotPassword(email);
      setSent(true);
    } catch (err) {
      setError(err instanceof APIError ? err.message : 'Erro ao enviar email.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center">
      <div className="max-w-md w-full px-4">
        <Card>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Esqueci minha senha</h1>
          {sent ? (
            <div>
              <p className="text-gray-600 dark:text-gray-400 mb-4">
                Se o email estiver cadastrado, você receberá instruções para redefinir sua senha.
              </p>
              <Link href="/login">
                <Button className="w-full">Voltar para Login</Button>
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <p className="text-gray-600 dark:text-gray-400 text-sm mb-4">
                Informe seu email e enviaremos instruções para redefinir sua senha.
              </p>
              <Input
                label="Email"
                name="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? 'Enviando...' : 'Enviar instruções'}
              </Button>
              <p className="text-center text-sm text-gray-500 dark:text-gray-400">
                <Link href="/login" className="text-violet-600 dark:text-violet-400 hover:underline">
                  Voltar para Login
                </Link>
              </p>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
}
