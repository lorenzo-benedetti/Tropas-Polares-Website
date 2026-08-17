import { z } from 'zod';

export const contactMessageSchema = z.object({
  name: z.string().min(2, 'Nome deve ter pelo menos 2 caracteres'),
  email: z.string().email('Email inválido'),
  type: z.enum(['MEMBRO', 'DUVIDA', 'PARCERIA', 'OUTRO'], {
    errorMap: () => ({ message: 'Selecione um tipo de contato' }),
  }),
  message: z.string().min(10, 'Mensagem deve ter pelo menos 10 caracteres').max(2000),
});

export type ContactMessageInput = z.infer<typeof contactMessageSchema>;
