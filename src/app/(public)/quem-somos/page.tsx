import { MapPin, Clock, Users, Calendar, Palette, Sword } from 'lucide-react';
import { Container, SectionTitle } from '@/components/ui';
import { SITE_CONFIG } from '@/lib/constants';

export const metadata = {
  title: 'Quem Somos',
  description: 'Conheça a história, a equipe e como funciona a Tropas Polares - Associação Curitibana de Tabletop Games & Miniaturismo.',
};

export default function QuemSomosPage() {
  return (
    <>
      {/* Hero */}
      <section className="relative py-20 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-polar opacity-50" />
        <Container className="relative z-10">
          <div className="text-center">
            <h1 className="font-display text-4xl font-bold text-white sm:text-5xl">
              Quem Somos
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-lg text-polar-300">
              Somos uma comunidade de apaixonados por miniaturas, jogos de tabuleiro e wargames em Curitiba.
            </p>
          </div>
        </Container>
      </section>

      {/* About */}
      <section className="py-16">
        <Container size="md">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-2 lg:items-center">
            <div>
              <h2 className="text-2xl font-bold text-white">Nossa História</h2>
              <div className="mt-4 space-y-4 text-polar-300 leading-relaxed">
                <p>
                  A <strong className="text-white">Tropas Polares</strong> nasceu da paixão de um grupo de amigos por tabletop games e miniaturismo. O que começou como encontros informais rapidamente cresceu para uma comunidade vibrante.
                </p>
                <p>
                  Nosso objetivo é democratizar o acesso ao hobby, oferecendo um espaço acolhedor onde iniciantes e veteranos podem aprender, jogar e evoluir juntos. Fornecemos materiais, oferecemos workshops e organizamos torneios regularmente.
                </p>
                <p>
                  Hoje somos referência em Curitiba e região, realizando eventos que reúnem pintores, jogadores e colecionadores de todo o Paraná.
                </p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <StatBox value="70+" label="Membros" icon={<Users size={20} />} />
              <StatBox value="5+" label="Anos" icon={<Calendar size={20} />} />
              <StatBox value="50+" label="Eventos" icon={<Sword size={20} />} />
              <StatBox value="∞" label="Miniaturas" icon={<Palette size={20} />} />
            </div>
          </div>
        </Container>
      </section>

      {/* How it works */}
      <section className="border-y border-navy-800 bg-navy-900/30 py-16">
        <Container>
          <SectionTitle
            title="Como Funciona"
            subtitle="Tudo que você precisa saber para participar"
          />

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            <HowItWorksCard
              step="1"
              title="Confira nossos Eventos"
              description="Acompanhe os eventos publicados no site e nas redes sociais. Cada evento tem data, horário e informações específicas."
            />
            <HowItWorksCard
              step="2"
              title="Escolha uma Atividade"
              description="Pintura de miniaturas, jogos de tabuleiro, RPG, wargames... tem de tudo! Materiais são fornecidos para iniciantes."
            />
            <HowItWorksCard
              step="3"
              title="Faça Parte"
              description="Gostou? Fale com a diretoria para se tornar membro e ter acesso a benefícios, descontos e eventos exclusivos."
            />
          </div>
        </Container>
      </section>

      {/* Location */}
      <section className="py-16">
        <Container>
          <SectionTitle
            title="Onde Estamos"
            subtitle="Venha nos visitar!"
          />

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
            {/* Map */}
            <div className="overflow-hidden rounded-xl border border-navy-800">
              <iframe
                src={SITE_CONFIG.googleMapsEmbed}
                width="100%"
                height="350"
                style={{ border: 0 }}
                allowFullScreen
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                title="Localização Tropas Polares"
                className="w-full"
              />
            </div>

            {/* Info */}
            <div className="flex flex-col justify-center space-y-5">
              <InfoRow
                icon={<MapPin size={20} className="text-cyan-400" />}
                title="Endereço"
                text={`${SITE_CONFIG.address.street}, ${SITE_CONFIG.address.complement} - ${SITE_CONFIG.address.neighborhood}, ${SITE_CONFIG.address.city}/${SITE_CONFIG.address.state}`}
              />
              <InfoRow
                icon={<Clock size={20} className="text-cyan-400" />}
                title="Horário"
                text="Confira os eventos — horários variam conforme a atividade"
              />
              <InfoRow
                icon={<Users size={20} className="text-cyan-400" />}
                title="Quem pode ir?"
                text="Todos são bem-vindos! Não precisa de experiência prévia."
              />

              <div className="mt-4 rounded-lg border border-cyan-500/20 bg-cyan-500/5 p-4">
                <p className="text-sm text-cyan-300">
                  <strong>Dica:</strong> Na primeira visita, chegue no começo (14:30) para que possamos te receber e explicar como tudo funciona!
                </p>
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* CTA */}
      <section className="border-t border-navy-800 bg-gradient-polar py-16">
        <Container className="text-center">
          <h2 className="text-3xl font-bold text-white">Quer fazer parte?</h2>
          <p className="mt-3 text-lg text-polar-300">
            Entre em contato e venha conhecer as Tropas Polares!
          </p>
          <a
            href="/contato"
            className="mt-6 inline-flex items-center rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 px-8 py-3 text-base font-medium text-white transition-all hover:from-cyan-400 hover:to-blue-500 hover:shadow-polar"
          >
            Falar com a gente
          </a>
        </Container>
      </section>
    </>
  );
}

function StatBox({ value, label, icon }: { value: string; label: string; icon: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-navy-800 bg-navy-900/50 p-6 text-center">
      <div className="text-cyan-400">{icon}</div>
      <p className="mt-2 text-2xl font-bold text-white">{value}</p>
      <p className="text-sm text-polar-400">{label}</p>
    </div>
  );
}

function HowItWorksCard({ step, title, description }: { step: string; title: string; description: string }) {
  return (
    <div className="rounded-xl border border-navy-800 bg-navy-900/50 p-6">
      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-cyan-500/20 text-lg font-bold text-cyan-400">
        {step}
      </div>
      <h3 className="mt-4 text-lg font-semibold text-white">{title}</h3>
      <p className="mt-2 text-sm text-polar-400 leading-relaxed">{description}</p>
    </div>
  );
}

function InfoRow({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return (
    <div className="flex gap-4">
      <div className="mt-1 shrink-0">{icon}</div>
      <div>
        <p className="font-medium text-white">{title}</p>
        <p className="text-sm text-polar-400">{text}</p>
      </div>
    </div>
  );
}
