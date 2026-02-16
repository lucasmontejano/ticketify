// src/app/(auth)/login/page.tsx
import Link from 'next/link';
import Card from '@/components/ui/Card';
import LoginForm from '@/components/forms/LoginForm';

export const metadata = {
  title: 'Login - Ticketify',
};

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Ticketify</h1>
          <p className="mt-2 text-gray-600">Entre na sua conta</p>
        </div>

        <Card>
          <LoginForm />
          
          <div className="mt-6 text-center">
            <p className="text-sm text-gray-600">
              Não tem uma conta?{' '}
              <Link href="/register" className="text-blue-600 hover:underline">
                Criar conta
              </Link>
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}