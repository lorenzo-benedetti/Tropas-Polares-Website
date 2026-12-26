import { z } from 'zod';
import {
  ABERTO_CATEGORY_IDS,
  GOLDEN_BRUSH_ID,
  PARADE_2027,
  TROFEU_CATEGORY_IDS,
} from '@/lib/parade';

const mustBeTrue = (message: string) =>
  z.literal(true, { errorMap: () => ({ message }) });

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Máximo de ${max} caracteres`)
    .optional()
    .transform((v) => (v ? v : undefined));

const uniqueList = <T extends string>(values: T[]) => new Set(values).size === values.length;

const commonFields = {
  name: z
    .string({ required_error: 'Informe seu nome completo' })
    .trim()
    .min(3, 'Informe seu nome completo')
    .max(120, 'Nome muito longo'),
  email: z
    .string({ required_error: 'Informe seu e-mail' })
    .trim()
    .toLowerCase()
    .email('E-mail inválido')
    .max(160, 'E-mail muito longo'),
  whatsapp: z
    .string({ required_error: 'Informe seu WhatsApp' })
    .trim()
    .max(30, 'WhatsApp inválido')
    .refine((v) => {
      const digits = v.replace(/\D/g, '');
      return digits.length >= 10 && digits.length <= 13;
    }, 'WhatsApp inválido (inclua o DDD)'),
};

const mostraSchema = z.object({
  modality: z.literal('MOSTRA'),
  ...commonFields,
  pieceCount: z.coerce
    .number({ invalid_type_error: 'Informe o número de peças' })
    .int('Informe um número inteiro')
    .min(1, 'Informe pelo menos 1 peça')
    .max(PARADE_2027.mostraMaxPieces, `Máximo de ${PARADE_2027.mostraMaxPieces} peças`),
  memberConfirmed: mustBeTrue('Confirme que você é associado e pintou as peças'),
});

const trofeusSchema = z.object({
  modality: z.literal('TROFEUS'),
  ...commonFields,
  categories: z
    .array(z.enum(TROFEU_CATEGORY_IDS, { errorMap: () => ({ message: 'Categoria inválida' }) }))
    .min(1, 'Selecione pelo menos uma categoria')
    .refine(uniqueList, 'Categorias repetidas'),
  piecesDescription: z
    .string({ required_error: 'Descreva as peças inscritas' })
    .trim()
    .min(10, 'Descreva cada peça inscrita, indicando a categoria')
    .max(3000, 'Descrição muito longa'),
  goldenBrushEligible: z.boolean().optional(),
  memberConfirmed: mustBeTrue('Confirme que você é associado (Art. 12)'),
  acceptRegulation: mustBeTrue('É necessário aceitar o regulamento'),
  authorshipConfirmed: mustBeTrue('Confirme a autoria e que as peças são inéditas'),
});

const abertoSchema = z.object({
  modality: z.literal('ABERTO'),
  ...commonFields,
  city: z
    .string({ required_error: 'Informe sua cidade' })
    .trim()
    .min(2, 'Informe sua cidade')
    .max(80, 'Cidade muito longa'),
  portfolio: optionalText(200),
  isMember: z.boolean({ required_error: 'Informe se você é associado' }),
  categories: z
    .array(z.enum(ABERTO_CATEGORY_IDS, { errorMap: () => ({ message: 'Categoria inválida' }) }))
    .min(1, 'Selecione pelo menos uma categoria')
    .refine(uniqueList, 'Categorias repetidas'),
  acceptRegulation: mustBeTrue('É necessário aceitar o regulamento'),
  authorshipConfirmed: mustBeTrue('Confirme que você é o autor da pintura (Art. 39)'),
});

export const paradeRegistrationSchema = z
  .discriminatedUnion('modality', [mostraSchema, trofeusSchema, abertoSchema], {
    errorMap: () => ({ message: 'Modalidade inválida' }),
  })
  .superRefine((data, ctx) => {
    if (
      data.modality === 'TROFEUS' &&
      data.categories.includes(GOLDEN_BRUSH_ID) &&
      data.goldenBrushEligible !== true
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['goldenBrushEligible'],
        message: 'Pincel de Ouro: confirme que você venceu mais de uma categoria no Parade anterior (Art. 24)',
      });
    }
  });

export type ParadeRegistrationInput = z.infer<typeof paradeRegistrationSchema>;
