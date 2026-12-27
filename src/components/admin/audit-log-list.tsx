'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, Search } from 'lucide-react';
import { Badge } from '@/components/ui';

interface AuditLog {
  id: string;
  actorType: string;
  actorName: string;
  actorEmail: string | null;
  action: string;
  summary: string;
  changes: Record<string, { de: unknown; para: unknown }> | null;
  createdAt: string;
}

const ACTOR_LABELS: Record<string, { label: string; variant: 'info' | 'success' | 'default' | 'warning' }> = {
  ADMIN: { label: 'Admin', variant: 'warning' },
  MEMBER: { label: 'Membro', variant: 'success' },
  PUBLIC: { label: 'Público', variant: 'info' },
  SYSTEM: { label: 'Sistema', variant: 'default' },
};

function show(value: unknown): string {
  if (value === null || value === undefined || value === '') return '(vazio)';
  if (typeof value === 'boolean') return value ? 'Sim' : 'Não';
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(value)) {
    return new Date(value).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
  }
  const text = typeof value === 'string' ? value : JSON.stringify(value);
  return text.length > 120 ? `${text.slice(0, 120)}...` : text;
}

/** Histórico (somente leitura). Com `eventId`, mostra só as ações daquele evento. */
export function AuditLogList({ eventId, campaignId }: { eventId?: string; campaignId?: string }) {
  const [logs, setLogs] = useState<AuditLog[] | null>(null);
  const [labels, setLabels] = useState<Record<string, string>>({});
  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const t = setTimeout(() => setDebounced(query), 300);
    return () => clearTimeout(t);
  }, [query]);

  const params = useMemo(() => {
    const p = new URLSearchParams();
    if (eventId) p.set('eventId', eventId);
    if (campaignId) p.set('campaignId', campaignId);
    if (debounced) p.set('q', debounced);
    if (from) p.set('from', from);
    if (to) p.set('to', to);
    return p;
  }, [eventId, campaignId, debounced, from, to]);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/admin/audit?${params.toString()}`, { cache: 'no-store' });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Erro ao carregar auditoria');
      setLogs(json.logs as AuditLog[]);
      setLabels(json.labels as Record<string, string>);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar auditoria');
    }
  }, [params]);

  useEffect(() => {
    void load();
  }, [load]);

  const csvHref = `/api/admin/audit?${new URLSearchParams({ ...Object.fromEntries(params), format: 'csv' }).toString()}`;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-2">
        <div className="relative">
          <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-polar-500" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar pessoa ou ação..."
            className="h-9 w-64 rounded-lg border border-navy-700 bg-navy-900 pl-8 pr-3 text-sm text-white placeholder-polar-500 focus:border-cyan-500 focus:outline-none"
          />
        </div>
        <label className="text-xs text-polar-400">
          De
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="ml-1 h-9 rounded-lg border border-navy-700 bg-navy-900 px-2 text-sm text-white" />
        </label>
        <label className="text-xs text-polar-400">
          Até
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="ml-1 h-9 rounded-lg border border-navy-700 bg-navy-900 px-2 text-sm text-white" />
        </label>
        <a href={csvHref} className="ml-auto inline-flex h-9 items-center gap-2 rounded-lg border border-cyan-500/50 px-3 text-sm font-medium text-cyan-400 hover:bg-cyan-500/10">
          <Download size={14} /> Exportar CSV
        </a>
      </div>

      {error && <p className="text-sm text-red-400">{error}</p>}
      {!logs && !error && <p className="text-polar-400">Carregando...</p>}
      {logs && logs.length === 0 && (
        <div className="rounded-xl border border-navy-800 bg-navy-900 p-10 text-center text-polar-400">Nenhum registro encontrado.</div>
      )}
      {logs && logs.length > 0 && (
        <ol className="divide-y divide-navy-800 overflow-hidden rounded-xl border border-navy-800 bg-navy-900/40">
          {logs.map((log) => {
            const actor = ACTOR_LABELS[log.actorType] ?? { label: log.actorType, variant: 'default' as const };
            return (
              <li key={log.id} className="p-4 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs text-polar-500">
                    {new Date(log.createdAt).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'medium' })}
                  </span>
                  <Badge variant={actor.variant}>{actor.label}</Badge>
                  <span className="font-medium text-white">{log.actorName}</span>
                  {log.actorEmail && <span className="text-xs text-polar-500">{log.actorEmail}</span>}
                  <span className="text-xs text-cyan-400">{labels[log.action] ?? log.action}</span>
                </div>
                <p className="mt-1 text-polar-300">{log.summary}</p>
                {log.changes && Object.keys(log.changes).length > 0 && (
                  <ul className="mt-2 space-y-0.5 rounded-lg bg-navy-950/50 p-2 text-xs">
                    {Object.entries(log.changes).map(([field, change]) => (
                      <li key={field} className="text-polar-400">
                        <span className="text-polar-300">{field}:</span> {show(change.de)} → <span className="text-white">{show(change.para)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
