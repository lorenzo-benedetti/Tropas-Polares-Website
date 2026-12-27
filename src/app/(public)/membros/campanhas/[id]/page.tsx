import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import type { Metadata } from 'next';
import { prisma } from '@/lib/db';
import { Container } from '@/components/ui';
import { getGoogleIdentity } from '@/lib/identity';
import { CampaignManageView } from '@/components/campaigns/campaign-manage-view';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Minha campanha', robots: { index: false } };

/** Área do membro: o mestre gerencia a própria campanha/liga. */
export default async function MemberCampaignPage({ params, searchParams }: { params: { id: string }; searchParams: { aba?: string } }) {
  const identity = await getGoogleIdentity().catch(() => null);
  if (!identity?.member) redirect('/membros/login');

  const campaign = await prisma.campaign
    .findUnique({
      where: { id: params.id },
      include: {
        leader: { select: { name: true } },
        rounds: { orderBy: { number: 'asc' } },
        notices: { orderBy: { createdAt: 'desc' } },
      },
    })
    .catch(() => null);
  if (!campaign || campaign.leaderId !== identity.member.id) notFound();

  return (
    <section className="py-10">
      <Container>
        <Link href="/membros" className="mb-3 inline-flex items-center gap-2 text-sm text-polar-400 hover:text-cyan-400">
          <ArrowLeft size={14} /> Área do membro
        </Link>
        <CampaignManageView campaign={campaign} isAdmin={false} tab={searchParams.aba} />
      </Container>
    </section>
  );
}
