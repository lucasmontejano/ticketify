'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import { useAuth } from '@/contexts/AuthContext';
import { api, APIError } from '@/lib/api-client';

export default function VerificarContaPage() {
  const router = useRouter();
  const { user, updateUser, isLoading: authLoading } = useAuth();
  const [emailVerified, setEmailVerified] = useState(false);
  const [phoneVerified, setPhoneVerified] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState<string | undefined>();

  // Email state
  const [emailSent, setEmailSent] = useState(false);
  const [emailLoading, setEmailLoading] = useState(false);
  const [emailError, setEmailError] = useState('');

  // Phone state
  const [smsCode, setSmsCode] = useState('');
  const [smsSent, setSmsSent] = useState(false);
  const [smsLoading, setSmsLoading] = useState(false);
  const [smsVerifyLoading, setSmsVerifyLoading] = useState(false);
  const [smsError, setSmsError] = useState('');
  const [smsCooldown, setSmsCooldown] = useState(0);

  // Refresh status
  const refreshStatus = useCallback(async () => {
    try {
      const status = await api.auth.getVerificationStatus();
      setEmailVerified(status.email_verified);
      setPhoneVerified(status.phone_verified);
      setPhoneNumber(status.phone_number);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (user) {
      setEmailVerified(user.email_verified);
      setPhoneVerified(user.phone_verified ?? false);
      setPhoneNumber(user.phone_number);
    }
  }, [user]);

  // Poll verification status every 5s
  useEffect(() => {
    if (emailVerified && phoneVerified) return;
    const interval = setInterval(refreshStatus, 5000);
    return () => clearInterval(interval);
  }, [emailVerified, phoneVerified, refreshStatus]);

  // Cooldown timer
  useEffect(() => {
    if (smsCooldown <= 0) return;
    const timer = setTimeout(() => setSmsCooldown(smsCooldown - 1), 1000);
    return () => clearTimeout(timer);
  }, [smsCooldown]);

  // Redirect when both verified
  useEffect(() => {
    if (emailVerified && phoneVerified && user) {
      const updatedUser = { ...user, email_verified: true, phone_verified: true };
      updateUser(updatedUser);
      const timer = setTimeout(() => {
        if (user.role === 'ORGANIZER') {
          router.push('/dashboard');
        } else if (user.role === 'ADMIN') {
          router.push('/admin');
        } else {
          router.push('/events');
        }
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [emailVerified, phoneVerified, user, router, updateUser]);

  const handleSendEmail = async () => {
    setEmailLoading(true);
    setEmailError('');
    try {
      const res = await api.auth.sendVerificationEmail();
      // Dev mode: backend returns token when SMTP isn't configured — auto-verify
      if (res.token) {
        try {
          await api.auth.verifyEmail(res.token);
          setEmailVerified(true);
          return;
        } catch { /* fall through to normal flow */ }
      }
      setEmailSent(true);
    } catch (err) {
      setEmailError(err instanceof APIError ? err.message : 'Erro ao enviar email.');
    } finally {
      setEmailLoading(false);
    }
  };

  const handleSendSMS = async () => {
    setSmsLoading(true);
    setSmsError('');
    try {
      await api.auth.sendPhoneVerification();
      setSmsSent(true);
      setSmsCooldown(60);
    } catch (err) {
      setSmsError(err instanceof APIError ? err.message : 'Erro ao enviar SMS.');
    } finally {
      setSmsLoading(false);
    }
  };

  const handleVerifyPhone = async (e: React.FormEvent) => {
    e.preventDefault();
    setSmsVerifyLoading(true);
    setSmsError('');
    try {
      await api.auth.verifyPhone(smsCode);
      setPhoneVerified(true);
      setSmsCode('');
    } catch (err) {
      setSmsError(err instanceof APIError ? err.message : 'Erro ao verificar código.');
    } finally {
      setSmsVerifyLoading(false);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center">
        <div className="h-64 w-96 bg-gray-200 dark:bg-gray-700 rounded-lg animate-pulse" />
      </div>
    );
  }

  if (!user) {
    router.push('/login');
    return null;
  }

  const allVerified = emailVerified && phoneVerified;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center">
      <div className="max-w-md w-full px-4 space-y-6">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Verificar sua Conta</h1>
          <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
            Para sua seguranca, verifique seu email e celular antes de continuar.
          </p>
        </div>

        {allVerified && (
          <div className="bg-green-50 dark:bg-green-900/30 border border-green-200 dark:border-green-800 text-green-700 dark:text-green-400 px-4 py-3 rounded text-center">
            Conta verificada com sucesso! Redirecionando...
          </div>
        )}

        {/* Email Verification */}
        <Card>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Email</h2>
            {emailVerified ? (
              <span className="px-2 py-1 rounded text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400">
                Verificado
              </span>
            ) : (
              <span className="px-2 py-1 rounded text-xs font-medium bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400">
                Pendente
              </span>
            )}
          </div>
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">{user.email}</p>
          {!emailVerified && (
            <>
              {emailSent ? (
                <p className="text-sm text-green-600 dark:text-green-400">
                  Email de verificacao enviado! Verifique sua caixa de entrada.
                </p>
              ) : (
                <Button onClick={handleSendEmail} disabled={emailLoading} className="w-full">
                  {emailLoading ? 'Enviando...' : 'Enviar email de verificacao'}
                </Button>
              )}
              {emailError && (
                <p className="mt-2 text-sm text-red-600 dark:text-red-400">{emailError}</p>
              )}
            </>
          )}
        </Card>

        {/* Phone Verification */}
        <Card>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Celular</h2>
            {phoneVerified ? (
              <span className="px-2 py-1 rounded text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400">
                Verificado
              </span>
            ) : (
              <span className="px-2 py-1 rounded text-xs font-medium bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400">
                Pendente
              </span>
            )}
          </div>
          {phoneNumber && (
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">{phoneNumber}</p>
          )}
          {!phoneVerified && (
            <>
              {!smsSent ? (
                <Button onClick={handleSendSMS} disabled={smsLoading} className="w-full">
                  {smsLoading ? 'Enviando...' : 'Enviar codigo por SMS'}
                </Button>
              ) : (
                <div className="space-y-3">
                  <form onSubmit={handleVerifyPhone} className="space-y-3">
                    <Input
                      label="Codigo de verificacao"
                      name="smsCode"
                      type="text"
                      value={smsCode}
                      onChange={(e) => { setSmsCode(e.target.value); setSmsError(''); }}
                      placeholder="000000"
                      maxLength={6}
                      autoFocus
                      required
                    />
                    <Button type="submit" className="w-full" disabled={smsVerifyLoading || smsCode.length < 6}>
                      {smsVerifyLoading ? 'Verificando...' : 'Verificar'}
                    </Button>
                  </form>
                  <button
                    type="button"
                    onClick={handleSendSMS}
                    disabled={smsCooldown > 0 || smsLoading}
                    className="w-full text-sm text-violet-600 dark:text-violet-400 hover:underline disabled:opacity-50 disabled:no-underline"
                  >
                    {smsCooldown > 0 ? `Reenviar codigo em ${smsCooldown}s` : 'Reenviar codigo'}
                  </button>
                </div>
              )}
              {smsError && (
                <p className="mt-2 text-sm text-red-600 dark:text-red-400">{smsError}</p>
              )}
            </>
          )}
        </Card>
      </div>
    </div>
  );
}
