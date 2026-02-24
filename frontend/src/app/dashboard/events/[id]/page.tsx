'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { api, type Event, type Attendee } from '@/lib/api-client';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import LiveSales from '@/components/dashboard/LiveSales';
import EventForm, { type EventFormState } from '@/components/forms/EventForm';
import EventPreview, { type EventPreviewData } from '@/components/events/EventPreview';
import { useToast } from '@/contexts/ToastContext';

interface EventStats {
  tickets_sold: number;
  total_orders: number;
  revenue: number;
}

function formatPrice(price: number): string {
  return price.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function toLocalDatetime(isoString: string): string {
  if (!isoString) return '';
  const d = new Date(isoString);
  if (isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function DashboardEventPage() {
  const params = useParams();
  const router = useRouter();
  const { showToast } = useToast();
  const eventId = params.id as string;

  const [event, setEvent] = useState<Event | null>(null);
  const [stats, setStats] = useState<EventStats | null>(null);
  const [attendees, setAttendees] = useState<Attendee[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [showMobilePreview, setShowMobilePreview] = useState(false);
  const [previewData, setPreviewData] = useState<EventPreviewData>({
    name: '', description: '', venue: '', city: '', state: '', category: 'SHOW',
    event_date: '', image_url: '',
    ticket_types: [{ name: 'Ingresso', description: '', price: '', total_quantity: '' }],
  });

  useEffect(() => {
    async function fetchData() {
      try {
        const [eventRes, statsRes, attendeesRes] = await Promise.all([
          api.events.getById(eventId),
          api.dashboard.getEventStats(eventId),
          api.dashboard.getAttendees(eventId),
        ]);
        setEvent(eventRes.event);
        setStats(statsRes.stats);
        setAttendees(attendeesRes.attendees || []);
      } catch {
        router.push('/dashboard');
      } finally {
        setIsLoading(false);
      }
    }
    fetchData();
  }, [eventId, router]);

  const handleFormChange = useCallback((state: EventFormState) => {
    setPreviewData(state);
  }, []);

  const handleEditSubmit = async (data: Parameters<typeof api.events.update>[1]) => {
    await api.events.update(eventId, data);
    const updated = await api.events.getById(eventId);
    setEvent(updated.event);
    setEditing(false);
    showToast('Evento atualizado com sucesso!');
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-1/3 animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map(i => <div key={i} className="h-24 bg-gray-200 dark:bg-gray-700 rounded-lg animate-pulse" />)}
        </div>
        <div className="h-64 bg-gray-200 dark:bg-gray-700 rounded-lg animate-pulse" />
      </div>
    );
  }

  if (!event) return null;

  // Edit mode: split-view with form + preview
  if (editing) {
    const initialData = {
      name: event.name,
      description: event.description,
      venue: event.venue,
      city: event.city,
      state: event.state,
      category: event.category,
      event_date: toLocalDatetime(event.event_date),
      image_url: event.image_url || '',
    };

    const initialTicketTypes = event.ticket_types?.map(tt => ({
      name: tt.name,
      description: tt.description,
      price: String(tt.price),
      total_quantity: String(tt.total_quantity),
    })) || [{ name: 'Ingresso', description: '', price: '', total_quantity: '' }];

    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <Link href="/dashboard" className="text-sm text-violet-600 dark:text-violet-400 hover:underline mb-1 inline-block">
              &larr; Voltar ao Dashboard
            </Link>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Editar Evento</h1>
            <p className="text-sm text-gray-500 dark:text-gray-400">Edite os dados e acompanhe o preview ao vivo</p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowMobilePreview(!showMobilePreview)}
              className="md:hidden px-3 py-2 text-sm font-medium text-violet-600 dark:text-violet-400 bg-violet-50 dark:bg-violet-900/30 rounded-lg"
            >
              {showMobilePreview ? 'Ver Formulário' : 'Ver Preview'}
            </button>
            <Button variant="secondary" onClick={() => setEditing(false)} className="text-sm">
              Voltar
            </Button>
          </div>
        </div>

        <div className="flex flex-col md:flex-row gap-6">
          <div className={`w-full md:w-7/12 ${showMobilePreview ? 'hidden md:block' : ''}`}>
            <div className="bg-white dark:bg-gray-900 rounded-lg shadow-md dark:shadow-gray-950/40 p-6">
              <EventForm
                onSubmit={handleEditSubmit}
                onFormChange={handleFormChange}
                initialData={initialData}
                initialTicketTypes={initialTicketTypes}
                submitLabel="Salvar Alterações"
              />
            </div>
          </div>
          <div className={`w-full md:w-5/12 ${showMobilePreview ? '' : 'hidden md:block'}`}>
            <div className="md:sticky md:top-20 max-h-[calc(100vh-6rem)] overflow-y-auto">
              <EventPreview data={previewData} />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Stats view (default)
  const soldPercentage = event.total_tickets > 0
    ? Math.round(((event.total_tickets - event.available_tickets) / event.total_tickets) * 100)
    : 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <Link href="/dashboard" className="text-sm text-violet-600 dark:text-violet-400 hover:underline mb-1 inline-block">
            &larr; Voltar ao Dashboard
          </Link>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{event.name}</h1>
          <p className="text-gray-500 dark:text-gray-400">
            {event.city}, {event.state} — {new Date(event.event_date).toLocaleDateString('pt-BR')}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button onClick={() => setEditing(true)} className="text-sm">
            Editar Evento
          </Button>
          <span className={`px-3 py-1 rounded-full text-sm font-medium ${
            event.is_active
              ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
              : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400'
          }`}>
            {event.is_active ? 'Ativo' : 'Inativo'}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <p className="text-sm text-gray-500 dark:text-gray-400">Ingressos Vendidos</p>
          <p className="text-3xl font-bold text-gray-900 dark:text-white">{stats?.tickets_sold || 0}</p>
          <div className="mt-2">
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
              <div className="bg-violet-600 h-2 rounded-full" style={{ width: `${soldPercentage}%` }} />
            </div>
            <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">{soldPercentage}% vendido</p>
          </div>
        </Card>
        <Card>
          <p className="text-sm text-gray-500 dark:text-gray-400">Pedidos Aprovados</p>
          <p className="text-3xl font-bold text-gray-900 dark:text-white">{stats?.total_orders || 0}</p>
        </Card>
        <Card>
          <p className="text-sm text-gray-500 dark:text-gray-400">Receita</p>
          <p className="text-3xl font-bold text-green-600 dark:text-green-400">{formatPrice(stats?.revenue || 0)}</p>
        </Card>
      </div>

      <LiveSales eventId={eventId} />

      <div>
        <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">Participantes ({attendees.length})</h2>
        {attendees.length === 0 ? (
          <Card className="text-center py-8">
            <p className="text-gray-500 dark:text-gray-400">Nenhum participante ainda.</p>
          </Card>
        ) : (
          <Card className="overflow-x-auto p-0">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800">
                  <th className="text-left p-3 font-medium text-gray-600 dark:text-gray-400">Nome</th>
                  <th className="text-left p-3 font-medium text-gray-600 dark:text-gray-400">Email</th>
                  <th className="text-left p-3 font-medium text-gray-600 dark:text-gray-400">Código</th>
                  <th className="text-left p-3 font-medium text-gray-600 dark:text-gray-400">Status</th>
                </tr>
              </thead>
              <tbody>
                {attendees.map(att => (
                  <tr key={att.ticket_id} className="border-b border-gray-200 dark:border-gray-700 last:border-0 hover:bg-gray-50 dark:hover:bg-gray-800">
                    <td className="p-3 text-gray-900 dark:text-white">{att.name}</td>
                    <td className="p-3 text-gray-500 dark:text-gray-400">{att.email}</td>
                    <td className="p-3 font-mono text-xs text-gray-600 dark:text-gray-400">{att.code}</td>
                    <td className="p-3">
                      <span className={`px-2 py-1 rounded text-xs font-medium ${
                        att.is_used
                          ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
                          : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400'
                      }`}>
                        {att.is_used ? 'Utilizado' : 'Pendente'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        )}
      </div>
    </div>
  );
}
