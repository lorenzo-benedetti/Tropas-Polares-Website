'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Calendar, ChevronRight, Users } from 'lucide-react';
import { Badge } from '@/components/ui';

type Stage = 'DRAFT' | 'AWAITING_PUBLICATION' | 'PUBLISHED' | 'FINISHED' | 'CANCELLED';

interface Data {
  requests: { id: string; title: string; date: string; time: string | null; status: 'PENDING' | 'REJECTED'; adminNotes: string | null }[];
  events: {
    id: string;
    title: string;
    slug: string;
    date: string;
    time: string;
    location: string;
    stage: Stage;
    registrations: number;
    maxParticipants: number | null;
  }[];
}

const STAGE: Record<Stage, { label: string; variant: 'success' | 'warning' | 'info' | 'default' | 'error' }> = {
  DRAFT: { label: 'Aprovado · monte o evento', variant: 'warning' },
  AWAITING_PUBLICATION: { label: 'Aguardando publicação', variant: 'info' },
  PUBLISHED: { label: 'Publicado', variant: 'success' },
  FINISHED: { label: 'Encerrado', variant: 'default' },
  CANCELLED: { label: 'Cancelado', variant: 'error' },
};

/** Área do membro: eventos que ele propôs (pedidos e eventos aprovados). */
export function MyEvents({ onRequestNew }: { onRequestNew?: () => void }) {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/member/events', { cache: 'no-store' })
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || 'Erro ao carregar');
        setData(json as Data);
      })
      .catch((err: Error) => setError(err.message));
  }, []);

  if (error) return <p className="text-sm text-red-400">{error}</p>;
  if (!data) return <p className="text-sm text-polar-400">Carregando...</p>;

  const fmt = (d: string) => new Date(d).toLocaleDateString('pt-BR', { timeZone: 'UTC' });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-white">Meus Eventos</h2>
          <p className="mt-1 text-sm text-polar-400">
            Eventos que você propôs. Depois que a administração aprova, você monta as informações e o formulário e envia
            para publicação.
          </p>
        </div>
        {onRequestNew && (
          <button type="button" onClick={onRequestNew} className="text-sm text-cyan-400 underline hover:text-cyan-300">
            Propor novo evento
          </button>
        )}
      </div>

      {data.requests.length > 0 && (
        <section>
          <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-polar-400">Solicitações</h3>
          <ul className="space-y-2">
            {data.requests.map((r) => (
              <li key={r.id} className="rounded-xl border border-navy-800 bg-navy-900/40 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-medium text-white">{r.title}</p>
                  <Badge variant={r.status === 'PENDING' ? 'warning' : 'error'}>
                    {r.status === 'PENDING' ? 'Aguardando aprovação' : 'Recusada'}
                  </Badge>
                </div>
                <p className="mt-1 text-xs text-polar-500">Data sugerida: {r.date}{r.time ? ` · ${r.time}` : ''}</p>
                {r.adminNotes && <p className="mt-1 text-xs text-polar-300">Observação da administração: {r.adminNotes}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-polar-400">Eventos aprovados</h3>
        {data.events.length === 0 ? (
          <p className="rounded-xl border border-navy-800 bg-navy-900/30 p-6 text-center text-sm text-polar-400">
            Nenhum evento aprovado ainda.
          </p>
        ) : (
          <ul className="space-y-2">
            {data.events.map((e) => {
              const s = STAGE[e.stage];
              return (
                <li key={e.id}>
                  <Link
                    href={`/membros/eventos/${e.id}`}
                    className="flex items-center gap-3 rounded-xl border border-navy-800 bg-navy-900/50 p-4 transition-colors hover:border-cyan-500/30"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-medium text-white">{e.title}</p>
                        <Badge variant={s.variant}>{s.label}</Badge>
                      </div>
                      <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-polar-400">
                        <span className="inline-flex items-center gap-1"><Calendar size={12} /> {fmt(e.date)} · {e.time}</span>
                        <span className="inline-flex items-center gap-1">
                          <Users size={12} /> {e.registrations}{e.maxParticipants ? `/${e.maxParticipants}` : ''} inscrito(s)
                        </span>
                      </p>
                    </div>
                    <ChevronRight size={18} className="shrink-0 text-polar-500" />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
