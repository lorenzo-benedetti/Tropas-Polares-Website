'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Save, Upload } from 'lucide-react';
import { Button, Input, Textarea } from '@/components/ui';
import { GAMES } from '@/lib/games';
import { SCORING_MODES } from '@/lib/campaign-standings';
import type { CampaignFormValues } from '@/lib/campaign-form-data';
import { callApi, errorMessage, inputClass } from './api';

interface Props {
  initial: CampaignFormValues;
  /** member = mestre; admin = edição com campos de emergência; create = admin criando */
  mode: 'member' | 'admin' | 'create';
  members?: { id: string; name: string }[];
}

const toInt = (v: string) => (v.trim() === '' ? null : Number(v));

/** Formulário de informações da campanha (mestre e admin). */
export function CampaignForm({ initial, mode, members = [] }: Props) {
  const router = useRouter();
  const [form, setForm] = useState<CampaignFormValues>(initial);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const isAdmin = mode !== 'member';

  const set = <K extends keyof CampaignFormValues>(key: K, value: CampaignFormValues[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const upload = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('folder', 'campanhas');
      const res = await fetch('/api/upload', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok || !data.url) throw new Error(data.error || 'Erro no upload');
      set('coverImage', data.url as string);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setUploading(false);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setMessage('');
    const payload: Record<string, unknown> = {
      title: form.title,
      type: form.type,
      game: form.game,
      description: form.description,
      rules: form.rules,
      lore: form.lore,
      coverImage: form.coverImage,
      startDate: form.startDate || null,
      endDate: form.endDate || null,
      duration: form.duration,
      registrationOpen: form.registrationOpen,
      maxPlayers: toInt(form.maxPlayers),
      scoringMode: form.scoringMode,
      pointsWin: toInt(form.pointsWin) ?? 0,
      pointsDraw: toInt(form.pointsDraw) ?? 0,
      pointsLoss: toInt(form.pointsLoss) ?? 0,
    };
    if (isAdmin) {
      payload.leaderId = form.leaderId;
      if (mode === 'admin') {
        payload.published = form.published;
        payload.status = form.status;
      }
    }
    try {
      if (mode === 'create') {
        const data = await callApi<{ campaign: { id: string } }>('/api/campaigns', 'POST', payload);
        router.push(`/admin/campanhas/${data.campaign.id}?aba=informacoes`);
        return;
      }
      const data = await callApi(`/api/campaigns/${form.id}`, 'PATCH', payload);
      setMessage(data.message || 'Salvo.');
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const scoring = SCORING_MODES.find((s) => s.value === form.scoringMode);

  return (
    <form onSubmit={submit} className="space-y-6">
      {isAdmin && (
        <div className="grid grid-cols-1 gap-4 rounded-lg border border-amber-500/20 bg-amber-500/5 p-4 sm:grid-cols-3">
          <label className="text-sm text-polar-200">
            Mestre (membro ativo) *
            <select value={form.leaderId} onChange={(e) => set('leaderId', e.target.value)} className={`mt-1 ${inputClass}`} required>
              <option value="">Escolha...</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>{m.name}</option>
              ))}
            </select>
          </label>
          {mode === 'admin' && (
            <>
              <label className="text-sm text-polar-200">
                Situação (emergência)
                <select value={form.status} onChange={(e) => set('status', e.target.value as CampaignFormValues['status'])} className={`mt-1 ${inputClass}`}>
                  <option value="UPCOMING">Em breve</option>
                  <option value="ACTIVE">Em andamento</option>
                  <option value="FINISHED">Encerrada</option>
                </select>
              </label>
              <label className="flex items-center gap-2 self-end pb-2 text-sm text-polar-200">
                <input type="checkbox" checked={form.published} onChange={(e) => set('published', e.target.checked)} className="h-4 w-4 accent-cyan-500" />
                Publicada no site
              </label>
            </>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <Input id="c-title" label="Título *" value={form.title} onChange={(e) => set('title', e.target.value)} required />
        </div>
        <label className="text-sm font-medium text-polar-200">
          Tipo
          <select value={form.type} onChange={(e) => set('type', e.target.value as 'CAMPAIGN' | 'LEAGUE')} className={`mt-1.5 ${inputClass}`}>
            <option value="CAMPAIGN">Campanha (narrativa)</option>
            <option value="LEAGUE">Liga (competitiva)</option>
          </select>
        </label>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <label className="text-sm font-medium text-polar-200">
          Jogo *
          <input list="campaign-games" value={form.game} onChange={(e) => set('game', e.target.value)} className={`mt-1.5 ${inputClass}`} required />
          <datalist id="campaign-games">
            {GAMES.map((g) => <option key={g} value={g} />)}
          </datalist>
        </label>
        <Input id="c-start" type="date" label="Data de abertura" value={form.startDate} onChange={(e) => set('startDate', e.target.value)} />
        <Input id="c-end" type="date" label="Data de término da campanha" value={form.endDate} onChange={(e) => set('endDate', e.target.value)} />
      </div>

      <Textarea id="c-desc" label="Descrição (aparece nos cards) *" value={form.description} onChange={(e) => set('description', e.target.value)} className="min-h-[90px]" required />
      <Textarea id="c-lore" label="História / Lore (aceita **negrito**, listas e links)" value={form.lore} onChange={(e) => set('lore', e.target.value)} className="min-h-[160px]" />
      <Textarea id="c-rules" label="Regras (aceita **negrito**, listas e links)" value={form.rules} onChange={(e) => set('rules', e.target.value)} className="min-h-[160px]" />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <Input id="c-cover" label="Imagem de capa (URL)" value={form.coverImage} onChange={(e) => set('coverImage', e.target.value)} placeholder="https://..." />
        </div>
        {isAdmin ? (
          <label className="flex cursor-pointer items-center justify-center gap-2 self-end rounded-lg border border-cyan-500/40 px-3 py-2.5 text-sm text-cyan-400 hover:bg-cyan-500/10">
            <Upload size={14} /> {uploading ? 'Enviando...' : 'Enviar imagem'}
            <input type="file" accept="image/*" className="hidden" onChange={(e) => void upload(e.target.files?.[0])} />
          </label>
        ) : (
          <Input id="c-duration" label="Duração (texto)" value={form.duration} onChange={(e) => set('duration', e.target.value)} placeholder="Ex.: 8 semanas" />
        )}
      </div>
      {isAdmin && (
        <Input id="c-duration" label="Duração (texto)" value={form.duration} onChange={(e) => set('duration', e.target.value)} placeholder="Ex.: 8 semanas" />
      )}

      <fieldset className="rounded-lg border border-navy-800 p-4">
        <legend className="px-2 text-sm font-semibold text-white">Inscrições (somente membros)</legend>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="flex items-center gap-2 text-sm text-polar-200">
            <input type="checkbox" checked={form.registrationOpen} onChange={(e) => set('registrationOpen', e.target.checked)} className="h-4 w-4 accent-cyan-500" />
            Inscrições abertas
          </label>
          <Input id="c-max" type="number" min={2} label="Limite de jogadores (vazio = sem limite)" value={form.maxPlayers} onChange={(e) => set('maxPlayers', e.target.value)} />
        </div>
        <p className="mt-2 text-xs text-polar-500">A lista de inscritos aprovados é sempre pública na página da campanha.</p>
      </fieldset>

      <fieldset className="rounded-lg border border-navy-800 p-4">
        <legend className="px-2 text-sm font-semibold text-white">Pontuação</legend>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
          <label className="text-sm text-polar-200">
            Classificar por
            <select value={form.scoringMode} onChange={(e) => set('scoringMode', e.target.value as CampaignFormValues['scoringMode'])} className={`mt-1 ${inputClass}`}>
              {SCORING_MODES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </label>
          <Input id="c-pw" type="number" label="Pontos por vitória" value={form.pointsWin} onChange={(e) => set('pointsWin', e.target.value)} />
          <Input id="c-pd" type="number" label="Pontos por empate" value={form.pointsDraw} onChange={(e) => set('pointsDraw', e.target.value)} />
          <Input id="c-pl" type="number" label="Pontos por derrota" value={form.pointsLoss} onChange={(e) => set('pointsLoss', e.target.value)} />
        </div>
        <p className="mt-2 text-xs text-polar-500">
          {scoring?.help} A tabela sempre mostra pontos, vitórias e winrate; o critério escolhido define a ordem.
        </p>
      </fieldset>

      {error && <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2 text-sm text-red-400">{error}</p>}
      {message && <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-sm text-emerald-400">{message}</p>}

      <Button type="submit" isLoading={busy} leftIcon={<Save size={16} />}>
        {mode === 'create' ? 'Criar campanha' : 'Salvar informações'}
      </Button>
    </form>
  );
}
