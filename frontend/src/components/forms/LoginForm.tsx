'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import { useAuth } from '@/contexts/AuthContext';
import { api, APIError } from '@/lib/api-client';

export default function LoginForm() {
  const router = useRouter();
  const { login } = useAuth();
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [requires2FA, setRequires2FA] = useState(false);
  const [partialToken, setPartialToken] = useState('');
  const [totpCode, setTotpCode] = useState('');

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
    setError('');
  };

  const handleLoginSuccess = (data: { token: string; user: { id: string; name: string; email: string; role: 'BUYER' | 'ORGANIZER' | 'ADMIN'; email_verified: boolean; phone_verified: boolean; trust_score: number; totp_enabled: boolean } }) => {
    login(data.token, data.user);

    // Redirect unverified users to verification page
    if (!data.user.email_verified || !data.user.phone_verified) {
      router.push('/verificar-conta');
      return;
    }

    if (data.user.role === 'ORGANIZER') {
      router.push('/dashboard');
    } else if (data.user.role === 'ADMIN') {
      router.push('/admin');
    } else {
      router.push('/events');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      const data = await api.auth.login(formData);

      if (data.requires_2fa && data.partial_token) {
        setRequires2FA(true);
        setPartialToken(data.partial_token);
        return;
      }

      handleLoginSuccess(data);
    } catch (err) {
      if (err instanceof APIError) {
        setError(err.message);
      } else {
        setError('Erro ao conectar com servidor');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handle2FASubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      const data = await api.auth.validate2FA(partialToken, totpCode);
      handleLoginSuccess(data);
    } catch (err) {
      if (err instanceof APIError) {
        setError(err.message);
      } else {
        setError('Erro ao validar código 2FA');
      }
    } finally {
      setIsLoading(false);
    }
  };

  if (requires2FA) {
    return (
      <form onSubmit={handle2FASubmit} className="space-y-4">
        <div className="text-center mb-4">
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Insira o código do seu aplicativo autenticador
          </p>
        </div>

        <Input
          label="Código 2FA"
          name="totp_code"
          type="text"
          value={totpCode}
          onChange={(e) => { setTotpCode(e.target.value); setError(''); }}
          placeholder="000000"
          maxLength={8}
          autoFocus
          required
        />

        <p className="text-xs text-gray-500 dark:text-gray-400">
          Ou use um dos seus códigos de backup
        </p>

        {error && (
          <div className="bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 px-4 py-3 rounded">
            {error}
          </div>
        )}

        <Button type="submit" className="w-full" disabled={isLoading}>
          {isLoading ? 'Verificando...' : 'Verificar'}
        </Button>

        <button
          type="button"
          onClick={() => { setRequires2FA(false); setPartialToken(''); setTotpCode(''); }}
          className="w-full text-sm text-gray-500 dark:text-gray-400 hover:underline"
        >
          Voltar ao login
        </button>
      </form>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Input
        label="Email"
        name="email"
        type="email"
        value={formData.email}
        onChange={handleChange}
        placeholder="seuemail@example.com"
        required
      />

      <Input
        label="Senha"
        name="password"
        type="password"
        value={formData.password}
        onChange={handleChange}
        placeholder="Sua senha"
        required
      />

      {error && (
        <div className="bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 px-4 py-3 rounded">
          {error}
        </div>
      )}

      <Button
        type="submit"
        className="w-full"
        disabled={isLoading}
      >
        {isLoading ? 'Entrando...' : 'Entrar'}
      </Button>
    </form>
  );
}
