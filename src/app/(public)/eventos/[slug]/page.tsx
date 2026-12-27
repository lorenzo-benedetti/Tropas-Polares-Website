import { notFound } from 'next/navigation';
import { prisma } from '@/lib/db';
import { Container, Badge } from '@/components/ui';
import { Calendar, MapPin, Users, Clock, UserRound } from 'lucide-react';
import { formatDate } from '@/lib/utils';
import { EventRsvpForm } from '@/components/features/event-rsvp-form';
import { ShareButton } from '@/components/features/share-button';
import { EventGoogleSidebarCta, EventGoogleEmbedSection } from '@/components/features/event-google-registration';
import type { Metadata } from 'next';
import { googleAuthConfigured } from '@/lib/auth';
import { ACTIVE_STATUSES, registrationWindow } from '@/lib/event-registration';

export const dynamic = 'force-dynamic';

interface PageProps {
  params: { slug: string };
}

async function getEvent(slug: string) {
  try {
    const event = await prisma.event.findFirst({
      where: { slug, published: true },
      include: { _count: { select: { registrations: { where: { status: { in: ACTIVE_STATUSES } } } } } },
    });
    return event;
  } catch {
    return null;
  }
}

/** Nomes dos inscritos, só quando o admin deixou a lista pública. */
async function getPublicParticipants(eventId: string) {
  try {
    const regs = await prisma.eventRegistration.findMany({
      where: { eventId, status: { in: [...ACTIVE_STATUSES, 'WAITLIST'] } },
      orderBy: { createdAt: 'asc' },
      select: { id: true, name: true, status: true },
    });
    return {
      active: regs.filter((r) => r.status !== 'WAITLIST'),
      waitlist: regs.filter((r) => r.status === 'WAITLIST'),
    };
  } catch {
    return { active: [], waitlist: [] };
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
  const windowState = registrationWindow(event);
  const participants = event.showParticipants ? await getPublicParticipants(event.id) : null;
  const opensAtLabel = event.registrationOpensAt
    ? event.registrationOpensAt.toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'long', timeStyle: 'short' })
    : null;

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
            <div className="mb-3 flex flex-wrap gap-2">
              {isPast ? (
                <Badge variant="default" size="md">Evento encerrado</Badge>
              ) : windowState === 'upcoming' ? (
                <Badge variant="warning" size="md">Inscrições em breve</Badge>
              ) : windowState === 'closed' ? (
                <Badge variant="default" size="md">Inscrições encerradas</Badge>
              ) : windowState === 'disabled' ? null : isFull ? (
                <Badge variant="error" size="md">{event.waitlistEnabled ? 'Lotado · lista de espera' : 'Lotado'}</Badge>
              ) : (
                <Badge variant="success" size="md">Inscrições abertas</Badge>
              )}
              {event.membersOnly && <Badge variant="info" size="md">Só membros</Badge>}
              {event.googleFormUrl && !isPast && (
                <Badge variant="info" size="md">Inscrição via Google</Badge>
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
                    : `${event._count.registrations} (vagas ilimitadas)`
                }
              />
              {event.responsibleName && (
                <InfoItem
                  icon={<UserRound size={18} className="text-cyan-400" />}
                  label="Responsável"
                  value={event.responsibleName}
                />
              )}
            </div>

            {/* Description */}
            <div className="mt-8">
              <h2 className="mb-3 text-lg font-semibold text-white">Sobre o evento</h2>
              <div className="prose prose-invert prose-sm max-w-none text-polar-300 leading-relaxed whitespace-pre-wrap">
                {event.description}
              </div>
            </div>

            {/* Google Registration (Embed for forms, Card for docs) */}
            {event.googleFormUrl && !isPast && (
              <EventGoogleEmbedSection url={event.googleFormUrl} eventTitle={event.title} />
            )}

            {/* Lista pública de inscritos (opção do admin) */}
            {participants && (
              <div className="mt-8">
                <h2 className="mb-3 text-lg font-semibold text-white">
                  Inscritos <span className="text-sm font-normal text-polar-500">({participants.active.length})</span>
                </h2>
                {participants.active.length === 0 ? (
                  <p className="text-sm text-polar-500">Ainda não há inscritos.</p>
                ) : (
                  <ol className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                    {participants.active.map((p, i) => (
                      <li key={p.id} className="rounded-lg border border-navy-800 bg-navy-900/40 px-3 py-2 text-sm text-polar-200">
                        <span className="mr-2 text-xs text-polar-600">{i + 1}.</span>
                        {p.name}
                      </li>
                    ))}
                  </ol>
                )}
                {participants.waitlist.length > 0 && (
                  <>
                    <h3 className="mb-2 mt-5 text-sm font-semibold text-polar-300">Lista de espera ({participants.waitlist.length})</h3>
                    <ol className="space-y-1 text-sm text-polar-400">
                      {participants.waitlist.map((p, i) => (
                        <li key={p.id}>{i + 1}. {p.name}</li>
                      ))}
                    </ol>
                  </>
                )}
              </div>
            )}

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
                <EventGoogleSidebarCta url={event.googleFormUrl} isPast={isPast} />
              ) : (
                <EventRsvpForm
                  eventSlug={event.slug}
                  windowState={windowState}
                  opensAtLabel={opensAtLabel}
                  isFull={isFull}
                  waitlistEnabled={event.waitlistEnabled}
                  membersOnly={event.membersOnly}
                  isPaid={event.isPaid}
                  price={event.price}
                  feeNote={event.feeNote}
                  googleEnabled={googleAuthConfigured}
                />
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
