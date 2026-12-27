'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Calendar, MapPin } from 'lucide-react';
import { Badge } from '@/components/ui';

type Status = 'PENDING' | 'CONFIRMED' | 'REJECTED' | 'WAITLIST' | 'CANCELLED' | 'REMOVED';

interface Item {
  id: string;
  status: Status;
  validationCode: string | null;
  feePaid: boolean;
  fee: { amount: number | null; note: string | null } | null;
  removedReason: string | null;
  track: { id: string; title: string };
  event: { id: string; title: string; slug: string; date: string; time: string; location: string; isPaid: boolean };
}

const STATUS: Record<Status, { label: string; variant: 'success' | 'warning' | 'error' | 'info' | 'default' }> = {
  CONFIRMED: { label: 'Confirmada', variant: 'success' },
  PENDING: { label: 'Aguardando confirmação', variant: 'warning' },
  WAITLIST: { label: 'Lista de espera', variant: 'info' },
  REJECTED: { label: 'Recusada', variant: 'error' },
  REMOVED: { label: 'Retirada', variant: 'error' },
  CANCELLED: { label: 'Cancelada', variant: 'default' },
};

export function MyRegistrations() {
  const [items, setItems] = useState<Item[] | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/member/registrations', { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao carregar');
      setItems(data.registrations as Item[]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const cancel = async (item: Item) => {
    if (!confirm(`Cancelar sua inscrição em "${item.event.title}"?`)) return;
    setBusy(item.id);
    try {
      const res = await fetch(`/api/events/${item.event.slug}/register`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ trackId: item.track.id }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Erro ao cancelar');
      await load();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erro ao cancelar');
    } finally {
      setBusy(null);
    }
  };

  if (error) return <p className="text-sm text-red-400">{error}</p>;
  if (!items) return <p className="text-sm text-polar-400">Carregando...</p>;

  const now = Date.now();
  const upcoming = items.filter((i) => new Date(i.event.date).getTime() >= now - 86400000);
  const past = items.filter((i) => new Date(i.event.date).getTime() < now - 86400000);

  const card = (item: Item) => {
    const s = STATUS[item.status];
    const canCancel = ['CONFIRMED', 'PENDING', 'WAITLIST'].includes(item.status) && new Date(item.event.date).getTime() >= now - 86400000;
    return (
      <li key={item.id} className="rounded-xl border border-navy-800 bg-navy-900/50 p-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <Link href={`/eventos/${item.event.slug}`} className="font-semibold text-white hover:text-cyan-400">
              {item.event.title}
            </Link>
            {item.track.title !== 'Inscrição' && <p className="text-xs text-cyan-400/80">{item.track.title}</p>}
          </div>
          <Badge variant={s.variant}>{s.label}</Badge>
        </div>
        <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-polar-400">
          <span className="inline-flex items-center gap-1">
            <Calendar size={12} /> {new Date(item.event.date).toLocaleDateString('pt-BR', { timeZone: 'UTC' })} · {item.event.time}
          </span>
          <span className="inline-flex items-center gap-1"><MapPin size={12} /> {item.event.location}</span>
        </p>
        {item.validationCode && item.status !== 'REMOVED' && (
          <p className="mt-2 text-xs text-polar-400">
            Código: <span className="font-mono text-sm tracking-widest text-cyan-300">{item.validationCode}</span>
          </p>
        )}
        {item.fee && item.status !== 'REMOVED' && (
          <p className="mt-1 text-xs text-polar-400">
            Taxa
            {item.fee.amount !== null ? ` ${item.fee.amount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}` : ''}
            {item.fee.note ? ` (${item.fee.note})` : ''}: {item.feePaid ? 'paga' : 'pendente (não é paga pelo site)'}
          </p>
        )}
        {item.removedReason && <p className="mt-2 text-xs text-red-300">Motivo: {item.removedReason}</p>}
        {canCancel && (
          <button type="button" disabled={busy === item.id} onClick={() => void cancel(item)} className="mt-3 text-xs text-polar-500 underline hover:text-red-400">
            Cancelar inscrição
          </button>
        )}
      </li>
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-white">Minhas inscrições</h2>
        <p className="mt-1 text-sm text-polar-400">Eventos em que você se inscreveu com esta conta Google.</p>
      </div>
      {items.length === 0 && (
        <div className="rounded-xl border border-navy-800 bg-navy-900/30 p-8 text-center text-sm text-polar-400">
          Você ainda não se inscreveu em nenhum evento. <Link href="/eventos" className="text-cyan-400 underline">Ver eventos</Link>
        </div>
      )}
      {upcoming.length > 0 && (
        <section>
          <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-polar-400">Próximos</h3>
          <ul className="space-y-3">{upcoming.map(card)}</ul>
        </section>
      )}
      {past.length > 0 && (
        <section>
          <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-polar-500">Anteriores</h3>
          <ul className="space-y-3 opacity-80">{past.map(card)}</ul>
        </section>
      )}
    </div>
  );
}
