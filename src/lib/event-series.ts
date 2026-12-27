/**
 * Eventos recorrentes (ex.: Quinta da Pintura) são gravados como várias ocorrências
 * (uma linha por data, mesmo título, `recurrence` preenchido). Aqui elas são agrupadas
 * numa "série" para não encher as listas com o mesmo evento.
 * Seguro para servidor e navegador.
 */

interface SeriesLike {
  title: string;
  date: Date;
  recurrence: string | null;
  recurrenceDay?: string | null;
}

/** Chave da série (null = evento único). */
export function seriesKey(e: Pick<SeriesLike, 'title' | 'recurrence'>): string | null {
  return e.recurrence ? `${e.recurrence}|${e.title.trim().toLowerCase()}` : null;
}

const FEMININE_DAYS = ['segunda', 'terça', 'terca', 'quarta', 'quinta', 'sexta'];

/** "Toda quinta", "A cada 2 semanas (sábado)", "Todo mês"... */
export function recurrenceLabel(e: Pick<SeriesLike, 'recurrence' | 'recurrenceDay'>): string | null {
  const day = e.recurrenceDay?.trim().toLowerCase().replace(/-feira$/, '') || '';
  const art = FEMININE_DAYS.includes(day) ? 'Toda' : 'Todo';
  switch (e.recurrence) {
    case 'WEEKLY':
      return day ? `${art} ${day}` : 'Toda semana';
    case 'BIWEEKLY':
      return day ? `A cada 2 semanas (${day})` : 'A cada 2 semanas';
    case 'MONTHLY':
      return 'Todo mês';
    default:
      return null;
  }
}

export interface SeriesGroup<T> {
  key: string;
  /** Primeira ocorrência da lista (a próxima, se a lista estiver em ordem crescente). */
  first: T;
  items: T[];
  label: string | null;
}

/**
 * Agrupa as ocorrências mantendo a ordem da lista. Eventos únicos viram grupos de 1.
 */
export function groupSeries<T extends SeriesLike & { id: string }>(events: T[]): SeriesGroup<T>[] {
  const groups: SeriesGroup<T>[] = [];
  const byKey = new Map<string, SeriesGroup<T>>();
  for (const e of events) {
    const key = seriesKey(e);
    const existing = key ? byKey.get(key) : undefined;
    if (existing) {
      existing.items.push(e);
      continue;
    }
    const group: SeriesGroup<T> = { key: key ?? e.id, first: e, items: [e], label: recurrenceLabel(e) };
    groups.push(group);
    if (key) byKey.set(key, group);
  }
  return groups;
}
