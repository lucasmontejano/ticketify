'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { api, APIError, type OrganizerApplication } from '@/lib/api-client';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';

const BRAZILIAN_STATES = [
  'AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA',
  'PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO',
];

const EVENT_CATEGORIES = [
  { value: 'SHOW', label: 'Shows' },
  { value: 'TEATRO', label: 'Teatro' },
  { value: 'ESPORTES', label: 'Esportes' },
  { value: 'FESTAS', label: 'Festas' },
  { value: 'CONFERENCIA', label: 'Conferências' },
  { value: 'WORKSHOP', label: 'Workshops' },
  { value: 'OUTRO', label: 'Outros' },
];

export default function BecomeOrganizerPage() {
  const router = useRouter();
  const { user, isLoading: authLoading } = useAuth();
  const [existing, setExisting] = useState<OrganizerApplication | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [phone, setPhone] = useState('');
  const [description, setDescription] = useState('');
  const [socialMediaUrl, setSocialMediaUrl] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [categories, setCategories] = useState<string[]>([]);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.push('/login');
      return;
    }
    if (user.role === 'ORGANIZER' || user.role === 'ADMIN') {
      router.push('/dashboard');
      return;
    }
    api.organizerApplications.getMine()
      .then(res => setExisting(res.application))
      .catch(() => {})
      .finally(() => setIsLoading(false));
  }, [user, authLoading, router]);

  const toggleCategory = (cat: string) => {
    setCategories(prev =>
      prev.includes(cat) ? prev.filter(c => c !== cat) : [...prev, cat]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (categories.length === 0) {
      setError('Selecione pelo menos uma categoria de evento.');
      return;
    }

    setIsSubmitting(true);
    try {
      await api.organizerApplications.submit({
        phone,
        description,
        social_media_url: socialMediaUrl || undefined,
        website_url: websiteUrl || undefined,
        city,
        state,
        categories,
      });
      setSuccess('Solicitação enviada com sucesso! Aguarde a análise do administrador.');
      // Refresh to show status
      const res = await api.organizerApplications.getMine();
      setExisting(res.application);
    } catch (err) {
      if (err instanceof APIError) {
        setError(String(err.data?.error || 'Erro ao enviar solicitação.'));
      } else {
        setError('Erro ao enviar solicitação.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (authLoading || isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center">
        <div className="animate-pulse text-gray-400">Carregando...</div>
      </div>
    );
  }

  // Show existing application status
  if (existing) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950 py-12">
        <div className="container mx-auto px-4 max-w-2xl">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-6">Se Tornar um Organizador</h1>
          <Card>
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <span className="text-sm font-medium text-gray-500 dark:text-gray-400">Status:</span>
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                  existing.status === 'PENDING' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400' :
                  existing.status === 'APPROVED' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' :
                  'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
                }`}>
                  {existing.status === 'PENDING' ? 'Pendente' :
                   existing.status === 'APPROVED' ? 'Aprovada' : 'Rejeitada'}
                </span>
              </div>

              {existing.status === 'PENDING' && (
                <p className="text-gray-600 dark:text-gray-400">
                  Sua solicitação está sendo analisada. Você será notificado quando houver uma resposta.
                </p>
              )}

              {existing.status === 'APPROVED' && (
                <p className="text-green-600 dark:text-green-400">
                  Parabéns! Sua solicitação foi aprovada. Faça login novamente para acessar as funcionalidades de organizador.
                </p>
              )}

              {existing.status === 'REJECTED' && (
                <div className="space-y-3">
                  <p className="text-red-600 dark:text-red-400">
                    Sua solicitação foi rejeitada.
                  </p>
                  {existing.rejection_reason && (
                    <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-4">
                      <p className="text-sm font-medium text-red-800 dark:text-red-300">Motivo:</p>
                      <p className="text-sm text-red-700 dark:text-red-400">{existing.rejection_reason}</p>
                    </div>
                  )}
                  <Button onClick={() => setExisting(null)} variant="primary">
                    Enviar nova solicitação
                  </Button>
                </div>
              )}

              <div className="border-t border-gray-200 dark:border-gray-700 pt-4 mt-4">
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Enviado em {new Date(existing.created_at).toLocaleString('pt-BR')}
                </p>
              </div>
            </div>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 py-12">
      <div className="container mx-auto px-4 max-w-2xl">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Se tornar um Organizador</h1>
        <p className="text-gray-600 dark:text-gray-400 mb-8">
          Preencha o formulário abaixo para solicitar acesso como organizador de eventos na Ticketify.
        </p>

        {error && (
          <div className="mb-4 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-red-600 dark:text-red-400 text-sm">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-4 p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg text-green-600 dark:text-green-400 text-sm">
            {success}
          </div>
        )}

        <Card>
          <form onSubmit={handleSubmit} className="space-y-6">
            <Input
              label="Telefone"
              type="tel"
              placeholder="(11) 99999-9999"
              value={phone}
              onChange={e => setPhone(e.target.value)}
              required
            />

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Descrição
              </label>
              <textarea
                className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-4 py-2 text-gray-900 dark:text-white focus:ring-2 focus:ring-violet-500 focus:border-transparent"
                rows={4}
                placeholder="Conte sobre sua experiência com organização de eventos, tipos de eventos que pretende criar, etc."
                value={description}
                onChange={e => setDescription(e.target.value)}
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Cidade"
                placeholder="São Paulo"
                value={city}
                onChange={e => setCity(e.target.value)}
                required
              />

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Estado
                </label>
                <select
                  className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-4 py-2 text-gray-900 dark:text-white focus:ring-2 focus:ring-violet-500 focus:border-transparent"
                  value={state}
                  onChange={e => setState(e.target.value)}
                  required
                >
                  <option value="">Selecione</option>
                  {BRAZILIAN_STATES.map(s => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Categorias de eventos que pretende organizar
              </label>
              <div className="flex flex-wrap gap-2">
                {EVENT_CATEGORIES.map(cat => (
                  <button
                    key={cat.value}
                    type="button"
                    onClick={() => toggleCategory(cat.value)}
                    className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                      categories.includes(cat.value)
                        ? 'bg-violet-600 text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>

            <Input
              label="Rede social (opcional)"
              placeholder="https://instagram.com/seu-perfil"
              value={socialMediaUrl}
              onChange={e => setSocialMediaUrl(e.target.value)}
            />

            <Input
              label="Website (opcional)"
              placeholder="https://seu-site.com.br"
              value={websiteUrl}
              onChange={e => setWebsiteUrl(e.target.value)}
            />

            <Button type="submit" variant="primary" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? 'Enviando...' : 'Enviar Solicitação'}
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
