import Link from 'next/link';
import type { Metadata } from 'next';
import { FileText, Download, CalendarDays, MapPin, ArrowDown } from 'lucide-react';
import { Container } from '@/components/ui';
import { SnowParticles } from '@/components/features/snow-particles';
import {
  MostraForm,
  TrofeusForm,
  AbertoForm,
  type Viewer,
} from '@/components/features/parade/parade-forms';
import { googleAuthConfigured } from '@/lib/auth';
import { getGoogleIdentity } from '@/lib/identity';
import { PARADE_2027, PARADE_PATHS, TROFEU_CATEGORIES, getParadeWindows } from '@/lib/parade';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Tropas Parade 2027 — Inscrições',
  description:
    'Inscreva-se no Tropas Parade 2027: Mostra Tropas, Troféus Tropas e Parade Aberto. Sábado, 5 de junho de 2027, na sede do Tropas Polares em Curitiba.',
  openGraph: {
    title: 'Tropas Parade 2027 — Inscrições',
    description: 'Mostra Tropas, Troféus Tropas e Parade Aberto. 5 de junho de 2027, Curitiba.',
    type: 'website',
  },
};

const linkButton =
  'inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-cyan-500/50 px-5 text-sm font-medium text-cyan-400 transition-all duration-200 hover:border-cyan-400 hover:bg-cyan-500/10 active:scale-[0.98]';

const primaryAnchor =
  'inline-flex h-10 w-full items-center justify-center rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 px-5 text-sm font-semibold text-white transition-all duration-200 hover:from-cyan-400 hover:to-blue-500 hover:shadow-polar active:scale-[0.98]';

const KEY_DATES = [
  { date: '15/12/2026', label: 'Abertura: Mostra e Troféus' },
  { date: '01/02/2027', label: 'Abertura: Parade Aberto' },
  { date: '29/05/2027', label: 'Encerramento das inscrições' },
  { date: '05/06/2027', label: 'Parade: votação a partir das 14h30' },
] as const;

/** Quem está logado com Google (null se visitante ou se a sessão/banco falhar). */
async function getViewer(): Promise<Viewer | null> {
  try {
    const identity = await getGoogleIdentity();
    if (!identity) return null;
    return { email: identity.email, name: identity.name, isMember: Boolean(identity.member) };
  } catch {
    return null;
  }
}

export default async function Parade2027Page() {
  const windows = getParadeWindows();
  const viewer = await getViewer();
  const googleEnabled = googleAuthConfigured;

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-navy-800 py-16 sm:py-20">
        <div className="absolute inset-0 bg-gradient-polar" />
        <div className="absolute inset-0 bg-gradient-to-b from-navy-950/70 via-navy-950/40 to-navy-950" />
        <div className="absolute inset-0 bg-gradient-glow" />
        <SnowParticles />
        <Container className="relative z-10 text-center">
          <p className="text-sm font-semibold uppercase tracking-widest text-cyan-400">Inscrições</p>
          <h1 className="mt-3 font-display text-4xl font-bold tracking-tight text-white sm:text-5xl md:text-6xl">
            <span className="text-gradient">Tropas Parade 2027</span>
          </h1>
          <p className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-base font-semibold text-polar-200 sm:text-lg">
            <span className="inline-flex items-center gap-2">
              <CalendarDays size={18} className="text-cyan-400" />
              {PARADE_2027.eventDateLabel}
            </span>
            <span className="inline-flex items-center gap-2">
              <MapPin size={18} className="text-cyan-400" />
              {PARADE_2027.venueLabel}
            </span>
          </p>
          <p className="mx-auto mt-5 max-w-2xl text-polar-300">
            O Parade é a celebração anual do aniversário do Tropas Polares e a vitrine da pintura dos
            nossos associados. Escolha abaixo a parte do evento em que você quer se inscrever. Inscrições
            até 29 de maio de 2027.
          </p>

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href={PARADE_PATHS.regulation} className={linkButton}>
              <FileText size={16} />
              Ver regulamento
            </Link>
            <a href={PARADE_PATHS.pdf} download className={linkButton}>
              <Download size={16} />
              Baixar PDF
            </a>
          </div>

          <dl className="mx-auto mt-10 grid max-w-3xl grid-cols-2 gap-3 sm:grid-cols-4">
            {KEY_DATES.map((d) => (
              <div key={d.date} className="rounded-lg border border-navy-800 bg-navy-900/60 p-3">
                <dt className="font-display text-sm font-bold text-white">{d.date}</dt>
                <dd className="mt-1 text-xs text-polar-400">{d.label}</dd>
              </div>
            ))}
          </dl>
        </Container>
      </section>

      {/* Cards das modalidades */}
      <section className="py-14">
        <Container>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            <article className="flex flex-col gap-4 rounded-xl border border-navy-800 bg-navy-900/50 p-6">
              <h2 className="font-display text-xl font-bold text-white">Mostra Tropas</h2>
              <p className="flex-1 text-sm leading-relaxed text-polar-400">
                Exposição não competitiva, exclusiva para associados. Traga pelo menos uma peça pintada
                por você, nova ou antiga, já exposta ou não. Todos os participantes recebem certificado e
                têm direito a sessão no estúdio fotográfico do evento.
              </p>
              <a href="#mostra" className={primaryAnchor}>
                Inscrever na Mostra
              </a>
            </article>

            <article className="flex flex-col gap-4 rounded-xl border border-navy-800 bg-navy-900/50 p-6">
              <h2 className="font-display text-xl font-bold text-white">Troféus Tropas</h2>
              <p className="flex-1 text-sm leading-relaxed text-polar-400">
                Concurso exclusivo para associados com mensalidade em dia desde{' '}
                {PARADE_2027.dates.membershipDeadlineLabel}. São {TROFEU_CATEGORIES.length} categorias, de
                miniaturas individuais a exércitos inteiros. O resultado combina 66% do voto dos presentes
                e 34% do painel de juízes. Até 2 peças por categoria; a mesma peça só pode ser inscrita em
                uma categoria.
              </p>
              <a href="#trofeus" className={primaryAnchor}>
                Inscrever nos Troféus
              </a>
            </article>

            <article className="flex flex-col gap-4 rounded-xl border border-navy-800 bg-navy-900/50 p-6">
              <h2 className="font-display text-xl font-bold text-white">Parade Aberto</h2>
              <p className="flex-1 text-sm leading-relaxed text-polar-400">
                Concurso aberto a qualquer pessoa, associada ou não. Duas categorias julgadas somente por
                júri: A1 para miniaturas individuais em escala 25–40 mm, e A2 para modelos maiores
                (montarias, monstros, veículos ou bustos). Taxa de R$ {PARADE_2027.abertoFee},00 para não
                associados, válida para as duas categorias; associados não pagam. Inscrições de{' '}
                {PARADE_2027.abertoWindowLabel}.
              </p>
              <a href="#aberto" className={primaryAnchor}>
                Inscrever no Parade Aberto
              </a>
            </article>
          </div>
          <p className="mt-8 flex items-center justify-center gap-2 text-xs text-polar-500">
            <ArrowDown size={14} /> Formulários logo abaixo
          </p>
        </Container>
      </section>

      {/* Formulário: Mostra */}
      <FormSection id="mostra" title="Inscrição na Mostra Tropas (associados)">
        <MostraForm windowState={windows.MOSTRA} viewer={viewer} googleEnabled={googleEnabled} />
      </FormSection>

      {/* Formulário: Troféus */}
      <FormSection
        id="trofeus"
        title="Inscrição nos Troféus Tropas (associados)"
        intro={`Vale qualquer peça pintada por você, de qualquer época, desde que nunca tenha sido inscrita em um Parade. Até 2 peças por categoria. Para competir, é preciso ser associado desde ${PARADE_2027.dates.membershipDeadlineLabel}.`}
      >
        <TrofeusForm windowState={windows.TROFEUS} viewer={viewer} googleEnabled={googleEnabled} />
      </FormSection>

      {/* Formulário: Parade Aberto */}
      <FormSection
        id="aberto"
        title="Inscrição no Parade Aberto (aberto ao público)"
        intro={`Duas categorias, julgadas por júri. Taxa de R$ ${PARADE_2027.abertoFee},00 para não associados, válida para as duas categorias; associados não pagam. Após a inscrição você recebe um código de 6 dígitos para a comprovação da pintura (Art. 38).`}
      >
        <AbertoForm windowState={windows.ABERTO} viewer={viewer} googleEnabled={googleEnabled} />
      </FormSection>
    </>
  );
}

function FormSection({
  id,
  title,
  intro,
  children,
}: {
  id: string;
  title: string;
  intro?: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-28 border-t border-navy-800 py-12">
      <Container className="max-w-2xl">
        <h2 className="mb-3 font-display text-2xl font-bold text-white sm:text-3xl">{title}</h2>
        {intro && <p className="mb-6 text-sm leading-relaxed text-polar-400">{intro}</p>}
        {children}
      </Container>
    </section>
  );
}
