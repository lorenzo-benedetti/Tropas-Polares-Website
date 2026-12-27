'use client';

import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Save, Trash2 } from 'lucide-react';
import { Button, Input, Textarea } from '@/components/ui';
import { FIELD_TYPES } from '@/lib/form-fields';
import { cn } from '@/lib/utils';
import { fromLocalInput, toLocalInput } from '@/lib/datetime-brt';

type FieldType = (typeof FIELD_TYPES)[number]['value'];

interface Track {
  id: string;
  title: string;
  description: string;
  membersOnly: boolean;
  capacity: string; // vazio = ilimitado
  requiresApproval: boolean;
  generateCode: boolean;
  opensAt: string; // datetime-local (Brasília), vazio = segue o evento
  closesAt: string;
  hasFee: boolean; // taxa só desta modalidade
  feeAmount: string;
  feeNote: string;
  registrations: number;
}

interface Field {
  id: string;
  label: string;
  type: FieldType;
  optionsText: string; // uma opção por linha
  required: boolean;
  helpText: string;
  trackIds: string[]; // vazio = todas as modalidades
}

const tempId = () => `new-${Math.random().toString(36).slice(2, 10)}`;
const hasOptions = (type: FieldType) => FIELD_TYPES.find((t) => t.value === type)?.hasOptions ?? false;

function move<T>(list: T[], index: number, delta: number): T[] {
  const target = index + delta;
  if (target < 0 || target >= list.length) return list;
  const copy = [...list];
  [copy[index], copy[target]] = [copy[target] as T, copy[index] as T];
  return copy;
}

const checkbox = 'h-4 w-4 rounded border-navy-700 bg-navy-900 accent-cyan-500';

/** "60", "60,00", "1.200,50" ou "60.5" -> número */
function parseMoney(text: string): number {
  const t = text.trim();
  const normalized = t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t;
  const n = parseFloat(normalized);
  return isNaN(n) || n < 0 ? 0 : n;
}

export function EventFormBuilder({ eventId }: { eventId: string }) {
  const [tracks, setTracks] = useState<Track[] | null>(null);
  const [fields, setFields] = useState<Field[]>([]);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [dirty, setDirty] = useState(false);

  const load = async () => {
    const res = await fetch(`/api/admin/events/${eventId}/form`, { cache: 'no-store' });
    const data = await res.json();
    if (!res.ok) {
      setMessage({ ok: false, text: data.error || 'Erro ao carregar' });
      return;
    }
    setTracks(
      (
        data.tracks as Array<
          Omit<Track, 'capacity' | 'description' | 'opensAt' | 'closesAt' | 'hasFee' | 'feeAmount' | 'feeNote'> & {
            capacity: number | null;
            description: string | null;
            registrationOpensAt: string | null;
            registrationClosesAt: string | null;
            feeAmount: number | null;
            feeNote: string | null;
          }
        >
      ).map(({ registrationOpensAt, registrationClosesAt, feeAmount, feeNote, ...t }) => ({
        ...t,
        description: t.description ?? '',
        capacity: t.capacity ? String(t.capacity) : '',
        opensAt: toLocalInput(registrationOpensAt),
        closesAt: toLocalInput(registrationClosesAt),
        hasFee: feeAmount !== null,
        feeAmount: feeAmount !== null ? String(feeAmount).replace('.', ',') : '',
        feeNote: feeNote ?? '',
      })),
    );
    setFields(
      (data.fields as Array<{ id: string; label: string; type: FieldType; options: string[]; required: boolean; helpText: string | null; trackIds: string[] }>).map((f) => ({
        id: f.id,
        label: f.label,
        type: f.type,
        optionsText: f.options.join('\n'),
        required: f.required,
        helpText: f.helpText ?? '',
        trackIds: f.trackIds,
      })),
    );
    setDirty(false);
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventId]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  if (!tracks) return <p className="text-polar-400">{message?.text ?? 'Carregando formulário...'}</p>;

  const updateTrack = (id: string, patch: Partial<Track>) => {
    setTracks((list) => list!.map((t) => (t.id === id ? { ...t, ...patch } : t)));
    setDirty(true);
  };
  const updateField = (id: string, patch: Partial<Field>) => {
    setFields((list) => list.map((f) => (f.id === id ? { ...f, ...patch } : f)));
    setDirty(true);
  };

  const addTrack = () => {
    setTracks((list) => [
      ...list!,
      { id: tempId(), title: '', description: '', membersOnly: false, capacity: '', requiresApproval: false, generateCode: false, opensAt: '', closesAt: '', hasFee: false, feeAmount: '', feeNote: '', registrations: 0 },
    ]);
    setDirty(true);
  };
  const removeTrack = (track: Track) => {
    if (tracks.length === 1) return alert('O evento precisa de pelo menos uma modalidade.');
    if (track.registrations > 0) return alert('Esta modalidade tem inscrições e não pode ser apagada.');
    if (!confirm(`Apagar a modalidade "${track.title || 'sem nome'}"? As perguntas exclusivas dela também serão apagadas.`)) return;
    setTracks((list) => list!.filter((t) => t.id !== track.id));
    // Perguntas só desta modalidade são apagadas; nas demais, ela sai da lista
    setFields((list) =>
      list
        .filter((f) => !(f.trackIds.length > 0 && f.trackIds.every((id) => id === track.id)))
        .map((f) => ({ ...f, trackIds: f.trackIds.filter((id) => id !== track.id) })),
    );
    setDirty(true);
  };

  const addField = (type: FieldType) => {
    setFields((list) => [
      ...list,
      { id: tempId(), label: '', type, optionsText: '', required: type === 'ACCEPT', helpText: '', trackIds: [] },
    ]);
    setDirty(true);
  };

  const save = async () => {
    setSaving(true);
    setMessage(null);
    try {
      const payload = {
        tracks: tracks.map((t) => ({
          id: t.id,
          title: t.title,
          description: t.description || null,
          membersOnly: t.membersOnly,
          capacity: t.capacity ? parseInt(t.capacity, 10) : null,
          requiresApproval: t.requiresApproval,
          generateCode: t.generateCode,
          registrationOpensAt: fromLocalInput(t.opensAt),
          registrationClosesAt: fromLocalInput(t.closesAt),
          feeAmount: t.hasFee ? parseMoney(t.feeAmount) : null,
          feeNote: t.hasFee ? t.feeNote || null : null,
        })),
        fields: fields.map((f) => ({
          id: f.id,
          label: f.label,
          type: f.type,
          options: hasOptions(f.type)
            ? f.optionsText.split('\n').map((o) => o.trim()).filter(Boolean)
            : [],
          required: f.required,
          helpText: f.helpText || null,
          trackIds: f.trackIds,
        })),
      };
      const res = await fetch(`/api/admin/events/${eventId}/form`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Erro ao salvar');
      setMessage({ ok: true, text: 'Formulário salvo.' });
      await load();
    } catch (err) {
      setMessage({ ok: false, text: err instanceof Error ? err.message : 'Erro ao salvar' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="rounded-lg border border-cyan-500/20 bg-cyan-500/5 px-4 py-3 text-sm text-polar-300">
        <strong className="text-white">Nome, e-mail, celular e data da inscrição</strong> já são coletados
        automaticamente pela conta Google. Aqui você cria as <strong className="text-white">modalidades</strong> (ex.:
        Mostra, Concurso, Workshop) e as <strong className="text-white">perguntas extras</strong>.
      </div>

      {/* Modalidades */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-white">Modalidades de inscrição</h3>
          <Button type="button" size="sm" variant="outline" leftIcon={<Plus size={14} />} onClick={addTrack}>
            Nova modalidade
          </Button>
        </div>
        <div className="space-y-3">
          {tracks.map((t, i) => (
            <div key={t.id} className="rounded-xl border border-navy-800 bg-navy-900/50 p-4">
              <div className="flex items-start gap-2">
                <div className="flex flex-col">
                  <button type="button" onClick={() => { setTracks(move(tracks, i, -1)); setDirty(true); }} disabled={i === 0} className="p-1 text-polar-500 hover:text-white disabled:opacity-30" aria-label="Subir">
                    <ArrowUp size={14} />
                  </button>
                  <button type="button" onClick={() => { setTracks(move(tracks, i, 1)); setDirty(true); }} disabled={i === tracks.length - 1} className="p-1 text-polar-500 hover:text-white disabled:opacity-30" aria-label="Descer">
                    <ArrowDown size={14} />
                  </button>
                </div>
                <div className="grid flex-1 grid-cols-1 gap-3 md:grid-cols-3">
                  <Input id={`track-title-${t.id}`} label="Nome *" value={t.title} onChange={(e) => updateTrack(t.id, { title: e.target.value })} placeholder="Ex.: Inscrição, Mostra, Parade Aberto" />
                  <Input id={`track-cap-${t.id}`} label="Vagas desta modalidade" type="number" min={1} value={t.capacity} onChange={(e) => updateTrack(t.id, { capacity: e.target.value })} placeholder="Vazio = sem limite próprio" />
                  <div className="flex items-end justify-end">
                    <span className="mr-auto text-xs text-polar-500">{t.registrations} inscrição(ões)</span>
                    <button type="button" onClick={() => removeTrack(t)} className="rounded-lg p-2 text-polar-400 hover:bg-red-500/10 hover:text-red-400" aria-label="Apagar modalidade">
                      <Trash2 size={15} />
                    </button>
                  </div>
                  <Input id={`track-open-${t.id}`} type="datetime-local" label="Inscrições desta modalidade abrem em" value={t.opensAt} onChange={(e) => updateTrack(t.id, { opensAt: e.target.value })} helperText="Vazio = segue o evento" />
                  <Input id={`track-close-${t.id}`} type="datetime-local" label="Encerram em" value={t.closesAt} onChange={(e) => updateTrack(t.id, { closesAt: e.target.value })} helperText="Vazio = segue o evento" />
                  <div className="hidden md:block" />
                  <div className="md:col-span-3">
                    <Textarea id={`track-desc-${t.id}`} label="Descrição (aparece no card da modalidade)" value={t.description} onChange={(e) => updateTrack(t.id, { description: e.target.value })} className="min-h-[70px]" />
                  </div>
                  <div className="rounded-lg border border-navy-800 bg-navy-950/40 p-3 md:col-span-3">
                    <label className="flex items-center gap-2 text-sm text-polar-200">
                      <input type="checkbox" className={checkbox} checked={t.hasFee} onChange={(e) => updateTrack(t.id, { hasFee: e.target.checked })} />
                      Taxa só desta modalidade
                    </label>
                    {t.hasFee && (
                      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <Input id={`track-fee-${t.id}`} label="Valor (R$)" inputMode="decimal" placeholder="60,00" value={t.feeAmount} onChange={(e) => updateTrack(t.id, { feeAmount: e.target.value })} />
                        <div className="sm:col-span-2">
                          <Input id={`track-fee-note-${t.id}`} label="Como pagar" placeholder="Ex.: No dia do evento" value={t.feeNote} onChange={(e) => updateTrack(t.id, { feeNote: e.target.value })} />
                        </div>
                      </div>
                    )}
                    <p className="mt-2 text-xs text-polar-500">
                      Substitui a taxa geral do evento nesta modalidade. O site não cobra: a diretoria marca &quot;Taxa paga&quot; na lista de inscritos.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-polar-200 md:col-span-3">
                    <label className="flex items-center gap-2"><input type="checkbox" className={checkbox} checked={t.membersOnly} onChange={(e) => updateTrack(t.id, { membersOnly: e.target.checked })} />Só membros</label>
                    <label className="flex items-center gap-2"><input type="checkbox" className={checkbox} checked={t.requiresApproval} onChange={(e) => updateTrack(t.id, { requiresApproval: e.target.checked })} />Precisa de confirmação do admin</label>
                    <label className="flex items-center gap-2"><input type="checkbox" className={checkbox} checked={t.generateCode} onChange={(e) => updateTrack(t.id, { generateCode: e.target.checked })} />Gerar código de 6 dígitos</label>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Perguntas */}
      <section>
        <h3 className="mb-3 text-lg font-semibold text-white">Perguntas extras</h3>
        {fields.length === 0 && (
          <p className="mb-3 text-sm text-polar-500">Nenhuma pergunta extra. Adicione abaixo, se precisar.</p>
        )}
        <div className="space-y-3">
          {fields.map((f, i) => (
            <div key={f.id} className="rounded-xl border border-navy-800 bg-navy-900/50 p-4">
              <div className="flex items-start gap-2">
                <div className="flex flex-col">
                  <button type="button" onClick={() => { setFields(move(fields, i, -1)); setDirty(true); }} disabled={i === 0} className="p-1 text-polar-500 hover:text-white disabled:opacity-30" aria-label="Subir">
                    <ArrowUp size={14} />
                  </button>
                  <button type="button" onClick={() => { setFields(move(fields, i, 1)); setDirty(true); }} disabled={i === fields.length - 1} className="p-1 text-polar-500 hover:text-white disabled:opacity-30" aria-label="Descer">
                    <ArrowDown size={14} />
                  </button>
                </div>
                <div className="grid flex-1 grid-cols-1 gap-3 md:grid-cols-3">
                  <div className="md:col-span-2">
                    <Input id={`field-label-${f.id}`} label={f.type === 'ACCEPT' ? 'Texto da declaração *' : 'Pergunta *'} value={f.label} onChange={(e) => updateField(f.id, { label: e.target.value })} placeholder={f.type === 'ACCEPT' ? 'Ex.: Li e aceito o regulamento' : 'Ex.: Qual exército você vai usar?'} />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-polar-200" htmlFor={`field-type-${f.id}`}>Tipo</label>
                    <select id={`field-type-${f.id}`} value={f.type} onChange={(e) => updateField(f.id, { type: e.target.value as FieldType, required: e.target.value === 'ACCEPT' ? true : f.required })} className="w-full rounded-lg border border-navy-700 bg-navy-900 px-3 py-2.5 text-sm text-white focus:border-cyan-500 focus:outline-none">
                      {FIELD_TYPES.map((t) => (
                        <option key={t.value} value={t.value}>{t.label}</option>
                      ))}
                    </select>
                  </div>
                  {hasOptions(f.type) && (
                    <div className="md:col-span-3">
                      <Textarea id={`field-opts-${f.id}`} label="Opções (uma por linha) *" value={f.optionsText} onChange={(e) => updateField(f.id, { optionsText: e.target.value })} placeholder={'Opção A\nOpção B'} className="min-h-[90px]" />
                    </div>
                  )}
                  <div className="md:col-span-3">
                    <Input id={`field-help-${f.id}`} label="Texto de ajuda (opcional)" value={f.helpText} onChange={(e) => updateField(f.id, { helpText: e.target.value })} />
                  </div>
                  {tracks.length > 1 && (
                    <fieldset className="md:col-span-3">
                      <legend className="mb-1.5 text-sm font-medium text-polar-200">Vale para</legend>
                      <div className="flex flex-wrap gap-x-5 gap-y-2 rounded-lg border border-navy-800 bg-navy-950/40 px-3 py-2.5 text-sm text-polar-200">
                        <label className="flex items-center gap-2 font-medium">
                          <input
                            type="checkbox"
                            className={checkbox}
                            checked={f.trackIds.length === 0}
                            onChange={(e) => updateField(f.id, { trackIds: e.target.checked ? [] : [tracks[0]!.id] })}
                          />
                          Todas as modalidades
                        </label>
                        {tracks.map((t) => {
                          const on = f.trackIds.length === 0 || f.trackIds.includes(t.id);
                          return (
                            <label key={t.id} className={cn('flex items-center gap-2', f.trackIds.length === 0 && 'opacity-60')}>
                              <input
                                type="checkbox"
                                className={checkbox}
                                checked={on}
                                onChange={(e) => {
                                  const current = f.trackIds.length === 0 ? tracks.map((x) => x.id) : f.trackIds;
                                  let next = e.target.checked ? [...current, t.id] : current.filter((id) => id !== t.id);
                                  if (next.length === 0) {
                                    alert('A pergunta precisa valer para pelo menos uma modalidade.');
                                    return;
                                  }
                                  if (next.length === tracks.length) next = []; // todas marcadas = "Todas"
                                  updateField(f.id, { trackIds: next });
                                }}
                              />
                              {t.title || '(sem nome)'}
                            </label>
                          );
                        })}
                      </div>
                      <p className="mt-1 text-xs text-polar-500">
                        Quem se inscreve numa modalidade desmarcada não vê esta pergunta.
                      </p>
                    </fieldset>
                  )}
                  <div className="flex items-center justify-between md:col-span-3">
                    <label className={cn('flex items-center gap-2 text-sm text-polar-200', f.type === 'ACCEPT' && 'opacity-50')}>
                      <input type="checkbox" className={checkbox} checked={f.type === 'ACCEPT' ? true : f.required} disabled={f.type === 'ACCEPT'} onChange={(e) => updateField(f.id, { required: e.target.checked })} />
                      Obrigatória
                    </label>
                    <button type="button" onClick={() => { if (confirm('Apagar esta pergunta? Respostas já dadas deixam de aparecer na lista e no CSV.')) { setFields(fields.filter((x) => x.id !== f.id)); setDirty(true); } }} className="rounded-lg p-2 text-polar-400 hover:bg-red-500/10 hover:text-red-400" aria-label="Apagar pergunta">
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {FIELD_TYPES.map((t) => (
            <Button key={t.value} type="button" size="sm" variant="secondary" leftIcon={<Plus size={14} />} onClick={() => addField(t.value)}>
              {t.label}
            </Button>
          ))}
        </div>
      </section>

      {/* Salvar */}
      <div className="sticky bottom-0 flex flex-wrap items-center gap-3 border-t border-navy-800 bg-navy-950/95 py-4 backdrop-blur">
        <Button type="button" onClick={() => void save()} isLoading={saving} leftIcon={<Save size={16} />}>
          Salvar formulário
        </Button>
        {dirty && <span className="text-xs text-amber-300">Alterações não salvas</span>}
        {message && <span className={cn('text-sm', message.ok ? 'text-emerald-400' : 'text-red-400')}>{message.text}</span>}
      </div>
    </div>
  );
}
