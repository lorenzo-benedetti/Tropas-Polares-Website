import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { prisma } from '@/lib/db';
import { Badge, Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui';
import { EventForm } from '@/components/admin/event-form';
import { toLocalInput } from '@/lib/datetime-brt';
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

  const formData = {
    id: event.id,
    title: event.title,
    description: event.description,
    date: event.date.toISOString().split('T')[0],
    time: event.time,
    location: event.location,
    coverImage: event.coverImage || '',
    maxParticipants: event.maxParticipants?.toString() || '',
    googleFormUrl: event.googleFormUrl || '',
    isPaid: event.isPaid,
    price: event.price ? String(event.price) : '',
    published: event.published,
    featured: event.featured,
    recurrence: event.recurrence || '',
    recurrenceDay: event.recurrenceDay || '',
    responsibleName: event.responsibleName,
    membersOnly: event.membersOnly,
    feeNote: event.feeNote || '',
    registrationEnabled: event.registrationEnabled,
    registrationOpensAt: toLocalInput(event.registrationOpensAt),
    registrationClosesAt: toLocalInput(event.registrationClosesAt),
    waitlistEnabled: event.waitlistEnabled,
    showParticipants: event.showParticipants,
    highlightOnHome: event.highlightOnHome,
    regulationText: event.regulationText || '',
    regulationPdfUrl: event.regulationPdfUrl || '',
  };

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
            </div>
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
