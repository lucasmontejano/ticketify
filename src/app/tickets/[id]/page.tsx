'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { api, type Ticket } from '@/lib/api-client';
import { useAuth } from '@/contexts/AuthContext';
import Card from '@/components/ui/Card';

export default function TicketDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { user, isLoading: authLoading } = useAuth();
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    if (!user) { router.push('/login'); return; }

    async function fetchTicket() {
      try {
        const data = await api.tickets.getById(params.id as string);
        setTicket(data.ticket);
      } catch {
        // ticket not found
      } finally {
        setIsLoading(false);
      }
    }
    fetchTicket();
  }, [params.id, user, authLoading, router]);

  if (authLoading || isLoading) {
    return (
      <div className="container mx-auto px-4 py-12">
        <div className="max-w-md mx-auto animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/3" />
          <div className="h-64 bg-gray-200 rounded" />
        </div>
      </div>
    );
  }

  if (!ticket) {
    return (
      <div className="container mx-auto px-4 py-12 text-center">
        <p className="text-gray-600">Ingresso não encontrado.</p>
      </div>
    );
  }

  // Simple QR-like display using the ticket code (will be replaced with actual QR library later)
  const qrData = `TICKETIFY:${ticket.id}:${ticket.code}`;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-md mx-auto">
          <Link href="/orders" className="text-blue-600 hover:underline text-sm mb-4 inline-block">
            ← Voltar para Meus Ingressos
          </Link>

          <Card className="text-center">
            <div className="mb-6">
              <div className={`inline-block px-4 py-2 rounded-full text-sm font-medium ${
                ticket.is_used ? 'bg-gray-100 text-gray-600' : 'bg-green-100 text-green-800'
              }`}>
                {ticket.is_used ? 'Ingresso Utilizado' : 'Ingresso Válido'}
              </div>
            </div>

            {/* QR Code placeholder */}
            <div className="bg-white border-2 border-gray-200 rounded-lg p-8 mb-6 inline-block">
              <div className="w-48 h-48 bg-gray-100 flex items-center justify-center rounded">
                <div className="text-center">
                  <div className="text-4xl mb-2">🎫</div>
                  <p className="text-xs text-gray-500 break-all font-mono">{ticket.code.slice(0, 16)}</p>
                </div>
              </div>
            </div>

            <div className="space-y-2 text-sm">
              <p className="text-gray-500">Código do Ingresso</p>
              <p className="font-mono text-lg font-bold text-gray-900 break-all">{ticket.code}</p>
            </div>

            <div className="mt-6 pt-6 border-t text-sm text-gray-500 space-y-1">
              <p>ID: {ticket.id.slice(0, 8)}</p>
              <p>Emitido em: {new Date(ticket.created_at).toLocaleDateString('pt-BR')}</p>
              {ticket.is_used && ticket.used_at && (
                <p>Utilizado em: {new Date(ticket.used_at).toLocaleDateString('pt-BR', {
                  day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit',
                })}</p>
              )}
            </div>

            {/* Hidden data for scanning */}
            <input type="hidden" value={qrData} />
          </Card>
        </div>
      </div>
    </div>
  );
}
