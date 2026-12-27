/**
 * Classificação de campanhas/ligas, calculada a partir das partidas CONFIRMADAS.
 * Seguro para servidor e navegador (sem acesso ao banco).
 */

export type ScoringMode = 'POINTS' | 'WINS' | 'WINRATE';

export const SCORING_MODES: { value: ScoringMode; label: string; help: string }[] = [
  { value: 'POINTS', label: 'Pontos', help: 'Pontos por vitória, empate e derrota (definidos pelo mestre).' },
  { value: 'WINS', label: 'Vitórias', help: 'Quem tem mais vitórias fica na frente.' },
  { value: 'WINRATE', label: 'Winrate', help: 'Percentual de vitórias (vitórias ÷ partidas).' },
];

export function isScoringMode(value: unknown): value is ScoringMode {
  return value === 'POINTS' || value === 'WINS' || value === 'WINRATE';
}

export interface ScoringConfig {
  scoringMode: string;
  pointsWin: number;
  pointsDraw: number;
  pointsLoss: number;
}

export interface StandingPlayer {
  memberId: string;
  name: string;
  faction: string | null;
}

export interface StandingMatch {
  player1Id: string;
  player2Id: string;
  winnerId: string | null;
  confirmed: boolean;
}

export interface StandingRow extends StandingPlayer {
  played: number;
  wins: number;
  draws: number;
  losses: number;
  points: number;
  /** 0..1 (vitórias ÷ partidas) */
  winrate: number;
}

export function tally(memberId: string, matches: StandingMatch[]) {
  let wins = 0;
  let draws = 0;
  let losses = 0;
  for (const m of matches) {
    if (!m.confirmed || (m.player1Id !== memberId && m.player2Id !== memberId)) continue;
    if (!m.winnerId) draws++;
    else if (m.winnerId === memberId) wins++;
    else losses++;
  }
  const played = wins + draws + losses;
  return { wins, draws, losses, played, winrate: played ? wins / played : 0 };
}

export function computeStandings(players: StandingPlayer[], matches: StandingMatch[], config: ScoringConfig): StandingRow[] {
  const rows: StandingRow[] = players.map((p) => {
    const t = tally(p.memberId, matches);
    return { ...p, ...t, points: t.wins * config.pointsWin + t.draws * config.pointsDraw + t.losses * config.pointsLoss };
  });

  const byName = (a: StandingRow, b: StandingRow) => a.name.localeCompare(b.name, 'pt-BR');
  const mode = isScoringMode(config.scoringMode) ? config.scoringMode : 'POINTS';
  rows.sort((a, b) => {
    if (mode === 'POINTS') return b.points - a.points || b.winrate - a.winrate || b.played - a.played || byName(a, b);
    if (mode === 'WINS') return b.wins - a.wins || b.winrate - a.winrate || b.played - a.played || byName(a, b);
    // WINRATE: quem não jogou vai para o fim
    if ((a.played === 0) !== (b.played === 0)) return a.played === 0 ? 1 : -1;
    return b.winrate - a.winrate || b.played - a.played || b.wins - a.wins || byName(a, b);
  });
  return rows;
}

export function formatWinrate(value: number): string {
  return `${Math.round(value * 100)}%`;
}
