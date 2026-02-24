'use client';

import { useState, useRef, useEffect } from 'react';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import { api } from '@/lib/api-client';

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
  image_url: string;
}

const categories = [
  { value: 'SHOW', label: 'Show' },
  { value: 'TEATRO', label: 'Teatro' },
  { value: 'ESPORTES', label: 'Esportes' },
  { value: 'FESTAS', label: 'Festas' },
  { value: 'CONFERENCIA', label: 'Conferência' },
  { value: 'WORKSHOP', label: 'Workshop' },
  { value: 'OUTRO', label: 'Outro' },
];

const states = [
  'AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA',
  'PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO',
];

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
    ticket_types: { name: string; description: string; price: number; total_quantity: number; sort_order: number }[];
  }) => Promise<void>;
  onFormChange?: (state: EventFormState) => void;
  initialData?: Partial<EventFormData>;
  initialTicketTypes?: TicketTypeRow[];
  submitLabel?: string;
}

export default function EventForm({ onSubmit, onFormChange, initialData, initialTicketTypes, submitLabel = 'Criar Evento' }: EventFormProps) {
  const [formData, setFormData] = useState<EventFormData>({
    name: initialData?.name || '',
    description: initialData?.description || '',
    venue: initialData?.venue || '',
    city: initialData?.city || '',
    state: initialData?.state || '',
    category: initialData?.category || 'SHOW',
    event_date: initialData?.event_date || '',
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
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    onFormChange?.({ ...formData, ticket_types: ticketTypes });
  }, [formData, ticketTypes, onFormChange]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    if (errors[e.target.name]) {
      setErrors({ ...errors, [e.target.name]: '' });
    }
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

    // Validate ticket types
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
        event_date: new Date(formData.event_date).toISOString(),
        image_url: formData.image_url || undefined,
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
      setErrors({ ...errors, image: 'Arquivo excede 5MB' });
      return;
    }
    if (!file.type.match(/^image\/(jpeg|png|webp|gif)$/)) {
      setErrors({ ...errors, image: 'Formato inválido. Use JPG, PNG, WebP ou GIF.' });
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

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Input label="Nome do Evento" name="name" value={formData.name} onChange={handleChange} error={errors.name} placeholder="Ex: Rock Festival 2026" required />

      <div className="w-full">
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Descrição</label>
        <textarea
          name="description"
          value={formData.description}
          onChange={handleChange}
          rows={6}
          className={`w-full px-3 py-2 border rounded-md text-gray-900 dark:text-gray-100 bg-white dark:bg-gray-800 placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-500 ${errors.description ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'}`}
          placeholder={"Descreva seu evento aqui...\n\nExemplo:\n\uD83C\uDFB6 Festival de Música Brasileira 2026\nVenha celebrar o melhor da música brasileira em uma noite inesquecível!\n\n\uD83D\uDCCB REGRAS E INFORMAÇÕES:\n• Evento sujeito a classificação etária de 16 anos\n• Proibida a entrada com alimentos e bebidas externas\n• Portões abrem 2 horas antes do início do evento\n• Menores de 16 anos somente acompanhados dos pais ou responsáveis legais"}
          required
        />
        {errors.description && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.description}</p>}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Input label="Local (Venue)" name="venue" value={formData.venue} onChange={handleChange} error={errors.venue} placeholder="Ex: Arena São Paulo" required />
        <Input label="Cidade" name="city" value={formData.city} onChange={handleChange} error={errors.city} placeholder="Ex: São Paulo" required />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="w-full">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Estado</label>
          <select
            name="state"
            value={formData.state}
            onChange={handleChange}
            className={selectClasses(!!errors.state)}
            required
          >
            <option value="">Selecione</option>
            {states.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          {errors.state && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.state}</p>}
        </div>

        <div className="w-full">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Categoria</label>
          <select
            name="category"
            value={formData.category}
            onChange={handleChange}
            className={selectClasses(false)}
          >
            {categories.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
          </select>
        </div>

        <Input label="Data e Hora" name="event_date" type="datetime-local" value={formData.event_date} onChange={handleChange} error={errors.event_date} required />
      </div>

      {/* Ticket Types Section */}
      <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Tipos de Ingresso</h3>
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

      {/* Image Upload */}
      <div className="w-full">
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Imagem do Evento (opcional)</label>
        {imagePreview && (
          <div className="mb-2 relative">
            <img src={imagePreview} alt="Preview" className="h-40 w-full object-cover rounded-lg" />
            <button
              type="button"
              onClick={() => { setImagePreview(''); setFormData({ ...formData, image_url: '' }); }}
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

      {errors.general && (
        <div className="bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 px-4 py-3 rounded">{errors.general}</div>
      )}

      <Button type="submit" className="w-full py-3 text-lg" disabled={isLoading}>
        {isLoading ? 'Salvando...' : submitLabel}
      </Button>
    </form>
  );
}
