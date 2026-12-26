import Link from 'next/link';
import type { Metadata } from 'next';
import { ArrowLeft, Download, Snowflake } from 'lucide-react';
import { Container } from '@/components/ui';
import { PrintButton } from '@/components/features/parade/print-button';
import { PARADE_PATHS } from '@/lib/parade';
import {
  REGULAMENTO,
  REGULAMENTO_META,
  type RegArticle,
  type RegTable,
} from '@/lib/parade-regulamento';

export const metadata: Metadata = {
  title: 'Regulamento do Tropas Parade 2027',
  description:
    'Regulamento completo do Tropas Parade 2027: Mostra Tropas, Troféus Tropas e Parade Aberto (Arts. 1º a 46).',
};

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

const actionButton =
  'inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-cyan-500/50 px-4 text-sm font-medium text-cyan-400 transition-all hover:border-cyan-400 hover:bg-cyan-500/10 active:scale-[0.98]';

/* Estilos de impressão A4: esconde Header/Footer do site e usa fundo branco. */
const PRINT_CSS = `
@page { size: A4; margin: 16mm; }
@media print {
  .fixed, footer, .no-print { display: none !important; }
  html, body { background: #fff !important; }
  main { padding-top: 0 !important; min-height: 0 !important; }
  .reg-doc { max-width: none !important; padding: 0 !important; font-size: 10.5pt; line-height: 1.45; }
  .reg-doc, .reg-doc * { color: #111 !important; background: transparent !important; border-color: #888 !important; box-shadow: none !important; }
  .reg-doc .reg-card { border: 1px solid #888 !important; }
  .reg-art, .reg-table tr, .reg-card { break-inside: avoid; }
  .reg-chapter-title, .reg-section-title { break-after: avoid; }
  .reg-table th { background: #eee !important; }
}
`;

export default function RegulamentoPage() {
  return (
    <section className="py-10 sm:py-14">
      <style>{PRINT_CSS}</style>
      <Container className="reg-doc max-w-4xl">
        {/* Ações (não imprimem) */}
        <div className="no-print mb-8 flex flex-wrap items-center justify-between gap-3">
          <Link
            href={PARADE_PATHS.page}
            className="inline-flex items-center gap-2 text-sm text-polar-400 transition-colors hover:text-cyan-400"
          >
            <ArrowLeft size={16} />
            Voltar para as inscrições
          </Link>
          <div className="flex flex-wrap gap-3">
            <PrintButton className={actionButton} />
            <a href={PARADE_PATHS.pdf} download className={actionButton}>
              <Download size={16} />
              Baixar PDF
            </a>
          </div>
        </div>

        {/* Cabeçalho do documento */}
        <div className="border-b border-navy-800 pb-8 text-center">
          <div className="flex items-center justify-center gap-3">
            <Snowflake className="h-10 w-10 text-cyan-400" aria-hidden="true" />
            <div className="text-left">
              <p className="font-display text-xl font-bold leading-tight text-white">TROPAS POLARES</p>
              <p className="text-xs uppercase tracking-widest text-polar-400">{REGULAMENTO_META.org}</p>
            </div>
          </div>
          <h1 className="mt-6 font-display text-3xl font-bold text-white sm:text-4xl">
            {REGULAMENTO_META.title}
          </h1>
          <p className="mt-2 font-semibold text-cyan-400">{REGULAMENTO_META.subtitle}</p>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-polar-300">
            {REGULAMENTO_META.intro}
          </p>
        </div>

        {/* Capítulos */}
        {REGULAMENTO.map((chapter) => (
          <div key={chapter.numeral} className="mt-10">
            <h2 className="reg-chapter-title border-b border-navy-800 pb-2 font-display text-xl font-bold text-white sm:text-2xl">
              Capítulo {chapter.numeral} <span className="text-cyan-400">·</span> {chapter.title}
            </h2>

            {chapter.sections.map((section, si) => (
              <div key={si} className="mt-5">
                {section.title && (
                  <h3 className="reg-section-title mb-3 text-sm font-semibold uppercase tracking-wide text-cyan-400">
                    {section.title}
                  </h3>
                )}
                <div className="space-y-4">
                  {section.blocks.map((block, bi) =>
                    block.kind === 'art' ? (
                      <Article key={bi} article={block} />
                    ) : (
                      <DataTable key={bi} table={block} />
                    ),
                  )}
                </div>
              </div>
            ))}
          </div>
        ))}

        {/* Rodapé do documento */}
        <div className="mt-12 border-t border-navy-800 pt-6 text-center text-sm text-polar-400">
          <p className="font-semibold text-polar-200">{REGULAMENTO_META.footerLine}</p>
          <p className="mt-1">{REGULAMENTO_META.footerHelp}</p>
        </div>
      </Container>
    </section>
  );
}

function artLabel(n: number) {
  return n <= 9 ? `Art. ${n}º` : `Art. ${n}.`;
}

function Article({ article }: { article: RegArticle }) {
  return (
    <div className="reg-art text-sm leading-relaxed text-polar-300 sm:text-base">
      <p>
        <strong className="font-semibold text-white">{artLabel(article.num)}</strong>{' '}
        {article.lead && <strong className="font-semibold text-white">{article.lead} </strong>}
        {article.text}
      </p>

      {article.cards && (
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {article.cards.map((card) => (
            <div key={card.title} className="reg-card rounded-lg border border-navy-800 bg-navy-900/50 p-4">
              <p className="font-display font-bold text-white">{card.title}</p>
              <p className="mt-1 text-sm text-polar-400">{card.text}</p>
            </div>
          ))}
        </div>
      )}

      {article.items && (
        <ol className="mt-2 space-y-1.5 pl-1">
          {article.items.map((item, i) => (
            <li key={i} className="flex gap-3">
              <span className="w-6 shrink-0 font-semibold text-cyan-400">{ROMAN[i]}</span>
              <span>{item}</span>
            </li>
          ))}
        </ol>
      )}

      {article.after && <p className="mt-2">{article.after}</p>}
    </div>
  );
}

function DataTable({ table }: { table: RegTable }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-navy-800">
      <table className="reg-table w-full min-w-[520px] text-left text-sm">
        <thead className="bg-navy-900 text-xs uppercase tracking-wide text-polar-300">
          <tr>
            {table.head.map((h) => (
              <th key={h} className="px-3 py-2 font-semibold">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-navy-800 text-polar-300">
          {table.rows.map((row, ri) => (
            <tr key={ri} className="align-top">
              {row.map((cell, ci) => (
                <td
                  key={ci}
                  className={ci === 0 ? 'px-3 py-2 font-medium text-white' : 'px-3 py-2'}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
