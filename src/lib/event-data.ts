import type { CreateEventInput } from '@/lib/validators/event';
import { parseCalendarDate } from '@/lib/utils';

/** Campos do evento gravados no banco a partir do formulário. */
export function eventDataFromInput(data: Partial<CreateEventInput>) {
  return {
    ...(data.title !== undefined && { title: data.title }),
    ...(data.description !== undefined && { description: data.description }),
    ...(data.date !== undefined && { date: parseCalendarDate(data.date) }),
    ...(data.time !== undefined && { time: data.time }),
    ...(data.location !== undefined && { location: data.location }),
    ...(data.responsibleName !== undefined && { responsibleName: data.responsibleName }),
    ...(data.coverImage !== undefined && { coverImage: data.coverImage || null }),
    ...(data.maxParticipants !== undefined && { maxParticipants: data.maxParticipants || null }),
    ...(data.googleFormUrl !== undefined && { googleFormUrl: data.googleFormUrl || null }),
    ...(data.published !== undefined && { published: data.published }),
    ...(data.featured !== undefined && { featured: data.featured }),
    ...(data.membersOnly !== undefined && { membersOnly: data.membersOnly }),
    ...(data.isPaid !== undefined && { isPaid: data.isPaid }),
    ...(data.price !== undefined && { price: data.isPaid === false ? 0 : data.price ?? 0 }),
    ...(data.feeNote !== undefined && { feeNote: data.feeNote }),
    ...(data.recurrence !== undefined && { recurrence: data.recurrence ?? null }),
    ...(data.recurrenceDay !== undefined && { recurrenceDay: data.recurrenceDay }),
    ...(data.registrationEnabled !== undefined && { registrationEnabled: data.registrationEnabled }),
    ...(data.registrationOpensAt !== undefined && { registrationOpensAt: data.registrationOpensAt }),
    ...(data.registrationClosesAt !== undefined && { registrationClosesAt: data.registrationClosesAt }),
    ...(data.waitlistEnabled !== undefined && { waitlistEnabled: data.waitlistEnabled }),
    ...(data.showParticipants !== undefined && { showParticipants: data.showParticipants }),
    ...(data.highlightOnHome !== undefined && { highlightOnHome: data.highlightOnHome }),
    ...(data.regulationText !== undefined && { regulationText: data.regulationText }),
    ...(data.regulationPdfUrl !== undefined && { regulationPdfUrl: data.regulationPdfUrl }),
  };
}
