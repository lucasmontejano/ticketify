'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api-client';
import type { Event } from '@/lib/api-client';
import HeroCarousel from '@/components/home/HeroCarousel';
import CategoryRow from '@/components/home/CategoryRow';

interface CategoryData {
  key: string;
  title: string;
  events: Event[];
}

const CATEGORIES = [
  { key: 'SHOW', title: 'Shows e Música' },
  { key: 'FESTAS', title: 'Festas e Baladas' },
  { key: 'TEATRO', title: 'Teatro' },
  { key: 'ESPORTES', title: 'Esportes' },
  { key: 'FESTIVAL', title: 'Festivais' },
  { key: 'STAND_UP', title: 'Stand-Up Comedy' },
];

function HeroSkeleton() {
  return (
    <div className="h-[420px] md:h-[480px] bg-gray-200 dark:bg-gray-800 animate-pulse" />
  );
}

function RowSkeleton() {
  return (
    <section className="py-8">
      <div className="container mx-auto px-4">
        <div className="h-7 w-48 bg-gray-200 dark:bg-gray-800 rounded animate-pulse mb-5" />
        <div className="flex gap-5 overflow-hidden">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="shrink-0 w-[280px] md:w-[300px]">
              <div className="bg-gray-200 dark:bg-gray-800 rounded-lg h-[320px] animate-pulse" />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function HomePage() {
  const [featured, setFeatured] = useState<Event[]>([]);
  const [categories, setCategories] = useState<CategoryData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const results = await Promise.allSettled([
          api.events.list(),
          ...CATEGORIES.map((c) => api.events.list({ category: c.key })),
        ]);

        // Featured: first result (all events), take first 6
        if (results[0].status === 'fulfilled') {
          setFeatured(results[0].value.events?.slice(0, 6) ?? []);
        }

        // Category rows
        const cats: CategoryData[] = [];
        CATEGORIES.forEach((c, i) => {
          const r = results[i + 1];
          if (r.status === 'fulfilled' && r.value.events?.length > 0) {
            cats.push({ key: c.key, title: c.title, events: r.value.events });
          }
        });
        setCategories(cats);
      } catch {
        // Partial failures handled by allSettled
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) {
    return (
      <div>
        <HeroSkeleton />
        <RowSkeleton />
        <RowSkeleton />
      </div>
    );
  }

  // Empty state — no events at all
  if (featured.length === 0 && categories.length === 0) {
    return (
      <div>
        <section className="bg-gradient-to-br from-violet-600 to-indigo-800 text-white py-24">
          <div className="container mx-auto px-4 text-center">
            <h1 className="text-4xl md:text-5xl font-bold mb-4">
              Descubra Eventos Incríveis
            </h1>
            <p className="text-xl text-violet-100 mb-8 max-w-xl mx-auto">
              Nenhum evento disponível no momento. Volte em breve para conferir as novidades!
            </p>
            <Link
              href="/events"
              className="inline-flex items-center gap-2 bg-white text-violet-700 font-semibold px-8 py-3 rounded-full hover:bg-gray-50 transition-all duration-200 shadow-lg"
            >
              Explorar Eventos
            </Link>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div>
      {/* Hero Carousel */}
      <HeroCarousel events={featured} />

      {/* Category Rows */}
      <div className="bg-white dark:bg-gray-950">
        {categories.map((cat) => (
          <CategoryRow
            key={cat.key}
            title={cat.title}
            category={cat.key}
            events={cat.events}
          />
        ))}
      </div>

      {/* CTA */}
      <section className="py-16 bg-gradient-to-r from-violet-600 to-indigo-700 dark:from-violet-900 dark:to-indigo-950">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-3">
            Explore todos os eventos
          </h2>
          <p className="text-violet-100 mb-8 max-w-lg mx-auto">
            Encontre shows, festas, teatro e muito mais perto de você.
          </p>
          <Link
            href="/events"
            className="inline-flex items-center gap-2 bg-white text-violet-700 font-semibold px-8 py-3 rounded-full hover:bg-gray-50 transition-all duration-200 shadow-lg"
          >
            Ver Todos os Eventos
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
          </Link>
        </div>
      </section>
    </div>
  );
}
