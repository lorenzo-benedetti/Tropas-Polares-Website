import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { prisma } from '@/lib/db';
import { Badge, Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui';
import { EventForm } from '@/components/admin/event-form';
import { eventToFormData } from '@/lib/event-form-data';
import { EventRegistrations } from '@/components/admin/event-registrations';
import { AuditLogList } from '@/components/admin/audit-log-list';
import { EventFormBuilder } from '@/components/admin/event-form-builder';
import { formatDate } from '@/lib/utils';
import { registrationWindow } from '@/lib/event-registration';

export const dynamic = 'force-dynamic';

const WINDOW_LABELS = {
  disabled: { label: 'Sem inscrições pelo site', variant: 'default' as const },
  upcoming: { label: 'Inscrições ainda não abriram', variant: 'warning' as const },
  open: { label: 'Inscrições abertas', variant: 'success' as const },
  closed: { label: 'Inscrições encerradas', variant: 'default' as const },
};

export default async function AdminEventoPage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: { aba?: string };
}) {
  const event = await prisma.event.findUnique({ where: { id: params.id } }).catch(() => null);
  if (!event) notFound();

  const tab = ['inscritos', 'informacoes', 'formulario', 'auditoria'].includes(searchParams.aba ?? '')
    ? (searchParams.aba as string)
    : 'inscritos';
  const window = WINDOW_LABELS[registrationWindow(event)];

  const formData = eventToFormData(event);
  const owner = event.requestedByMemberId
    ? await prisma.member.findUnique({ where: { id: event.requestedByMemberId }, select: { name: true } }).catch(() => null)
    : null;

  return (
    <div>
      <div className="mb-6">
        <Link href="/admin/eventos" className="mb-2 inline-flex items-center gap-2 text-sm text-polar-400 hover:text-cyan-400">
          <ArrowLeft size={14} /> Eventos
        </Link>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-white">{event.title}</h1>
            <p className="mt-1 text-sm text-polar-400">
              {formatDate(event.date)} · {event.time} · Responsável:{' '}
              <span className={event.responsibleName ? 'text-polar-200' : 'text-amber-400'}>
                {event.responsibleName || 'não informado'}
              </span>
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              <Badge variant={event.published ? 'success' : 'warning'}>{event.published ? 'Publicado' : 'Rascunho'}</Badge>
              <Badge variant={window.variant}>{window.label}</Badge>
              {event.membersOnly && <Badge variant="info">Só membros</Badge>}
              {event.isPaid && <Badge variant="warning">Com taxa</Badge>}
              <Badge variant="default">{event.showParticipants ? 'Lista pública' : 'Lista privada'}</Badge>
              {event.highlightOnHome && <Badge variant="info">Banner na Home</Badge>}
              {owner && <Badge variant="default">Evento de membro: {owner.name}</Badge>}
            </div>
            {!event.published && event.publishRequestedAt && (
              <div className="mt-3 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-sm text-amber-300">
                {owner?.name ?? 'O membro'} pediu a publicação em{' '}
                {event.publishRequestedAt.toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short' })}.
                Revise e marque &quot;Publicar evento&quot; na aba Informações. O membro recebe um e-mail.
              </div>
            )}
          </div>
          {event.published && (
            <a
              href={`/eventos/${event.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sm text-cyan-400 hover:text-cyan-300"
            >
              Ver no site <ExternalLink size={14} />
            </a>
          )}
        </div>
      </div>

      <Tabs defaultValue={tab} className="w-full">
        <TabsList className="mb-6">
          <TabsTrigger value="inscritos">Inscritos</TabsTrigger>
          <TabsTrigger value="informacoes">Informações</TabsTrigger>
          <TabsTrigger value="formulario">Formulário</TabsTrigger>
          <TabsTrigger value="auditoria">Auditoria</TabsTrigger>
        </TabsList>

        <TabsContent value="inscritos">
          <EventRegistrations eventId={event.id} />
        </TabsContent>

        <TabsContent value="informacoes">
          <div className="rounded-xl border border-navy-800 bg-navy-900/50 p-6">
            <EventForm initialData={formData} isEditing />
          </div>
        </TabsContent>

        <TabsContent value="formulario">
          <EventFormBuilder eventId={event.id} />
        </TabsContent>

        <TabsContent value="auditoria">
          <AuditLogList eventId={event.id} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
