'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { ArrowLeft, Check, X, UserCheck } from 'lucide-react';
import { Button, Badge } from '@/components/ui';

interface Registration {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  status: string;
  createdAt: string;
}

export default function AdminEventInscritosPage({ params }: { params: { id: string } }) {
  const [event, setEvent] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadEvent = async () => {
    try {
      const res = await fetch(`/api/events/${params.id}`);
      const data = await res.json();
      setEvent(data);
    } catch {}
    setIsLoading(false);
  };

  useEffect(() => { loadEvent(); }, []);

  const updateStatus = async (regId: string, status: 'CONFIRMED' | 'REJECTED') => {
    await fetch(`/api/events/${params.id}/register`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ registrationId: regId, status }),
    });
    loadEvent();
  };

  const deleteRegistration = async (regId: string) => {
    if (!confirm('Remover este inscrito?')) return;
    await fetch(`/api/events/${params.id}/register`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ registrationId: regId }),
    });
    loadEvent();
  };

  if (isLoading) return <p className="text-polar-400">Carregando...</p>;
  if (!event) return <p className="text-red-400">Evento não encontrado</p>;

  const registrations: Registration[] = event.registrations || [];
  const formatDate = (d: string) => new Date(d).toLocaleDateString('pt-BR');

  const statusBadge = (status: string) => {
    if (status === 'CONFIRMED') return <Badge variant="success">Confirmado</Badge>;
    if (status === 'REJECTED') return <Badge variant="error">Rejeitado</Badge>;
    return <Badge variant="warning">Pendente</Badge>;
  };

  return (
    <div>
      <div className="mb-8">
        <Link href="/admin/eventos" className="mb-2 inline-flex items-center gap-2 text-sm text-polar-400 hover:text-cyan-400">
          <ArrowLeft size={14} /> Voltar
        </Link>
        <h1 className="text-2xl font-bold text-white">Inscritos</h1>
        <p className="mt-1 text-sm text-polar-400">
          {event.title} — {registrations.length}
          {event.maxParticipants ? `/${event.maxParticipants}` : ''} inscritos
        </p>
      </div>

      {registrations.length === 0 ? (
        <div className="rounded-xl border border-navy-800 bg-navy-900 p-8 text-center text-polar-400">
          Nenhum inscrito neste evento ainda.
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-navy-800">
          <table className="w-full text-left">
            <thead className="bg-navy-900/80">
              <tr>
                <th className="px-4 py-3 text-xs font-medium uppercase text-polar-400">#</th>
                <th className="px-4 py-3 text-xs font-medium uppercase text-polar-400">Nome</th>
                <th className="px-4 py-3 text-xs font-medium uppercase text-polar-400">Email</th>
                <th className="px-4 py-3 text-xs font-medium uppercase text-polar-400">Status</th>
                <th className="px-4 py-3 text-xs font-medium uppercase text-polar-400">Data</th>
                <th className="px-4 py-3 text-xs font-medium uppercase text-polar-400">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-800">
              {registrations.map((reg, index) => (
                <tr key={reg.id} className="bg-navy-900/30 hover:bg-navy-900/60">
                  <td className="px-4 py-3 text-sm text-polar-500">{index + 1}</td>
                  <td className="px-4 py-3 text-sm font-medium text-white">{reg.name}</td>
                  <td className="px-4 py-3 text-sm text-polar-300">{reg.email}</td>
                  <td className="px-4 py-3">{statusBadge(reg.status)}</td>
                  <td className="px-4 py-3 text-sm text-polar-400">{formatDate(reg.createdAt)}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1">
                      {reg.status === 'PENDING' && (
                        <>
                          <button onClick={() => updateStatus(reg.id, 'CONFIRMED')} className="rounded-lg p-1.5 text-polar-400 hover:text-emerald-400" title="Confirmar">
                            <Check size={14} />
                          </button>
                          <button onClick={() => updateStatus(reg.id, 'REJECTED')} className="rounded-lg p-1.5 text-polar-400 hover:text-red-400" title="Rejeitar">
                            <X size={14} />
                          </button>
                        </>
                      )}
                      {reg.status === 'REJECTED' && (
                        <button onClick={() => updateStatus(reg.id, 'CONFIRMED')} className="rounded-lg p-1.5 text-polar-400 hover:text-emerald-400" title="Confirmar">
                          <UserCheck size={14} />
                        </button>
                      )}
                      <button onClick={() => deleteRegistration(reg.id)} className="rounded-lg p-1.5 text-polar-400 hover:text-red-400" title="Remover">
                        <X size={14} />
                      </button>
                    </div>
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
