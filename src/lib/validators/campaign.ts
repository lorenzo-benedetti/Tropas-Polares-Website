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

const FIELD_LABELS: Record<string, string> = {
  title: 'Título',
  type: 'Tipo',
  game: 'Jogo',
  description: 'Descrição',
  rules: 'Regras',
  lore: 'História',
  coverImage: 'Imagem de capa',
  startDate: 'Data de abertura',
  endDate: 'Data de término',
  duration: 'Duração',
  registrationOpen: 'Inscrições abertas',
  maxPlayers: 'Limite de jogadores',
  scoringMode: 'Pontuação',
  pointsWin: 'Pontos por vitória',
  pointsDraw: 'Pontos por empate',
  pointsLoss: 'Pontos por derrota',
};

/** Primeira mensagem de erro, em português e com o nome do campo. */
export function firstZodError(error: z.ZodError): string {
  const issue = error.issues[0];
  if (!issue) return 'Dados inválidos';
  const field = FIELD_LABELS[String(issue.path[0] ?? '')];
  // Mensagens próprias (ex.: "Título muito curto") já são claras
  const generic = /^(Required|Expected|Invalid|Number must|String must)/.test(issue.message);
  if (!generic) return issue.message;
  if (issue.code === 'too_small' && issue.type === 'number') return `${field ?? 'Valor'}: mínimo ${issue.minimum}.`;
  if (issue.code === 'too_big' && issue.type === 'number') return `${field ?? 'Valor'}: máximo ${issue.maximum}.`;
  if (issue.code === 'too_big') return `${field ?? 'Texto'} muito longo.`;
  return field ? `Confira o campo "${field}".` : 'Dados inválidos';
}
