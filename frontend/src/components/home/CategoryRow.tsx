'use client';

import Link from 'next/link';
import EventCard from '@/components/events/EventCard';
import type { Event } from '@/lib/api-client';

interface CategoryRowProps {
  title: string;
  category: string;
  events: Event[];
}

export default function CategoryRow({ title, category, events }: CategoryRowProps) {
  if (events.length === 0) return null;

  return (
    <section className="py-8">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            {title}
          </h2>
          <Link
            href={`/events?category=${category}`}
            className="text-sm font-medium text-violet-600 dark:text-violet-400 hover:text-violet-700 dark:hover:text-violet-300 transition-colors"
          >
            Ver todos &rarr;
          </Link>
        </div>

        <div className="flex gap-5 overflow-x-auto scrollbar-hide snap-x snap-mandatory pb-2">
          {events.map((event, i) => (
            <div key={event.id} className="snap-start shrink-0 w-[280px] md:w-[300px]">
              <EventCard event={event} index={i} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
