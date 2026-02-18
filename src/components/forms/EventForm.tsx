'use client';

import { useState } from 'react';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';

interface EventFormData {
  name: string;
  description: string;
  venue: string;
  city: string;
  state: string;
  category: string;
  event_date: string;
  total_tickets: string;
  price: string;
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

interface EventFormProps {
  onSubmit: (data: {
    name: string; description: string; venue: string; city: string; state: string;
    category: string; event_date: string; total_tickets: number; price: number;
    image_url?: string;
  }) => Promise<void>;
  initialData?: Partial<EventFormData>;
  submitLabel?: string;
}

export default function EventForm({ onSubmit, initialData, submitLabel = 'Criar Evento' }: EventFormProps) {
  const [formData, setFormData] = useState<EventFormData>({
    name: initialData?.name || '',
    description: initialData?.description || '',
    venue: initialData?.venue || '',
    city: initialData?.city || '',
    state: initialData?.state || '',
    category: initialData?.category || 'SHOW',
    event_date: initialData?.event_date || '',
    total_tickets: initialData?.total_tickets || '',
    price: initialData?.price || '',
    image_url: initialData?.image_url || '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    if (errors[e.target.name]) {
      setErrors({ ...errors, [e.target.name]: '' });
    }
  };

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};
    if (!formData.name.trim()) newErrors.name = 'Nome é obrigatório';
    if (!formData.description.trim()) newErrors.description = 'Descrição é obrigatória';
    if (!formData.venue.trim()) newErrors.venue = 'Local é obrigatório';
    if (!formData.city.trim()) newErrors.city = 'Cidade é obrigatória';
    if (!formData.state) newErrors.state = 'Estado é obrigatório';
    if (!formData.event_date) newErrors.event_date = 'Data é obrigatória';
    if (!formData.total_tickets || parseInt(formData.total_tickets) < 1) newErrors.total_tickets = 'Quantidade mínima: 1';
    if (!formData.price || parseFloat(formData.price) < 0) newErrors.price = 'Preço inválido';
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
        total_tickets: parseInt(formData.total_tickets),
        price: parseFloat(formData.price),
        image_url: formData.image_url || undefined,
      });
    } catch (err) {
      setErrors({ general: err instanceof Error ? err.message : 'Erro ao salvar evento' });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Input label="Nome do Evento" name="name" value={formData.name} onChange={handleChange} error={errors.name} placeholder="Ex: Rock Festival 2026" required />

      <div className="w-full">
        <label className="block text-sm font-medium text-gray-700 mb-1">Descrição</label>
        <textarea
          name="description"
          value={formData.description}
          onChange={handleChange}
          rows={4}
          className={`w-full px-3 py-2 border rounded-md text-black bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 ${errors.description ? 'border-red-500' : 'border-gray-300'}`}
          placeholder="Descreva o evento em detalhes..."
          required
        />
        {errors.description && <p className="mt-1 text-sm text-red-600">{errors.description}</p>}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Input label="Local (Venue)" name="venue" value={formData.venue} onChange={handleChange} error={errors.venue} placeholder="Ex: Arena São Paulo" required />
        <Input label="Cidade" name="city" value={formData.city} onChange={handleChange} error={errors.city} placeholder="Ex: São Paulo" required />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="w-full">
          <label className="block text-sm font-medium text-gray-700 mb-1">Estado</label>
          <select
            name="state"
            value={formData.state}
            onChange={handleChange}
            className={`w-full px-3 py-2 border rounded-md text-black bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 ${errors.state ? 'border-red-500' : 'border-gray-300'}`}
            required
          >
            <option value="">Selecione</option>
            {states.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          {errors.state && <p className="mt-1 text-sm text-red-600">{errors.state}</p>}
        </div>

        <div className="w-full">
          <label className="block text-sm font-medium text-gray-700 mb-1">Categoria</label>
          <select
            name="category"
            value={formData.category}
            onChange={handleChange}
            className="w-full px-3 py-2 border border-gray-300 rounded-md text-black bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {categories.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
          </select>
        </div>

        <Input label="Data e Hora" name="event_date" type="datetime-local" value={formData.event_date} onChange={handleChange} error={errors.event_date} required />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Input label="Quantidade de Ingressos" name="total_tickets" type="number" min="1" value={formData.total_tickets} onChange={handleChange} error={errors.total_tickets} placeholder="Ex: 500" required />
        <Input label="Preço (R$)" name="price" type="number" min="0" step="0.01" value={formData.price} onChange={handleChange} error={errors.price} placeholder="Ex: 50.00" required />
      </div>

      <Input label="URL da Imagem (opcional)" name="image_url" type="url" value={formData.image_url} onChange={handleChange} placeholder="https://..." />

      {errors.general && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">{errors.general}</div>
      )}

      <Button type="submit" className="w-full py-3 text-lg" disabled={isLoading}>
        {isLoading ? 'Salvando...' : submitLabel}
      </Button>
    </form>
  );
}
