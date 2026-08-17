import { SITE_CONFIG } from '@/lib/constants';

/**
 * JSON-LD structured data for Organization
 */
export function OrganizationSchema() {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'Tropas Polares',
    alternateName: 'Tropas Polares - Associação de Tabletop Games & Miniaturismo',
    url: 'https://tropaspolares.com.br',
    description: SITE_CONFIG.description,
    address: {
      '@type': 'PostalAddress',
      streetAddress: SITE_CONFIG.address.street,
      addressLocality: SITE_CONFIG.address.city,
      addressRegion: SITE_CONFIG.address.state,
      postalCode: SITE_CONFIG.address.zip,
      addressCountry: 'BR',
    },
    sameAs: [
      SITE_CONFIG.social.instagram,
      SITE_CONFIG.social.facebook,
    ],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}

/**
 * JSON-LD structured data for an Event
 */
export function EventSchema({
  event,
}: {
  event: {
    title: string;
    description: string;
    date: Date;
    time: string;
    location: string;
    slug: string;
  };
}) {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: event.title,
    description: event.description,
    startDate: new Date(event.date).toISOString(),
    location: {
      '@type': 'Place',
      name: 'Tropas Polares',
      address: event.location,
    },
    organizer: {
      '@type': 'Organization',
      name: 'Tropas Polares',
      url: 'https://tropaspolares.com.br',
    },
    url: `https://tropaspolares.com.br/eventos/${event.slug}`,
    eventStatus: 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}
