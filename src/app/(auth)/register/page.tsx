// src/app/(auth)/register/page.tsx
import Link from 'next/link';
import Card from '@/components/ui/Card';
import RegisterForm from '@/components/forms/RegisterForm';

export const metadata = {
  title: 'Criar Conta - Ticketify',
};

export default function RegisterPage() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Ticketify</h1>
          <p className="mt-2 text-gray-600 dark:text-gray-400">Crie sua conta</p>
        </div>

        <Card>
          <RegisterForm />

          <div className="mt-6 text-center">
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Já tem uma conta?{' '}
              <Link href="/login" className="text-violet-600 dark:text-violet-400 hover:underline">
                Fazer login
              </Link>
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}
