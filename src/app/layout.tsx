import type { Metadata, Viewport } from 'next';
import { Inter, Orbitron } from 'next/font/google';
import { PWARegister } from '@/components/features/pwa-register';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const orbitron = Orbitron({
  subsets: ['latin'],
  variable: '--font-orbitron',
  display: 'swap',
});

export const viewport: Viewport = {
  themeColor: '#06b6d4',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
};

export const metadata: Metadata = {
  title: {
    default: 'Tropas Polares - Associação de Tabletop Games & Miniaturismo',
    template: '%s | Tropas Polares',
  },
  description:
    'Associação Curitibana de Tabletop Games & Miniaturismo. Junte-se a nós para pintura de miniaturas, jogos de tabuleiro e muito mais!',
  keywords: [
    'miniaturismo',
    'tabletop games',
    'Curitiba',
    'pintura de miniaturas',
    'jogos de tabuleiro',
    'wargames',
    'Tropas Polares',
    'warhammer curitiba',
  ],
  authors: [{ name: 'Tropas Polares' }],
  metadataBase: new URL('https://tropaspolares.com.br'),
  openGraph: {
    type: 'website',
    locale: 'pt_BR',
    siteName: 'Tropas Polares',
    title: 'Tropas Polares - Associação de Tabletop Games & Miniaturismo',
    description:
      'Associação Curitibana de Tabletop Games & Miniaturismo. Junte-se a nós!',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Tropas Polares',
    description: 'Associação Curitibana de Tabletop Games & Miniaturismo',
  },
  other: {
    'apple-mobile-web-app-capable': 'yes',
    'apple-mobile-web-app-status-bar-style': 'black-translucent',
    'apple-mobile-web-app-title': 'Tropas Polares',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" className={`${inter.variable} ${orbitron.variable}`}>
      <body className="min-h-screen bg-navy-950 font-sans text-white antialiased">
        <PWARegister />
        {children}
      </body>
    </html>
  );
}
