import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { prisma } from '@/lib/db';
import { CampaignForm } from '@/components/campaigns/campaign-form';
import { EMPTY_CAMPAIGN } from '@/lib/campaign-form-data';

export const dynamic = 'force-dynamic';

/** Admin: criar campanha já aprovada, escolhendo o mestre entre os membros ativos. */
export default async function NovaCampanhaPage() {
  const members = await prisma.member
    .findMany({ where: { active: true }, orderBy: { name: 'asc' }, select: { id: true, name: true } })
    .catch(() => []);

  return (
    <div>
      <Link href="/admin/campanhas" className="mb-2 inline-flex items-center gap-2 text-sm text-polar-400 hover:text-cyan-400">
        <ArrowLeft size={14} /> Campanhas
      </Link>
      <h1 className="mb-6 text-2xl font-bold text-white">Nova campanha / liga</h1>
      <div className="rounded-xl border border-navy-800 bg-navy-900/50 p-6">
        <CampaignForm initial={EMPTY_CAMPAIGN} mode="create" members={members} />
      </div>
    </div>
  );
}
