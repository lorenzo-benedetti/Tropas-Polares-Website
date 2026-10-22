'use client';

import { FileText, ExternalLink, FileSpreadsheet, CheckCircle, ChevronDown } from 'lucide-react';
import { useState } from 'react';

export function getGoogleIntegrationType(url: string): {
  type: 'google-forms' | 'google-doc' | 'google-sheets' | 'external';
  label: string;
  badge: string;
  embedUrl: string | null;
} {
  const cleanUrl = url.trim();

  if (cleanUrl.includes('docs.google.com/forms') || cleanUrl.includes('forms.gle')) {
    let embedUrl: string | null = null;
    if (cleanUrl.includes('docs.google.com/forms')) {
      // Ensure ?embedded=true parameter
      const base = cleanUrl.replace(/[\?&]embedded=true/, '').replace(/\/edit.*$/, '/viewform');
      embedUrl = base.includes('?') ? `${base}&embedded=true` : `${base}?embedded=true`;
    }
    return {
      type: 'google-forms',
      label: 'Inscrever-se no Formulário Google',
      badge: 'Google Forms',
      embedUrl,
    };
  }

  if (cleanUrl.includes('docs.google.com/document')) {
    return {
      type: 'google-doc',
      label: 'Acessar Ficha / Documento Google',
      badge: 'Google Docs',
      embedUrl: null,
    };
  }

  if (cleanUrl.includes('docs.google.com/spreadsheets')) {
    return {
      type: 'google-sheets',
      label: 'Acessar Planilha de Inscrição',
      badge: 'Google Sheets',
      embedUrl: null,
    };
  }

  return {
    type: 'external',
    label: 'Fazer Inscrição no Evento',
    badge: 'Link de Inscrição',
    embedUrl: null,
  };
}

interface EventGoogleSidebarProps {
  url: string;
  isPast?: boolean;
}

export function EventGoogleSidebarCta({ url, isPast }: EventGoogleSidebarProps) {
  const meta = getGoogleIntegrationType(url);

  if (isPast) {
    return null;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between border-b border-navy-800 pb-3">
        <h3 className="text-base font-semibold text-white">Inscrições</h3>
        <span className="inline-flex items-center gap-1 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-0.5 text-xs font-medium text-cyan-400">
          <CheckCircle size={12} />
          {meta.badge}
        </span>
      </div>

      <p className="text-xs text-polar-300 leading-relaxed">
        As inscrições deste evento são gerenciadas pelo formulário oficial Tropas Polares no Google.
      </p>

      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="group flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 px-5 py-3 text-center text-sm font-semibold text-white shadow-polar transition-all hover:from-cyan-400 hover:to-blue-500 hover:shadow-cyan-500/25 active:scale-[0.99]"
      >
        <span>{meta.label}</span>
        <ExternalLink size={15} className="transition-transform group-hover:translate-x-0.5" />
      </a>

      {meta.embedUrl && (
        <a
          href="#formulario-incorporado"
          className="block text-center text-xs text-cyan-400 hover:text-cyan-300 underline underline-offset-2"
        >
          Ou preencha diretamente nesta página ↓
        </a>
      )}

      <p className="text-center text-[11px] text-polar-500">
        Seus dados e confirmação são registrados diretamente pelos organizadores.
      </p>
    </div>
  );
}

interface EventGoogleEmbedProps {
  url: string;
  eventTitle: string;
}

export function EventGoogleEmbedSection({ url, eventTitle }: EventGoogleEmbedProps) {
  const meta = getGoogleIntegrationType(url);
  const [isOpen, setIsOpen] = useState(true);

  if (meta.type === 'google-forms' && meta.embedUrl) {
    return (
      <section
        id="formulario-incorporado"
        className="mt-10 scroll-mt-24 overflow-hidden rounded-2xl border border-navy-800 bg-navy-900/90 shadow-xl"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-navy-800 bg-navy-950/60 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
              <FileText size={18} />
            </div>
            <div>
              <h3 className="text-base font-semibold text-white">Formulário de Inscrição Integrado</h3>
              <p className="text-xs text-polar-400">Preencha diretamente aqui ou abra em nova aba</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-navy-700 bg-navy-800 px-3 py-1.5 text-xs font-medium text-polar-200 transition-colors hover:border-cyan-500/40 hover:text-white"
            >
              Abrir em tela cheia <ExternalLink size={13} />
            </a>
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="inline-flex items-center gap-1 rounded-lg border border-navy-700 bg-navy-800 px-2.5 py-1.5 text-xs text-polar-300 hover:text-white"
              title={isOpen ? 'Recolher formulário' : 'Expandir formulário'}
            >
              <ChevronDown size={14} className={isOpen ? 'rotate-180 transition-transform' : 'transition-transform'} />
            </button>
          </div>
        </div>

        {isOpen && (
          <div className="p-3 sm:p-5 bg-navy-950/40">
            <div className="w-full overflow-hidden rounded-xl border border-navy-800 bg-white">
              <iframe
                src={meta.embedUrl}
                className="w-full h-[720px] sm:h-[800px] border-0"
                title={`Formulário de Inscrição - ${eventTitle}`}
                loading="lazy"
              >
                Carregando formulário do Google...
              </iframe>
            </div>
          </div>
        )}
      </section>
    );
  }

  if (meta.type === 'google-doc' || meta.type === 'google-sheets') {
    return (
      <section className="mt-10 rounded-2xl border border-navy-800 bg-navy-900/60 p-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/30">
              {meta.type === 'google-sheets' ? <FileSpreadsheet size={24} /> : <FileText size={24} />}
            </div>
            <div>
              <h3 className="text-lg font-semibold text-white">
                {meta.type === 'google-sheets' ? 'Planilha de Inscrição e Chaveamento' : 'Ficha de Inscrição e Regulamento'}
              </h3>
              <p className="mt-1 text-sm text-polar-300">
                O documento com todos os detalhes e lista de participantes está hospedado no Google.
              </p>
            </div>
          </div>
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-5 py-2.5 text-sm font-semibold text-navy-950 hover:bg-cyan-400 transition-colors"
          >
            Acessar Documento <ExternalLink size={16} />
          </a>
        </div>
      </section>
    );
  }

  return null;
}

