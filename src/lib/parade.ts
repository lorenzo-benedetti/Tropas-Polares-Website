/**
 * Tropas Parade 2027 - configuração central.
 * Fonte: Regulamento do Tropas Parade 2027 (public/docs/regulamento-parade-2027.pdf).
 * Para ajustar valores, datas ou categorias, edite apenas este arquivo.
 * Seguro para uso em Server e Client Components (sem acesso a env ou banco).
 */

export const PARADE_PATHS = {
  page: '/parade-2027',
  regulation: '/parade-2027/regulamento',
  pdf: '/docs/regulamento-parade-2027.pdf',
} as const;

export const PARADE_MODALITIES = ['MOSTRA', 'TROFEUS', 'ABERTO'] as const;
export type ParadeModalityValue = (typeof PARADE_MODALITIES)[number];

export const PARADE_MODALITY_LABELS: Record<ParadeModalityValue, string> = {
  MOSTRA: 'Mostra Tropas',
  TROFEUS: 'Troféus Tropas',
  ABERTO: 'Parade Aberto',
};

/** Datas em horário de Brasília (UTC-3, sem horário de verão). */
export const PARADE_2027 = {
  edition: '2027',
  name: 'Tropas Parade 2027',
  eventDateLabel: 'Sábado, 5 de junho de 2027',
  venueLabel: 'Sede do Tropas Polares, Curitiba',
  /** Art. 37: taxa única (R$) válida para as duas categorias, só para não associados. */
  abertoFee: 50,
  /** Limite de peças no formulário da Mostra (o regulamento não fixa máximo). */
  mostraMaxPieces: 20,
  /** Art. 2º: calendário. */
  dates: {
    membersOpen: '2026-12-15T00:00:00-03:00',
    abertoOpen: '2027-02-01T00:00:00-03:00',
    membershipDeadlineLabel: '5 de março de 2027',
    closes: '2027-05-29T23:59:59-03:00',
  },
  abertoWindowLabel: '1º de fevereiro a 29 de maio de 2027',
  membersWindowLabel: '15 de dezembro de 2026 a 29 de maio de 2027',
  /**
   * Quando true, a API recusa inscrições fora da janela oficial.
   * Coloque false apenas para testes.
   */
  enforceWindows: true,
} as const;

export type ParadeWindowState = 'upcoming' | 'open' | 'closed';

function windowState(now: Date, opens: string, closes: string): ParadeWindowState {
  const t = now.getTime();
  if (t < new Date(opens).getTime()) return 'upcoming';
  if (t > new Date(closes).getTime()) return 'closed';
  return 'open';
}

/** Estado da janela de inscrição de cada modalidade na data informada. */
export function getParadeWindows(now: Date = new Date()): Record<ParadeModalityValue, ParadeWindowState> {
  const members = windowState(now, PARADE_2027.dates.membersOpen, PARADE_2027.dates.closes);
  return {
    MOSTRA: members,
    TROFEUS: members,
    ABERTO: windowState(now, PARADE_2027.dates.abertoOpen, PARADE_2027.dates.closes),
  };
}

export interface TrofeuCategory {
  id: string;
  label: string;
  /** O que entra (Art. 18) */
  description: string;
  base: string;
  height: string;
  /** Regra especial a destacar no formulário */
  special?: string;
}

/** Art. 18: as 11 categorias dos Troféus Tropas. */
export const TROFEU_CATEGORIES: readonly TrofeuCategory[] = [
  {
    id: 'melhor-miniatura',
    label: 'Melhor Miniatura',
    description: 'Uma figura de infantaria',
    base: '60 mm',
    height: '100 mm',
  },
  {
    id: 'melhor-modelo-heroico',
    label: 'Melhor Modelo Heroico',
    description: 'Figura de médio porte, em base cênica elevada ou montada em animal ou veículo pequeno',
    base: '80 mm',
    height: '150 mm',
  },
  {
    id: 'melhor-modelo-epico',
    label: 'Melhor Modelo Épico',
    description: 'Veículo, máquina de guerra, monstro ou montaria de grande porte (escala de 25 mm a 100 mm)',
    base: '300 mm',
    height: '400 mm',
  },
  {
    id: 'melhor-esquadrao',
    label: 'Melhor Esquadrão',
    description: 'De 3 a 20 modelos individuais',
    base: '80 mm cada',
    height: '150 mm',
  },
  {
    id: 'melhor-exercito',
    label: 'Melhor Exército',
    description: 'De 21 a 100 modelos individuais, em pelo menos 3 unidades',
    base: 'Livre',
    height: 'Livre',
  },
  {
    id: 'gathering-of-might',
    label: 'Gathering of Might',
    description: '101 modelos individuais ou mais',
    base: 'Livre',
    height: 'Livre',
  },
  {
    id: 'melhor-diorama-vinheta',
    label: 'Melhor Diorama ou Vinheta',
    description: 'Uma ou mais figuras numa cena que conta uma história',
    base: '300 × 300 mm',
    height: '400 mm',
  },
  {
    id: 'safra-do-ano',
    label: 'Safra do Ano',
    description: 'Conjunto de no mínimo 5 peças pintadas desde o Parade 2026',
    base: 'Área de 60 × 40 cm',
    height: 'Livre',
    special: 'Art. 21: exige a assinatura de dois associados que não sejam da diretoria na ficha de inscrição.',
  },
  {
    id: 'colecao-do-associado',
    label: 'Coleção do Associado',
    description: 'Conjunto de no mínimo 5 peças inéditas, de qualquer época',
    base: 'Área de 60 × 40 cm',
    height: 'Livre',
  },
  {
    id: 'novos-pintores',
    label: 'Novos Pintores',
    description: 'Uma peça única, de associado iniciante aprovado pela diretoria',
    base: 'Livre',
    height: 'Livre',
    special: 'Art. 23: a inscrição depende de aprovação da diretoria, que responde em até 7 dias.',
  },
  {
    id: 'pincel-de-ouro',
    label: 'Pincel de Ouro',
    description: 'Qualquer peça única ou diorama, de qualquer tamanho e escala',
    base: 'Livre',
    height: 'Livre',
    special:
      'Art. 24: reservado a quem venceu mais de uma categoria no Parade anterior. O resultado é 100% do painel de juízes (Art. 26, II).',
  },
] as const;

export const GOLDEN_BRUSH_ID = 'pincel-de-ouro';

export const TROFEU_CATEGORY_IDS = TROFEU_CATEGORIES.map((c) => c.id) as [string, ...string[]];

/** Art. 32: as duas categorias do Parade Aberto. */
export const ABERTO_CATEGORIES = [
  {
    id: 'a1-miniatura-individual',
    label: 'A1 — Miniatura Individual',
    description: 'Uma figura, escala de 25 mm a 40 mm (base 60 mm, altura 100 mm)',
  },
  {
    id: 'a2-modelo-grande',
    label: 'A2 — Modelo Grande',
    description: 'Peça única maior que as da A1: figura montada, monstro, veículo ou busto (base 300 mm, altura 400 mm)',
  },
] as const;

export const ABERTO_CATEGORY_IDS = ABERTO_CATEGORIES.map((c) => c.id) as [string, ...string[]];

const CATEGORY_LABELS: Record<string, string> = Object.fromEntries([
  ...TROFEU_CATEGORIES.map((c) => [c.id, c.label] as const),
  ...ABERTO_CATEGORIES.map((c) => [c.id, c.label] as const),
]);

/** Rótulo legível de uma categoria gravada no banco (cai para o próprio id). */
export function getParadeCategoryLabel(id: string): string {
  return CATEGORY_LABELS[id] ?? id;
}
