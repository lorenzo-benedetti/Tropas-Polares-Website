import { notFound } from 'next/navigation';
import { prisma } from '@/lib/db';
import { Container, Badge } from '@/components/ui';
import { Calendar, MapPin, Users, Clock, Share2 } from 'lucide-react';
import { formatDate } from '@/lib/utils';
import { EventRsvpForm } from '@/components/features/event-rsvp-form';
import { ShareButton } from '@/components/features/share-button';
import type { Metadata } from 'next';

interface PageProps {
  params: { slug: string };
}

async function getEvent(slug: string) {
  try {
    const event = await prisma.event.findFirst({
      where: { slug, published: true },
      include: { _count: { select: { registrations: true } } },
    });
    return event;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const event = await getEvent(params.slug);
  if (!event) return { title: 'Evento não encontrado' };

  return {
    title: event.title,
    description: event.description.slice(0, 160),
    openGraph: {
      title: event.title,
      description: event.description.slice(0, 160),
      type: 'website',
      ...(event.coverImage && { images: [event.coverImage] }),
    },
  };
}

export default async function EventoDetailPage({ params }: PageProps) {
  const event = await getEvent(params.slug);

  if (!event) {
    notFound();
  }

  const isPast = new Date(event.date) < new Date();
  const spotsLeft = event.maxParticipants
    ? event.maxParticipants - event._count.registrations
    : null;
  const isFull = spotsLeft !== null && spotsLeft <= 0;

  return (
    <section className="py-8">
      <Container size="md">
        {/* Hero */}
        <div className="relative overflow-hidden rounded-2xl">
          {event.coverImage ? (
            <div
              className="h-64 w-full bg-cover bg-center sm:h-80"
              style={{ backgroundImage: `url(${event.coverImage})` }}
            />
          ) : (
            <div className="h-64 w-full bg-gradient-to-br from-cyan-500/20 via-navy-800 to-blue-600/20 sm:h-80" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-navy-950 via-transparent to-transparent" />
        </div>

        {/* Content Grid */}
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-3">
          {/* Main content */}
          <div className="lg:col-span-2">
            {/* Status badges */}
            <div className="mb-3 flex gap-2">
              {isPast ? (
                <Badge variant="default" size="md">Evento encerrado</Badge>
              ) : isFull ? (
                <Badge variant="error" size="md">Lotado</Badge>
              ) : (
                <Badge variant="success" size="md">Inscrições abertas</Badge>
              )}
              {event.featured && <Badge variant="info" size="md">Destaque</Badge>}
            </div>

            <h1 className="text-3xl font-bold text-white sm:text-4xl">
              {event.title}
            </h1>

            {/* Info cards */}
            <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <InfoItem
                icon={<Calendar size={18} className="text-cyan-400" />}
                label="Data"
                value={formatDate(event.date)}
              />
              <InfoItem
                icon={<Clock size={18} className="text-cyan-400" />}
                label="Horário"
                value={event.time}
              />
              <InfoItem
                icon={<MapPin size={18} className="text-cyan-400" />}
                label="Local"
                value={event.location}
              />
              <InfoItem
                icon={<Users size={18} className="text-cyan-400" />}
                label="Inscritos"
                value={
                  event.maxParticipants
                    ? `${event._count.registrations}/${event.maxParticipants}`
                    : `${event._count.registrations} confirmados`
                }
              />
            </div>

            {/* Description */}
            <div className="mt-8">
              <h2 className="mb-3 text-lg font-semibold text-white">Sobre o evento</h2>
              <div className="prose prose-invert prose-sm max-w-none text-polar-300 leading-relaxed whitespace-pre-wrap">
                {event.description}
              </div>
            </div>

            {/* Share */}
            <div className="mt-8">
              <ShareButton title={event.title} />
            </div>
          </div>

          {/* Sidebar - RSVP */}
          <div className="lg:col-span-1">
            <div className="sticky top-24 rounded-xl border border-navy-800 bg-navy-900 p-6">
              {isPast ? (
                <div className="text-center">
                  <p className="text-lg font-medium text-polar-300">
                    Este evento já aconteceu
                  </p>
                  <p className="mt-2 text-sm text-polar-500">
                    Fique ligado nos próximos eventos!
                  </p>
                </div>
              ) : event.googleFormUrl ? (
                <div>
                  <h3 className="mb-4 text-lg font-semibold text-white">Inscrição</h3>
                  <a
                    href={event.googleFormUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block w-full rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 px-5 py-3 text-center text-sm font-medium text-white transition-all hover:from-cyan-400 hover:to-blue-500 hover:shadow-polar"
                  >
                    Inscrever-se (Google Forms)
                  </a>
                  <p className="mt-3 text-center text-xs text-polar-500">
                    Você será redirecionado para o formulário de inscrição
                  </p>
                </div>
              ) : (
                <EventRsvpForm eventId={event.id} isFull={isFull} isPaid={event.isPaid} price={event.price} />
              )}
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}

function InfoItem({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-3 rounded-lg border border-navy-800 bg-navy-900/50 px-4 py-3">
      {icon}
      <div>
        <p className="text-xs text-polar-500">{label}</p>
        <p className="text-sm font-medium text-white">{value}</p>
      </div>
    </div>
  );
}
