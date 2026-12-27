import Link from 'next/link';
import { ChevronRight, Plus, Trophy } from 'lucide-react';
import { prisma } from '@/lib/db';
import { Badge } from '@/components/ui';
import { campaignStage, type CampaignStage } from '@/lib/campaigns';
import { CampaignDeleteButton } from '@/components/campaigns/campaign-delete-button';

export const dynamic = 'force-dynamic';

const STAGE: Record<CampaignStage, { label: string; variant: 'success' | 'warning' | 'info' | 'default' | 'error' }> = {
  PENDING: { label: 'Proposta pendente', variant: 'warning' },
  REJECTED: { label: 'Recusada', variant: 'error' },
  DRAFT: { label: 'Em montagem', variant: 'default' },
  AWAITING_PUBLICATION: { label: 'Aguardando publicação', variant: 'info' },
  PUBLISHED: { label: 'Publicada', variant: 'success' },
};
const STATUS = { UPCOMING: 'Em breve', ACTIVE: 'Em andamento', FINISHED: 'Encerrada' } as const;

export default async function AdminCampanhasPage() {
  const campaigns = await prisma.campaign
    .findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        leader: { select: { name: true } },
        _count: { select: { players: { where: { approved: true } }, matches: { where: { confirmed: true } } } },
      },
    })
    .catch(() => []);

  const rows = campaigns.map((c) => ({ ...c, stage: campaignStage(c) }));
  const todo = rows.filter((c) => c.stage === 'PENDING' || c.stage === 'AWAITING_PUBLICATION');
  const rest = rows.filter((c) => c.stage !== 'PENDING' && c.stage !== 'AWAITING_PUBLICATION');

  const Row = ({ c }: { c: (typeof rows)[number] }) => (
    <li className="flex items-center gap-2 rounded-xl border border-navy-800 bg-navy-900/50 p-4">
      <Link href={`/admin/campanhas/${c.id}`} className="flex min-w-0 flex-1 items-center gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-medium text-white">{c.title}</h3>
            <Badge variant={STAGE[c.stage].variant}>{STAGE[c.stage].label}</Badge>
            {c.stage === 'PUBLISHED' && <Badge variant="default">{STATUS[c.status]}</Badge>}
          </div>
          <p className="text-xs text-cyan-400">{c.game} · {c.type === 'CAMPAIGN' ? 'Campanha' : 'Liga'}</p>
          <p className="mt-1 text-xs text-polar-500">
            Mestre: {c.leader.name} · {c._count.players} jogador(es) · {c._count.matches} partida(s)
          </p>
        </div>
        <ChevronRight size={18} className="shrink-0 text-polar-500" />
      </Link>
      <CampaignDeleteButton id={c.id} title={c.title} />
    </li>
  );

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white">Campanhas & Ligas</h1>
          <p className="mt-1 text-sm text-polar-400">
            Membros propõem, a administração aprova, o mestre monta e a administração publica.
          </p>
        </div>
        <Link href="/admin/campanhas/nova" className="inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-4 py-2 text-sm font-semibold text-navy-950 hover:bg-cyan-400">
          <Plus size={16} /> Nova campanha
        </Link>
      </div>

      {todo.length > 0 && (
        <section className="mb-8">
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-amber-400">Precisa da sua ação ({todo.length})</h2>
          <ul className="space-y-2">{todo.map((c) => <Row key={c.id} c={c} />)}</ul>
        </section>
      )}

      <section>
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-polar-400">Todas</h2>
        {rest.length === 0 ? (
          <div className="rounded-xl border border-navy-800 bg-navy-900/30 p-12 text-center">
            <Trophy className="mx-auto h-10 w-10 text-polar-600" />
            <p className="mt-3 text-polar-400">Nenhuma campanha</p>
          </div>
        ) : (
          <ul className="space-y-2">{rest.map((c) => <Row key={c.id} c={c} />)}</ul>
        )}
      </section>
    </div>
  );
}
