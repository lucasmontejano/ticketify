'use client';

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-center">
        <h1 className="text-6xl font-bold text-red-300 mb-4">Erro</h1>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Algo deu errado</h2>
        <p className="text-gray-500 mb-6">Ocorreu um erro inesperado. Tente novamente.</p>
        <button
          onClick={reset}
          className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium"
        >
          Tentar Novamente
        </button>
      </div>
    </div>
  );
}
