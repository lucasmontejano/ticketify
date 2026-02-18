'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { api, type Event, type Attendee } from '@/lib/api-client';
import Card from '@/components/ui/Card';

interface EventStats {
  tickets_sold: number;
  total_orders: number;
  revenue: number;
}

function formatPrice(price: number): string {
  return price.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export default function DashboardEventPage() {
  const params = useParams();
  const router = useRouter();
  const eventId = params.id as string;

  const [event, setEvent] = useState<Event | null>(null);
  const [stats, setStats] = useState<EventStats | null>(null);
  const [attendees, setAttendees] = useState<Attendee[]>([]);
  const [isLoading, setIsLoading] = useState(true);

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

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-8 bg-gray-200 rounded w-1/3 animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map(i => <div key={i} className="h-24 bg-gray-200 rounded-lg animate-pulse" />)}
        </div>
        <div className="h-64 bg-gray-200 rounded-lg animate-pulse" />
      </div>
    );
  }

  if (!event) return null;

  const soldPercentage = event.total_tickets > 0
    ? Math.round(((event.total_tickets - event.available_tickets) / event.total_tickets) * 100)
    : 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <Link href="/dashboard" className="text-sm text-blue-600 hover:underline mb-1 inline-block">
            &larr; Voltar ao Dashboard
          </Link>
          <h1 className="text-2xl font-bold text-gray-900">{event.name}</h1>
          <p className="text-gray-500">
            {event.city}, {event.state} — {new Date(event.event_date).toLocaleDateString('pt-BR')}
          </p>
        </div>
        <span className={`px-3 py-1 rounded-full text-sm font-medium ${
          event.is_active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'
        }`}>
          {event.is_active ? 'Ativo' : 'Inativo'}
        </span>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <p className="text-sm text-gray-500">Ingressos Vendidos</p>
          <p className="text-3xl font-bold text-gray-900">{stats?.tickets_sold || 0}</p>
          <div className="mt-2">
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div className="bg-blue-600 h-2 rounded-full" style={{ width: `${soldPercentage}%` }} />
            </div>
            <p className="text-xs text-gray-400 mt-1">{soldPercentage}% vendido</p>
          </div>
        </Card>
        <Card>
          <p className="text-sm text-gray-500">Pedidos Aprovados</p>
          <p className="text-3xl font-bold text-gray-900">{stats?.total_orders || 0}</p>
        </Card>
        <Card>
          <p className="text-sm text-gray-500">Receita</p>
          <p className="text-3xl font-bold text-green-600">{formatPrice(stats?.revenue || 0)}</p>
        </Card>
      </div>

      {/* Attendees */}
      <div>
        <h2 className="text-xl font-bold text-gray-900 mb-4">Participantes ({attendees.length})</h2>
        {attendees.length === 0 ? (
          <Card className="text-center py-8">
            <p className="text-gray-500">Nenhum participante ainda.</p>
          </Card>
        ) : (
          <Card className="overflow-x-auto p-0">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-gray-50">
                  <th className="text-left p-3 font-medium text-gray-600">Nome</th>
                  <th className="text-left p-3 font-medium text-gray-600">Email</th>
                  <th className="text-left p-3 font-medium text-gray-600">Código</th>
                  <th className="text-left p-3 font-medium text-gray-600">Status</th>
                </tr>
              </thead>
              <tbody>
                {attendees.map(att => (
                  <tr key={att.ticket_id} className="border-b last:border-0 hover:bg-gray-50">
                    <td className="p-3 text-gray-900">{att.name}</td>
                    <td className="p-3 text-gray-500">{att.email}</td>
                    <td className="p-3 font-mono text-xs text-gray-600">{att.code}</td>
                    <td className="p-3">
                      <span className={`px-2 py-1 rounded text-xs font-medium ${
                        att.is_used
                          ? 'bg-green-100 text-green-800'
                          : 'bg-yellow-100 text-yellow-800'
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
