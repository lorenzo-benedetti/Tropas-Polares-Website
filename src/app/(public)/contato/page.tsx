import { Instagram, Facebook, MessageCircle, MapPin, Clock, Mail } from 'lucide-react';
import { Container, SectionTitle } from '@/components/ui';
import { ContactForm } from '@/components/features/contact-form';
import { SITE_CONFIG } from '@/lib/constants';

export const metadata = {
  title: 'Contato',
  description: 'Entre em contato com a Tropas Polares. Junte-se à nossa comunidade de miniaturismo e tabletop games!',
};

export default function ContatoPage() {
  return (
    <section className="py-16">
      <Container>
        <SectionTitle
          title="Contato"
          subtitle="Quer fazer parte? Fale com a gente!"
        />

        <div className="grid grid-cols-1 gap-12 lg:grid-cols-5">
          {/* Form */}
          <div className="lg:col-span-3">
            <div className="rounded-xl border border-navy-800 bg-navy-900/50 p-6 sm:p-8">
              <h2 className="mb-6 text-lg font-semibold text-white">
                Envie uma mensagem
              </h2>
              <ContactForm />
            </div>
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-2">
            <div className="space-y-6">
              {/* Contact info */}
              <div className="rounded-xl border border-navy-800 bg-navy-900/50 p-6">
                <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-polar-200">
                  Informações
                </h3>
                <div className="space-y-4">
                  <ContactInfo
                    icon={<MapPin size={18} className="text-cyan-400" />}
                    text={`${SITE_CONFIG.address.street}, ${SITE_CONFIG.address.complement} - ${SITE_CONFIG.address.neighborhood}`}
                  />
                  <ContactInfo
                    icon={<Clock size={18} className="text-cyan-400" />}
                    text={`${SITE_CONFIG.schedule.day} a partir das ${SITE_CONFIG.schedule.time}`}
                  />
                  <ContactInfo
                    icon={<Mail size={18} className="text-cyan-400" />}
                    text="contato@tropaspolares.com.br"
                  />
                </div>
              </div>

              {/* Social */}
              <div className="rounded-xl border border-navy-800 bg-navy-900/50 p-6">
                <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-polar-200">
                  Redes Sociais
                </h3>
                <div className="space-y-3">
                  <SocialLink
                    href={SITE_CONFIG.social.instagram}
                    icon={<Instagram size={18} />}
                    label="@tropaspolares"
                    platform="Instagram"
                  />
                  <SocialLink
                    href={SITE_CONFIG.social.facebook}
                    icon={<Facebook size={18} />}
                    label="Tropas Polares"
                    platform="Facebook"
                  />
                  <SocialLink
                    href={SITE_CONFIG.social.whatsapp}
                    icon={<MessageCircle size={18} />}
                    label="Grupo do WhatsApp"
                    platform="WhatsApp"
                  />
                </div>
              </div>

              {/* Note */}
              <div className="rounded-lg border border-cyan-500/20 bg-cyan-500/5 p-4">
                <p className="text-sm text-cyan-300">
                  Responderemos sua mensagem o mais rápido possível. Para assuntos urgentes, entre em contato pelo WhatsApp.
                </p>
              </div>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}

function ContactInfo({ icon, text }: { icon: React.ReactNode; text: string }) {
  return (
    <div className="flex items-start gap-3">
      <div className="mt-0.5 shrink-0">{icon}</div>
      <p className="text-sm text-polar-300">{text}</p>
    </div>
  );
}

function SocialLink({
  href,
  icon,
  label,
  platform,
}: {
  href: string;
  icon: React.ReactNode;
  label: string;
  platform: string;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="flex items-center gap-3 rounded-lg border border-navy-700 bg-navy-900/30 px-4 py-3 text-sm text-polar-300 transition-all hover:border-cyan-500/30 hover:bg-cyan-500/5 hover:text-white"
    >
      <span className="text-cyan-400">{icon}</span>
      <div>
        <p className="font-medium">{label}</p>
        <p className="text-xs text-polar-500">{platform}</p>
      </div>
    </a>
  );
}
