'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Megaphone, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui';
import { callApi, errorMessage, inputClass } from './api';

export interface NoticeView {
  id: string;
  title: string;
  body: string;
  authorName: string;
  createdAt: string;
}

/** Mestre/admin: avisos para os jogadores (aparecem na página da campanha). */
export function CampaignNoticesManager({ campaignId, notices, published }: { campaignId: string; notices: NoticeView[]; published: boolean }) {
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [notify, setNotify] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setMsg('');
    try {
      const data = await callApi(`/api/campaigns/${campaignId}/notices`, 'POST', { title, body, notify });
      setMsg(data.message || 'Aviso publicado.');
      setTitle('');
      setBody('');
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id: string) => {
    if (!confirm('Apagar este aviso?')) return;
    try {
      await callApi(`/api/campaigns/${campaignId}/notices?noticeId=${encodeURIComponent(id)}`, 'DELETE');
      router.refresh();
    } catch (err) {
      alert(errorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={submit} className="space-y-3 rounded-xl border border-navy-800 bg-navy-900/50 p-5">
        <h3 className="flex items-center gap-2 font-semibold text-white"><Megaphone size={16} /> Novo aviso</h3>
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Título" className={inputClass} required minLength={3} />
        <textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder="Texto do aviso" className={`min-h-[100px] ${inputClass}`} required minLength={3} />
        <label className="flex items-center gap-2 text-sm text-polar-300">
          <input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} className="h-4 w-4 accent-cyan-500" disabled={!published} />
          Enviar por e-mail aos jogadores aprovados{!published && ' (depois da publicação)'}
        </label>
        {error && <p className="text-sm text-red-400">{error}</p>}
        {msg && <p className="text-sm text-emerald-400">{msg}</p>}
        <Button type="submit" size="sm" isLoading={busy}>Publicar aviso</Button>
      </form>

      {notices.length === 0 ? (
        <p className="rounded-xl border border-navy-800 bg-navy-900/30 p-6 text-center text-sm text-polar-400">Nenhum aviso.</p>
      ) : (
        <ul className="space-y-3">
          {notices.map((n) => (
            <li key={n.id} className="rounded-xl border border-navy-800 bg-navy-900/40 p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-medium text-white">{n.title}</p>
                  <p className="text-xs text-polar-500">
                    {n.authorName} · {new Date(n.createdAt).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short' })}
                  </p>
                </div>
                <button type="button" onClick={() => void remove(n.id)} className="text-polar-500 hover:text-red-400" aria-label="Apagar aviso">
                  <Trash2 size={16} />
                </button>
              </div>
              <p className="mt-2 whitespace-pre-line text-sm text-polar-300">{n.body}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
