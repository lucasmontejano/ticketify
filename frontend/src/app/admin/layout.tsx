'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';

const navItems = [
  { href: '/admin', label: 'Visão Geral' },
  { href: '/admin/users', label: 'Usuários' },
  { href: '/admin/orders', label: 'Pedidos' },
  { href: '/admin/fraud', label: 'Fraudes' },
  { href: '/admin/alerts', label: 'Alertas' },
  { href: '/admin/organizer-applications', label: 'Organizadores' },
  { href: '/admin/audit', label: 'Auditoria' },
  { href: '/admin/health', label: 'Saúde do Sistema' },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, isLoading } = useAuth();

  if (isLoading) return <div className="min-h-screen bg-gray-50 dark:bg-gray-950" />;

  if (!user || user.role !== 'ADMIN') {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center">
        <p className="text-gray-600 dark:text-gray-400">Acesso restrito a administradores.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <div className="container mx-auto px-4 py-6">
        <div className="flex flex-col md:flex-row gap-6">
          <aside className="w-full md:w-64 shrink-0">
            <nav className="bg-white dark:bg-gray-900 rounded-lg shadow-md dark:shadow-gray-950/40 p-4 space-y-1">
              <p className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase mb-3">Administração</p>
              {navItems.map(item => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`block px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                    pathname === item.href
                      ? 'bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-400'
                      : 'text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
                  }`}
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </aside>
          <main className="flex-1 min-w-0">{children}</main>
        </div>
      </div>
    </div>
  );
}
