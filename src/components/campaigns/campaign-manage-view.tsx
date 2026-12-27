import { ExternalLink } from 'lucide-react';
import type { Campaign, CampaignNotice, CampaignRound } from '@prisma/client';
import { Badge, Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui';
import { AuditLogList } from '@/components/admin/audit-log-list';
import { campaignStage } from '@/lib/campaigns';
import { campaignToFormData } from '@/lib/campaign-form-data';
import { CampaignForm } from './campaign-form';
import { CampaignRoundsManager } from './campaign-rounds-manager';
import { CampaignNoticesManager } from './campaign-notices-manager';
import { CampaignPlayersManager } from './campaign-players-manager';
import { CampaignMatchesManager } from './campaign-matches-manager';
import { CampaignStageBar } from './campaign-stage-bar';

export const MANAGE_TABS = ['informacoes', 'rodadas', 'avisos', 'inscritos', 'partidas', 'auditoria'] as const;

const STATUS_LABEL = { UPCOMING: 'Em breve', ACTIVE: 'Em andamento', FINISHED: 'Encerrada' } as const;

interface Props {
  campaign: Campaign & { rounds: CampaignRound[]; notices: CampaignNotice[]; leader: { name: string } };
  isAdmin: boolean;
  tab?: string;
  /** Membros ativos (só admin: escolher mestre, incluir jogador). */
  members?: { id: string; name: string }[];
}

/** Painel de gestão da campanha (mestre na área do membro; admin no painel). */
export function CampaignManageView({ campaign, isAdmin, tab, members }: Props) {
  const stage = campaignStage(campaign);
  const approved = campaign.approvalStatus === 'APPROVED';
  const current = MANAGE_TABS.includes(tab as (typeof MANAGE_TABS)[number]) ? (tab as string) : 'informacoes';

  const rounds = campaign.rounds.map((r) => ({
    id: r.id,
    number: r.number,
    title: r.title,
    description: r.description,
    startsAt: r.startsAt.toISOString(),
    endsAt: r.endsAt?.toISOString() ?? null,
    closedAt: r.closedAt?.toISOString() ?? null,
  }));
  const notices = campaign.notices.map((n) => ({
    id: n.id,
    title: n.title,
    body: n.body,
    authorName: n.authorName,
    createdAt: n.createdAt.toISOString(),
  }));

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white">{campaign.title}</h1>
          <p className="mt-1 text-sm text-polar-400">
            {campaign.type === 'LEAGUE' ? 'Liga' : 'Campanha'} · {campaign.game} · Mestre: {campaign.leader.name}
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Badge variant={campaign.status === 'ACTIVE' ? 'success' : campaign.status === 'UPCOMING' ? 'warning' : 'default'}>
              {STATUS_LABEL[campaign.status]}
            </Badge>
            <Badge variant={campaign.registrationOpen ? 'info' : 'default'}>
              {campaign.registrationOpen ? 'Inscrições abertas' : 'Inscrições fechadas'}
            </Badge>
          </div>
        </div>
        {campaign.published && (
          <a href={`/campanhas/${campaign.slug}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sm text-cyan-400 hover:text-cyan-300">
            Ver no site <ExternalLink size={14} />
          </a>
        )}
      </div>

      <div className="mb-6">
        <CampaignStageBar
          campaignId={campaign.id}
          stage={stage}
          isAdmin={isAdmin}
          leaderName={campaign.leader.name}
          rejectionReason={campaign.rejectionReason}
          publishRequestedAt={campaign.publishRequestedAt?.toISOString() ?? null}
        />
      </div>

      {!approved && !isAdmin ? (
        <div className="rounded-xl border border-navy-800 bg-navy-900/50 p-6 text-sm text-polar-300">
          <p className="font-medium text-white">Sua proposta</p>
          <p className="mt-2 whitespace-pre-line">{campaign.description}</p>
          <p className="mt-4 text-xs text-polar-500">Depois da aprovação, você monta lore, regras, pontuação, rodadas e avisos aqui.</p>
        </div>
      ) : (
        <Tabs defaultValue={current} className="w-full">
          <TabsList className="mb-6 flex-wrap">
            <TabsTrigger value="informacoes">Informações</TabsTrigger>
            <TabsTrigger value="rodadas">Rodadas</TabsTrigger>
            <TabsTrigger value="avisos">Avisos</TabsTrigger>
            <TabsTrigger value="inscritos">Inscritos</TabsTrigger>
            <TabsTrigger value="partidas">Partidas</TabsTrigger>
            <TabsTrigger value="auditoria">Auditoria</TabsTrigger>
          </TabsList>

          <TabsContent value="informacoes">
            <div className="rounded-xl border border-navy-800 bg-navy-900/50 p-6">
              <CampaignForm initial={campaignToFormData(campaign)} mode={isAdmin ? 'admin' : 'member'} members={members} />
            </div>
          </TabsContent>
          <TabsContent value="rodadas">
            <CampaignRoundsManager campaignId={campaign.id} status={campaign.status} published={campaign.published} isAdmin={isAdmin} rounds={rounds} />
          </TabsContent>
          <TabsContent value="avisos">
            <CampaignNoticesManager campaignId={campaign.id} notices={notices} published={campaign.published} />
          </TabsContent>
          <TabsContent value="inscritos">
            <CampaignPlayersManager campaignId={campaign.id} members={isAdmin ? members : undefined} />
          </TabsContent>
          <TabsContent value="partidas">
            <CampaignMatchesManager campaignId={campaign.id} rounds={rounds.map((r) => ({ id: r.id, number: r.number }))} />
          </TabsContent>
          <TabsContent value="auditoria">
            <AuditLogList campaignId={campaign.id} />
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}
