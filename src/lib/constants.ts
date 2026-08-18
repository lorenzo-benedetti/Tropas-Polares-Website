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
    neighborhood: 'Centro',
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
    'https://maps.google.com/maps?q=R.+Mal.+Deodoro,+2413+-+Centro,+Curitiba+-+PR,+80045-235&t=&z=17&ie=UTF8&iwloc=&output=embed',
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

export const GALLERY_CATEGORIES = [
  { value: 'all', label: 'Todos' },
  { value: 'eventos', label: 'Eventos' },
  { value: 'miniaturas', label: 'Miniaturas' },
  { value: 'encontros', label: 'Encontros' },
  { value: 'pinturas', label: 'Pinturas' },
] as const;

export const CONTACT_TYPES = [
  { value: 'membro', label: 'Quero ser membro' },
  { value: 'duvida', label: 'Dúvida' },
  { value: 'parceria', label: 'Parceria' },
  { value: 'outro', label: 'Outro' },
] as const;

export const ITEMS_PER_PAGE = 12;
