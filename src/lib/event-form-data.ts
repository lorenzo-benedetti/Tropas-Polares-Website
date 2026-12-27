import type { Event } from '@prisma/client';
import { toLocalInput } from '@/lib/datetime-brt';

/** Dados do evento no formato do formulário de edição (admin e membro dono). */
export function eventToFormData(event: Event) {
  return {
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
}
