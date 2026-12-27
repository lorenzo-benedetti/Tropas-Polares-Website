import Link from 'next/link';
import { Plus, Repeat } from 'lucide-react';
import { prisma } from '@/lib/db';
import { Button, Badge } from '@/components/ui';
import { formatDate } from '@/lib/utils';
import { EventActions } from '@/components/admin/event-actions';
import { ACTIVE_STATUSES } from '@/lib/event-registration';
import { isParade2027Migrated } from '@/lib/migrations/parade-2027';
import { ParadeMigrationBanner } from '@/components/admin/parade-migration-banner';
import { groupSeries, type SeriesGroup } from '@/lib/event-series';

export const dynamic = 'force-dynamic';

async function getEvents() {
  try {
    return await prisma.event.findMany({
      orderBy: { date: 'asc' },
      include: { _count: { select: { registrations: { where: { status: { in: ACTIVE_STATUSES } } } } } },
    });
  } catch {
    return [];
  }
}

type EventRow = Awaited<ReturnType<typeof getEvents>>[number];

async function getParadeMigration() {
  try {
    if (await isParade2027Migrated()) return null;
    return { oldRegistrations: await prisma.paradeRegistration.count({ where: { edition: '2027' } }) };
  } catch {
    return null;
  }
}

/** Início do dia de hoje (datas de evento ficam gravadas em 00:00 UTC do dia). */
function startOfTodayUtc(): Date {
  const brt = new Date(Date.now() - 3 * 3600_000);
  return new Date(Date.UTC(brt.getUTCFullYear(), brt.getUTCMonth(), brt.getUTCDate()));
}

function StatusBadge({ event }: { event: EventRow }) {
  if (event.published) return <Badge variant="success">Publicado</Badge>;
  if (event.publishRequestedAt) return <Badge variant="info">Aguardando publicação</Badge>;
  return <Badge variant="warning">Rascunho</Badge>;
}

function Registrations({ event }: { event: EventRow }) {
  if (event.googleFormUrl) {
    return (
      <span className="inline-flex items-center rounded border border-cyan-800/50 bg-cyan-950/60 px-2.5 py-0.5 text-xs font-medium text-cyan-400" title={event.googleFormUrl}>
        Google Docs/Forms
      </span>
    );
  }
  return (
    <>
      {event._count.registrations}
      <span className="text-polar-500">/{event.maxParticipants ?? '∞'}</span>
    </>
  );
}

function SeriesRow({ group, past }: { group: SeriesGroup<EventRow>; past?: boolean }) {
  const event = group.first;
  const others = group.items.slice(1);
  const isSeries = group.items.length > 1 || Boolean(group.label);
  const drafts = group.items.filter((e) => !e.published).length;

  return (
    <tr className="bg-navy-900/30 align-top hover:bg-navy-900/60">
      <td className="px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <Link href={`/admin/eventos/${event.id}`} className="text-sm font-medium text-white hover:text-cyan-400">
            {event.title}
          </Link>
          {isSeries && (
            <span className="inline-flex items-center gap-1 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 text-[11px] text-cyan-300">
              <Repeat size={11} /> {group.label ?? 'Recorrente'}
            </span>
          )}
        </div>
        <p className="text-xs text-polar-500">
          {event.responsibleName ? `Resp.: ${event.responsibleName} · ` : ''}
          {event.location}
        </p>
        {others.length > 0 && (
          <details className="mt-2 text-xs">
            <summary className="cursor-pointer select-none text-cyan-400 hover:text-cyan-300">
              {past ? `Ver as outras ${others.length} data(s) realizadas` : `Ver as outras ${others.length} data(s)`}
            </summary>
            <ul className="mt-2 divide-y divide-navy-800 rounded-lg border border-navy-800 bg-navy-950/40">
              {others.map((o) => (
                <li key={o.id} className="flex flex-wrap items-center gap-3 px-3 py-2">
                  <Link href={`/admin/eventos/${o.id}`} className="min-w-[150px] text-polar-200 hover:text-cyan-400">
                    {formatDate(o.date)} <span className="text-polar-500">{o.time}</span>
                  </Link>
                  <span className="text-polar-400"><Registrations event={o} /></span>
                  <StatusBadge event={o} />
                  <span className="ml-auto"><EventActions eventId={o.id} /></span>
                </li>
              ))}
            </ul>
          </details>
        )}
      </td>
      <td className="px-4 py-3 text-sm text-polar-300">
        {isSeries && !past && <span className="block text-[11px] uppercase tracking-wide text-polar-500">Próxima</span>}
        {isSeries && past && <span className="block text-[11px] uppercase tracking-wide text-polar-500">Última</span>}
        {formatDate(event.date)}
        <span className="ml-2 text-polar-500">{event.time}</span>
        {others.length > 0 && <span className="block text-xs text-polar-500">+{others.length} data(s)</span>}
      </td>
      <td className="px-4 py-3 text-sm text-polar-300">
        <Registrations event={event} />
      </td>
      <td className="px-4 py-3">
        <StatusBadge event={event} />
        {isSeries && drafts > 0 && event.published && <p className="mt-1 text-[11px] text-amber-400">{drafts} data(s) em rascunho</p>}
        {event.requestedByMemberId && <p className="mt-1 text-[11px] text-polar-500">Evento de membro</p>}
      </td>
      <td className="px-4 py-3">
        <EventActions eventId={event.id} />
      </td>
    </tr>
  );
}

function EventsTable({ groups, past }: { groups: SeriesGroup<EventRow>[]; past?: boolean }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-navy-800">
      <table className="w-full text-left">
        <thead className="bg-navy-900/80">
          <tr>
            {['Evento', 'Data', 'Inscritos', 'Status', 'Ações'].map((h) => (
              <th key={h} className="px-4 py-3 text-xs font-medium uppercase text-polar-400">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-navy-800">
          {groups.map((g) => <SeriesRow key={g.key} group={g} past={past} />)}
        </tbody>
      </table>
    </div>
  );
}

export default async function AdminEventosPage() {
  const [events, paradeMigration] = await Promise.all([getEvents(), getParadeMigration()]);

  const today = startOfTodayUtc().getTime();
  // Próximos em ordem crescente (a próxima data primeiro); passados do mais recente para o mais antigo
  const upcoming = groupSeries(events.filter((e) => e.date.getTime() >= today));
  const past = groupSeries(events.filter((e) => e.date.getTime() < today).reverse());

  return (
    <div>
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Eventos</h1>
          <p className="mt-1 text-sm text-polar-400">
            Eventos recorrentes aparecem numa linha só, com a próxima data. Abra &quot;Ver as outras datas&quot; para editar uma data específica.
          </p>
        </div>
        <Link href="/admin/eventos/novo">
          <Button leftIcon={<Plus size={16} />}>Criar Evento</Button>
        </Link>
      </div>

      {paradeMigration && <ParadeMigrationBanner oldRegistrations={paradeMigration.oldRegistrations} />}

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
        <div className="space-y-8">
          <section>
            <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-polar-400">Próximos ({upcoming.length})</h2>
            {upcoming.length === 0 ? (
              <p className="rounded-xl border border-navy-800 bg-navy-900/30 p-6 text-center text-sm text-polar-400">Nenhum evento futuro.</p>
            ) : (
              <EventsTable groups={upcoming} />
            )}
          </section>

          {past.length > 0 && (
            <details className="group">
              <summary className="mb-2 cursor-pointer select-none text-sm font-semibold uppercase tracking-wide text-polar-400 hover:text-white">
                Passados ({past.length})
              </summary>
              <EventsTable groups={past} past />
            </details>
          )}
        </div>
      )}
    </div>
  );
}
