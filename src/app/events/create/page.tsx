'use client';

import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { api, APIError } from '@/lib/api-client';
import Card from '@/components/ui/Card';
import EventForm from '@/components/forms/EventForm';

export default function CreateEventPage() {
  const router = useRouter();
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-12">
        <div className="max-w-3xl mx-auto animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/3" />
          <div className="h-64 bg-gray-200 rounded" />
        </div>
      </div>
    );
  }

  if (!user || (user.role !== 'ORGANIZER' && user.role !== 'ADMIN')) {
    return (
      <div className="container mx-auto px-4 py-12 text-center">
        <h1 className="text-2xl font-bold text-gray-900 mb-4">Acesso Restrito</h1>
        <p className="text-gray-600">Apenas organizadores podem criar eventos.</p>
      </div>
    );
  }

  const handleSubmit = async (data: Parameters<typeof api.events.create>[0]) => {
    try {
      const result = await api.events.create(data);
      router.push(`/events/${result.event.id}`);
    } catch (err) {
      throw err instanceof APIError ? new Error(err.message) : err;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-3xl mx-auto">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Criar Novo Evento</h1>
          <p className="text-gray-600 mb-8">Preencha as informações do seu evento</p>

          <Card>
            <EventForm onSubmit={handleSubmit} />
          </Card>
        </div>
      </div>
    </div>
  );
}
