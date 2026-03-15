'use client';

import Link from 'next/link';

export default function EventError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <div className="text-center">
        <h1 className="text-5xl font-bold text-red-300 dark:text-red-500 mb-4">Erro</h1>
        <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Não foi possível carregar o evento</h2>
        <p className="text-gray-500 dark:text-gray-400 mb-6">Ocorreu um erro ao buscar as informações do evento.</p>
        <div className="flex gap-3 justify-center">
          <button
            onClick={reset}
            className="px-5 py-2.5 bg-violet-600 text-white rounded-lg hover:bg-violet-700 font-medium"
          >
            Tentar Novamente
          </button>
          <Link
            href="/events"
            className="px-5 py-2.5 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 font-medium"
          >
            Ver Todos os Eventos
          </Link>
        </div>
      </div>
    </div>
  );
}
