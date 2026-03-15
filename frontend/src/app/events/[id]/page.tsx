import type { Metadata } from 'next';
import EventDetailClient from './EventDetailClient';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

interface EventData {
  id: string;
  name: string;
  description: string;
  venue: string;
  city: string;
  state: string;
  category: string;
  event_date: string;
  total_tickets: number;
  available_tickets: number;
  price: number;
  image_url?: string;
  is_active: boolean;
  organizer_id: string;
}

async function fetchEvent(id: string): Promise<EventData | null> {
  try {
    const res = await fetch(`${API_URL}/v1/events/${id}`, {
      next: { revalidate: 60 },
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.event || data;
  } catch {
    return null;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const event = await fetchEvent(id);

  if (!event) {
    return {
      title: 'Evento não encontrado - Ticketify',
      description: 'O evento que você procura não existe ou foi removido.',
    };
  }

  const formattedDate = new Date(event.event_date).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  const title = `${event.name} - Ticketify`;
  const description = `${event.name} em ${event.venue}, ${event.city}/${event.state} - ${formattedDate}. ${event.description.substring(0, 150)}`;

  return {
    title,
    description,
    openGraph: {
      title: event.name,
      description,
      type: 'website',
      url: `${SITE_URL}/events/${event.id}`,
      images: event.image_url
        ? [{ url: event.image_url, width: 1200, height: 630, alt: event.name }]
        : [],
      locale: 'pt_BR',
      siteName: 'Ticketify',
    },
    twitter: {
      card: 'summary_large_image',
      title: event.name,
      description,
      images: event.image_url ? [event.image_url] : [],
    },
  };
}

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const event = await fetchEvent(id);

  const jsonLd = event
    ? {
        '@context': 'https://schema.org',
        '@type': 'Event',
        name: event.name,
        description: event.description,
        startDate: event.event_date,
        eventStatus: 'https://schema.org/EventScheduled',
        eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
        location: {
          '@type': 'Place',
          name: event.venue,
          address: {
            '@type': 'PostalAddress',
            addressLocality: event.city,
            addressRegion: event.state,
            addressCountry: 'BR',
          },
        },
        image: event.image_url || undefined,
        offers: {
          '@type': 'Offer',
          price: event.price,
          priceCurrency: 'BRL',
          availability:
            event.available_tickets > 0
              ? 'https://schema.org/InStock'
              : 'https://schema.org/SoldOut',
          url: `${SITE_URL}/events/${event.id}`,
          validFrom: event.event_date,
        },
        organizer: {
          '@type': 'Organization',
          name: 'Ticketify',
          url: SITE_URL,
        },
      }
    : null;

  return (
    <>
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      )}
      <EventDetailClient />
    </>
  );
}
