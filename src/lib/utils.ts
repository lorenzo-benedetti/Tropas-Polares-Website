import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/**
 * Merge Tailwind CSS classes with clsx and tailwind-merge
 * Prevents class conflicts and allows conditional classes
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Generate a URL-friendly slug from a string
 */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');
}

/**
 * Format a date to Brazilian locale
 */
export function formatDate(date: Date | string): string {
  const d = new Date(date);
  return d.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    timeZone: displayTimeZone(d),
  });
}

/**
 * Format a date to short format (DD/MM)
 */
export function formatDateShort(date: Date | string): string {
  const d = new Date(date);
  return d.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    timeZone: displayTimeZone(d),
  });
}

/**
 * Datas de calendário (dia do evento, abertura de campanha) são gravadas sem horário:
 * 00:00 UTC (registros antigos) ou 12:00 UTC (novos). Mostradas em America/Sao_Paulo,
 * as de 00:00 UTC voltariam para o dia anterior (21:00 de ontem). Por isso, datas de
 * calendário são exibidas em UTC e momentos de verdade (createdAt...) em Brasília.
 */
export function isCalendarDate(d: Date): boolean {
  return (
    d.getUTCMinutes() === 0 &&
    d.getUTCSeconds() === 0 &&
    d.getUTCMilliseconds() === 0 &&
    (d.getUTCHours() === 0 || d.getUTCHours() === 12)
  );
}

export function displayTimeZone(d: Date): 'UTC' | 'America/Sao_Paulo' {
  return isCalendarDate(d) ? 'UTC' : 'America/Sao_Paulo';
}

/** "YYYY-MM-DD" -> meio-dia UTC (mesmo dia em qualquer fuso de -11h a +11h). Outros formatos: Date normal. */
export function parseCalendarDate(value: string | Date): Date {
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) return new Date(`${value}T12:00:00.000Z`);
  return new Date(value);
}

/** Início do dia de hoje em Brasília, no formato das datas de calendário (00:00 UTC do dia). */
export function startOfTodayBrt(): Date {
  const brt = new Date(Date.now() - 3 * 3600_000);
  return new Date(Date.UTC(brt.getUTCFullYear(), brt.getUTCMonth(), brt.getUTCDate()));
}

/**
 * Format time to HH:MM
 */
export function formatTime(date: Date | string): string {
  return new Date(date).toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Truncate text to a certain number of characters
 */
export function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength).trim() + '...';
}

/**
 * Generate a random ID
 */
export function generateId(): string {
  return Math.random().toString(36).substring(2, 15);
}
