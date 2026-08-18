'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { Sword, ChevronRight } from 'lucide-react';
import Link from 'next/link';

const SHOWCASE_GAMES = [
  {
    id: 'wh40k',
    name: 'Warhammer 40.000',
    shortName: 'WH 40K',
    summary:
      'O maior wargame de ficção científica do mundo. Batalhas épicas no sombrio futuro do 41º milênio, onde a humanidade luta pela sobrevivência contra horrores inimagináveis através do Imperium.',
    color: 'from-red-500/20 to-orange-500/10',
    slug: 'warhammer-40000',
  },
  {
    id: 'kill-team',
    name: 'Kill Team',
    shortName: 'Kill Team',
    summary:
      'Combates de esquadrão tático no universo 40K. Times pequenos de operadores de elite em missões rápidas e letais. Cada miniatura importa — posicionamento e sinergia decidem a vitória.',
    color: 'from-violet-500/20 to-pink-500/10',
    slug: 'kill-team',
  },
  {
    id: 'aos',
    name: 'Age of Sigmar',
    shortName: 'AoS',
    summary:
      'Wargame de fantasia com batalhas grandiosas nos Reinos Mortais. Stormcast Eternals, elfos, orruks e forças do Caos disputam o domínio em um universo de magia e guerra.',
    color: 'from-blue-500/20 to-purple-500/10',
    slug: 'age-of-sigmar',
  },
  {
    id: 'trench-crusade',
    name: 'Trench Crusade',
    shortName: 'Trench Crusade',
    summary:
      'Primeira Guerra Mundial alternativa onde Céu e Inferno se manifestaram nas trincheiras. Anjos caídos, demônios e cruzados blindados em um conflito apocalíptico entre fé e heresia.',
    color: 'from-amber-500/20 to-red-500/10',
    slug: 'trench-crusade',
  },
  {
    id: 'mcp',
    name: 'Marvel Crisis Protocol',
    shortName: 'MCP',
    summary:
      'Monte sua equipe de super-heróis e vilões Marvel em combates táticos. Avengers, X-Men, Guardiões e mais em batalhas cinematográficas com terrenos destrutíveis.',
    color: 'from-red-500/20 to-blue-500/10',
    slug: 'marvel-crisis-protocol',
  },
  {
    id: 'legion',
    name: 'Star Wars: Legion',
    shortName: 'SW Legion',
    summary:
      'Comande exércitos na Galáxia muito, muito distante. Stormtroopers, Rebeldes, Clones e Droides em combates terrestres táticos com o tema Star Wars.',
    color: 'from-emerald-500/20 to-cyan-500/10',
    slug: 'star-wars-legion',
  },
  {
    id: 'bolt-action',
    name: 'Bolt Action',
    shortName: 'Bolt Action',
    summary:
      'O principal wargame da Segunda Guerra Mundial. Infantaria, tanques e artilharia em cenários históricos realistas com sistema de ativação imprevisível por dados de ordem.',
    color: 'from-amber-500/20 to-green-500/10',
    slug: 'bolt-action',
  },
];

export function WargameShowcase() {
  const [activeIndex, setActiveIndex] = useState(0);
  const activeGame = SHOWCASE_GAMES[activeIndex]!;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left - Game names */}
      <div className="lg:col-span-4">
        <div className="flex flex-row gap-2 overflow-x-auto pb-2 lg:flex-col lg:gap-1 lg:overflow-x-visible lg:pb-0">
          {SHOWCASE_GAMES.map((game, index) => (
            <button
              key={game.id}
              onClick={() => setActiveIndex(index)}
              className={cn(
                'flex items-center gap-3 whitespace-nowrap rounded-lg px-4 py-3 text-left text-sm font-medium transition-all duration-200 lg:w-full',
                activeIndex === index
                  ? 'bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 shadow-sm'
                  : 'border border-transparent text-polar-400 hover:bg-white/5 hover:text-white',
              )}
            >
              <Sword className={cn(
                'h-4 w-4 flex-shrink-0 transition-colors',
                activeIndex === index ? 'text-cyan-400' : 'text-polar-600',
              )} />
              <span className="hidden lg:inline">{game.name}</span>
              <span className="lg:hidden">{game.shortName}</span>
              {activeIndex === index && (
                <ChevronRight className="ml-auto hidden h-4 w-4 lg:block" />
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Right - Game content */}
      <div className="lg:col-span-8">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeGame.id}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className={cn(
              'relative overflow-hidden rounded-xl border border-navy-800 bg-gradient-to-br p-6 lg:p-8',
              activeGame.color,
            )}
          >
            <div className="absolute inset-0 opacity-5">
              <div className="h-full w-full bg-gradient-to-br from-cyan-400 to-transparent" />
            </div>

            <div className="relative z-10">
              <h3 className="font-display text-2xl font-bold text-white lg:text-3xl">
                {activeGame.name}
              </h3>

              <p className="mt-4 text-base leading-relaxed text-polar-300 lg:text-lg">
                {activeGame.summary}
              </p>

              <div className="mt-6">
                <Link
                  href={`/wargames/${activeGame.slug}`}
                  className="inline-flex items-center gap-2 rounded-lg bg-cyan-500/10 border border-cyan-500/30 px-4 py-2 text-sm font-medium text-cyan-400 transition-all hover:bg-cyan-500/20 hover:border-cyan-400"
                >
                  Saiba mais sobre {activeGame.shortName}
                  <ChevronRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
