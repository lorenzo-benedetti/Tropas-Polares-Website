'use client';

import { useRouter } from 'next/navigation';
import { Check, Trash2 } from 'lucide-react';

interface MessageActionsProps {
  messageId: string;
  isRead: boolean;
}

export function MessageActions({ messageId, isRead }: MessageActionsProps) {
  const router = useRouter();

  const markAsRead = async () => {
    try {
      await fetch(`/api/contact/${messageId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ read: true }),
      });
      router.refresh();
    } catch (error) {
      console.error('Erro:', error);
    }
  };

  const handleDelete = async () => {
    if (!confirm('Excluir esta mensagem?')) return;
    try {
      await fetch(`/api/contact/${messageId}`, { method: 'DELETE' });
      router.refresh();
    } catch (error) {
      console.error('Erro:', error);
    }
  };

  return (
    <div className="flex shrink-0 items-center gap-1">
      {!isRead && (
        <button
          onClick={markAsRead}
          className="rounded-lg p-2 text-polar-400 transition-colors hover:bg-emerald-500/10 hover:text-emerald-400"
          title="Marcar como lida"
        >
          <Check size={15} />
        </button>
      )}
      <button
        onClick={handleDelete}
        className="rounded-lg p-2 text-polar-400 transition-colors hover:bg-red-500/10 hover:text-red-400"
        title="Excluir"
      >
        <Trash2 size={15} />
      </button>
    </div>
  );
}
