import type { FormFieldType } from '@prisma/client';

/** Tipos de campo livre, com o nome mostrado no painel. */
export const FIELD_TYPES: { value: FormFieldType; label: string; hasOptions: boolean }[] = [
  { value: 'RADIO', label: 'Pontos (escolha uma opção)', hasOptions: true },
  { value: 'SELECT', label: 'Lista selecionável', hasOptions: true },
  { value: 'CHECKBOXES', label: 'Várias opções (marcar mais de uma)', hasOptions: true },
  { value: 'SHORT_TEXT', label: 'Texto livre pequeno', hasOptions: false },
  { value: 'LONG_TEXT', label: 'Texto livre grande', hasOptions: false },
  { value: 'NUMBER', label: 'Número', hasOptions: false },
  { value: 'ACCEPT', label: 'Declaração (caixa "Li e aceito")', hasOptions: false },
  { value: 'IMAGES', label: 'Imagens (a pessoa envia fotos)', hasOptions: false },
];

/** Pergunta do tipo Imagens: limite de fotos por resposta. */
export const MAX_IMAGES = 5;

/** Pasta do Storage onde ficam as fotos enviadas nas inscrições. */
export const REGISTRATION_IMAGES_PATH = '/storage/v1/object/public/images/inscricoes/';

/** A URL é de uma foto enviada pelo nosso upload de inscrição (e não um link qualquer)? */
export function isRegistrationImageUrl(url: string): boolean {
  if (typeof url !== 'string' || url.length > 500 || !url.startsWith('https://')) return false;
  const base = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').replace(/\/$/, '');
  if (base && !url.startsWith(`${base}${REGISTRATION_IMAGES_PATH}`)) return false;
  return url.includes(REGISTRATION_IMAGES_PATH) && /^[\w\-./:]+$/.test(url);
}

export const FIELD_TYPE_VALUES = FIELD_TYPES.map((t) => t.value) as [FormFieldType, ...FormFieldType[]];

export function fieldHasOptions(type: FormFieldType): boolean {
  return FIELD_TYPES.find((t) => t.value === type)?.hasOptions ?? false;
}

export interface FieldDef {
  id: string;
  label: string;
  type: FormFieldType;
  options: string[];
  required: boolean;
  /** Modalidades em que a pergunta aparece. Vazio = todas. */
  trackIds: string[];
}

export type AnswerValue = string | string[] | boolean;

const MAX_SHORT = 200;
const MAX_LONG = 3000;

/** A pergunta aparece nesta modalidade? (lista vazia = todas) */
export function fieldAppliesTo(field: { trackIds: string[] }, trackId: string): boolean {
  return field.trackIds.length === 0 || field.trackIds.includes(trackId);
}

/** Perguntas que valem para uma modalidade. */
export function fieldsForTrack<T extends { trackIds: string[] }>(fields: T[], trackId: string): T[] {
  return fields.filter((f) => fieldAppliesTo(f, trackId));
}

/**
 * Valida as respostas contra a definição dos campos.
 * Respostas a campos que não existem são descartadas.
 */
export function validateAnswers(
  fields: FieldDef[],
  raw: Record<string, unknown> | undefined,
): { ok: true; answers: Record<string, AnswerValue> } | { ok: false; error: string } {
  const answers: Record<string, AnswerValue> = {};
  const input = raw ?? {};

  for (const field of fields) {
    const value = input[field.id];
    const empty =
      value === undefined ||
      value === null ||
      value === false ||
      (typeof value === 'string' && value.trim() === '') ||
      (Array.isArray(value) && value.length === 0);

    if (empty) {
      if (field.required) {
        return {
          ok: false,
          error: field.type === 'ACCEPT' ? `Marque: "${field.label}"` : `Preencha: "${field.label}"`,
        };
      }
      continue;
    }

    switch (field.type) {
      case 'RADIO':
      case 'SELECT':
        if (typeof value !== 'string' || !field.options.includes(value)) {
          return { ok: false, error: `Opção inválida em "${field.label}"` };
        }
        answers[field.id] = value;
        break;
      case 'CHECKBOXES': {
        if (!Array.isArray(value) || value.some((v) => typeof v !== 'string' || !field.options.includes(v))) {
          return { ok: false, error: `Opção inválida em "${field.label}"` };
        }
        answers[field.id] = Array.from(new Set(value as string[]));
        break;
      }
      case 'SHORT_TEXT':
      case 'LONG_TEXT': {
        if (typeof value !== 'string') return { ok: false, error: `Resposta inválida em "${field.label}"` };
        const max = field.type === 'SHORT_TEXT' ? MAX_SHORT : MAX_LONG;
        if (value.trim().length > max) return { ok: false, error: `"${field.label}": máximo de ${max} caracteres` };
        answers[field.id] = value.trim();
        break;
      }
      case 'NUMBER': {
        const text = typeof value === 'string' ? value.trim().replace(',', '.') : String(value);
        if (!/^-?\d+(\.\d+)?$/.test(text)) return { ok: false, error: `"${field.label}" precisa ser um número` };
        answers[field.id] = text;
        break;
      }
      case 'ACCEPT':
        if (value !== true) return { ok: false, error: `Marque: "${field.label}"` };
        answers[field.id] = true;
        break;
      case 'IMAGES': {
        if (!Array.isArray(value) || value.some((v) => typeof v !== 'string' || !isRegistrationImageUrl(v))) {
          return { ok: false, error: `Envie as fotos de "${field.label}" pelo botão do formulário` };
        }
        const urls = Array.from(new Set(value as string[]));
        if (urls.length > MAX_IMAGES) return { ok: false, error: `"${field.label}": no máximo ${MAX_IMAGES} fotos` };
        answers[field.id] = urls;
        break;
      }
    }
  }

  return { ok: true, answers };
}
