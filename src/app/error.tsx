'use client';

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center">
      <div className="text-center">
        <h1 className="text-6xl font-bold text-red-300 dark:text-red-500 mb-4">Erro</h1>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Algo deu errado</h2>
        <p className="text-gray-500 dark:text-gray-400 mb-6">Ocorreu um erro inesperado. Tente novamente.</p>
        <button
          onClick={reset}
          className="px-6 py-3 bg-violet-600 text-white rounded-lg hover:bg-violet-700 font-medium"
        >
          Tentar Novamente
        </button>
      </div>
    </div>
  );
}
