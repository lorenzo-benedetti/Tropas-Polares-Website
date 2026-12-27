import Link from 'next/link';
import { Plus } from 'lucide-react';
import { prisma } from '@/lib/db';
import { Button, Badge } from '@/components/ui';
import { formatDate } from '@/lib/utils';
import { EventActions } from '@/components/admin/event-actions';
import { ACTIVE_STATUSES } from '@/lib/event-registration';
import { isParade2027Migrated } from '@/lib/migrations/parade-2027';
import { ParadeMigrationBanner } from '@/components/admin/parade-migration-banner';

export const dynamic = 'force-dynamic';

async function getEvents() {
  try {
    const events = await prisma.event.findMany({
      orderBy: { date: 'desc' },
      include: { _count: { select: { registrations: { where: { status: { in: ACTIVE_STATUSES } } } } } },
    });
    return events;
  } catch {
    return [];
  }
}

async function getParadeMigration() {
  try {
    if (await isParade2027Migrated()) return null;
    return { oldRegistrations: await prisma.paradeRegistration.count({ where: { edition: '2027' } }) };
  } catch {
    return null;
  }
}

export default async function AdminEventosPage() {
  const [events, paradeMigration] = await Promise.all([getEvents(), getParadeMigration()]);

  return (
    <div>
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Eventos</h1>
          <p className="mt-1 text-sm text-polar-400">
            Gerencie os eventos da associação
          </p>
        </div>
        <Link href="/admin/eventos/novo">
          <Button leftIcon={<Plus size={16} />}>Criar Evento</Button>
        </Link>
      </div>

      {paradeMigration && <ParadeMigrationBanner oldRegistrations={paradeMigration.oldRegistrations} />}

      {/* Events Table */}
      {events.length === 0 ? (
        <div className="rounded-xl border border-navy-800 bg-navy-900 p-12 text-center">
          <p className="text-polar-400">Nenhum evento criado ainda.</p>
          <Link href="/admin/eventos/novo" className="mt-4 inline-block">
            <Button variant="outline" leftIcon={<Plus size={16} />}>
              Criar primeiro evento
            </Button>
          </Link>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-navy-800">
          <table className="w-full text-left">
            <thead className="bg-navy-900/80">
              <tr>
                <th className="px-4 py-3 text-xs font-medium uppercase text-polar-400">
                  Evento
                </th>
                <th className="px-4 py-3 text-xs font-medium uppercase text-polar-400">
                  Data
                </th>
                <th className="px-4 py-3 text-xs font-medium uppercase text-polar-400">
                  Inscritos
                </th>
                <th className="px-4 py-3 text-xs font-medium uppercase text-polar-400">
                  Status
                </th>
                <th className="px-4 py-3 text-xs font-medium uppercase text-polar-400">
                  Ações
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-800">
              {events.map((event) => (
                <tr key={event.id} className="bg-navy-900/30 hover:bg-navy-900/60">
                  <td className="px-4 py-3">
                    <Link href={`/admin/eventos/${event.id}`} className="text-sm font-medium text-white hover:text-cyan-400">
                      {event.title}
                    </Link>
                    <p className="text-xs text-polar-500">
                      {event.responsibleName ? `Resp.: ${event.responsibleName} · ` : ''}
                      {event.location}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-sm text-polar-300">
                    {formatDate(event.date)}
                    <span className="ml-2 text-polar-500">{event.time}</span>
                  </td>
                  <td className="px-4 py-3 text-sm text-polar-300">
                    {event.googleFormUrl ? (
                      <span
                        className="inline-flex items-center text-xs font-medium text-cyan-400 bg-cyan-950/60 px-2.5 py-0.5 rounded border border-cyan-800/50"
                        title={event.googleFormUrl}
                      >
                        Google Docs/Forms
                      </span>
                    ) : (
                      <>
                        {event._count.registrations}
                        <span className="text-polar-500">/{event.maxParticipants ?? '∞'}</span>
                      </>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {event.published ? (
                      <Badge variant="success">Publicado</Badge>
                    ) : event.publishRequestedAt ? (
                      <Badge variant="info">Aguardando publicação</Badge>
                    ) : (
                      <Badge variant="warning">Rascunho</Badge>
                    )}
                    {event.requestedByMemberId && <p className="mt-1 text-[11px] text-polar-500">Evento de membro</p>}
                  </td>
                  <td className="px-4 py-3">
                    <EventActions eventId={event.id} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
