import { z } from 'zod';

export const createEventSchema = z.object({
  title: z.string().min(3, 'Título deve ter pelo menos 3 caracteres').max(200),
  description: z.string().min(10, 'Descrição deve ter pelo menos 10 caracteres'),
  date: z.string().refine((val) => !isNaN(Date.parse(val)), 'Data inválida'),
  time: z.string().regex(/^\d{2}:\d{2}$/, 'Horário deve estar no formato HH:MM'),
  location: z.string().min(3, 'Local deve ter pelo menos 3 caracteres'),
  coverImage: z.string().url().optional().or(z.literal('')),
  maxParticipants: z.number().int().positive().optional().nullable(),
  googleFormUrl: z.string().url().optional().or(z.literal('')),
  published: z.boolean().default(false),
  featured: z.boolean().default(false),
});

export const updateEventSchema = createEventSchema.partial();

export const eventRegistrationSchema = z.object({
  name: z.string().min(2, 'Nome deve ter pelo menos 2 caracteres'),
  email: z.string().email('Email inválido').optional(), // ignorado: vale o e-mail da conta Google
  phone: z.string().optional(),
  paymentProofUrl: z.string().url().optional().or(z.literal('')),
});

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
export type EventRegistrationInput = z.infer<typeof eventRegistrationSchema>;
