import { Fragment, type ReactNode } from 'react';

/**
 * Markdown simples e SEGURO (não aceita HTML): títulos (#, ##, ###), parágrafos,
 * **negrito**, *itálico*, listas (- / 1.), tabelas (| a | b |), linha (---) e
 * links [texto](https://... ou /caminho).
 */

function safeHref(url: string): string | null {
  const u = url.trim();
  if (/^https?:\/\//i.test(u) || u.startsWith('/') || u.startsWith('#') || /^mailto:/i.test(u)) return u;
  return null;
}

function inline(text: string, keyBase: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const pattern = /(\*\*([^*]+)\*\*|\*([^*]+)\*|\[([^\]]+)\]\(([^)\s]+)\))/g;
  let last = 0;
  let match: RegExpExecArray | null;
  let i = 0;
  while ((match = pattern.exec(text)) !== null) {
    if (match.index > last) nodes.push(text.slice(last, match.index));
    const key = `${keyBase}-${i++}`;
    if (match[2] !== undefined) {
      nodes.push(<strong key={key} className="font-semibold text-white">{match[2]}</strong>);
    } else if (match[3] !== undefined) {
      nodes.push(<em key={key}>{match[3]}</em>);
    } else if (match[4] !== undefined && match[5] !== undefined) {
      const href = safeHref(match[5]);
      nodes.push(
        href ? (
          <a key={key} href={href} className="text-cyan-400 underline underline-offset-2 hover:text-cyan-300" {...(href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
            {match[4]}
          </a>
        ) : (
          <Fragment key={key}>{match[4]}</Fragment>
        ),
      );
    }
    last = pattern.lastIndex;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

const splitRow = (line: string) =>
  line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());

export function SimpleMarkdown({ text, className }: { text: string; className?: string }) {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const blocks: ReactNode[] = [];
  let i = 0;
  let k = 0;

  while (i < lines.length) {
    const line = lines[i] ?? '';
    const trimmed = line.trim();
    const key = `b${k++}`;

    if (!trimmed) {
      i++;
      continue;
    }

    const heading = /^(#{1,3})\s+(.*)$/.exec(trimmed);
    if (heading) {
      const level = heading[1]!.length;
      const content = inline(heading[2]!, key);
      if (level === 1) blocks.push(<h2 key={key} className="md-h1 mt-8 font-display text-2xl font-bold text-white">{content}</h2>);
      else if (level === 2) blocks.push(<h2 key={key} className="md-h2 mt-10 border-b border-navy-800 pb-2 font-display text-xl font-bold text-white sm:text-2xl">{content}</h2>);
      else blocks.push(<h3 key={key} className="md-h3 mt-6 text-sm font-semibold uppercase tracking-wide text-cyan-400">{content}</h3>);
      i++;
      continue;
    }

    if (/^-{3,}$/.test(trimmed)) {
      blocks.push(<hr key={key} className="my-8 border-navy-800" />);
      i++;
      continue;
    }

    // Tabela: linha de cabeçalho + linha separadora
    if (trimmed.startsWith('|') && /^\|?\s*:?-{3,}/.test((lines[i + 1] ?? '').trim())) {
      const head = splitRow(trimmed);
      const rows: string[][] = [];
      i += 2;
      while (i < lines.length && (lines[i] ?? '').trim().startsWith('|')) {
        rows.push(splitRow(lines[i]!));
        i++;
      }
      blocks.push(
        <div key={key} className="md-table my-4 overflow-x-auto rounded-lg border border-navy-800">
          <table className="w-full min-w-[480px] text-left text-sm">
            <thead className="bg-navy-900 text-xs uppercase tracking-wide text-polar-300">
              <tr>{head.map((h, hi) => <th key={hi} className="px-3 py-2 font-semibold">{inline(h, `${key}-h${hi}`)}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-navy-800 text-polar-300">
              {rows.map((r, ri) => (
                <tr key={ri} className="align-top">
                  {r.map((c, ci) => (
                    <td key={ci} className={ci === 0 ? 'px-3 py-2 font-medium text-white' : 'px-3 py-2'}>{inline(c, `${key}-${ri}-${ci}`)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
      continue;
    }

    // Listas
    const isUl = (l: string) => /^[-*]\s+/.test(l.trim());
    const isOl = (l: string) => /^\d+[.)]\s+/.test(l.trim());
    if (isUl(trimmed) || isOl(trimmed)) {
      const ordered = isOl(trimmed);
      const items: string[] = [];
      while (i < lines.length && (ordered ? isOl(lines[i] ?? '') : isUl(lines[i] ?? ''))) {
        items.push((lines[i] ?? '').trim().replace(ordered ? /^\d+[.)]\s+/ : /^[-*]\s+/, ''));
        i++;
      }
      const Tag = ordered ? 'ol' : 'ul';
      blocks.push(
        <Tag key={key} className={`my-3 space-y-1.5 pl-5 ${ordered ? 'list-decimal' : 'list-disc'} marker:text-cyan-500`}>
          {items.map((it, ii) => <li key={ii}>{inline(it, `${key}-${ii}`)}</li>)}
        </Tag>,
      );
      continue;
    }

    // Parágrafo: junta linhas até a próxima linha vazia ou bloco especial
    const para: string[] = [];
    while (i < lines.length) {
      const l = (lines[i] ?? '').trim();
      if (!l || /^#{1,3}\s/.test(l) || /^-{3,}$/.test(l) || l.startsWith('|') || isUl(l) || isOl(l)) break;
      para.push(l);
      i++;
    }
    blocks.push(<p key={key} className="md-p my-3">{inline(para.join(' '), key)}</p>);
  }

  return <div className={className}>{blocks}</div>;
}
