import Link from 'next/link';
import { Download } from 'lucide-react';
import { prisma } from '@/lib/db';
import { Badge } from '@/components/ui';
import { cn } from '@/lib/utils';
import {
  PARADE_2027,
  PARADE_MODALITIES,
  PARADE_MODALITY_LABELS,
  getParadeCategoryLabel,
  type ParadeModalityValue,
} from '@/lib/parade';

export const dynamic = 'force-dynamic';

const STATUS_LABELS: Record<string, string> = {
  PENDING: 'Pendente',
  CONFIRMED: 'Confirmada',
  CANCELLED: 'Cancelada',
};

const STATUS_VARIANTS: Record<string, 'warning' | 'success' | 'error'> = {
  PENDING: 'warning',
  CONFIRMED: 'success',
  CANCELLED: 'error',
};

const MODALITY_VARIANTS: Record<ParadeModalityValue, 'info' | 'success' | 'warning'> = {
  MOSTRA: 'info',
  TROFEUS: 'warning',
  ABERTO: 'success',
};

async function getRegistrations() {
  try {
    return await prisma.paradeRegistration.findMany({
      where: { edition: PARADE_2027.edition },
      orderBy: { createdAt: 'desc' },
    });
  } catch {
    return [];
  }
}

export default async function AdminParadePage({
  searchParams,
}: {
  searchParams: { modalidade?: string };
}) {
  const all = await getRegistrations();
  const active = PARADE_MODALITIES.find((m) => m === searchParams.modalidade);
  const registrations = active ? all.filter((r) => r.modality === active) : all;

  const counts: Record<ParadeModalityValue, number> = { MOSTRA: 0, TROFEUS: 0, ABERTO: 0 };
  for (const r of all) counts[r.modality] += 1;

  const csvHref = `/api/parade/registrations?format=csv${active ? `&modality=${active}` : ''}`;

  const filters: { key: ParadeModalityValue | undefined; label: string; count: number }[] = [
    { key: undefined, label: 'Todas', count: all.length },
    ...PARADE_MODALITIES.map((m) => ({ key: m, label: PARADE_MODALITY_LABELS[m], count: counts[m] })),
  ];

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Parade {PARADE_2027.edition}</h1>
          <p className="mt-1 text-sm text-polar-400">
            {all.length} inscrição(ões) no total
            {active && ` · ${registrations.length} em ${PARADE_MODALITY_LABELS[active]}`}
          </p>
        </div>
        <a
          href={csvHref}
          className="inline-flex h-10 items-center gap-2 rounded-lg border border-cyan-500/50 px-5 text-sm font-medium text-cyan-400 transition-all hover:border-cyan-400 hover:bg-cyan-500/10"
        >
          <Download size={16} />
          Exportar CSV
        </a>
      </div>

      {/* Filtros por modalidade */}
      <div className="mb-6 flex flex-wrap gap-2">
        {filters.map((f) => {
          const isActive = f.key === active;
          return (
            <Link
              key={f.label}
              href={f.key ? `/admin/parade?modalidade=${f.key}` : '/admin/parade'}
              className={cn(
                'rounded-full border px-4 py-1.5 text-sm font-medium transition-all',
                isActive
                  ? 'border-cyan-500/40 bg-cyan-500/20 text-cyan-400'
                  : 'border-navy-800 bg-navy-900 text-polar-400 hover:border-navy-700 hover:text-white',
              )}
            >
              {f.label} <span className="ml-1 text-xs opacity-70">{f.count}</span>
            </Link>
          );
        })}
      </div>

      {registrations.length === 0 ? (
        <div className="rounded-xl border border-navy-800 bg-navy-900 p-12 text-center">
          <p className="text-polar-400">Nenhuma inscrição encontrada.</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-navy-800 bg-navy-900/50">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="border-b border-navy-800 text-xs uppercase tracking-wide text-polar-500">
              <tr>
                <th className="px-4 py-3">Data</th>
                <th className="px-4 py-3">Modalidade</th>
                <th className="px-4 py-3">Participante</th>
                <th className="px-4 py-3">Detalhes</th>
                <th className="px-4 py-3">Código</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-800">
              {registrations.map((r) => (
                <tr key={r.id} className="align-top">
                  <td className="whitespace-nowrap px-4 py-3 text-polar-400">
                    {r.createdAt.toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' })}
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={MODALITY_VARIANTS[r.modality]}>
                      {PARADE_MODALITY_LABELS[r.modality]}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-white">{r.name}</p>
                    <p className="text-xs text-polar-400">{r.email}</p>
                    <p className="text-xs text-polar-400">{r.whatsapp}</p>
                    <p className="mt-1 text-xs text-polar-500">
                      {r.isMember ? 'Associado' : 'Não associado'}
                    </p>
                  </td>
                  <td className="max-w-sm px-4 py-3 text-polar-300">
                    {r.modality === 'MOSTRA' && <p>{r.pieceCount} peça(s)</p>}
                    {r.categories.length > 0 && (
                      <p>{r.categories.map(getParadeCategoryLabel).join(', ')}</p>
                    )}
                    {r.piecesDescription && (
                      <p className="mt-1 whitespace-pre-line text-xs text-polar-400">
                        {r.piecesDescription}
                      </p>
                    )}
                    {r.city && <p className="mt-1 text-xs text-polar-400">Cidade: {r.city}</p>}
                    {r.portfolio && (
                      <p className="text-xs text-polar-400">Portfólio: {r.portfolio}</p>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {r.validationCode ? (
                      <span className="rounded-md border border-cyan-500/30 bg-cyan-500/10 px-2 py-1 font-mono text-sm tracking-widest text-cyan-300">
                        {r.validationCode}
                      </span>
                    ) : (
                      <span className="text-polar-600">-</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={STATUS_VARIANTS[r.status] ?? 'warning'}>
                      {STATUS_LABELS[r.status] ?? r.status}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
