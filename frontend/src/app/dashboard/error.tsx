'use client';

export default function DashboardError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <div className="text-center">
        <h1 className="text-5xl font-bold text-red-300 dark:text-red-500 mb-4">Erro</h1>
        <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Erro no Dashboard</h2>
        <p className="text-gray-500 dark:text-gray-400 mb-6">Ocorreu um erro ao carregar o dashboard. Tente novamente.</p>
        <button
          onClick={reset}
          className="px-5 py-2.5 bg-violet-600 text-white rounded-lg hover:bg-violet-700 font-medium"
        >
          Tentar Novamente
        </button>
      </div>
    </div>
  );
}
