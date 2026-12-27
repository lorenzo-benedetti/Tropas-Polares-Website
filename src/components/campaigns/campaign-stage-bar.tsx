'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check, Eye, EyeOff, Send, Trash2, Undo2, X } from 'lucide-react';
import { Button } from '@/components/ui';
import type { CampaignStage } from '@/lib/campaigns';
import { callApi, errorMessage } from './api';

interface Props {
  campaignId: string;
  stage: CampaignStage;
  isAdmin: boolean;
  leaderName: string;
  rejectionReason?: string | null;
  publishRequestedAt?: string | null;
}

const box = {
  amber: 'border-amber-500/30 bg-amber-500/10 text-amber-200',
  cyan: 'border-cyan-500/30 bg-cyan-500/10 text-cyan-200',
  green: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
  red: 'border-red-500/30 bg-red-500/10 text-red-300',
};

/** Situação da campanha + ações do mestre (enviar para publicação) e do admin (aprovar, publicar). */
export function CampaignStageBar({ campaignId, stage, isAdmin, leaderName, rejectionReason, publishRequestedAt }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const run = async (fn: () => Promise<{ message?: string }>, after?: () => void) => {
    setBusy(true);
    try {
      const data = await fn();
      alert(data.message || 'Pronto.');
      if (after) after();
      else router.refresh();
    } catch (err) {
      alert(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const approval = (action: 'approve' | 'reject') => {
    let reason = '';
    if (action === 'reject') {
      reason = prompt(`Motivo da recusa (vai por e-mail para ${leaderName}):`) ?? '';
      if (reason.trim().length < 3) return;
    } else if (!confirm(`Aprovar a proposta? ${leaderName} recebe um e-mail para montar a campanha.`)) return;
    void run(() => callApi(`/api/admin/campaigns/${campaignId}/approval`, 'POST', { action, reason }));
  };

  const publish = (published: boolean) => {
    if (!confirm(published ? 'Publicar a campanha no site? O mestre recebe um e-mail.' : 'Tirar a campanha do ar?')) return;
    void run(() => callApi(`/api/campaigns/${campaignId}`, 'PATCH', { published }));
  };

  const removeProposal = () => {
    if (!confirm('Excluir esta proposta?')) return;
    void run(() => callApi(`/api/campaigns/${campaignId}`, 'DELETE'), () => router.push(isAdmin ? '/admin/campanhas' : '/membros'));
  };

  const requestPublish = (method: 'POST' | 'DELETE') => {
    if (method === 'POST' && !confirm('Enviar para a administração publicar? Você pode cancelar o envio para continuar editando.')) return;
    void run(() => callApi(`/api/member/campaigns/${campaignId}/publish`, method));
  };

  const wrap = (tone: keyof typeof box, text: React.ReactNode, actions?: React.ReactNode) => (
    <div className={`flex flex-col gap-3 rounded-lg border px-4 py-3 text-sm sm:flex-row sm:items-center ${box[tone]}`}>
      <div className="flex-1">{text}</div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );

  if (stage === 'PENDING') {
    return wrap(
      'amber',
      isAdmin ? `Proposta de ${leaderName} aguardando aprovação.` : 'Proposta enviada. Aguardando a aprovação da administração.',
      isAdmin ? (
        <>
          <Button type="button" size="sm" isLoading={busy} leftIcon={<Check size={14} />} onClick={() => approval('approve')}>Aprovar proposta</Button>
          <Button type="button" size="sm" variant="ghost" isLoading={busy} leftIcon={<X size={14} />} onClick={() => approval('reject')}>Recusar</Button>
        </>
      ) : (
        <Button type="button" size="sm" variant="ghost" isLoading={busy} leftIcon={<Trash2 size={14} />} onClick={removeProposal}>Retirar proposta</Button>
      ),
    );
  }

  if (stage === 'REJECTED') {
    return wrap(
      'red',
      <>Proposta recusada.{rejectionReason ? <> Motivo: <strong>{rejectionReason}</strong></> : null}</>,
      <>
        {isAdmin && <Button type="button" size="sm" isLoading={busy} leftIcon={<Check size={14} />} onClick={() => approval('approve')}>Aprovar mesmo assim</Button>}
        <Button type="button" size="sm" variant="ghost" isLoading={busy} leftIcon={<Trash2 size={14} />} onClick={removeProposal}>Excluir</Button>
      </>,
    );
  }

  if (stage === 'PUBLISHED') {
    return wrap(
      'green',
      isAdmin ? 'Publicada no site.' : 'Publicada no site. Você continua gerenciando tudo por aqui; mudanças ficam na auditoria.',
      isAdmin ? <Button type="button" size="sm" variant="ghost" isLoading={busy} leftIcon={<EyeOff size={14} />} onClick={() => publish(false)}>Tirar do ar</Button> : null,
    );
  }

  if (stage === 'AWAITING_PUBLICATION') {
    const when = publishRequestedAt
      ? new Date(publishRequestedAt).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short' })
      : '';
    return wrap(
      'cyan',
      isAdmin ? `${leaderName} pediu a publicação em ${when}. Revise as abas e publique.` : 'Enviada para publicação. Você recebe um e-mail quando for publicada.',
      isAdmin ? (
        <Button type="button" size="sm" isLoading={busy} leftIcon={<Eye size={14} />} onClick={() => publish(true)}>Publicar</Button>
      ) : (
        <Button type="button" size="sm" variant="ghost" isLoading={busy} leftIcon={<Undo2 size={14} />} onClick={() => requestPublish('DELETE')}>Cancelar envio</Button>
      ),
    );
  }

  // DRAFT
  return wrap(
    'amber',
    isAdmin
      ? 'Aprovada, em montagem pelo mestre (rascunho).'
      : 'Proposta aprovada! Monte a história, regras, pontuação e datas; depois envie para a administração publicar.',
    isAdmin ? (
      <Button type="button" size="sm" isLoading={busy} leftIcon={<Eye size={14} />} onClick={() => publish(true)}>Publicar agora</Button>
    ) : (
      <Button type="button" size="sm" isLoading={busy} leftIcon={<Send size={14} />} onClick={() => requestPublish('POST')}>Enviar para publicação</Button>
    ),
  );
}
