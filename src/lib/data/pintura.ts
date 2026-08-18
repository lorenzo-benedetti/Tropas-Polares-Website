export interface PinturaPost {
  slug: string;
  title: string;
  category: 'tecnica' | 'dica' | 'tutorial';
  level: 'Iniciante' | 'Intermediário' | 'Avançado';
  summary: string;
  content: string;
  tips: string[];
  materials?: string[];
  coverColor: string;
}

export const PINTURA_DATA: PinturaPost[] = [
  {
    slug: 'basecoat',
    title: 'Basecoat — A Fundação de Tudo',
    category: 'tecnica',
    level: 'Iniciante',
    summary:
      'A primeira camada de tinta sobre o primer. Define as cores base da miniatura e serve como fundação para todas as técnicas seguintes.',
    content:
      'O basecoat é literalmente a base sobre a qual todo o resto é construído. Após aplicar o primer (spray preto, cinza ou branco), você aplica as cores principais da miniatura em camadas finas e uniformes. Um bom basecoat deve cobrir completamente o primer sem esconder os detalhes da escultura.\n\nA chave para um bom basecoat é a diluição. Tinta direto do pote é grossa demais — ela vai preencher detalhes e deixar marcas de pincel visíveis. Dilua com água ou medium até uma consistência de leite. Aplique 2-3 camadas finas, deixando cada uma secar completamente antes da próxima.\n\nA cor do primer influencia o resultado final. Primer preto dá sombras naturais mas exige mais camadas para cores claras. Primer branco facilita cores vivas mas não perdoa erros. Primer cinza (zenithal) é um meio-termo versátil que muitos pintores preferem.',
    tips: [
      'Dilua a tinta em 2-3 camadas finas ao invés de uma camada grossa',
      'Use primer cinza como meio-termo versátil para iniciantes',
      'Deixe cada camada secar completamente antes de aplicar a próxima',
      'Teste a consistência na unha antes de aplicar na miniatura',
      'Use um pincel grande (tamanho 2-3) para cobrir áreas amplas rapidamente',
    ],
    materials: ['Primer spray (preto, cinza ou branco)', 'Tintas acrílicas base', 'Pincel tamanho 2-3', 'Paleta úmida', 'Copo com água'],
    coverColor: 'from-slate-800/30 to-blue-900/20',
  },
  {
    slug: 'wash-shade',
    title: 'Wash & Shade — O Talento Líquido',
    category: 'tecnica',
    level: 'Iniciante',
    summary:
      'Tinta diluída que se acumula nas reentrâncias, criando sombras naturais e definindo detalhes automaticamente.',
    content:
      'Wash (ou shade) é uma tinta muito diluída com propriedades especiais que fazem ela fluir para as reentrâncias da miniatura. Quando seca, cria sombras naturais nos recuos e ao redor dos detalhes, dando profundidade instantânea à pintura. É frequentemente chamado de "liquid talent" porque transforma dramaticamente qualquer miniatura com mínimo esforço.\n\nExistem dois métodos principais de aplicação. O wash global cobre toda a miniatura — rápido mas pode escurecer superfícies planas indesejavelmente. O wash preciso (pin wash ou recess shade) aplica o wash apenas nas linhas e reentrâncias com um pincel fino, dando resultado mais limpo.\n\nApós o wash secar, a miniatura vai parecer "suja" nas superfícies planas. Isso é normal e é corrigido na próxima etapa (drybrush ou layering) que recupera os tons nas áreas elevadas. A cor do wash deve complementar o basecoat — wash marrom para peles e tons quentes, preto para metais e cores frias, azul para branco.',
    tips: [
      'Para resultado limpo, aplique apenas nas reentrâncias (pin wash)',
      'Não deixe o wash formar "poças" em superfícies planas',
      'Wash marrom para tons quentes, preto para frios, sépia para pele',
      'Espere secar completamente antes de continuar (pode levar 20+ min)',
      'Se errar, limpe rapidamente com pincel úmido antes de secar',
    ],
    materials: ['Washes/shades (Nuln Oil, Agrax Earthshade, Reikland Fleshshade)', 'Pincel médio para aplicação global', 'Pincel fino para pin wash'],
    coverColor: 'from-amber-900/30 to-brown-900/20',
  },
  {
    slug: 'drybrush',
    title: 'Drybrush — Highlights Rápidos',
    category: 'tecnica',
    level: 'Iniciante',
    summary:
      'Técnica de pincel seco que cria highlights rápidos ao depositar tinta apenas nas superfícies elevadas.',
    content:
      'Drybrush é uma das técnicas mais acessíveis e gratificantes para iniciantes. O conceito é simples: carregue o pincel com tinta, remova quase toda ela em papel toalha, e passe levemente sobre a miniatura. A pouca tinta restante no pincel se deposita apenas nas bordas e superfícies elevadas, criando highlights naturais.\n\nA chave é realmente ter muito pouca tinta no pincel. Após limpar no papel toalha, faça mais alguns passes até quase não sair tinta. Só então aplique na miniatura com movimentos leves em várias direções. É melhor fazer vários passes suaves do que um passe com tinta demais.\n\nDrybrush funciona especialmente bem em texturas (pelos, pedras, cota de malha, terrenos). Para superfícies lisas como armaduras, edge highlighting manual dá resultado mais refinado. Use pincéis velhos ou específicos para drybrush — a técnica desgasta as cerdas rapidamente.',
    tips: [
      'Menos tinta é sempre melhor — você pode adicionar mais passes',
      'Use pincéis velhos ou baratos, a técnica destrói cerdas',
      'Funciona melhor sobre superfícies texturizadas',
      'Movimentos em várias direções para cobertura uniforme',
      'Perfeito para terrenos, bases e texturas como pelo e cota de malha',
    ],
    materials: ['Pincel de drybrush (cerdas duras e chatas)', 'Tintas mais claras que o basecoat', 'Papel toalha para limpar excesso'],
    coverColor: 'from-emerald-900/30 to-teal-900/20',
  },
  {
    slug: 'layering',
    title: 'Layering — Transições Suaves',
    category: 'tecnica',
    level: 'Intermediário',
    summary:
      'Aplicação de camadas progressivamente mais claras para criar transições suaves de cor e volume realistas.',
    content:
      'Layering é a técnica que separa uma pintura "tabletop" de uma pintura realmente impressionante. Consiste em aplicar camadas progressivamente mais claras, cada uma cobrindo uma área menor que a anterior. O resultado são transições graduais que simulam como a luz incide sobre a superfície.\n\nO processo começa com o basecoat (tom médio ou sombra). A cada camada, você mistura um pouco de cor mais clara e aplica em uma área menor, concentrando-se nas superfícies que receberiam mais luz. Após 3-5 camadas, você terá uma transição suave do escuro (reentrâncias) ao claro (áreas expostas).\n\nA consistência da tinta é crucial — deve ser bem diluída (como leite desnatado) para que as bordas de cada camada sejam quase invisíveis. Paciência é fundamental: cada camada deve secar antes da próxima, e erros são difíceis de corrigir sem recomeçar. Comece praticando em capas e armaduras grandes antes de partir para áreas pequenas.',
    tips: [
      'Dilua a tinta até consistência de leite desnatado',
      'Cada camada deve ser menor que a anterior',
      'Trabalhe do escuro para o claro, 3-5 camadas',
      'Deixe cada camada secar completamente',
      'Pratique em superfícies grandes como capas e armaduras',
    ],
    materials: ['Tintas acrílicas (base + highlight progressivos)', 'Pincel de ponta fina (tamanho 1)', 'Paleta úmida', 'Medium para diluição'],
    coverColor: 'from-purple-900/30 to-indigo-900/20',
  },
  {
    slug: 'edge-highlighting',
    title: 'Edge Highlighting — Definição nas Bordas',
    category: 'tecnica',
    level: 'Intermediário',
    summary:
      'Pintar as bordas e arestas com cor mais clara para simular reflexo de luz e dar "pop" visual à miniatura.',
    content:
      'Edge highlighting é a técnica que faz armaduras brilharem e detalhes saltarem aos olhos. Consiste em passar uma linha fina de cor mais clara ao longo de todas as bordas e arestas da miniatura, simulando como a luz reflete em cantos afiados.\n\nA técnica usa a lateral do pincel, não a ponta. Com o pincel carregado levemente, passe ao longo da borda em um movimento suave e contínuo. A pressão determina a espessura da linha. Para bordas amplas, use mais pressão. Para linhas finas, mal toque a miniatura.\n\nExistem níveis de edge highlighting. O primeiro highlight usa uma cor um tom acima do basecoat e cobre todas as bordas. Um segundo highlight mais fino e claro nos cantos superiores e pontos focais adiciona mais profundidade. Alguns pintores fazem um terceiro highlight quase branco em pontos específicos.',
    tips: [
      'Use a lateral do pincel, não a ponta',
      'Movimento firme e contínuo ao longo da borda',
      'Primeiro highlight em todas as bordas, segundo apenas nos pontos altos',
      'Se a linha ficar grossa, corrija com a cor de base',
      'Pincel de ponta fina mas não muito longo (evita tremor)',
    ],
    materials: ['Pincel de ponta fina (tamanho 0 ou 1)', 'Cores progressivamente mais claras', 'Apoio de mão (para estabilidade)'],
    coverColor: 'from-cyan-900/30 to-blue-900/20',
  },
  {
    slug: 'wet-blending',
    title: 'Wet Blending — Gradientes Perfeitos',
    category: 'tecnica',
    level: 'Avançado',
    summary:
      'Misturar cores diretamente na miniatura enquanto úmidas para criar transições gradientes suaves e orgânicas.',
    content:
      'Wet blending é a arte de misturar duas ou mais cores diretamente na superfície da miniatura, criando gradientes perfeitos sem linhas visíveis entre as cores. É uma técnica avançada que exige velocidade e decisão, pois você precisa trabalhar antes que a tinta seque.\n\nO conceito é simples: aplique uma cor em uma extremidade e outra cor na extremidade oposta, então use um pincel limpo e úmido para misturá-las na zona intermediária. Na prática, requer timing preciso — tintas acrílicas secam rápido, especialmente em climas secos.\n\nPara facilitar, use um retardador (retarder medium) que estende o tempo de secagem. Ou use tintas com tempo de trabalho maior. Alguns pintores preferem trabalhar em seções pequenas. A quantidade de tinta também importa — muito pouca seca rápido demais, muita cria poças. É uma técnica que exige muita prática mas os resultados são incomparáveis.',
    tips: [
      'Use retardador para estender o tempo de trabalho',
      'Trabalhe rápido e com pinceladas decisivas',
      'Limpe o pincel entre cada mistura na zona de transição',
      'Pratique em superfícies grandes (capas, asas)',
      'Quantidade moderada de tinta — nem seca nem encharcada',
    ],
    materials: ['Tintas acrílicas', 'Retarder medium', 'Pincel macio de tamanho médio', 'Spray para manter superfície úmida'],
    coverColor: 'from-rose-900/30 to-violet-900/20',
  },
  {
    slug: 'non-metallic-metal',
    title: 'Non-Metallic Metal (NMM)',
    category: 'tecnica',
    level: 'Avançado',
    summary:
      'Simular reflexos metálicos usando apenas tintas não-metálicas para um efeito estilizado e impressionante.',
    content:
      'Non-Metallic Metal (NMM) é considerada uma das técnicas mais desafiadoras da pintura de miniaturas. Em vez de usar tintas metálicas (que brilham por terem partículas reflexivas), você simula o aspecto de metal usando apenas tintas regulares — pintando os reflexos e sombras exatamente como a luz se comportaria em uma superfície metálica.\n\nO segredo está no alto contraste e na colocação correta dos highlights. Metal reflete o ambiente ao redor, então os reflexos são muito mais brilhantes e as sombras muito mais escuras que em materiais opacos. Para aço, use tons de azul-cinza escuro até branco puro. Para ouro, vá de marrom escuro até amarelo claro/branco.\n\nEstude referências fotográficas de espadas, armaduras e objetos metálicos. Observe como o reflexo forma uma faixa brilhante que segue a curvatura da superfície. Essa faixa deve ter bordas relativamente definidas (não gradientes suaves como em tecido). O posicionamento do ponto de luz deve ser consistente em toda a miniatura.',
    tips: [
      'Estude referências fotográficas de objetos metálicos reais',
      'Alto contraste é essencial — escuro muito escuro, claro muito claro',
      'O reflexo segue a curvatura da superfície',
      'Mantenha a direção da luz consistente na miniatura inteira',
      'Comece com NMM em peças simples (espada reta) antes de curvas complexas',
    ],
    materials: ['Tons de cinza (do quase preto ao branco)', 'Tons de marrom/amarelo para NMM gold', 'Pincel fino', 'Referências fotográficas'],
    coverColor: 'from-gray-800/30 to-yellow-900/20',
  },
  {
    slug: 'object-source-lighting',
    title: 'Object Source Lighting (OSL)',
    category: 'tecnica',
    level: 'Avançado',
    summary:
      'Pintar o efeito de uma fonte de luz emanando de um objeto na miniatura, iluminando superfícies ao redor.',
    content:
      'Object Source Lighting (OSL) simula uma fonte de luz vindo de dentro da cena — um feitiço mágico, uma tocha, olhos brilhantes, ou uma arma de plasma. As superfícies próximas à fonte são iluminadas pela cor da luz, criando um efeito dramático e cinematográfico.\n\nPara funcionar, o OSL precisa de planejamento. Defina onde está a fonte de luz e qual sua cor e intensidade. Superfícies voltadas para a fonte recebem a cor da luz de forma mais intensa. Superfícies afastadas ou viradas não são afetadas. A intensidade diminui com a distância (lei do inverso do quadrado).\n\nO maior erro em OSL é exagerar. Em iluminação ambiente normal, as superfícies já têm suas cores. O OSL deve ser sutil o suficiente para parecer natural — geralmente um glaze (camada muito transparente) da cor da luz sobre as superfícies afetadas. Apenas o ponto mais próximo da fonte deve ter a cor da luz em intensidade total.',
    tips: [
      'Defina a fonte e seja consistente com a direção da luz',
      'A intensidade diminui com a distância da fonte',
      'Use glazes transparentes — menos é mais',
      'Funciona melhor com fundos escuros (contexto noturno)',
      'Teste primeiro em uma peça de prova antes da miniatura final',
    ],
    materials: ['Tintas fluorescentes ou saturadas para a fonte', 'Medium para glaze', 'Tintas normais para superfícies afetadas', 'Referências de iluminação'],
    coverColor: 'from-orange-900/30 to-yellow-900/20',
  },
];

export function getPinturaBySlug(slug: string): PinturaPost | undefined {
  return PINTURA_DATA.find((p) => p.slug === slug);
}

export function getAllPinturaSlugs(): string[] {
  return PINTURA_DATA.map((p) => p.slug);
}
