/**
 * Site-wide constants for Tropas Polares
 */

export const SITE_CONFIG = {
  name: 'Tropas Polares',
  description: 'Associação Curitibana de Tabletop Games & Miniaturismo',
  url: 'https://tropaspolares.com.br',
  address: {
    street: 'R. Mal. Deodoro, 2413',
    complement: 'Sobreloja 1',
    neighborhood: 'Alto da XV',
    city: 'Curitiba',
    state: 'PR',
    zip: '80045-235',
  },
  schedule: {
    day: 'Sábados',
    time: 'Consulte nossos eventos',
    note: 'Horários variam conforme o evento',
  },
  social: {
    instagram: 'https://instagram.com/tropaspolares',
    facebook: 'https://facebook.com/TropasPolares',
    whatsapp: 'https://wa.me/5541999999999', // Substituir pelo número real
  },
  googleMapsEmbed:
    'https://maps.google.com/maps?q=R.+Mal.+Deodoro,+2413+-+Alto+da+XV,+Curitiba+-+PR,+80045-235&t=&z=17&ie=UTF8&iwloc=&output=embed',
} as const;

export type NavLink = {
  label: string;
  href: string;
  children?: { label: string; href: string; description?: string }[];
};

export const NAV_LINKS: NavLink[] = [
  { label: 'Início', href: '/' },
  { label: 'Eventos', href: '/eventos' },
  {
    label: 'Comunidade',
    href: '#',
    children: [
      { label: 'Wargames', href: '/wargames', description: 'Jogos e universos que jogamos' },
      { label: 'Pintura', href: '/pintura', description: 'Técnicas e dicas de pintura' },
      { label: 'Campanhas', href: '/campanhas', description: 'Ligas e campanhas ativas' },
      { label: 'Notícias', href: '/noticias', description: 'Avisos e novidades do clube' },
    ],
  },
  { label: 'Galeria', href: '/galeria' },
  { label: 'Quem Somos', href: '/quem-somos' },
  { label: 'Contato', href: '/contato' },
  { label: 'Membros', href: '/membros/login' },
];

/**
 * Categorias essenciais da Galeria.
 * `GalleryImage.category` é uma String livre no banco, então registros antigos
 * continuam válidos: eles são mapeados para a categoria nova via LEGACY_GALLERY_CATEGORY_MAP.
 */
export const GALLERY_CATEGORIES = [
  { value: 'all', label: 'Todos' },
  { value: 'eventos', label: 'Eventos' },
  { value: 'workshops', label: 'Workshops' },
  { value: 'pintura', label: 'Pintura & Hobby' },
  { value: 'torneios', label: 'Torneios & Jogos' },
] as const;

export type GalleryCategoryValue = Exclude<(typeof GALLERY_CATEGORIES)[number]['value'], 'all'>;

export const GALLERY_CATEGORY_VALUES = GALLERY_CATEGORIES.filter((c) => c.value !== 'all').map(
  (c) => c.value,
) as [GalleryCategoryValue, ...GalleryCategoryValue[]];

export const DEFAULT_GALLERY_CATEGORY: GalleryCategoryValue = 'eventos';

/** Valores antigos (ou livres) gravados no banco -> categoria atual. */
const LEGACY_GALLERY_CATEGORY_MAP: Record<string, GalleryCategoryValue> = {
  miniaturas: 'pintura',
  pinturas: 'pintura',
  encontros: 'eventos',
  geral: 'eventos',
  instagram: 'eventos',
};

/** Normaliza qualquer valor salvo no banco para uma categoria atual. */
export function normalizeGalleryCategory(value: string | null | undefined): GalleryCategoryValue {
  const v = (value ?? '').trim().toLowerCase();
  if ((GALLERY_CATEGORY_VALUES as string[]).includes(v)) return v as GalleryCategoryValue;
  return LEGACY_GALLERY_CATEGORY_MAP[v] ?? DEFAULT_GALLERY_CATEGORY;
}

/** Todos os valores gravados no banco que pertencem a uma categoria atual (inclui legados). */
export function galleryCategoryDbValues(category: GalleryCategoryValue): string[] {
  const legacy = Object.entries(LEGACY_GALLERY_CATEGORY_MAP)
    .filter(([, target]) => target === category)
    .map(([key]) => key);
  return [category, ...legacy];
}

/**
 * CTA de destaque na Home (Inscrição do Parade).
 * Controle por variáveis de ambiente (Vercel > Settings > Environment Variables),
 * sem necessidade de migração:
 *  - NEXT_PUBLIC_PARADE_CTA_ENABLED = "false" desativa o CTA
 *  - NEXT_PUBLIC_PARADE_CTA_URL     = link do Google Forms / página do evento
 *  - NEXT_PUBLIC_PARADE_CTA_LABEL   = texto do botão
 *  - NEXT_PUBLIC_PARADE_CTA_TITLE   = título do banner
 *  - NEXT_PUBLIC_PARADE_CTA_SUBTITLE= linha de apoio
 */
export const PARADE_CTA = {
  enabled: process.env.NEXT_PUBLIC_PARADE_CTA_ENABLED !== 'false',
  url: process.env.NEXT_PUBLIC_PARADE_CTA_URL || '/parade-2027',
  label: process.env.NEXT_PUBLIC_PARADE_CTA_LABEL || 'Inscrever-se agora',
  title: process.env.NEXT_PUBLIC_PARADE_CTA_TITLE || 'Tropas Parade 2027 — Inscrições Abertas',
  subtitle:
    process.env.NEXT_PUBLIC_PARADE_CTA_SUBTITLE ||
    'Sábado, 5 de junho de 2027 · Sede do Tropas Polares, Curitiba',
} as const;

/**
 * Backdrop do Hero. Para trocar a imagem, defina NEXT_PUBLIC_HERO_BACKDROP_URL
 * ou coloque um arquivo em /public (ex: '/images/hero-backdrop.jpg') e use o caminho aqui.
 * Vazio = placeholder em gradiente.
 */
export const HERO_BACKDROP_URL: string = process.env.NEXT_PUBLIC_HERO_BACKDROP_URL || '';

/**
 * Destaques de fotos de eventos recentes na Home.
 * `image` vazio = placeholder. Aponte para um asset em /public ou URL da Galeria.
 */
export type HighlightAlbum = {
  title: string;
  /** Categoria ou data/formato exibido acima do título */
  subtitle: string;
  /** Texto curto opcional abaixo do título */
  description?: string;
  image: string;
  href: string;
};

export const HIGHLIGHT_ALBUMS: HighlightAlbum[] = [
  { title: 'Workshop Warhammer 40k', subtitle: 'Workshops', image: '', href: '/galeria' },
  { title: 'Encontro de Pintura', subtitle: 'Pintura & Hobby', image: '', href: '/galeria' },
  {
    title: 'GT Polar 2027 — Warhammer 40K',
    subtitle: '23 e 24 de Janeiro de 2027 · Invitational (32 convidados)',
    description:
      'O grande torneio anual de Warhammer 40K da Tropas Polares em Curitiba. Vagas exclusivas por convite da organização — acompanhe a cobertura e visitação.',
    image: '',
    href: '/wargames',
  },
];

export const CONTACT_TYPES = [
  { value: 'membro', label: 'Quero ser membro' },
  { value: 'duvida', label: 'Dúvida' },
  { value: 'parceria', label: 'Parceria' },
  { value: 'outro', label: 'Outro' },
] as const;

export const ITEMS_PER_PAGE = 12;
