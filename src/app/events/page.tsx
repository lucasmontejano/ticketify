'use client';

import { useEffect, useState, useCallback, useRef, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { api, type Event, APIError } from '@/lib/api-client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import EventCard from '@/components/events/EventCard';
import EventFilters from '@/components/events/EventFilters';
import EventPreview, { type EventPreviewData } from '@/components/events/EventPreview';
import EventForm, { type EventFormState } from '@/components/forms/EventForm';
import Button from '@/components/ui/Button';

const DRAFT_KEY = 'ticketify_event_draft';

function EventsPageContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [events, setEvents] = useState<Event[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [category, setCategory] = useState('');
  const [showPast, setShowPast] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const canCreate = user?.role === 'ORGANIZER' || user?.role === 'ADMIN';
  const [creating, setCreating] = useState(false);
  const [showCreate, setShowCreate] = useState(false); // for animation
  const [draftRestored, setDraftRestored] = useState(false);

  const defaultPreview: EventPreviewData = {
    name: '', description: '', venue: '', city: '', state: '', category: 'SHOW',
    event_date: '', image_url: '',
    ticket_types: [{ name: 'Ingresso', description: '', price: '', total_quantity: '' }],
  };

  const [previewData, setPreviewData] = useState<EventPreviewData>(defaultPreview);
  const [showMobilePreview, setShowMobilePreview] = useState(false);
  const [draftInitialData, setDraftInitialData] = useState<Partial<EventFormState> | null>(null);
  const [draftInitialTickets, setDraftInitialTickets] = useState<EventFormState['ticket_types'] | null>(null);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Restore draft on mount
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const saved = localStorage.getItem(DRAFT_KEY);
      if (saved) {
        const draft = JSON.parse(saved) as EventFormState;
        const hasContent = draft.name || draft.description || draft.venue || draft.city;
        if (hasContent) {
          setDraftInitialData({
            name: draft.name,
            description: draft.description,
            venue: draft.venue,
            city: draft.city,
            state: draft.state,
            category: draft.category,
            event_date: draft.event_date,
            image_url: draft.image_url,
          });
          setDraftInitialTickets(draft.ticket_types);
          setDraftRestored(true);
        }
      }
    } catch { /* ignore parse errors */ }
  }, []);

  // Sync creating state when searchParams changes
  useEffect(() => {
    if (searchParams.get('create') === 'true' && canCreate) {
      setCreating(true);
      // Animate in after a tick
      requestAnimationFrame(() => setShowCreate(true));
    }
  }, [searchParams, canCreate]);

  const fetchEvents = useCallback(async (params: { page: number; category: string; city?: string; search?: string; past?: boolean }) => {
    setIsLoading(true);
    try {
      const data = await api.events.list(params);
      setEvents(data.events || []);
      setTotal(data.total);
    } catch {
      setEvents([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!creating) {
      fetchEvents({ page, category, past: showPast });
    }
  }, [page, category, showPast, fetchEvents, creating]);

  const handleFilterChange = (filters: { category: string; city: string; search: string }) => {
    setCategory(filters.category);
    setPage(1);
    fetchEvents({ page: 1, ...filters, past: showPast });
  };

  const enterCreateMode = () => {
    setCreating(true);
    requestAnimationFrame(() => setShowCreate(true));
    router.push('/events?create=true', { scroll: false });
  };

  const exitCreateMode = () => {
    setShowCreate(false);
    // Wait for fade-out animation before unmounting
    setTimeout(() => {
      setCreating(false);
      setPreviewData(defaultPreview);
      setShowMobilePreview(false);
      setDraftRestored(false);
      setDraftInitialData(null);
      setDraftInitialTickets(null);
      router.push('/events', { scroll: false });
    }, 200);
  };

  const handleFormChange = useCallback((state: EventFormState) => {
    setPreviewData(state);
    // Debounce draft save
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem(DRAFT_KEY, JSON.stringify(state));
        } catch { /* quota exceeded - ignore */ }
      }
    }, 500);
  }, []);

  const clearDraft = () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem(DRAFT_KEY);
    }
    setDraftRestored(false);
  };

  const discardDraft = () => {
    clearDraft();
    setDraftInitialData(null);
    setDraftInitialTickets(null);
    // Force remount form by toggling creating
    setCreating(false);
    requestAnimationFrame(() => {
      setCreating(true);
      requestAnimationFrame(() => setShowCreate(true));
    });
  };

  const handleSubmit = async (data: Parameters<typeof api.events.create>[0]) => {
    try {
      const result = await api.events.create(data);
      clearDraft();
      showToast('Evento criado com sucesso!');
      exitCreateMode();
      setTimeout(() => {
        router.push(`/events/${result.event.id}`);
      }, 300);
    } catch (err) {
      throw err instanceof APIError ? new Error(err.message) : err;
    }
  };

  const totalPages = Math.ceil(total / 12);

  // Creation mode
  if (creating && canCreate) {
    return (
      <div className={`min-h-screen bg-gray-50 dark:bg-gray-950 transition-all duration-200 ${showCreate ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'}`}>
        {/* Header bar */}
        <div className="bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700">
          <div className="container mx-auto px-4 py-4 flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Criar Novo Evento</h1>
              <p className="text-sm text-gray-500 dark:text-gray-400">Preencha os dados e acompanhe o preview ao vivo</p>
            </div>
            <div className="flex items-center gap-3">
              {/* Mobile preview toggle */}
              <button
                onClick={() => setShowMobilePreview(!showMobilePreview)}
                className="md:hidden px-3 py-2 text-sm font-medium text-violet-600 dark:text-violet-400 bg-violet-50 dark:bg-violet-900/30 rounded-lg"
              >
                {showMobilePreview ? 'Ver Formulário' : 'Ver Preview'}
              </button>
              <Button variant="secondary" onClick={exitCreateMode} className="text-sm">
                Voltar aos Eventos
              </Button>
            </div>
          </div>
        </div>

        {/* Draft restored banner */}
        {draftRestored && (
          <div className="bg-amber-50 dark:bg-amber-900/20 border-b border-amber-200 dark:border-amber-800">
            <div className="container mx-auto px-4 py-2 flex items-center justify-between">
              <p className="text-sm text-amber-700 dark:text-amber-400">
                Rascunho restaurado automaticamente.
              </p>
              <button
                onClick={discardDraft}
                className="text-sm text-amber-600 dark:text-amber-400 hover:underline font-medium"
              >
                Descartar
              </button>
            </div>
          </div>
        )}

        {/* Split view */}
        <div className="container mx-auto px-4 py-6">
          <div className="flex flex-col md:flex-row gap-6">
            {/* Left: Form */}
            <div className={`w-full md:w-7/12 ${showMobilePreview ? 'hidden md:block' : ''}`}>
              <div className="bg-white dark:bg-gray-900 rounded-lg shadow-md dark:shadow-gray-950/40 p-6">
                <EventForm
                  onSubmit={handleSubmit}
                  onFormChange={handleFormChange}
                  initialData={draftInitialData ? {
                    name: draftInitialData.name || '',
                    description: draftInitialData.description || '',
                    venue: draftInitialData.venue || '',
                    city: draftInitialData.city || '',
                    state: draftInitialData.state || '',
                    category: draftInitialData.category || 'SHOW',
                    event_date: draftInitialData.event_date || '',
                    image_url: draftInitialData.image_url || '',
                  } : undefined}
                  initialTicketTypes={draftInitialTickets || undefined}
                />
              </div>
            </div>

            {/* Right: Preview */}
            <div className={`w-full md:w-5/12 ${showMobilePreview ? '' : 'hidden md:block'}`}>
              <div className="md:sticky md:top-20 max-h-[calc(100vh-6rem)] overflow-y-auto">
                <EventPreview data={previewData} />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Normal events listing
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 transition-all duration-200">
      <div className="bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700">
        <div className="container mx-auto px-4 py-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-2">
                {showPast ? 'Eventos Anteriores' : 'Eventos Disponíveis'}
              </h1>
              <p className="text-gray-600 dark:text-gray-400 text-lg">
                {showPast ? 'Veja eventos que já aconteceram' : 'Descubra eventos incríveis acontecendo perto de você'}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => { setShowPast(!showPast); setPage(1); }}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  showPast
                    ? 'bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-400'
                    : 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                }`}
              >
                {showPast ? 'Ver Próximos' : 'Ver Anteriores'}
              </button>
              {canCreate && (
                <Button onClick={enterCreateMode} className="text-sm whitespace-nowrap">
                  Criar Evento
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700">
        <div className="container mx-auto px-4 py-4">
          <EventFilters onFilterChange={handleFilterChange} currentCategory={category} />
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="bg-white dark:bg-gray-900 rounded-lg shadow-md overflow-hidden animate-pulse">
                <div className="h-48 bg-gray-200 dark:bg-gray-700" />
                <div className="p-4 space-y-3">
                  <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/3" />
                  <div className="h-5 bg-gray-200 dark:bg-gray-700 rounded w-2/3" />
                  <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/4" />
                </div>
              </div>
            ))}
          </div>
        ) : events.length === 0 ? (
          <div className="max-w-2xl mx-auto text-center py-16">
            <div className="text-6xl mb-6">🎭</div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-3">Nenhum evento encontrado</h2>
            <p className="text-gray-600 dark:text-gray-400 mb-6">
              {category ? 'Tente mudar os filtros de busca.' : 'Em breve novos eventos serão publicados!'}
            </p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {events.map((event, i) => (
                <EventCard key={event.id} event={event} index={i} />
              ))}
            </div>

            {totalPages > 1 && (
              <div className="flex justify-center gap-2 mt-8">
                <button
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="px-4 py-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-sm text-gray-700 dark:text-gray-300 disabled:opacity-50 hover:bg-gray-50 dark:hover:bg-gray-700"
                >
                  Anterior
                </button>
                <span className="px-4 py-2 text-sm text-gray-600 dark:text-gray-400">
                  Página {page} de {totalPages}
                </span>
                <button
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="px-4 py-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-sm text-gray-700 dark:text-gray-300 disabled:opacity-50 hover:bg-gray-50 dark:hover:bg-gray-700"
                >
                  Próxima
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default function EventsPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
        <div className="container mx-auto px-4 py-12">
          <div className="animate-pulse space-y-4">
            <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-1/3" />
            <div className="h-64 bg-gray-200 dark:bg-gray-700 rounded" />
          </div>
        </div>
      </div>
    }>
      <EventsPageContent />
    </Suspense>
  );
}
