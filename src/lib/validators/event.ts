import { z } from 'zod';

const optionalDateTime = z
  .union([z.string(), z.null()])
  .optional()
  .refine((v) => !v || !isNaN(Date.parse(v)), 'Data/hora inválida')
  .transform((v) => (v ? new Date(v) : v === undefined ? undefined : null));

const optionalText = (max: number) =>
  z
    .union([z.string(), z.null()])
    .optional()
    .transform((v) => (v === undefined ? undefined : v?.trim() ? v.trim().slice(0, max) : null));

export const createEventSchema = z.object({
  title: z.string().trim().min(3, 'Título deve ter pelo menos 3 caracteres').max(200),
  description: z.string().trim().min(10, 'Descrição deve ter pelo menos 10 caracteres'),
  date: z.string().refine((val) => !isNaN(Date.parse(val)), 'Data inválida'),
  time: z.string().regex(/^\d{2}:\d{2}$/, 'Horário deve estar no formato HH:MM'),
  location: z.string().trim().min(3, 'Local deve ter pelo menos 3 caracteres'),
  responsibleName: z
    .string({ required_error: 'Informe o nome do responsável' })
    .trim()
    .min(2, 'Informe o nome do responsável')
    .max(120),
  coverImage: z.string().url().optional().or(z.literal('')),
  // null/vazio = inscrições ilimitadas
  maxParticipants: z.number().int().positive('Vagas deve ser maior que zero').optional().nullable(),
  googleFormUrl: z.string().url().optional().or(z.literal('')),
  published: z.boolean().default(false),
  featured: z.boolean().default(false),
  membersOnly: z.boolean().default(false),
  isPaid: z.boolean().default(false),
  price: z.number().min(0).optional().nullable(),
  feeNote: optionalText(300),
  recurrence: z.enum(['WEEKLY', 'BIWEEKLY', 'MONTHLY']).optional().nullable(),
  recurrenceDay: optionalText(20),
  registrationEnabled: z.boolean().default(true),
  registrationOpensAt: optionalDateTime,
  registrationClosesAt: optionalDateTime,
  waitlistEnabled: z.boolean().default(true),
  showParticipants: z.boolean().default(false),
  highlightOnHome: z.boolean().default(false),
  regulationText: optionalText(60000),
  regulationPdfUrl: z
    .union([z.string(), z.null()])
    .optional()
    .refine((v) => !v || /^https?:\/\//i.test(v.trim()) || v.trim().startsWith('/'), 'Link do PDF inválido')
    .transform((v) => (v === undefined ? undefined : v?.trim() ? v.trim() : null)),
});

export const updateEventSchema = createEventSchema.partial();

/** Inscrição do participante. Nome e e-mail vêm da conta Google; celular é obrigatório. */
export const eventRegistrationSchema = z.object({
  name: z.string().trim().min(2, 'Nome deve ter pelo menos 2 caracteres').max(120),
  phone: z
    .string({ required_error: 'Informe seu celular' })
    .trim()
    .max(30)
    .refine((v) => {
      const digits = v.replace(/\D/g, '');
      return digits.length >= 10 && digits.length <= 13;
    }, 'Celular inválido (inclua o DDD)'),
  trackId: z.string().optional(),
  answers: z.record(z.union([z.string(), z.array(z.string()), z.boolean()])).optional(),
});

/** Ações do admin sobre uma inscrição. */
export const registrationActionSchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('confirm') }),
  z.object({
    action: z.literal('reject'),
    reason: z.string().trim().min(5, 'Informe o motivo (mín. 5 caracteres)').max(500),
  }),
  z.object({ action: z.literal('restore') }),
  z.object({ action: z.literal('promote') }),
  z.object({
    action: z.literal('remove'),
    reason: z.string().trim().min(5, 'Informe o motivo (mín. 5 caracteres)').max(500),
  }),
  z.object({ action: z.literal('fee'), paid: z.boolean() }),
]);

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
export type EventRegistrationInput = z.infer<typeof eventRegistrationSchema>;
export type RegistrationAction = z.infer<typeof registrationActionSchema>;
