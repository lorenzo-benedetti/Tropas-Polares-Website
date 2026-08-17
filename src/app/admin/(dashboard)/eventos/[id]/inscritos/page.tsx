import { prisma } from '@/lib/db';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { Button, Badge } from '@/components/ui';
import { formatDate } from '@/lib/utils';

async function getEventWithRegistrations(id: string) {
  try {
    const event = await prisma.event.findUnique({
      where: { id },
      include: {
        registrations: {
          orderBy: { createdAt: 'desc' },
        },
      },
    });
    return event;
  } catch {
    return null;
  }
}

export default async function AdminEventInscritosPage({
  params,
}: {
  params: { id: string };
}) {
  const event = await getEventWithRegistrations(params.id);

  if (!event) {
    notFound();
  }

  return (
    <div>
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <Link href="/admin/eventos">
            <Button variant="ghost" size="sm" leftIcon={<ArrowLeft size={14} />}>
              Voltar
            </Button>
          </Link>
        </div>
        <h1 className="text-2xl font-bold text-white">Inscritos</h1>
        <p className="mt-1 text-sm text-polar-400">
          {event.title} — {event.registrations.length}
          {event.maxParticipants ? `/${event.maxParticipants}` : ''} inscritos
        </p>
      </div>

      {event.registrations.length === 0 ? (
        <div className="rounded-xl border border-navy-800 bg-navy-900 p-8 text-center">
          <p className="text-polar-400">Nenhum inscrito neste evento ainda.</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-navy-800">
          <table className="w-full text-left">
            <thead className="bg-navy-900/80">
              <tr>
                <th className="px-4 py-3 text-xs font-medium uppercase text-polar-400">#</th>
                <th className="px-4 py-3 text-xs font-medium uppercase text-polar-400">Nome</th>
                <th className="px-4 py-3 text-xs font-medium uppercase text-polar-400">Email</th>
                <th className="px-4 py-3 text-xs font-medium uppercase text-polar-400">Telefone</th>
                <th className="px-4 py-3 text-xs font-medium uppercase text-polar-400">Data</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-800">
              {event.registrations.map((reg, index) => (
                <tr key={reg.id} className="bg-navy-900/30 hover:bg-navy-900/60">
                  <td className="px-4 py-3 text-sm text-polar-500">{index + 1}</td>
                  <td className="px-4 py-3 text-sm font-medium text-white">{reg.name}</td>
                  <td className="px-4 py-3 text-sm text-polar-300">{reg.email}</td>
                  <td className="px-4 py-3 text-sm text-polar-300">{reg.phone || '—'}</td>
                  <td className="px-4 py-3 text-sm text-polar-400">{formatDate(reg.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
