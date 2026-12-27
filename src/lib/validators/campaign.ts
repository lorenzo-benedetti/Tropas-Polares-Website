import { z } from 'zod';

const optionalText = (max: number) =>
  z
    .string()
    .max(max)
    .nullish()
    .transform((v) => (v && v.trim() ? v.trim() : null));

/** "YYYY-MM-DD" (dia) -> Date em UTC 00:00, igual às datas de eventos. */
const dayDate = z
  .string()
  .nullish()
  .transform((v, ctx) => {
    if (!v) return null;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Data inválida' });
      return z.NEVER;
    }
    return new Date(`${v}T00:00:00.000Z`);
  });

/** Campos que o mestre (e o admin) podem editar. */
export const campaignEditSchema = z.object({
  title: z.string().trim().min(3, 'Título muito curto').max(120),
  type: z.enum(['CAMPAIGN', 'LEAGUE']),
  game: z.string().trim().min(2, 'Informe o jogo').max(80),
  description: z.string().trim().min(10, 'Descrição muito curta').max(5000),
  rules: optionalText(20000),
  lore: optionalText(20000),
  coverImage: optionalText(500),
  startDate: dayDate,
  endDate: dayDate,
  duration: optionalText(60),
  registrationOpen: z.boolean(),
  maxPlayers: z.number().int().min(2).max(500).nullish().transform((v) => v ?? null),
  scoringMode: z.enum(['POINTS', 'WINS', 'WINRATE']),
  pointsWin: z.number().int().min(-100).max(100),
  pointsDraw: z.number().int().min(-100).max(100),
  pointsLoss: z.number().int().min(-100).max(100),
});

export type CampaignEditInput = z.infer<typeof campaignEditSchema>;

/** Só o administrador. */
export const campaignAdminSchema = z.object({
  published: z.boolean().optional(),
  leaderId: z.string().min(1).optional(),
  status: z.enum(['UPCOMING', 'ACTIVE', 'FINISHED']).optional(),
});

/** Proposta do membro (campos mínimos; o resto ele monta depois da aprovação). */
export const campaignProposalSchema = z.object({
  title: z.string().trim().min(3, 'Título muito curto').max(120),
  type: z.enum(['CAMPAIGN', 'LEAGUE']),
  game: z.string().trim().min(2, 'Informe o jogo').max(80),
  description: z.string().trim().min(10, 'Conte um pouco sobre a campanha (mín. 10 caracteres)').max(5000),
  startDate: dayDate,
  duration: optionalText(60),
});

export function firstZodError(error: z.ZodError): string {
  return error.issues[0]?.message ?? 'Dados inválidos';
}
