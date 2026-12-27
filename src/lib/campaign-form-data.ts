import type { Campaign } from '@prisma/client';

/** Valores do formulário de campanha (strings de input, seguros para o cliente). */
export interface CampaignFormValues {
  id?: string;
  title: string;
  type: 'CAMPAIGN' | 'LEAGUE';
  game: string;
  description: string;
  rules: string;
  lore: string;
  coverImage: string;
  startDate: string;
  endDate: string;
  duration: string;
  registrationOpen: boolean;
  maxPlayers: string;
  scoringMode: 'POINTS' | 'WINS' | 'WINRATE';
  pointsWin: string;
  pointsDraw: string;
  pointsLoss: string;
  // só admin
  published: boolean;
  status: 'UPCOMING' | 'ACTIVE' | 'FINISHED';
  leaderId: string;
}

export const EMPTY_CAMPAIGN: CampaignFormValues = {
  title: '',
  type: 'CAMPAIGN',
  game: 'Warhammer 40K',
  description: '',
  rules: '',
  lore: '',
  coverImage: '',
  startDate: '',
  endDate: '',
  duration: '',
  registrationOpen: true,
  maxPlayers: '',
  scoringMode: 'POINTS',
  pointsWin: '3',
  pointsDraw: '1',
  pointsLoss: '0',
  published: false,
  status: 'UPCOMING',
  leaderId: '',
};

const day = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : '');

export function campaignToFormData(c: Campaign): CampaignFormValues {
  return {
    id: c.id,
    title: c.title,
    type: c.type,
    game: c.game,
    description: c.description,
    rules: c.rules ?? '',
    lore: c.lore ?? '',
    coverImage: c.coverImage ?? '',
    startDate: day(c.startDate),
    endDate: day(c.endDate),
    duration: c.duration ?? '',
    registrationOpen: c.registrationOpen,
    maxPlayers: c.maxPlayers ? String(c.maxPlayers) : '',
    scoringMode: c.scoringMode === 'WINS' || c.scoringMode === 'WINRATE' ? c.scoringMode : 'POINTS',
    pointsWin: String(c.pointsWin),
    pointsDraw: String(c.pointsDraw),
    pointsLoss: String(c.pointsLoss),
    published: c.published,
    status: c.status,
    leaderId: c.leaderId,
  };
}
