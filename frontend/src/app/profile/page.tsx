'use client';

import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Link from 'next/link';
import { api, APIError } from '@/lib/api-client';
import { isValidPassword } from '@/lib/utils';
import { QRCodeSVG } from 'qrcode.react';

function EmailVerificationBanner() {
  const { user } = useAuth();

  if (!user || (user.email_verified && user.phone_verified)) return null;

  return (
    <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-400 px-4 py-3 rounded mb-6">
      <div className="flex items-center justify-between">
        <p className="text-sm">
          {!user.email_verified && !user.phone_verified
            ? 'Seu email e celular ainda não foram verificados.'
            : !user.email_verified
            ? 'Seu email ainda não foi verificado.'
            : 'Seu celular ainda não foi verificado.'}
        </p>
        <Link href="/verificar-conta" className="text-sm font-medium underline hover:no-underline">
          Verificar agora
        </Link>
      </div>
    </div>
  );
}

function EditNameSection() {
  const { user, updateUser } = useAuth();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user?.name || '');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    try {
      const data = await api.auth.updateProfile(name);
      updateUser(data.user);
      setEditing(false);
    } catch (err) {
      setError(err instanceof APIError ? err.message : 'Erro ao atualizar nome.');
    } finally {
      setIsLoading(false);
    }
  };

  if (!editing) {
    return (
      <div className="flex items-center justify-between">
        <div>
          <dt className="text-xs text-gray-500 dark:text-gray-400 uppercase">Nome</dt>
          <dd className="text-lg font-medium text-gray-900 dark:text-white">{user?.name}</dd>
        </div>
        <button onClick={() => { setName(user?.name || ''); setEditing(true); }} className="text-sm text-violet-600 dark:text-violet-400 hover:underline">
          Editar
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="space-y-2">
      <Input label="Nome" name="name" value={name} onChange={(e) => setName(e.target.value)} required minLength={2} />
      {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
      <div className="flex gap-2">
        <Button type="submit" disabled={isLoading}>{isLoading ? 'Salvando...' : 'Salvar'}</Button>
        <button type="button" onClick={() => setEditing(false)} className="text-sm text-gray-500 hover:underline">Cancelar</button>
      </div>
    </form>
  );
}

function ChangePasswordSection() {
  const [open, setOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!isValidPassword(newPassword)) {
      setError('Senha deve ter no mínimo 8 caracteres, incluindo maiúscula, minúscula e número.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('As senhas não coincidem.');
      return;
    }

    setIsLoading(true);
    try {
      await api.auth.changePassword(currentPassword, newPassword);
      setSuccess('Senha alterada com sucesso!');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setOpen(false);
    } catch (err) {
      setError(err instanceof APIError ? err.message : 'Erro ao alterar senha.');
    } finally {
      setIsLoading(false);
    }
  };

  if (!open) {
    return (
      <div>
        {success && (
          <div className="bg-green-50 dark:bg-green-900/30 border border-green-200 dark:border-green-800 text-green-700 dark:text-green-400 px-4 py-2 rounded text-sm mb-3">
            {success}
          </div>
        )}
        <button onClick={() => setOpen(true)} className="text-sm text-violet-600 dark:text-violet-400 hover:underline">
          Alterar senha
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3 border-t border-gray-200 dark:border-gray-700 pt-4">
      <h3 className="text-sm font-semibold text-gray-900 dark:text-white">Alterar Senha</h3>
      <Input label="Senha atual" name="currentPassword" type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} required />
      <Input label="Nova senha" name="newPassword" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required minLength={8} />
      <Input label="Confirmar nova senha" name="confirmPassword" type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required minLength={8} />
      {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
      <div className="flex gap-2">
        <Button type="submit" disabled={isLoading}>{isLoading ? 'Alterando...' : 'Alterar Senha'}</Button>
        <button type="button" onClick={() => { setOpen(false); setError(''); }} className="text-sm text-gray-500 hover:underline">Cancelar</button>
      </div>
    </form>
  );
}

function TwoFactorSection() {
  const { user } = useAuth();
  const [step, setStep] = useState<'idle' | 'setup' | 'verify'>('idle');
  const [secret, setSecret] = useState('');
  const [otpUrl, setOtpUrl] = useState('');
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [verifyCode, setVerifyCode] = useState('');
  const [disablePassword, setDisablePassword] = useState('');
  const [isEnabled, setIsEnabled] = useState(user?.totp_enabled ?? false);
  const [showDisable, setShowDisable] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSetup = async () => {
    setIsLoading(true);
    setError('');
    try {
      const data = await api.auth.setup2FA();
      setSecret(data.secret);
      setOtpUrl(data.url);
      setBackupCodes(data.backup_codes);
      setStep('setup');
    } catch {
      setError('Erro ao configurar 2FA');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    try {
      await api.auth.verify2FA(verifyCode);
      setIsEnabled(true);
      setStep('idle');
      setSuccess('2FA ativado com sucesso!');
    } catch {
      setError('Código inválido');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDisable = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    try {
      await api.auth.disable2FA(disablePassword);
      setIsEnabled(false);
      setShowDisable(false);
      setDisablePassword('');
      setSuccess('2FA desativado.');
    } catch {
      setError('Senha incorreta');
    } finally {
      setIsLoading(false);
    }
  };

  if (step === 'setup') {
    return (
      <Card>
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Configurar 2FA</h3>

        <div className="space-y-4">
          <div>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
              Escaneie o QR code abaixo com seu aplicativo autenticador (Google Authenticator, Authy, etc.)
            </p>
            <div className="bg-white p-4 rounded-lg inline-block">
              <QRCodeSVG value={otpUrl} size={200} />
            </div>
          </div>

          <div>
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Ou insira manualmente:</p>
            <code className="text-sm bg-gray-100 dark:bg-gray-800 px-3 py-1 rounded font-mono break-all">
              {secret}
            </code>
          </div>

          <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
            <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Códigos de backup</p>
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">Guarde estes códigos em local seguro. Cada um pode ser usado uma vez.</p>
            <div className="grid grid-cols-2 gap-1">
              {backupCodes.map((code, i) => (
                <code key={i} className="text-sm bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded font-mono text-center">
                  {code}
                </code>
              ))}
            </div>
          </div>

          <form onSubmit={handleVerify} className="border-t border-gray-200 dark:border-gray-700 pt-4">
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
              Insira o código do seu aplicativo para confirmar:
            </p>
            <div className="flex gap-2">
              <Input
                label=""
                name="code"
                value={verifyCode}
                onChange={(e) => setVerifyCode(e.target.value)}
                placeholder="000000"
                maxLength={6}
              />
              <Button type="submit" disabled={isLoading || verifyCode.length < 6}>
                {isLoading ? 'Verificando...' : 'Ativar'}
              </Button>
            </div>
            {error && <p className="mt-2 text-sm text-red-600 dark:text-red-400">{error}</p>}
          </form>

          <button
            type="button"
            onClick={() => setStep('idle')}
            className="text-sm text-gray-500 dark:text-gray-400 hover:underline"
          >
            Cancelar
          </button>
        </div>
      </Card>
    );
  }

  return (
    <Card>
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Autenticação de Dois Fatores</h3>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            {isEnabled ? 'Ativado — sua conta tem uma camada extra de segurança' : 'Adicione uma camada extra de segurança à sua conta'}
          </p>
        </div>
        <span className={`px-2 py-1 rounded text-xs font-medium ${
          isEnabled
            ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
            : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400'
        }`}>
          {isEnabled ? 'Ativo' : 'Inativo'}
        </span>
      </div>

      {success && (
        <div className="mt-3 bg-green-50 dark:bg-green-900/30 border border-green-200 dark:border-green-800 text-green-700 dark:text-green-400 px-4 py-2 rounded text-sm">
          {success}
        </div>
      )}

      {!isEnabled ? (
        <div className="mt-4">
          <Button onClick={handleSetup} disabled={isLoading}>
            {isLoading ? 'Configurando...' : 'Configurar 2FA'}
          </Button>
          {error && <p className="mt-2 text-sm text-red-600 dark:text-red-400">{error}</p>}
        </div>
      ) : showDisable ? (
        <form onSubmit={handleDisable} className="mt-4 space-y-3">
          <Input
            label="Confirme sua senha para desativar"
            name="password"
            type="password"
            value={disablePassword}
            onChange={(e) => setDisablePassword(e.target.value)}
            required
          />
          {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
          <div className="flex gap-2">
            <Button type="submit" disabled={isLoading} className="bg-red-600 hover:bg-red-700">
              {isLoading ? 'Desativando...' : 'Desativar 2FA'}
            </Button>
            <button type="button" onClick={() => { setShowDisable(false); setError(''); }} className="text-sm text-gray-500 hover:underline">
              Cancelar
            </button>
          </div>
        </form>
      ) : (
        <div className="mt-4">
          <button
            onClick={() => setShowDisable(true)}
            className="text-sm text-red-600 dark:text-red-400 hover:underline"
          >
            Desativar 2FA
          </button>
        </div>
      )}
    </Card>
  );
}

export default function ProfilePage() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center">
        <div className="h-64 w-96 bg-gray-200 dark:bg-gray-700 rounded-lg animate-pulse" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center">
        <Card className="text-center py-8 max-w-md">
          <p className="text-gray-600 dark:text-gray-400 mb-4">Você precisa estar logado para ver seu perfil.</p>
          <Link href="/login" className="text-violet-600 dark:text-violet-400 hover:underline font-medium">Fazer Login</Link>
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
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <div className="container mx-auto px-4 py-8 max-w-2xl">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-6">Meu Perfil</h1>

        <EmailVerificationBanner />

        <Card>
          <dl className="space-y-4">
            <EditNameSection />
            <div>
              <dt className="text-xs text-gray-500 dark:text-gray-400 uppercase">Email</dt>
              <dd className="text-gray-900 dark:text-gray-200 flex items-center gap-2">
                {user.email}
                {user.email_verified ? (
                  <span className="text-xs bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400 px-2 py-0.5 rounded">Verificado</span>
                ) : (
                  <span className="text-xs bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400 px-2 py-0.5 rounded">Pendente</span>
                )}
              </dd>
            </div>
            {user.phone_number && (
              <div>
                <dt className="text-xs text-gray-500 dark:text-gray-400 uppercase">Celular</dt>
                <dd className="text-gray-900 dark:text-gray-200 flex items-center gap-2">
                  {user.phone_number}
                  {user.phone_verified ? (
                    <span className="text-xs bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400 px-2 py-0.5 rounded">Verificado</span>
                  ) : (
                    <span className="text-xs bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400 px-2 py-0.5 rounded">Pendente</span>
                  )}
                </dd>
              </div>
            )}
            <div>
              <dt className="text-xs text-gray-500 dark:text-gray-400 uppercase">Papel</dt>
              <dd>
                <span className={`px-2 py-1 rounded text-xs font-medium ${
                  user.role === 'ADMIN' ? 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400' :
                  user.role === 'ORGANIZER' ? 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400' :
                  'bg-violet-100 text-violet-800 dark:bg-violet-900/30 dark:text-violet-400'
                }`}>
                  {roleLabels[user.role] || user.role}
                </span>
              </dd>
            </div>
            <div>
              <dt className="text-xs text-gray-500 dark:text-gray-400 uppercase">Trust Score</dt>
              <dd className={`text-lg font-bold ${
                user.trust_score >= 80 ? 'text-green-600 dark:text-green-400' :
                user.trust_score >= 50 ? 'text-yellow-600 dark:text-yellow-400' : 'text-red-600 dark:text-red-400'
              }`}>
                {user.trust_score.toFixed(0)}
              </dd>
            </div>
          </dl>

          <div className="mt-6">
            <ChangePasswordSection />
          </div>
        </Card>

        <div className="mt-6">
          <TwoFactorSection />
        </div>

        <div className="mt-6 flex gap-4">
          <Link href="/orders" className="px-4 py-2 bg-violet-600 text-white rounded-lg hover:bg-violet-700 text-sm font-medium">
            Meus Pedidos
          </Link>
          {(user.role === 'ORGANIZER' || user.role === 'ADMIN') && (
            <Link href="/dashboard" className="px-4 py-2 bg-gray-600 dark:bg-gray-700 text-white rounded-lg hover:bg-gray-700 dark:hover:bg-gray-600 text-sm font-medium">
              Dashboard
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
