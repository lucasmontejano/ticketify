'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { api, type Event, type TicketType } from '@/lib/api-client';
import { useAuth } from '@/contexts/AuthContext';
import { useCart } from '@/contexts/CartContext';
import { useToast } from '@/contexts/ToastContext';
import Button from '@/components/ui/Button';

const categoryLabels: Record<string, string> = {
  SHOW: 'Shows e Música', TEATRO: 'Teatro', ESPORTES: 'Esportes', FESTAS: 'Festas e Baladas',
  STAND_UP: 'Stand-Up Comedy', FESTIVAL: 'Festivais', CONFERENCIA: 'Conferências',
  WORKSHOP: 'Workshops', PALESTRA: 'Palestras', CURSO: 'Cursos', INFANTIL: 'Infantil',
  GASTRONOMIA: 'Gastronomia', EXPOSICAO: 'Exposições e Arte', RELIGIOSO: 'Religioso',
  CARNAVAL: 'Carnaval', BALADA: 'Balada', OUTRO: 'Outros',
};

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('pt-BR', {
    weekday: 'long', day: '2-digit', month: 'long', year: 'numeric',
  });
}

function formatTime(dateStr: string): string {
  return new Date(dateStr).toLocaleTimeString('pt-BR', {
    hour: '2-digit', minute: '2-digit',
  });
}

function formatPrice(price: number): string {
  return price.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function ShareButtons({ event }: { event: Event }) {
  const [copied, setCopied] = useState(false);
  const url = typeof window !== 'undefined' ? window.location.href : '';
  const text = `${event.name} — ${formatDate(event.event_date)} em ${event.city}`;

  const copyLink = useCallback(async () => {
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [url]);

  return (
    <div className="flex items-center gap-2">
      <span className="text-xs text-gray-500 dark:text-gray-400 mr-1">Compartilhar:</span>
      <a
        href={`https://wa.me/?text=${encodeURIComponent(text + ' ' + url)}`}
        target="_blank" rel="noopener noreferrer"
        className="w-8 h-8 rounded-full bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 flex items-center justify-center hover:bg-green-200 dark:hover:bg-green-900/50 transition-all duration-200"
        aria-label="WhatsApp"
      >
        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
      </a>
      <a
        href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`}
        target="_blank" rel="noopener noreferrer"
        className="w-8 h-8 rounded-full bg-sky-100 dark:bg-sky-900/30 text-sky-600 dark:text-sky-400 flex items-center justify-center hover:bg-sky-200 dark:hover:bg-sky-900/50 transition-all duration-200"
        aria-label="Twitter"
      >
        <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24"><path d="M23.953 4.57a10 10 0 01-2.825.775 4.958 4.958 0 002.163-2.723c-.951.555-2.005.959-3.127 1.184a4.92 4.92 0 00-8.384 4.482C7.69 8.095 4.067 6.13 1.64 3.162a4.822 4.822 0 00-.666 2.475c0 1.71.87 3.213 2.188 4.096a4.904 4.904 0 01-2.228-.616v.06a4.923 4.923 0 003.946 4.827 4.996 4.996 0 01-2.212.085 4.936 4.936 0 004.604 3.417 9.867 9.867 0 01-6.102 2.105c-.39 0-.779-.023-1.17-.067a13.995 13.995 0 007.557 2.209c9.053 0 13.998-7.496 13.998-13.985 0-.21 0-.42-.015-.63A9.935 9.935 0 0024 4.59z"/></svg>
      </a>
      <button
        onClick={copyLink}
        className="w-8 h-8 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 flex items-center justify-center hover:bg-gray-200 dark:hover:bg-gray-700 transition-all duration-200"
        aria-label="Copiar link"
      >
        {copied ? (
          <svg className="w-4 h-4 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
        ) : (
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" /></svg>
        )}
      </button>
    </div>
  );
}

export default function EventDetailClient() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const [event, setEvent] = useState<Event | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [waitlistCount, setWaitlistCount] = useState(0);
  const [waitlistPosition, setWaitlistPosition] = useState<number>(-1);
  const [waitlistLoading, setWaitlistLoading] = useState(false);

  useEffect(() => {
    async function fetchEvent() {
      try {
        const data = await api.events.getById(params.id as string);
        setEvent(data.event);
        const wc = await api.waitlist.getCount(params.id as string);
        setWaitlistCount(wc.count);
      } catch {
        setError('Evento não encontrado.');
      } finally {
        setIsLoading(false);
      }
    }
    fetchEvent();
  }, [params.id]);

  useEffect(() => {
    if (!user || !event) return;
    api.waitlist.getPosition(event.id).then(r => setWaitlistPosition(r.position)).catch(() => {});
  }, [user, event]);

  const handleJoinWaitlist = async () => {
    if (!event) return;
    setWaitlistLoading(true);
    try {
      const res = await api.waitlist.join(event.id);
      setWaitlistPosition(res.position);
      setWaitlistCount(c => c + 1);
    } catch { /* ignore */ }
    setWaitlistLoading(false);
  };

  const handleLeaveWaitlist = async () => {
    if (!event) return;
    setWaitlistLoading(true);
    try {
      await api.waitlist.leave(event.id);
      setWaitlistPosition(-1);
      setWaitlistCount(c => Math.max(0, c - 1));
    } catch { /* ignore */ }
    setWaitlistLoading(false);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
        <div className="h-[360px] md:h-[420px] bg-gray-200 dark:bg-gray-800 animate-pulse" />
        <div className="container mx-auto px-4 -mt-20 relative z-10">
          <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-2 space-y-4">
              <div className="h-10 bg-gray-200 dark:bg-gray-700 rounded-xl w-3/4 animate-pulse" />
              <div className="h-5 bg-gray-200 dark:bg-gray-700 rounded w-1/3 animate-pulse" />
              <div className="h-32 bg-gray-200 dark:bg-gray-700 rounded-xl animate-pulse" />
            </div>
            <div className="h-64 bg-gray-200 dark:bg-gray-700 rounded-2xl animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="container mx-auto px-4 py-20 text-center">
        <div className="w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4">
          <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
        </div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">{error || 'Evento não encontrado'}</h1>
        <p className="text-gray-500 dark:text-gray-400 mb-6">O evento que você procura não existe ou foi removido.</p>
        <Link href="/events">
          <Button>Voltar para Eventos</Button>
        </Link>
      </div>
    );
  }

  const soldOut = event.available_tickets <= 0;
  const ticketTypes = event.ticket_types?.filter(tt => tt.is_active) || [];
  const minPrice = ticketTypes.length > 0
    ? Math.min(...ticketTypes.map(tt => tt.price))
    : event.price;
  const hasMultipleTypes = ticketTypes.length > 1;
  const availabilityPct = event.total_tickets > 0
    ? Math.round((event.available_tickets / event.total_tickets) * 100)
    : 0;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      {/* Hero Image */}
      <div className="relative h-[360px] md:h-[420px] overflow-hidden">
        {event.image_url ? (
          <>
            <Image
              src={event.image_url}
              alt={event.name}
              fill
              sizes="100vw"
              className="object-cover"
              priority
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-black/10" />
          </>
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-violet-600 to-indigo-800" />
        )}

        {/* Back button overlay */}
        <div className="absolute top-4 left-4 z-10">
          <Link
            href="/events"
            className="inline-flex items-center gap-1.5 bg-black/30 backdrop-blur-sm text-white text-sm px-4 py-2 rounded-full hover:bg-black/50 transition-all duration-200"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
            Eventos
          </Link>
        </div>

        {/* Category badge overlay */}
        <div className="absolute top-4 right-4 z-10">
          <span className="bg-white/20 backdrop-blur-sm text-white text-xs font-semibold px-3 py-1.5 rounded-full">
            {categoryLabels[event.category] || event.category}
          </span>
        </div>

        {/* Event name overlay at bottom */}
        <div className="absolute bottom-0 left-0 right-0 p-6 md:p-8">
          <div className="container mx-auto max-w-5xl">
            <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold text-white mb-2 drop-shadow-lg">
              {event.name}
            </h1>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-gray-200">
              <span className="flex items-center gap-1.5">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                {formatDate(event.event_date)}
              </span>
              <span className="flex items-center gap-1.5">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                {formatTime(event.event_date)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="container mx-auto px-4 py-8 max-w-5xl">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column */}
          <div className="lg:col-span-2 space-y-6">
            {/* Info Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white dark:bg-gray-800 border border-transparent dark:border-gray-700/40 rounded-2xl p-4 shadow-sm flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-violet-100 dark:bg-violet-900/40 text-violet-600 dark:text-violet-400 flex items-center justify-center shrink-0">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-gray-500 dark:text-gray-400">Local</p>
                  <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">{event.venue}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">{event.city}, {event.state}</p>
                </div>
              </div>

              <div className="bg-white dark:bg-gray-800 border border-transparent dark:border-gray-700/40 rounded-2xl p-4 shadow-sm flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-900/40 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z" /></svg>
                </div>
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Ingressos</p>
                  <p className="text-sm font-semibold text-gray-900 dark:text-white">
                    {soldOut ? 'Esgotado' : `${event.available_tickets} disponíveis`}
                  </p>
                  <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-1.5 mt-1">
                    <div
                      className={`h-1.5 rounded-full transition-all ${availabilityPct > 50 ? 'bg-green-500' : availabilityPct > 20 ? 'bg-amber-500' : 'bg-red-500'}`}
                      style={{ width: `${100 - availabilityPct}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-gray-800 border border-transparent dark:border-gray-700/40 rounded-2xl p-4 shadow-sm flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-green-100 dark:bg-green-900/40 text-green-600 dark:text-green-400 flex items-center justify-center shrink-0">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                </div>
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400">{hasMultipleTypes ? 'A partir de' : 'Preço'}</p>
                  <p className="text-sm font-semibold text-gray-900 dark:text-white">{formatPrice(minPrice)}</p>
                </div>
              </div>
            </div>

            {/* Share */}
            <div className="flex items-center justify-between bg-white dark:bg-gray-800 border border-transparent dark:border-gray-700/40 rounded-2xl px-5 py-3 shadow-sm">
              <ShareButtons event={event} />
            </div>

            {/* About */}
            <div className="bg-white dark:bg-gray-800 border border-transparent dark:border-gray-700/40 rounded-2xl p-6 shadow-sm">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-3">Sobre o Evento</h2>
              <p className="text-gray-600 dark:text-gray-400 whitespace-pre-line text-sm leading-relaxed">
                {event.description}
              </p>
            </div>

            {/* Ticket Types */}
            {ticketTypes.length > 0 && (
              <div className="bg-white dark:bg-gray-800 border border-transparent dark:border-gray-700/40 rounded-2xl p-6 shadow-sm">
                <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Tipos de Ingresso</h2>
                <div className="space-y-3">
                  {ticketTypes.map(tt => (
                    <TicketTypeCard key={tt.id} ticketType={tt} event={event} />
                  ))}
                </div>
              </div>
            )}

            {/* Location */}
            <div className="bg-white dark:bg-gray-800 border border-transparent dark:border-gray-700/40 rounded-2xl p-6 shadow-sm">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-3">Localização</h2>
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-violet-100 dark:bg-violet-900/40 text-violet-600 dark:text-violet-400 flex items-center justify-center shrink-0 mt-0.5">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                </div>
                <div>
                  <p className="font-semibold text-gray-900 dark:text-white">{event.venue}</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">{event.city}, {event.state}</p>
                </div>
              </div>
              {/* Map placeholder */}
              <div className="mt-4 h-48 bg-gray-100 dark:bg-gray-800 rounded-xl flex items-center justify-center">
                <div className="text-center text-gray-400 dark:text-gray-500">
                  <svg className="w-8 h-8 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" /></svg>
                  <p className="text-sm">Mapa em breve</p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column — Purchase Card */}
          <div>
            <div className="bg-white dark:bg-gray-800 border border-transparent dark:border-gray-700/40 rounded-2xl shadow-lg p-6 sticky top-24">
              <div className="text-center mb-5">
                {hasMultipleTypes && (
                  <p className="text-xs text-gray-500 dark:text-gray-400 mb-0.5">A partir de</p>
                )}
                <p className="text-3xl font-bold text-violet-600 dark:text-violet-400">
                  {formatPrice(minPrice)}
                </p>
              </div>

              {/* Date & time summary */}
              <div className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-4 mb-5 space-y-2">
                <div className="flex items-center gap-2.5 text-sm">
                  <svg className="w-4 h-4 text-gray-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                  <span className="text-gray-700 dark:text-gray-300">{formatDate(event.event_date)}</span>
                </div>
                <div className="flex items-center gap-2.5 text-sm">
                  <svg className="w-4 h-4 text-gray-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                  <span className="text-gray-700 dark:text-gray-300">{formatTime(event.event_date)}</span>
                </div>
                <div className="flex items-center gap-2.5 text-sm">
                  <svg className="w-4 h-4 text-gray-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                  <span className="text-gray-700 dark:text-gray-300 truncate">{event.venue}</span>
                </div>
              </div>

              {soldOut ? (
                <div className="space-y-4">
                  <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/40 text-red-700 dark:text-red-400 px-4 py-3 rounded-xl text-sm text-center font-medium">
                    Ingressos esgotados
                  </div>
                  {user ? (
                    waitlistPosition > 0 ? (
                      <div className="space-y-2">
                        <div className="bg-violet-50 dark:bg-violet-900/20 border border-violet-200 dark:border-violet-800/40 text-violet-700 dark:text-violet-400 px-4 py-3 rounded-xl text-sm text-center">
                          Posição <strong>{waitlistPosition}</strong> na lista de espera
                        </div>
                        <button
                          onClick={handleLeaveWaitlist}
                          disabled={waitlistLoading}
                          className="w-full text-sm text-gray-500 hover:text-red-500 transition-colors py-1"
                        >
                          Sair da lista de espera
                        </button>
                      </div>
                    ) : (
                      <Button className="w-full" onClick={handleJoinWaitlist} disabled={waitlistLoading}>
                        {waitlistLoading ? 'Aguarde...' : 'Entrar na Lista de Espera'}
                      </Button>
                    )
                  ) : (
                    <Link href="/login">
                      <Button className="w-full">Entrar para Lista de Espera</Button>
                    </Link>
                  )}
                  {waitlistCount > 0 && (
                    <p className="text-xs text-gray-500 dark:text-gray-400 text-center">
                      {waitlistCount} pessoa{waitlistCount !== 1 ? 's' : ''} na lista de espera
                    </p>
                  )}
                </div>
              ) : user ? (
                <Button
                  className="w-full text-lg py-3"
                  onClick={() => router.push(`/events/${event.id}/checkout`)}
                >
                  Comprar Ingresso
                </Button>
              ) : (
                <div className="space-y-3">
                  <Link href="/login">
                    <Button className="w-full text-lg py-3">Entrar para Comprar</Button>
                  </Link>
                  <p className="text-xs text-gray-500 dark:text-gray-400 text-center">
                    Você precisa estar logado para comprar ingressos
                  </p>
                </div>
              )}

              {/* Trust badges */}
              <div className="mt-5 pt-5 border-t border-gray-100 dark:border-gray-800 space-y-2.5">
                <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                  <svg className="w-4 h-4 text-green-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>
                  Compra 100% segura
                </div>
                <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                  <svg className="w-4 h-4 text-green-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg>
                  Ingresso digital no celular
                </div>
                <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                  <svg className="w-4 h-4 text-green-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" /></svg>
                  Pix, cartão ou boleto
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function TicketTypeCard({ ticketType, event }: { ticketType: TicketType; event: Event }) {
  const { user } = useAuth();
  const { addItem } = useCart();
  const { showToast } = useToast();
  const [qty, setQty] = useState(1);
  const soldOut = ticketType.available_quantity <= 0;

  const handleAddToCart = () => {
    addItem({
      eventId: event.id,
      eventTitle: event.name,
      eventDate: event.event_date,
      ticketTypeId: ticketType.id,
      ticketTypeName: ticketType.name,
      ticketTypeDescription: ticketType.description || undefined,
      price: ticketType.price,
      quantity: qty,
    });
    showToast('Adicionado ao carrinho!');
    setQty(1);
  };

  return (
    <div className={`border rounded-xl p-4 transition-all duration-200 ${
      soldOut
        ? 'opacity-50 border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/30'
        : 'border-violet-200 dark:border-violet-800/50 hover:border-violet-300 dark:hover:border-violet-700 bg-violet-50/30 dark:bg-violet-900/10'
    }`}>
      <div className="flex justify-between items-start">
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold text-gray-900 dark:text-white">{ticketType.name}</h3>
          {ticketType.description && (
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{ticketType.description}</p>
          )}
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-1.5">
            {soldOut ? 'Esgotado' : `${ticketType.available_quantity} disponíveis`}
          </p>
        </div>
        <div className="text-right ml-4">
          <p className="text-lg font-bold text-violet-600 dark:text-violet-400">
            {formatPrice(ticketType.price)}
          </p>
          {soldOut && (
            <span className="text-xs text-red-500 font-medium">Esgotado</span>
          )}
        </div>
      </div>
      {!soldOut && user && (
        <div className="mt-3 flex items-center gap-2 justify-end">
          <div className="flex items-center border border-gray-200 dark:border-gray-700 rounded-lg">
            <button
              onClick={() => setQty(q => Math.max(1, q - 1))}
              className="px-2 py-1 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
            >
              -
            </button>
            <span className="px-2 text-sm font-medium text-gray-900 dark:text-white min-w-[20px] text-center">{qty}</span>
            <button
              onClick={() => setQty(q => Math.min(4, q - 0 + 1))}
              className="px-2 py-1 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
            >
              +
            </button>
          </div>
          <button
            onClick={handleAddToCart}
            className="text-sm font-medium text-violet-600 dark:text-violet-400 hover:text-violet-700 dark:hover:text-violet-300 bg-violet-50 dark:bg-violet-900/30 px-3 py-1.5 rounded-lg hover:bg-violet-100 dark:hover:bg-violet-900/50 transition-all duration-200"
          >
            Adicionar ao Carrinho
          </button>
        </div>
      )}
    </div>
  );
}
