/**
 * Datas no horário de Brasília (UTC-3, sem horário de verão desde 2019),
 * independentemente do fuso do servidor (Vercel = UTC) ou do navegador.
 * Seguro para uso no servidor e no navegador.
 */

const BRT_OFFSET_MS = 3 * 60 * 60 * 1000;

/** ISO/Date (UTC) -> valor de <input type="datetime-local"> em horário de Brasília */
export function toLocalInput(iso: string | Date | null | undefined): string {
  if (!iso) return '';
  const d = new Date(new Date(iso).getTime() - BRT_OFFSET_MS);
  return isNaN(d.getTime()) ? '' : d.toISOString().slice(0, 16);
}

/** Valor de <input type="datetime-local"> (Brasília) -> ISO (UTC) */
export function fromLocalInput(value: string): string | null {
  if (!value) return null;
  const d = new Date(`${value}:00-03:00`);
  return isNaN(d.getTime()) ? null : d.toISOString();
}
