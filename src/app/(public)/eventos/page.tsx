import { prisma } from '@/lib/db';
import { Container, SectionTitle, Badge } from '@/components/ui';
import { EventCard } from '@/components/features/event-card';

export const metadata = {
  title: 'Eventos',
  description: 'Confira os próximos eventos da Tropas Polares em Curitiba.',
};

async function getEvents() {
  try {
    const now = new Date();
    const [upcoming, past] = await Promise.all([
      prisma.event.findMany({
        where: { published: true, date: { gte: now } },
        orderBy: { date: 'asc' },
        include: { _count: { select: { registrations: { where: { status: { in: ['PENDING', 'CONFIRMED'] } } } } } },
      }),
      prisma.event.findMany({
        where: { published: true, date: { lt: now } },
        orderBy: { date: 'desc' },
        take: 6,
        include: { _count: { select: { registrations: { where: { status: { in: ['PENDING', 'CONFIRMED'] } } } } } },
      }),
    ]);
    return { upcoming, past };
  } catch {
    return { upcoming: [], past: [] };
  }
}

export default async function EventosPage() {
  const { upcoming, past } = await getEvents();

  return (
    <section className="py-16">
      <Container>
        <SectionTitle
          title="Eventos"
          subtitle="Confira os próximos encontros e atividades"
        />

        {/* Upcoming Events */}
        {upcoming.length > 0 ? (
          <>
            <div className="mb-4 flex items-center gap-2">
              <Badge variant="success" size="md">Próximos</Badge>
              <span className="text-sm text-polar-400">{upcoming.length} evento(s)</span>
            </div>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {upcoming.map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>
          </>
        ) : (
          <div className="rounded-xl border border-navy-800 bg-navy-900/50 p-12 text-center">
            <p className="text-lg text-polar-300">Nenhum evento agendado no momento</p>
            <p className="mt-2 text-sm text-polar-500">
              Fique ligado nas nossas redes sociais para novidades!
            </p>
          </div>
        )}

        {/* Past Events */}
        {past.length > 0 && (
          <div className="mt-16">
            <div className="mb-4 flex items-center gap-2">
              <Badge variant="default" size="md">Eventos Passados</Badge>
            </div>
            <div className="grid grid-cols-1 gap-6 opacity-80 sm:grid-cols-2 lg:grid-cols-3">
              {past.map((event) => (
                <EventCard key={event.id} event={event} isPast />
              ))}
            </div>
          </div>
        )}
      </Container>
    </section>
  );
}
