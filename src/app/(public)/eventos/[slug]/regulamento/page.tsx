import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { ArrowLeft, Download, Snowflake } from 'lucide-react';
import { prisma } from '@/lib/db';
import { Container } from '@/components/ui';
import { PrintButton } from '@/components/features/print-button';
import { SimpleMarkdown } from '@/components/features/simple-markdown';
import { formatDate } from '@/lib/utils';

export const dynamic = 'force-dynamic';

async function getEvent(slug: string) {
  try {
    return await prisma.event.findFirst({
      where: { slug, published: true },
      select: { title: true, slug: true, date: true, location: true, regulationText: true, regulationPdfUrl: true },
    });
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const event = await getEvent(params.slug);
  return { title: event ? `Regulamento — ${event.title}` : 'Regulamento' };
}

const actionButton =
  'inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-cyan-500/50 px-4 text-sm font-medium text-cyan-400 transition-all hover:border-cyan-400 hover:bg-cyan-500/10';

/* Impressão A4: esconde Header/Footer do site e usa fundo branco */
const PRINT_CSS = `
@page { size: A4; margin: 16mm; }
@media print {
  header.fixed, footer, .no-print { display: none !important; }
  html, body { background: #fff !important; }
  main { padding-top: 0 !important; min-height: 0 !important; }
  .reg-doc { max-width: none !important; padding: 0 !important; font-size: 10.5pt; line-height: 1.45; }
  .reg-doc, .reg-doc * { color: #111 !important; background: transparent !important; border-color: #888 !important; box-shadow: none !important; }
  .reg-doc .md-p, .reg-doc li, .reg-doc tr { break-inside: avoid; }
  .reg-doc .md-h2, .reg-doc .md-h3 { break-after: avoid; }
  .reg-doc th { background: #eee !important; }
}
`;

export default async function RegulamentoPage({ params }: { params: { slug: string } }) {
  const event = await getEvent(params.slug);
  if (!event || !event.regulationText) notFound();

  return (
    <section className="py-10 sm:py-14">
      <style>{PRINT_CSS}</style>
      <Container className="reg-doc max-w-4xl">
        <div className="no-print mb-8 flex flex-wrap items-center justify-between gap-3">
          <Link href={`/eventos/${event.slug}`} className="inline-flex items-center gap-2 text-sm text-polar-400 hover:text-cyan-400">
            <ArrowLeft size={16} /> Voltar para o evento
          </Link>
          <div className="flex flex-wrap gap-3">
            <PrintButton className={actionButton} />
            {event.regulationPdfUrl && (
              <a href={event.regulationPdfUrl} download target="_blank" rel="noopener noreferrer" className={actionButton}>
                <Download size={16} /> Baixar PDF
              </a>
            )}
          </div>
        </div>

        <div className="border-b border-navy-800 pb-6 text-center">
          <div className="flex items-center justify-center gap-3">
            <Snowflake className="h-10 w-10 text-cyan-400" aria-hidden="true" />
            <div className="text-left">
              <p className="font-display text-xl font-bold leading-tight text-white">TROPAS POLARES</p>
              <p className="text-xs uppercase tracking-widest text-polar-400">Associação de Miniaturismo</p>
            </div>
          </div>
          <h1 className="mt-6 font-display text-3xl font-bold text-white sm:text-4xl">Regulamento — {event.title}</h1>
          <p className="mt-2 text-sm text-cyan-400">
            {formatDate(event.date)} · {event.location}
          </p>
        </div>

        <SimpleMarkdown text={event.regulationText} className="mt-6 text-sm leading-relaxed text-polar-300 sm:text-base" />
      </Container>
    </section>
  );
}
