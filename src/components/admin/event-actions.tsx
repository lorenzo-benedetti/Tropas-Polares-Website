'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Pencil, Trash2, Users } from 'lucide-react';

interface EventActionsProps {
  eventId: string;
}

export function EventActions({ eventId }: EventActionsProps) {
  const router = useRouter();
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = async () => {
    if (!confirm('Excluir este evento e TODAS as inscrições dele? Isso não pode ser desfeito (a exclusão fica registrada na auditoria).')) return;

    setIsDeleting(true);
    try {
      const res = await fetch(`/api/events/${eventId}`, { method: 'DELETE' });
      if (res.ok) {
        router.refresh();
      }
    } catch (error) {
      console.error('Erro ao excluir:', error);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="flex items-center gap-1">
      <Link
        href={`/admin/eventos/${eventId}?aba=informacoes`}
        className="rounded-lg p-2 text-polar-400 transition-colors hover:bg-white/5 hover:text-white"
        title="Editar"
      >
        <Pencil size={15} />
      </Link>
      <Link
        href={`/admin/eventos/${eventId}?aba=inscritos`}
        className="rounded-lg p-2 text-polar-400 transition-colors hover:bg-white/5 hover:text-cyan-400"
        title="Ver inscritos"
      >
        <Users size={15} />
      </Link>
      <button
        onClick={handleDelete}
        disabled={isDeleting}
        className="rounded-lg p-2 text-polar-400 transition-colors hover:bg-red-500/10 hover:text-red-400 disabled:opacity-50"
        title="Excluir"
      >
        <Trash2 size={15} />
      </button>
    </div>
  );
}
