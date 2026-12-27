import Link from 'next/link';
import { Instagram, Facebook, MessageCircle, MapPin, Clock, Mail } from 'lucide-react';
import { Container } from '@/components/ui';
import { SITE_CONFIG, NAV_LINKS, scheduleText } from '@/lib/constants';

/** Links do rodapé: menus sem página própria ("Comunidade", href="#") viram os seus sublinks. */
const footerLinks = NAV_LINKS.flatMap((link) =>
  link.href === '#' ? (link.children ?? []).map(({ label, href }) => ({ label, href })) : [{ label: link.label, href: link.href }],
);

export function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="border-t border-navy-800 bg-navy-950">
      {/* Main footer */}
      <Container className="py-12">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div className="sm:col-span-2 lg:col-span-1">
            <h3 className="font-display text-xl font-bold text-white">
              TROPAS POLARES
            </h3>
            <p className="mt-3 text-sm text-polar-400 leading-relaxed">
              {SITE_CONFIG.description}. Venha pintar, jogar e fazer parte da nossa comunidade!
            </p>

            {/* Social links */}
            <div className="mt-5 flex gap-3">
              <SocialLink
                href={SITE_CONFIG.social.instagram}
                icon={<Instagram size={18} />}
                label="Instagram"
              />
              <SocialLink
                href={SITE_CONFIG.social.facebook}
                icon={<Facebook size={18} />}
                label="Facebook"
              />
              <SocialLink
                href={SITE_CONFIG.social.whatsapp}
                icon={<MessageCircle size={18} />}
                label="WhatsApp"
              />
            </div>
          </div>

          {/* Navigation */}
          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wider text-polar-200">
              Navegação
            </h4>
            <ul className="mt-4 space-y-2">
              {footerLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-polar-400 transition-colors hover:text-cyan-400"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact Info */}
          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wider text-polar-200">
              Contato
            </h4>
            <ul className="mt-4 space-y-3">
              <li className="flex items-start gap-2 text-sm text-polar-400">
                <MapPin size={16} className="mt-0.5 shrink-0 text-cyan-500" />
                <span>
                  {SITE_CONFIG.address.street}, {SITE_CONFIG.address.complement}
                  <br />
                  {SITE_CONFIG.address.neighborhood} - {SITE_CONFIG.address.city}/{SITE_CONFIG.address.state}
                </span>
              </li>
              <li className="flex items-center gap-2 text-sm text-polar-400">
                <Clock size={16} className="shrink-0 text-cyan-500" />
                <Link href="/eventos" className="transition-colors hover:text-cyan-400">{scheduleText()}</Link>
              </li>
              <li className="flex items-center gap-2 text-sm text-polar-400">
                <Mail size={16} className="shrink-0 text-cyan-500" />
                <a
                  href="mailto:contato@tropaspolares.com.br"
                  className="transition-colors hover:text-cyan-400"
                >
                  contato@tropaspolares.com.br
                </a>
              </li>
            </ul>
          </div>

          {/* CTA */}
          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wider text-polar-200">
              Junte-se a nós
            </h4>
            <p className="mt-4 text-sm text-polar-400">
              Quer fazer parte das Tropas Polares? Entre em contato e venha conhecer!
            </p>
            <Link
              href="/contato"
              className="mt-4 inline-flex items-center rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 px-5 py-2.5 text-sm font-medium text-white transition-all hover:from-cyan-400 hover:to-blue-500 hover:shadow-polar"
            >
              Quero participar
            </Link>
          </div>
        </div>
      </Container>

      {/* Bottom bar */}
      <div className="border-t border-navy-800">
        <Container className="flex flex-col items-center justify-between gap-2 py-5 sm:flex-row">
          <p className="text-xs text-polar-500">
            &copy; {currentYear} Tropas Polares. Todos os direitos reservados.
          </p>
          <p className="text-xs text-polar-600">
            Associação Curitibana de Tabletop Games & Miniaturismo
          </p>
        </Container>
      </div>
    </footer>
  );
}

function SocialLink({
  href,
  icon,
  label,
}: {
  href: string;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      className="flex h-9 w-9 items-center justify-center rounded-lg border border-navy-700 text-polar-400 transition-all hover:border-cyan-500/50 hover:bg-cyan-500/10 hover:text-cyan-400 hover:scale-110"
    >
      {icon}
    </a>
  );
}
