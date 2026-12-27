'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LogIn, Swords, UserPlus } from 'lucide-react';
import { Button } from '@/components/ui';
import { callApi, errorMessage, inputClass } from './api';

type Viewer =
  | { kind: 'anonymous' }
  | { kind: 'not-member' }
  | { kind: 'member'; memberId: string; player: { approved: boolean; faction: string | null } | null; isLeader: boolean };

interface Props {
  campaignId: string;
  status: 'UPCOMING' | 'ACTIVE' | 'FINISHED';
  registrationOpen: boolean;
  full: boolean;
  viewer: Viewer;
  opponents: { id: string; name: string }[];
}

/** Página pública: inscrição (só membros), sair, e registrar a própria partida. */
export function CampaignPlayerPanel({ campaignId, status, registrationOpen, full, viewer, opponents }: Props) {
  const router = useRouter();
  const [faction, setFaction] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [report, setReport] = useState({ opponent: '', result: 'P1', myScore: '', oppScore: '', notes: '' });

  const run = async (fn: () => Promise<{ message?: string }>) => {
    setBusy(true);
    setError('');
    setMsg('');
    try {
      const data = await fn();
      setMsg(data.message || 'Pronto.');
      router.refresh();
      return true;
    } catch (err) {
      setError(errorMessage(err));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const shell = (children: React.ReactNode) => (
    <div className="rounded-xl border border-cyan-500/20 bg-cyan-500/5 p-5">
      {children}
      {error && <p className="mt-3 text-sm text-red-400">{error}</p>}
      {msg && <p className="mt-3 text-sm text-emerald-400">{msg}</p>}
    </div>
  );

  if (viewer.kind === 'anonymous') {
    return shell(
      <div className="text-center">
        <p className="text-sm text-polar-300">Inscrições exclusivas para membros.</p>
        <Link href="/membros/login" className="mt-3 inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-4 py-2 text-sm font-semibold text-navy-950 hover:bg-cyan-400">
          <LogIn size={14} /> Entrar com Google
        </Link>
      </div>,
    );
  }
  if (viewer.kind === 'not-member') {
    return shell(<p className="text-center text-sm text-polar-300">Inscrições exclusivas para membros da Tropas Polares.</p>);
  }

  const { player } = viewer;

  if (!player) {
    if (status === 'FINISHED') return shell(<p className="text-center text-sm text-polar-400">Campanha encerrada.</p>);
    if (!registrationOpen) return shell(<p className="text-center text-sm text-polar-400">Inscrições fechadas.</p>);
    if (full) return shell(<p className="text-center text-sm text-polar-400">Vagas esgotadas.</p>);
    return shell(
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void run(() => callApi(`/api/campaigns/${campaignId}/players`, 'POST', { faction }));
        }}
        className="space-y-3"
      >
        <p className="text-sm font-medium text-white">Quero participar</p>
        <input value={faction} onChange={(e) => setFaction(e.target.value)} placeholder="Facção / exército (opcional)" className={inputClass} maxLength={80} />
        <Button type="submit" size="sm" className="w-full" isLoading={busy} leftIcon={<UserPlus size={14} />}>
          Inscrever-me
        </Button>
        <p className="text-xs text-polar-500">O mestre aprova a inscrição. Seu nome aparece na lista pública de inscritos.</p>
      </form>,
    );
  }

  const leave = () => {
    if (!confirm('Sair da campanha?')) return;
    void run(() => callApi(`/api/campaigns/${campaignId}/players`, 'DELETE'));
  };

  if (!player.approved) {
    return shell(
      <div className="space-y-3 text-center">
        <p className="text-sm text-amber-300">Inscrição enviada. Aguardando aprovação do mestre.</p>
        <Button type="button" size="sm" variant="ghost" isLoading={busy} onClick={leave}>Cancelar inscrição</Button>
      </div>,
    );
  }

  const submitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await run(() =>
      callApi(`/api/campaigns/${campaignId}/matches`, 'POST', {
        player1Id: viewer.memberId,
        player2Id: report.opponent,
        result: report.result,
        player1Score: report.myScore,
        player2Score: report.oppScore,
        notes: report.notes,
      }),
    );
    if (ok) setReport({ opponent: '', result: 'P1', myScore: '', oppScore: '', notes: '' });
  };

  return shell(
    <div className="space-y-4">
      <p className="text-sm font-medium text-emerald-400">✓ Você está participando{player.faction ? ` com ${player.faction}` : ''}.</p>
      {status === 'ACTIVE' ? (
        <form onSubmit={submitReport} className="space-y-2">
          <p className="flex items-center gap-2 text-sm font-medium text-white"><Swords size={14} /> Registrar minha partida</p>
          <select value={report.opponent} onChange={(e) => setReport({ ...report, opponent: e.target.value })} className={inputClass} required>
            <option value="">Oponente...</option>
            {opponents.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
          </select>
          <select value={report.result} onChange={(e) => setReport({ ...report, result: e.target.value })} className={inputClass}>
            <option value="P1">Eu venci</option>
            <option value="P2">Eu perdi</option>
            <option value="DRAW">Empate</option>
          </select>
          <div className="grid grid-cols-2 gap-2">
            <input type="number" min={0} value={report.myScore} onChange={(e) => setReport({ ...report, myScore: e.target.value })} placeholder="Meu placar" className={inputClass} />
            <input type="number" min={0} value={report.oppScore} onChange={(e) => setReport({ ...report, oppScore: e.target.value })} placeholder="Placar oponente" className={inputClass} />
          </div>
          <input value={report.notes} onChange={(e) => setReport({ ...report, notes: e.target.value })} placeholder="Observações (opcional)" className={inputClass} maxLength={1000} />
          <Button type="submit" size="sm" className="w-full" isLoading={busy}>Registrar</Button>
          <p className="text-xs text-polar-500">O oponente confirma na Área do Membro → Minhas Campanhas.</p>
        </form>
      ) : (
        <p className="text-xs text-polar-500">{status === 'UPCOMING' ? 'As partidas começam quando o mestre abrir a primeira rodada.' : 'Campanha encerrada.'}</p>
      )}
      {status !== 'FINISHED' && !viewer.isLeader && (
        <button type="button" onClick={leave} className="text-xs text-polar-500 underline hover:text-red-400">Sair da campanha</button>
      )}
    </div>,
  );
}
