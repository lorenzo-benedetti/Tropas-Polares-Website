'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Send, Undo2 } from 'lucide-react';
import { Button } from '@/components/ui';

export type PublishStage = 'DRAFT' | 'AWAITING_PUBLICATION' | 'PUBLISHED';

/** Barra de situação + botão "Enviar para publicação" do evento do membro. */
export function MemberEventPublish({ eventId, stage }: { eventId: string; stage: PublishStage }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const call = async (method: 'POST' | 'DELETE') => {
    if (method === 'POST' && !confirm('Enviar o evento para a administração publicar? Você ainda pode cancelar o envio para continuar editando.')) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/member/events/${eventId}/publish`, { method });
      const data = await res.json().catch(() => ({}));
      alert(data.message || data.error || (res.ok ? 'Pronto.' : 'Erro'));
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  if (stage === 'PUBLISHED') {
    return (
      <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
        Publicado no site. Você continua gerenciando inscritos e formulário; mudanças ficam na auditoria.
      </div>
    );
  }

  if (stage === 'AWAITING_PUBLICATION') {
    return (
      <div className="flex flex-col gap-3 rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-4 py-3 text-sm text-cyan-200 sm:flex-row sm:items-center">
        <p className="flex-1">Enviado para publicação. A administração vai revisar; você recebe um e-mail quando o evento for publicado.</p>
        <Button type="button" size="sm" variant="ghost" isLoading={busy} leftIcon={<Undo2 size={14} />} onClick={() => void call('DELETE')}>
          Cancelar envio
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200 sm:flex-row sm:items-center">
      <p className="flex-1">
        Rascunho (só você e a administração veem). Monte as informações e o formulário de inscrição; depois envie para
        a administração publicar.
      </p>
      <Button type="button" size="sm" isLoading={busy} leftIcon={<Send size={14} />} onClick={() => void call('POST')}>
        Enviar para publicação
      </Button>
    </div>
  );
}
