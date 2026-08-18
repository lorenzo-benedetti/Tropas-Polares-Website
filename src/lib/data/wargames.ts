export interface Wargame {
  slug: string;
  name: string;
  shortName: string;
  description: string;
  universe: string;
  howToPlay: string;
  players: number;
  scale: string;
  manufacturer: string;
  coverColor: string;
  featured?: boolean;
}

export const WARGAMES_DATA: Wargame[] = [
  {
    slug: 'warhammer-40000',
    name: 'Warhammer 40.000',
    shortName: 'WH 40K',
    description:
      'O maior wargame de ficção científica do mundo. Batalhas épicas no sombrio futuro do 41º milênio, onde a humanidade luta pela sobrevivência contra horrores inimagináveis. Com centenas de unidades, veículos e personagens lendários, cada partida conta uma história única de guerra e heroísmo.',
    universe:
      'No distante 41º milênio, o Imperium da Humanidade se estende por milhões de mundos, governado pelo Imperador Imortal em seu Trono Dourado. A humanidade enfrenta ameaças de todos os lados — os Orks selvagens, os enigmáticos Aeldari, os implacáveis Necrons, os devoradores Tiranídeos e as forças corruptoras do Caos. Os Space Marines, guerreiros geneticamente aprimorados, são a primeira linha de defesa da humanidade neste universo onde há apenas guerra.',
    howToPlay:
      'Jogado com miniaturas em escala 28mm sobre uma mesa com terrenos. Cada jogador comanda um exército construído com pontos. As rodadas alternam entre movimento, tiro e combate corpo a corpo, utilizando dados D6. Uma partida típica dura entre 2-3 horas. Existem modos narrativos, pareados e competitivos.',
    players: 2,
    scale: '28mm',
    manufacturer: 'Games Workshop',
    coverColor: 'from-red-900/30 to-orange-900/20',
    featured: true,
  },
  {
    slug: 'kill-team',
    name: 'Kill Team',
    shortName: 'Kill Team',
    description:
      'Combates de esquadrão tático no universo Warhammer 40.000. Times pequenos de operadores de elite em missões rápidas e letais. Cada miniatura importa — posicionamento, cobertura e sinergia de equipe decidem a vitória.',
    universe:
      'O mesmo universo sombrio de Warhammer 40K, mas focado em operações de pequena escala. Esquadrões de elite conduzem infiltrações, sabotagens, assassinatos e resgates atrás das linhas inimigas. Cada operativo tem papel e equipamento específicos.',
    howToPlay:
      'Jogado com 6-14 miniaturas por lado em tabuleiros menores. Sistema de ativação alternada — cada jogador ativa uma miniatura por vez. Ações incluem mover, atirar, lutar e ações especiais. Missões com objetivos variados. Partidas rápidas de 45-60 minutos.',
    players: 2,
    scale: '28mm',
    manufacturer: 'Games Workshop',
    coverColor: 'from-violet-900/30 to-pink-900/20',
    featured: true,
  },
  {
    slug: 'age-of-sigmar',
    name: 'Warhammer Age of Sigmar',
    shortName: 'AoS',
    description:
      'O principal wargame de fantasia da Games Workshop. Batalhas grandiosas nos Reinos Mortais com exércitos fantásticos — desde guerreiros celestiais até hordas de mortos-vivos. Sistema dinâmico com habilidades heroicas e magia devastadora.',
    universe:
      'Os Reinos Mortais são oito planos de existência criados após a destruição do Mundo-que-Foi. Sigmar, o Deus-Rei, forjou os Stormcast Eternals — almas de heróis reforjadas em guerreiros imortais — para combater as forças de Nagash (Deus da Morte), os Deuses do Caos e outras ameaças. Cada Reino tem características únicas: Aqshy é o reino do fogo, Ghyran da vida, Shyish da morte.',
    howToPlay:
      'Sistema de turnos alternados com fases de heróis, movimento, tiro e combate. Exércitos são montados por pontos. As batalhas usam objetivos e cenários que dão contexto narrativo. O sistema de Comando permite ações especiais que viram o jogo. Partidas duram 1.5-2.5 horas.',
    players: 2,
    scale: '28mm',
    manufacturer: 'Games Workshop',
    coverColor: 'from-blue-900/30 to-purple-900/20',
    featured: true,
  },
  {
    slug: 'warcry',
    name: 'Warcry',
    shortName: 'Warcry',
    description:
      'Combates rápidos de warband nos Reinos Mortais. Bandos de guerreiros lutam pela glória em arenas mortais. Sistema simples e dinâmico com muita verticalidade nos cenários e ação cinematográfica.',
    universe:
      'Ambientado nas terras selvagens dos Reinos Mortais de Age of Sigmar. Warbands de todas as facções — desde cultistas do Caos até rangers Stormcast — competem em rituais de combate e disputas territoriais nos cantos mais perigosos do mundo.',
    howToPlay:
      'Warband de 3-15 miniaturas. Ativação alternada com sistema de dados de batalha que determinam habilidades especiais disponíveis no turno. Cenários com muita verticalidade (plataformas, ruínas). Partidas de 30-45 minutos.',
    players: 2,
    scale: '28mm',
    manufacturer: 'Games Workshop',
    coverColor: 'from-rose-900/30 to-orange-900/20',
  },
  {
    slug: 'trench-crusade',
    name: 'Trench Crusade',
    shortName: 'Trench Crusade',
    description:
      'Wargame de escaramuça ambientado em uma Primeira Guerra Mundial alternativa onde o Céu e o Inferno se manifestaram nas trincheiras. Anjos caídos, demônios e soldados fanáticos lutam em um conflito apocalíptico entre fé e heresia.',
    universe:
      'Em 1914, as portas do Inferno se abriram nas trincheiras da Grande Guerra. Agora a humanidade luta uma guerra em duas frentes — contra si mesma e contra forças sobrenaturais. A Igreja ergue cruzados blindados e exorcistas, enquanto cultistas invocam demônios e horrores indescritíveis. Cada facção mistura estética da WWI com horror gótico-religioso.',
    howToPlay:
      'Jogo de escaramuça com warbands pequenos (5-15 modelos). Sistema d20 com mecânicas de ativação alternada. Forte componente vertical com trincheiras, ruínas e terra de ninguém. Regras gratuitas disponíveis online. Partidas de 45-90 minutos.',
    players: 2,
    scale: '28-32mm',
    manufacturer: 'Mike Franchina / Red Nebula',
    coverColor: 'from-amber-900/30 to-red-900/20',
    featured: true,
  },
  {
    slug: 'marvel-crisis-protocol',
    name: 'Marvel Crisis Protocol',
    shortName: 'MCP',
    description:
      'Monte sua equipe de super-heróis e vilões Marvel em combates táticos de escaramuça. Avengers, X-Men, Guardiões da Galáxia e muito mais em batalhas cinematográficas com terrenos destrutíveis.',
    universe:
      'O universo Marvel com todos os seus heróis e vilões icônicos. Spider-Man, Wolverine, Thanos, Magneto e dezenas de outros personagens formam equipes lideradas por seus capitães. O cenário urbano é parte da ação — postes, carros e prédios podem ser arremessados como armas.',
    howToPlay:
      'Cada jogador monta um esquadrão de heróis/vilões com pontos de ameaça. Ativação alternada de personagens. Cada personagem tem poderes únicos e superpoderes que custam energia. Terrenos são interativos e destrutíveis. Missões com objetivos variados. Partidas de 60-90 minutos.',
    players: 2,
    scale: '35mm',
    manufacturer: 'Atomic Mass Games',
    coverColor: 'from-red-900/30 to-blue-900/20',
    featured: true,
  },
  {
    slug: 'star-wars-legion',
    name: 'Star Wars: Legion',
    shortName: 'SW Legion',
    description:
      'Comande exércitos icônicos da saga Star Wars em combates terrestres épicos. Com sistema de ordens que simula a neblina da guerra e mecânicas cinematográficas, cada partida recria as batalhas dos filmes.',
    universe:
      'A Galáxia muito, muito distante — abrangendo as Guerras Clônicas (República vs Separatistas) e a Guerra Civil Galáctica (Rebeldes vs Império). Líderes como Darth Vader, Luke Skywalker, General Grievous e Obi-Wan Kenobi comandam tropas no campo de batalha.',
    howToPlay:
      'Cada turno, jogadores selecionam ordens secretamente para suas unidades. Unidades sem ordens são ativadas aleatoriamente, simulando o caos da batalha. O sistema usa dados customizados para ataque e defesa. Terrenos e cobertura são essenciais. Partidas duram 1.5-2 horas.',
    players: 2,
    scale: '35mm',
    manufacturer: 'Atomic Mass Games',
    coverColor: 'from-emerald-900/30 to-cyan-900/20',
    featured: true,
  },
  {
    slug: 'specter-operations',
    name: 'Spectre Operations',
    shortName: 'Specter',
    description:
      'Wargame tático moderno de operações especiais. Simula combates contemporâneos com forças especiais, insurgentes, PMCs e operações clandestinas em cenários realistas do século XXI.',
    universe:
      'Conflitos modernos e contemporâneos — operações contraterrorismo, resgate de reféns, guerra assimétrica e missões clandestinas. Fações incluem forças especiais ocidentais, milícias, PMCs (empresas militares privadas) e forças regulares de diversos países.',
    howToPlay:
      'Sistema de ativação por iniciativa com mecânicas de supressão realistas. Cada miniatura representa um operador individual. Regras para veículos, helicópteros e equipamentos modernos. Foco em tática e posicionamento. Partidas de 1-2 horas.',
    players: 2,
    scale: '28mm',
    manufacturer: 'Spectre Miniatures',
    coverColor: 'from-slate-800/30 to-green-900/20',
  },
  {
    slug: 'bolt-action',
    name: 'Bolt Action',
    shortName: 'Bolt Action',
    description:
      'O principal wargame da Segunda Guerra Mundial. Combates táticos com infantaria, veículos blindados e artilharia em cenários históricos. Sistema de pinos simula a supressão e o estresse do combate real.',
    universe:
      'A Segunda Guerra Mundial (1939-1945), cobrindo todos os teatros de operação. Da Normandia a Stalingrado, do Norte da África ao Pacífico. Exércitos disponíveis incluem EUA, Reino Unido, Alemanha, URSS, Japão, Itália, França e mais.',
    howToPlay:
      'Sistema de ativação por dados — dados de ordem são puxados aleatoriamente de um saco, alternando entre jogadores de forma imprevisível. Cada unidade pode receber ordens de avanço, corrida, tiro, emboscada ou rally. O sistema de pinos penaliza unidades sob fogo. Partidas duram 2-3 horas.',
    players: 2,
    scale: '28mm',
    manufacturer: 'Warlord Games',
    coverColor: 'from-amber-900/30 to-green-900/20',
    featured: true,
  },
  {
    slug: 'saga',
    name: 'SAGA',
    shortName: 'SAGA',
    description:
      'Wargame histórico de escaramuça que cobre diversas eras — da Era Viking à Idade das Cruzadas. Sistema único de dados de SAGA que representam as táticas e o espírito de cada facção.',
    universe:
      'História real abrangendo múltiplas eras: Era Viking, Cruzadas, Era das Invasões, Império Romano tardio e mais. Cada facção tem tabuleiro de batalha próprio que reflete sua cultura e modo de guerra — vikings agressivos, anglo-saxões defensivos, normandos montados.',
    howToPlay:
      'Exércitos pequenos (30-70 miniaturas) organizados em unidades. No início de cada turno, dados SAGA são rolados e alocados no tabuleiro de batalha da facção, ativando habilidades especiais e ordens. Sistema elegante que cria decisões táticas profundas com regras simples. Partidas de 1-2 horas.',
    players: 2,
    scale: '28mm',
    manufacturer: 'Studio Tomahawk',
    coverColor: 'from-stone-800/30 to-amber-900/20',
  },
  {
    slug: 'quar',
    name: 'This Quar\'s War',
    shortName: 'Quar',
    description:
      'Wargame com criaturas anteater-like em um conflito estilo Primeira Guerra Mundial. Estética única dieselpunk com trincheiras, tanques primitivos e uma guerra sem fim entre nações de Quar.',
    universe:
      'O mundo de Alwyd é habitado pelos Quar — criaturas parecidas com tamanduás que vivem em uma guerra perpétua há gerações. A tecnologia lembra a WWI com toques dieselpunk: tratores de guerra, aeronaves rudimentares e trincheiras intermináveis. Múltiplas nações com culturas e doutrinas militares distintas.',
    howToPlay:
      'Sistema de ativação com cartas que determina a ordem das ações. Unidades de infantaria, veículos e suporte. Mecânicas de moral e fadiga refletem o peso da guerra interminável. Miniaturas com charme e personalidade únicos. Partidas de 1-2 horas.',
    players: 2,
    scale: '28mm',
    manufacturer: 'Zombiesmith',
    coverColor: 'from-yellow-900/30 to-stone-800/20',
  },
  {
    slug: 'forsaken-gods',
    name: 'Forsaken Gods',
    shortName: 'Forsaken Gods',
    description:
      'Wargame de fantasia sombria onde deuses abandonaram o mundo e seus seguidores lutam com os restos de poder divino. Escaramuça com warbands únicos em um cenário dark fantasy original.',
    universe:
      'Um mundo onde os deuses existiam de forma tangível mas abandonaram seus fiéis, deixando para trás fragmentos de poder divino. Facções de mortais, mortos-vivos, criaturas corrompidas e últimos devotos lutam pelo controle desses vestígios divinos em um mundo em colapso.',
    howToPlay:
      'Jogo de escaramuça com warbands pequenos. Sistema de ativação alternada com mecânicas de recursos divinos que diminuem ao longo da partida. Cenários narrativos com progressão de campanha. Partidas de 45-90 minutos.',
    players: 2,
    scale: '28-32mm',
    manufacturer: 'Forsaken Gods Studio',
    coverColor: 'from-indigo-900/30 to-slate-900/20',
  },
];

export function getWargameBySlug(slug: string): Wargame | undefined {
  return WARGAMES_DATA.find((w) => w.slug === slug);
}

export function getAllWargameSlugs(): string[] {
  return WARGAMES_DATA.map((w) => w.slug);
}

export function getFeaturedWargames(): Wargame[] {
  return WARGAMES_DATA.filter((w) => w.featured);
}
