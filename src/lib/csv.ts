/**
 * CSV compatível com Excel em português: separador ";", BOM UTF-8 e
 * proteção contra fórmulas (células que começam com = + - @ viram texto).
 */
export function csvCell(value: unknown): string {
  let text = value === null || value === undefined ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

export function buildCsv(header: string[], rows: unknown[][]): string {
  return '\uFEFF' + [header, ...rows].map((row) => row.map(csvCell).join(';')).join('\r\n');
}

/** Nome de arquivo seguro a partir de um texto (ex.: título do evento). */
export function csvFileName(base: string): string {
  const safe = base
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .toLowerCase()
    .slice(0, 60);
  return `${safe || 'inscricoes'}.csv`;
}
