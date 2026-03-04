'use client';

import { useState } from 'react';

const categories = [
  { value: '', label: 'Todos' },
  { value: 'SHOW', label: 'Shows' },
  { value: 'TEATRO', label: 'Teatro' },
  { value: 'ESPORTES', label: 'Esportes' },
  { value: 'FESTAS', label: 'Festas' },
  { value: 'STAND_UP', label: 'Stand-Up' },
  { value: 'FESTIVAL', label: 'Festivais' },
  { value: 'CONFERENCIA', label: 'Conferências' },
  { value: 'WORKSHOP', label: 'Workshops' },
  { value: 'PALESTRA', label: 'Palestras' },
  { value: 'CURSO', label: 'Cursos' },
  { value: 'INFANTIL', label: 'Infantil' },
  { value: 'GASTRONOMIA', label: 'Gastronomia' },
  { value: 'EXPOSICAO', label: 'Exposições' },
  { value: 'RELIGIOSO', label: 'Religioso' },
  { value: 'CARNAVAL', label: 'Carnaval' },
  { value: 'BALADA', label: 'Balada' },
];

interface EventFiltersProps {
  onFilterChange: (filters: { category: string; city: string; search: string }) => void;
  currentCategory: string;
}

export default function EventFilters({ onFilterChange, currentCategory }: EventFiltersProps) {
  const [search, setSearch] = useState('');
  const [city, setCity] = useState('');

  const handleCategoryClick = (category: string) => {
    onFilterChange({ category, city, search });
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onFilterChange({ category: currentCategory, city, search });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {categories.map((cat) => (
          <button
            key={cat.value}
            onClick={() => handleCategoryClick(cat.value)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              currentCategory === cat.value
                ? 'bg-violet-600 text-white'
                : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      <form onSubmit={handleSearchSubmit} className="flex gap-3">
        <input
          type="text"
          placeholder="Buscar eventos..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm text-gray-900 dark:text-gray-100 bg-white dark:bg-gray-800 placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-500"
        />
        <input
          type="text"
          placeholder="Cidade"
          value={city}
          onChange={(e) => setCity(e.target.value)}
          className="w-40 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm text-gray-900 dark:text-gray-100 bg-white dark:bg-gray-800 placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-500"
        />
        <button
          type="submit"
          className="px-6 py-2 bg-violet-600 text-white rounded-lg text-sm font-medium hover:bg-violet-700"
        >
          Buscar
        </button>
      </form>
    </div>
  );
}
