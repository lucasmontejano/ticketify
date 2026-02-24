// src/app/(auth)/login/page.tsx
import Link from 'next/link';
import Card from '@/components/ui/Card';
import LoginForm from '@/components/forms/LoginForm';

export const metadata = {
  title: 'Login - Ticketify',
};

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Ticketify</h1>
          <p className="mt-2 text-gray-600 dark:text-gray-400">Entre na sua conta</p>
        </div>

        <Card>
          <LoginForm />

          <div className="mt-4 text-center">
            <Link href="/forgot-password" className="text-sm text-violet-600 dark:text-violet-400 hover:underline">
              Esqueceu sua senha?
            </Link>
          </div>

          <div className="mt-4 text-center">
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Não tem uma conta?{' '}
              <Link href="/register" className="text-violet-600 dark:text-violet-400 hover:underline">
                Criar conta
              </Link>
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}
