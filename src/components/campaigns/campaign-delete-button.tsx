'use client';

import { useRouter } from 'next/navigation';
import { Trash2 } from 'lucide-react';
import { callApi, errorMessage } from './api';

/** Admin: excluir campanha (com partidas, rodadas e avisos). A auditoria fica. */
export function CampaignDeleteButton({ id, title }: { id: string; title: string }) {
  const router = useRouter();
  const remove = async () => {
    const typed = prompt(`Excluir "${title}" com todas as partidas, rodadas e avisos?\nDigite EXCLUIR para confirmar.`);
    if (typed !== 'EXCLUIR') return;
    try {
      await callApi(`/api/campaigns/${id}`, 'DELETE');
      router.refresh();
    } catch (err) {
      alert(errorMessage(err));
    }
  };
  return (
    <button type="button" onClick={() => void remove()} className="rounded-lg p-2 text-polar-400 hover:text-red-400" title="Excluir">
      <Trash2 size={15} />
    </button>
  );
}
