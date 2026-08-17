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
    'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3602.5!2d-49.26!3d-25.43!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zMjXCsDI1JzQ4LjAiUyA0OcKwMTUnMzYuMCJX!5e0!3m2!1spt-BR!2sbr',
} as const;

export const NAV_LINKS = [
  { label: 'Início', href: '/' },
  { label: 'Eventos', href: '/eventos' },
  { label: 'Notícias', href: '/noticias' },
  { label: 'Galeria', href: '/galeria' },
  { label: 'Quem Somos', href: '/quem-somos' },
  { label: 'Contato', href: '/contato' },
  { label: 'Membros', href: '/membros/login' },
] as const;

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
