import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { prisma } from '@/lib/db';
import { CampaignManageView } from '@/components/campaigns/campaign-manage-view';

export const dynamic = 'force-dynamic';

/** Admin: gestão completa da campanha (aprovação, publicação, emergência, auditoria). */
export default async function AdminCampanhaPage({ params, searchParams }: { params: { id: string }; searchParams: { aba?: string } }) {
  const [campaign, members] = await Promise.all([
    prisma.campaign
      .findUnique({
        where: { id: params.id },
        include: {
          leader: { select: { name: true } },
          rounds: { orderBy: { number: 'asc' } },
          notices: { orderBy: { createdAt: 'desc' } },
        },
      })
      .catch(() => null),
    prisma.member.findMany({ where: { active: true }, orderBy: { name: 'asc' }, select: { id: true, name: true } }).catch(() => []),
  ]);
  if (!campaign) notFound();

  return (
    <div>
      <Link href="/admin/campanhas" className="mb-2 inline-flex items-center gap-2 text-sm text-polar-400 hover:text-cyan-400">
        <ArrowLeft size={14} /> Campanhas
      </Link>
      <CampaignManageView campaign={campaign} isAdmin tab={searchParams.aba} members={members} />
    </div>
  );
}
