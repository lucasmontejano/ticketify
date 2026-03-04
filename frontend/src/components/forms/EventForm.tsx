'use client';

import { useState, useRef, useEffect, useMemo } from 'react';
import { Turnstile } from '@marsidev/react-turnstile';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import { api } from '@/lib/api-client';
import { stateNames, citiesByState } from '@/lib/brazilian-cities';

interface TicketTypeRow {
  name: string;
  description: string;
  price: string;
  total_quantity: string;
}

interface EventFormData {
  name: string;
  description: string;
  venue: string;
  city: string;
  state: string;
  category: string;
  event_date: string;
  event_time: string;
  image_url: string;
}

const categories = [
  { value: 'SHOW', label: 'Shows e Música', emoji: '🎵' },
  { value: 'TEATRO', label: 'Teatro', emoji: '🎭' },
  { value: 'ESPORTES', label: 'Esportes', emoji: '⚽' },
  { value: 'FESTAS', label: 'Festas e Baladas', emoji: '🎉' },
  { value: 'STAND_UP', label: 'Stand-Up Comedy', emoji: '😂' },
  { value: 'FESTIVAL', label: 'Festivais', emoji: '🎪' },
  { value: 'CONFERENCIA', label: 'Conferências', emoji: '🎤' },
  { value: 'WORKSHOP', label: 'Workshops', emoji: '🛠️' },
  { value: 'PALESTRA', label: 'Palestras', emoji: '📢' },
  { value: 'CURSO', label: 'Cursos', emoji: '📚' },
  { value: 'INFANTIL', label: 'Infantil', emoji: '🧸' },
  { value: 'GASTRONOMIA', label: 'Gastronomia', emoji: '🍽️' },
  { value: 'EXPOSICAO', label: 'Exposições e Arte', emoji: '🎨' },
  { value: 'RELIGIOSO', label: 'Religioso', emoji: '⛪' },
  { value: 'CARNAVAL', label: 'Carnaval', emoji: '🎊' },
  { value: 'BALADA', label: 'Balada', emoji: '💃' },
  { value: 'OUTRO', label: 'Outros', emoji: '📌' },
];

const stateAbbreviations = Object.keys(stateNames).sort();

const quickTimes = ['18:00', '19:00', '20:00', '21:00', '22:00'];

export interface EventFormState {
  name: string;
  description: string;
  venue: string;
  city: string;
  state: string;
  category: string;
  event_date: string;
  image_url: string;
  ticket_types: TicketTypeRow[];
}

interface EventFormProps {
  onSubmit: (data: {
    name: string; description: string; venue: string; city: string; state: string;
    category: string; event_date: string;
    image_url?: string;
    turnstile_token?: string;
    ticket_types: { name: string; description: string; price: number; total_quantity: number; sort_order: number }[];
  }) => Promise<void>;
  onFormChange?: (state: EventFormState) => void;
  initialData?: Partial<EventFormState>;
  initialTicketTypes?: TicketTypeRow[];
  submitLabel?: string;
}

function parseInitialDateTime(eventDate: string): { date: string; time: string } {
  if (!eventDate) return { date: '', time: '' };
  if (eventDate.includes('T')) {
    const [date, timePart] = eventDate.split('T');
    return { date, time: timePart?.substring(0, 5) || '' };
  }
  return { date: eventDate, time: '' };
}

const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || '';

export default function EventForm({ onSubmit, onFormChange, initialData, initialTicketTypes, submitLabel = 'Criar Evento' }: EventFormProps) {
  const parsed = parseInitialDateTime(initialData?.event_date || '');

  const [formData, setFormData] = useState<EventFormData>({
    name: initialData?.name || '',
    description: initialData?.description || '',
    venue: initialData?.venue || '',
    city: initialData?.city || '',
    state: initialData?.state || '',
    category: initialData?.category || 'SHOW',
    event_date: parsed.date,
    event_time: parsed.time,
    image_url: initialData?.image_url || '',
  });
  const [ticketTypes, setTicketTypes] = useState<TicketTypeRow[]>(
    initialTicketTypes && initialTicketTypes.length > 0
      ? initialTicketTypes
      : [{ name: 'Ingresso', description: '', price: '', total_quantity: '' }],
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [imagePreview, setImagePreview] = useState<string>(initialData?.image_url || '');
  const [citySearch, setCitySearch] = useState(initialData?.city || '');
  const [showCityDropdown, setShowCityDropdown] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState<string>('');
  const cityRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Combine date + time into event_date for parent
  const combinedDateTime = useMemo(() => {
    if (formData.event_date && formData.event_time) {
      return `${formData.event_date}T${formData.event_time}`;
    }
    return formData.event_date || '';
  }, [formData.event_date, formData.event_time]);

  useEffect(() => {
    onFormChange?.({
      name: formData.name,
      description: formData.description,
      venue: formData.venue,
      city: formData.city,
      state: formData.state,
      category: formData.category,
      event_date: combinedDateTime,
      image_url: formData.image_url,
      ticket_types: ticketTypes,
    });
  }, [formData, ticketTypes, onFormChange, combinedDateTime]);

  // Close city dropdown on outside click
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (cityRef.current && !cityRef.current.contains(e.target as Node)) {
        setShowCityDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const filteredCities = useMemo(() => {
    if (!formData.state || !citiesByState[formData.state]) return [];
    const cities = citiesByState[formData.state];
    if (!citySearch) return cities;
    const lower = citySearch.toLowerCase();
    return cities.filter(c => c.toLowerCase().includes(lower));
  }, [formData.state, citySearch]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
    if (name === 'state') {
      setFormData(prev => ({ ...prev, state: value, city: '' }));
      setCitySearch('');
    }
  };

  const handleCategorySelect = (value: string) => {
    setFormData(prev => ({ ...prev, category: value }));
  };

  const handleCitySelect = (city: string) => {
    setFormData(prev => ({ ...prev, city }));
    setCitySearch(city);
    setShowCityDropdown(false);
    if (errors.city) setErrors(prev => ({ ...prev, city: '' }));
  };

  const handleCityInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setCitySearch(value);
    setFormData(prev => ({ ...prev, city: value }));
    setShowCityDropdown(true);
    if (errors.city) setErrors(prev => ({ ...prev, city: '' }));
  };

  const handleTicketTypeChange = (index: number, field: keyof TicketTypeRow, value: string) => {
    const updated = [...ticketTypes];
    updated[index] = { ...updated[index], [field]: value };
    setTicketTypes(updated);
  };

  const addTicketType = () => {
    setTicketTypes([...ticketTypes, { name: '', description: '', price: '', total_quantity: '' }]);
  };

  const removeTicketType = (index: number) => {
    if (ticketTypes.length <= 1) return;
    setTicketTypes(ticketTypes.filter((_, i) => i !== index));
  };

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};
    if (!formData.name.trim()) newErrors.name = 'Nome é obrigatório';
    if (!formData.description.trim()) newErrors.description = 'Descrição é obrigatória';
    if (!formData.venue.trim()) newErrors.venue = 'Local é obrigatório';
    if (!formData.city.trim()) newErrors.city = 'Cidade é obrigatória';
    if (!formData.state) newErrors.state = 'Estado é obrigatório';
    if (!formData.event_date) newErrors.event_date = 'Data é obrigatória';
    if (!formData.event_time) newErrors.event_time = 'Horário é obrigatório';

    if (TURNSTILE_SITE_KEY && !turnstileToken) {
      newErrors.turnstile = 'Complete a verificação de segurança';
    }

    let hasValidType = false;
    ticketTypes.forEach((tt, i) => {
      if (!tt.name.trim()) newErrors[`tt_name_${i}`] = 'Nome obrigatório';
      if (!tt.price || parseFloat(tt.price) < 0) newErrors[`tt_price_${i}`] = 'Preço inválido';
      if (!tt.total_quantity || parseInt(tt.total_quantity) < 1) newErrors[`tt_qty_${i}`] = 'Qtd mínima: 1';
      if (tt.name.trim() && tt.price && tt.total_quantity) hasValidType = true;
    });
    if (!hasValidType) newErrors.ticket_types = 'Adicione pelo menos um tipo de ingresso válido';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setIsLoading(true);
    try {
      await onSubmit({
        name: formData.name,
        description: formData.description,
        venue: formData.venue,
        city: formData.city,
        state: formData.state,
        category: formData.category,
        event_date: new Date(combinedDateTime).toISOString(),
        image_url: formData.image_url || undefined,
        turnstile_token: turnstileToken || undefined,
        ticket_types: ticketTypes.map((tt, i) => ({
          name: tt.name,
          description: tt.description,
          price: parseFloat(tt.price),
          total_quantity: parseInt(tt.total_quantity),
          sort_order: i,
        })),
      });
    } catch (err) {
      setErrors({ general: err instanceof Error ? err.message : 'Erro ao salvar evento' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileUpload = async (file: File) => {
    if (file.size > 5 * 1024 * 1024) {
      setErrors(prev => ({ ...prev, image: 'Arquivo excede 5MB' }));
      return;
    }
    if (!file.type.match(/^image\/(jpeg|png|webp|gif)$/)) {
      setErrors(prev => ({ ...prev, image: 'Formato inválido. Use JPG, PNG, WebP ou GIF.' }));
      return;
    }
    setIsUploading(true);
    try {
      const res = await api.uploads.image(file);
      setFormData(prev => ({ ...prev, image_url: res.url }));
      setImagePreview(res.url);
      setErrors(prev => ({ ...prev, image: '' }));
    } catch {
      setErrors(prev => ({ ...prev, image: 'Erro ao enviar imagem' }));
    } finally {
      setIsUploading(false);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFileUpload(file);
  };

  const selectClasses = (hasError: boolean) =>
    `w-full px-3 py-2 border rounded-md text-gray-900 dark:text-gray-100 bg-white dark:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-violet-500 ${hasError ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'}`;

  const sectionTitle = 'text-base font-medium text-gray-500 dark:text-gray-400 mb-5';

  const todayStr = new Date().toISOString().split('T')[0];

  return (
    <form onSubmit={handleSubmit} className="space-y-10">
      {/* Section 1: Imagem do Evento — first */}
      <div>
        <h3 className={sectionTitle}>Imagem do Evento</h3>
        <p className="text-sm text-gray-400 dark:text-gray-500 mb-4">Adicione uma imagem para destacar seu evento (opcional)</p>
        {imagePreview && (
          <div className="mb-3 relative">
            <img src={imagePreview} alt="Preview" className="h-40 w-full object-cover rounded-lg" />
            <button
              type="button"
              onClick={() => { setImagePreview(''); setFormData(prev => ({ ...prev, image_url: '' })); }}
              className="absolute top-2 right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs hover:bg-red-600"
            >
              X
            </button>
          </div>
        )}
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors ${
            isDragging
              ? 'border-violet-500 bg-violet-50 dark:bg-violet-900/20'
              : 'border-gray-300 dark:border-gray-600 hover:border-violet-400 dark:hover:border-violet-500'
          }`}
        >
          {isUploading ? (
            <p className="text-sm text-gray-500 dark:text-gray-400">Enviando...</p>
          ) : (
            <>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Arraste uma imagem aqui ou <span className="text-violet-600 dark:text-violet-400 font-medium">clique para enviar</span>
              </p>
              <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">JPG, PNG, WebP ou GIF (max 5MB)</p>
            </>
          )}
        </div>
        <div className="mt-2">
          <Input
            label=""
            name="image_url"
            type="url"
            value={formData.image_url}
            onChange={handleChange}
            placeholder="Ou cole uma URL de imagem..."
          />
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleFileUpload(file);
          }}
        />
        {errors.image && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.image}</p>}
      </div>

      <hr className="border-gray-200 dark:border-gray-800" />

      {/* Section 2: Informações Básicas */}
      <div>
        <h3 className={sectionTitle}>Informações Básicas</h3>
        <div className="space-y-4">
          <Input label="Nome do Evento" name="name" value={formData.name} onChange={handleChange} error={errors.name} placeholder="Ex: Rock Festival 2026" required />

          <div className="w-full">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Descrição</label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              rows={6}
              className={`w-full px-3 py-2 border rounded-md text-gray-900 dark:text-gray-100 bg-white dark:bg-gray-800 placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-500 ${errors.description ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'}`}
              placeholder={"Descreva seu evento aqui...\n\nExemplo:\n🎶 Festival de Música Brasileira 2026\nVenha celebrar o melhor da música brasileira em uma noite inesquecível!\n\n📋 REGRAS E INFORMAÇÕES:\n• Evento sujeito a classificação etária de 16 anos\n• Proibida a entrada com alimentos e bebidas externas\n• Portões abrem 2 horas antes do início do evento\n• Menores de 16 anos somente acompanhados dos pais ou responsáveis legais"}
              required
            />
            {errors.description && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.description}</p>}
          </div>
        </div>
      </div>

      <hr className="border-gray-200 dark:border-gray-800" />

      {/* Section 3: Localização */}
      <div>
        <h3 className={sectionTitle}>Localização</h3>
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="w-full">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Estado</label>
              <select
                name="state"
                value={formData.state}
                onChange={handleChange}
                className={selectClasses(!!errors.state)}
                required
              >
                <option value="">Selecione o estado</option>
                {stateAbbreviations.map(s => (
                  <option key={s} value={s}>{stateNames[s]} ({s})</option>
                ))}
              </select>
              {errors.state && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.state}</p>}
            </div>

            <div className="w-full" ref={cityRef}>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Cidade</label>
              <div className="relative">
                <input
                  type="text"
                  value={citySearch}
                  onChange={handleCityInputChange}
                  onFocus={() => formData.state && setShowCityDropdown(true)}
                  placeholder={formData.state ? 'Digite ou selecione a cidade' : 'Selecione o estado primeiro'}
                  disabled={!formData.state}
                  className={`w-full px-3 py-2 border rounded-md text-gray-900 dark:text-gray-100 bg-white dark:bg-gray-800 placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-500 disabled:opacity-50 disabled:cursor-not-allowed ${errors.city ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'}`}
                />
                {showCityDropdown && filteredCities.length > 0 && (
                  <div className="absolute z-20 mt-1 w-full max-h-48 overflow-y-auto bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md shadow-lg">
                    {filteredCities.map(city => (
                      <button
                        key={city}
                        type="button"
                        onClick={() => handleCitySelect(city)}
                        className="w-full text-left px-3 py-2 text-sm text-gray-900 dark:text-gray-100 hover:bg-violet-50 dark:hover:bg-violet-900/30 transition-colors"
                      >
                        {city}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              {errors.city && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.city}</p>}
            </div>
          </div>

          <Input label="Local (Venue)" name="venue" value={formData.venue} onChange={handleChange} error={errors.venue} placeholder="Ex: Arena São Paulo" required />
        </div>
      </div>

      <hr className="border-gray-200 dark:border-gray-800" />

      {/* Section 4: Categoria e Data */}
      <div>
        <h3 className={sectionTitle}>Categoria e Data</h3>
        <div className="space-y-5">
          {/* Category pills */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Categoria do Evento</label>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
              {categories.map(cat => (
                <button
                  key={cat.value}
                  type="button"
                  onClick={() => handleCategorySelect(cat.value)}
                  className={`flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm font-medium transition-all border ${
                    formData.category === cat.value
                      ? 'bg-violet-600 text-white border-violet-600 shadow-md'
                      : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:border-violet-400 dark:hover:border-violet-500 hover:bg-violet-50 dark:hover:bg-violet-900/20'
                  }`}
                >
                  <span>{cat.emoji}</span>
                  <span className="truncate">{cat.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Date & Time */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Data e Horário</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Data</label>
                <input
                  type="date"
                  name="event_date"
                  value={formData.event_date}
                  onChange={handleChange}
                  min={todayStr}
                  className={selectClasses(!!errors.event_date)}
                  required
                />
                {errors.event_date && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.event_date}</p>}
              </div>
              <div>
                <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Horário</label>
                <input
                  type="time"
                  name="event_time"
                  value={formData.event_time}
                  onChange={handleChange}
                  className={selectClasses(!!errors.event_time)}
                  required
                />
                {errors.event_time && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.event_time}</p>}
              </div>
            </div>
            {/* Quick time chips */}
            <div className="flex flex-wrap gap-2 mt-3">
              <span className="text-xs text-gray-500 dark:text-gray-400 self-center mr-1">Horários populares:</span>
              {quickTimes.map(t => (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    setFormData(prev => ({ ...prev, event_time: t }));
                    if (errors.event_time) setErrors(prev => ({ ...prev, event_time: '' }));
                  }}
                  className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                    formData.event_time === t
                      ? 'bg-violet-600 text-white'
                      : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-violet-100 dark:hover:bg-violet-900/30'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <hr className="border-gray-200 dark:border-gray-800" />

      {/* Section 5: Ingressos */}
      <div>
        <div className="flex justify-between items-center mb-5">
          <h3 className="text-base font-medium text-gray-500 dark:text-gray-400">Ingressos</h3>
          <button
            type="button"
            onClick={addTicketType}
            className="text-sm text-violet-600 dark:text-violet-400 hover:underline font-medium"
          >
            + Adicionar Tipo
          </button>
        </div>
        {errors.ticket_types && <p className="mb-3 text-sm text-red-600 dark:text-red-400">{errors.ticket_types}</p>}
        <div className="space-y-4">
          {ticketTypes.map((tt, i) => (
            <div key={i} className="border border-gray-100 dark:border-gray-800 rounded-lg p-3 bg-gray-50 dark:bg-gray-900/50">
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Tipo {i + 1}</span>
                {ticketTypes.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeTicketType(i)}
                    className="text-sm text-red-500 hover:underline"
                  >
                    Remover
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <input
                    placeholder="Nome (ex: VIP, Pista)"
                    value={tt.name}
                    onChange={e => handleTicketTypeChange(i, 'name', e.target.value)}
                    className={`w-full px-3 py-2 border rounded-md text-gray-900 dark:text-gray-100 bg-white dark:bg-gray-800 placeholder:text-gray-400 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500 ${errors[`tt_name_${i}`] ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'}`}
                  />
                  {errors[`tt_name_${i}`] && <p className="mt-1 text-xs text-red-600">{errors[`tt_name_${i}`]}</p>}
                </div>
                <input
                  placeholder="Descrição (opcional)"
                  value={tt.description}
                  onChange={e => handleTicketTypeChange(i, 'description', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md text-gray-900 dark:text-gray-100 bg-white dark:bg-gray-800 placeholder:text-gray-400 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                />
                <div>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="Preço (R$)"
                    value={tt.price}
                    onChange={e => handleTicketTypeChange(i, 'price', e.target.value)}
                    className={`w-full px-3 py-2 border rounded-md text-gray-900 dark:text-gray-100 bg-white dark:bg-gray-800 placeholder:text-gray-400 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500 ${errors[`tt_price_${i}`] ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'}`}
                  />
                  {errors[`tt_price_${i}`] && <p className="mt-1 text-xs text-red-600">{errors[`tt_price_${i}`]}</p>}
                </div>
                <div>
                  <input
                    type="number"
                    min="1"
                    placeholder="Quantidade"
                    value={tt.total_quantity}
                    onChange={e => handleTicketTypeChange(i, 'total_quantity', e.target.value)}
                    className={`w-full px-3 py-2 border rounded-md text-gray-900 dark:text-gray-100 bg-white dark:bg-gray-800 placeholder:text-gray-400 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500 ${errors[`tt_qty_${i}`] ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'}`}
                  />
                  {errors[`tt_qty_${i}`] && <p className="mt-1 text-xs text-red-600">{errors[`tt_qty_${i}`]}</p>}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Turnstile Captcha */}
      {TURNSTILE_SITE_KEY && (
        <div>
          <hr className="border-gray-200 dark:border-gray-800 mb-10" />
          <div className="flex flex-col items-center gap-2">
            <Turnstile
              siteKey={TURNSTILE_SITE_KEY}
              onSuccess={(token) => {
                setTurnstileToken(token);
                if (errors.turnstile) setErrors(prev => ({ ...prev, turnstile: '' }));
              }}
              onError={() => setTurnstileToken('')}
              onExpire={() => setTurnstileToken('')}
            />
            {errors.turnstile && <p className="text-sm text-red-600 dark:text-red-400">{errors.turnstile}</p>}
          </div>
        </div>
      )}

      {errors.general && (
        <div className="bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 px-4 py-3 rounded">{errors.general}</div>
      )}

      <Button type="submit" className="w-full py-3 text-lg" disabled={isLoading}>
        {isLoading ? 'Salvando...' : submitLabel}
      </Button>
    </form>
  );
}
