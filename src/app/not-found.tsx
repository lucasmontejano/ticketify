import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center">
      <div className="text-center">
        <h1 className="text-6xl font-bold text-gray-300 dark:text-gray-600 mb-4">404</h1>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Página não encontrada</h2>
        <p className="text-gray-500 dark:text-gray-400 mb-6">A página que você procura não existe ou foi removida.</p>
        <Link href="/" className="px-6 py-3 bg-violet-600 text-white rounded-lg hover:bg-violet-700 font-medium">
          Voltar ao Início
        </Link>
      </div>
    </div>
  );
}
