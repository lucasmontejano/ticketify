import Link from 'next/link';

export default function EventNotFound() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <div className="text-center">
        <h1 className="text-5xl font-bold text-gray-300 dark:text-gray-600 mb-4">404</h1>
        <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Evento não encontrado</h2>
        <p className="text-gray-500 dark:text-gray-400 mb-6">O evento que você procura não existe ou foi removido.</p>
        <Link
          href="/events"
          className="px-5 py-2.5 bg-violet-600 text-white rounded-lg hover:bg-violet-700 font-medium"
        >
          Ver Todos os Eventos
        </Link>
      </div>
    </div>
  );
}
