/**
 * Taxa de uma inscrição (sempre informativa: o site não cobra).
 * A taxa da modalidade, se existir, substitui a taxa do evento.
 */
export interface FeeInfo {
  amount: number | null; // null = valor não informado
  note: string | null;
}

export function effectiveFee(
  event: { isPaid: boolean; price: number | null; feeNote: string | null },
  track: { feeAmount: number | null; feeNote: string | null },
): FeeInfo | null {
  if (track.feeAmount !== null && track.feeAmount !== undefined) {
    return { amount: track.feeAmount, note: track.feeNote };
  }
  if (event.isPaid) {
    return { amount: event.price && event.price > 0 ? event.price : null, note: event.feeNote };
  }
  return null;
}

/** "R$ 60,00" */
export function formatBRL(value: number): string {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}
