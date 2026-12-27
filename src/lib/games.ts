/**
 * Jogos usados em campanhas/ligas. `Campaign.game` é texto livre no banco;
 * `canonicalGame` junta variações ("40k", "Warhammer 40.000") num nome só,
 * para o ranking de winrate por jogo.
 */
export const GAMES = [
  'Warhammer 40K',
  'Kill Team',
  'Age of Sigmar',
  'Horus Heresy',
  'Necromunda',
  'Blood Bowl',
  'Warcry',
  'Star Wars: Legion',
  'Star Wars: Shatterpoint',
  'Bolt Action',
] as const;

const ALIASES: [RegExp, string][] = [
  [/^(warhammer\s*)?40\s*(k|\.?000)$/i, 'Warhammer 40K'],
  [/^w(h)?40k$/i, 'Warhammer 40K'],
  [/^kill\s*team$/i, 'Kill Team'],
  [/^(warhammer\s*)?(age\s*of\s*sigmar|aos)$/i, 'Age of Sigmar'],
  [/^(the\s*)?horus\s*heresy$/i, 'Horus Heresy'],
];

export function canonicalGame(game: string): string {
  const clean = game.trim().replace(/\s+/g, ' ');
  for (const [re, name] of ALIASES) if (re.test(clean)) return name;
  const known = GAMES.find((g) => g.toLowerCase() === clean.toLowerCase());
  return known ?? clean;
}
