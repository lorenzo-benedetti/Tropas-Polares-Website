import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import type { Metadata } from 'next';
import { prisma } from '@/lib/db';
import { Container, Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui';
import { EventForm } from '@/components/admin/event-form';
import { EventRegistrations } from '@/components/admin/event-registrations';
import { EventFormBuilder } from '@/components/admin/event-form-builder';
import { AuditLogList } from '@/components/admin/audit-log-list';
import { MemberEventPublish, type PublishStage } from '@/components/features/member-event-publish';
import { getGoogleIdentity } from '@/lib/identity';
import { eventToFormData } from '@/lib/event-form-data';
import { formatDate } from '@/lib/utils';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Meu evento', robots: { index: false } };

/**
 * Área do membro: gerenciar o próprio evento (aprovado pela administração).
 * Mesmas ferramentas do painel: inscritos, informações, formulário e auditoria.
 */
export default async function MemberEventPage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: { aba?: string };
}) {
  const identity = await getGoogleIdentity().catch(() => null);
  if (!identity?.member) redirect('/membros/login');

  const event = await prisma.event.findUnique({ where: { id: params.id } }).catch(() => null);
  // Só o membro dono vê esta página (admin usa o painel)
  if (!event || event.requestedByMemberId !== identity.member.id) notFound();

  const tab = ['inscritos', 'informacoes', 'formulario', 'auditoria'].includes(searchParams.aba ?? '')
    ? (searchParams.aba as string)
    : 'informacoes';
  const stage: PublishStage = event.published ? 'PUBLISHED' : event.publishRequestedAt ? 'AWAITING_PUBLICATION' : 'DRAFT';

  return (
    <section className="py-10">
      <Container>
        <Link href="/membros" className="mb-3 inline-flex items-center gap-2 text-sm text-polar-400 hover:text-cyan-400">
          <ArrowLeft size={14} /> Área do membro
        </Link>
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-white">{event.title}</h1>
            <p className="mt-1 text-sm text-polar-400">
              {formatDate(event.date)} · {event.time} · {event.location}
            </p>
          </div>
          {event.published && (
            <a href={`/eventos/${event.slug}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sm text-cyan-400 hover:text-cyan-300">
              Ver no site <ExternalLink size={14} />
            </a>
          )}
        </div>

        <div className="mb-6">
          <MemberEventPublish eventId={event.id} stage={stage} />
        </div>

        <Tabs defaultValue={tab} className="w-full">
          <TabsList className="mb-6">
            <TabsTrigger value="informacoes">Informações</TabsTrigger>
            <TabsTrigger value="formulario">Formulário</TabsTrigger>
            <TabsTrigger value="inscritos">Inscritos</TabsTrigger>
            <TabsTrigger value="auditoria">Auditoria</TabsTrigger>
          </TabsList>

          <TabsContent value="informacoes">
            <div className="rounded-xl border border-navy-800 bg-navy-900/50 p-6">
              <EventForm initialData={eventToFormData(event)} isEditing mode="member" />
            </div>
          </TabsContent>
          <TabsContent value="formulario">
            <EventFormBuilder eventId={event.id} />
          </TabsContent>
          <TabsContent value="inscritos">
            {event.published ? (
              <EventRegistrations eventId={event.id} />
            ) : (
              <p className="rounded-xl border border-navy-800 bg-navy-900 p-8 text-center text-sm text-polar-400">
                As inscrições aparecem aqui depois que a administração publicar o evento.
              </p>
            )}
          </TabsContent>
          <TabsContent value="auditoria">
            <AuditLogList eventId={event.id} />
          </TabsContent>
        </Tabs>
      </Container>
    </section>
  );
}
