'use client';

import { useState, useEffect } from 'react';
import { Button, Input, Textarea, Badge } from '@/components/ui';
import { Plus, Trophy, Trash2, Eye, EyeOff } from 'lucide-react';

interface Campaign {
  id: string;
  title: string;
  slug: string;
  type: string;
  game: string;
  status: string;
  published: boolean;
  leader: { name: string };
  _count: { players: number; matches: number };
  createdAt: string;
}

export default function AdminCampanhasPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    title: '', type: 'LEAGUE', game: '', description: '', rules: '', lore: '',
    duration: '', startDate: '', published: true, status: 'UPCOMING', leaderId: '',
  });
  const [members, setMembers] = useState<{id: string; name: string}[]>([]);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadCampaigns = async () => {
    try {
      const res = await fetch('/api/campaigns?includeAll=true');
      const data = await res.json();
      setCampaigns(data.campaigns || []);
    } catch { }
    setIsLoading(false);
  };

  const loadMembers = async () => {
    try {
      const res = await fetch('/api/members');
      const data = await res.json();
      setMembers((data.members || []).map((m: any) => ({ id: m.id, name: m.name })));
    } catch {}
  };

  useEffect(() => { loadCampaigns(); loadMembers(); }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      const res = await fetch('/api/campaigns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          startDate: form.startDate || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao criar');

      setForm({ title: '', type: 'LEAGUE', game: '', description: '', rules: '', lore: '', duration: '', startDate: '', published: true, status: 'UPCOMING', leaderId: '' });
      setShowForm(false);
      loadCampaigns();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const togglePublish = async (id: string, published: boolean) => {
    await fetch(`/api/campaigns/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ published: !published }),
    });
    loadCampaigns();
  };

  const changeStatus = async (id: string, status: string) => {
    await fetch(`/api/campaigns/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    loadCampaigns();
  };

  const deleteCampaign = async (id: string) => {
    if (!confirm('Tem certeza? Isso remove todas as partidas e registros.')) return;
    await fetch(`/api/campaigns/${id}`, { method: 'DELETE' });
    loadCampaigns();
  };

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Campanhas & Ligas</h1>
          <p className="mt-1 text-sm text-polar-400">{campaigns.length} campanha(s) criada(s)</p>
        </div>
        <Button onClick={() => setShowForm(!showForm)} leftIcon={<Plus size={16} />}>
          {showForm ? 'Cancelar' : 'Nova Campanha'}
        </Button>
      </div>

      {/* Create form */}
      {showForm && (
        <form onSubmit={handleCreate} className="mb-8 rounded-xl border border-navy-800 bg-navy-900/50 p-6 space-y-4">
          {error && <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">{error}</div>}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Input id="c-title" label="Nome *" placeholder="Liga Escalation 40K" value={form.title} onChange={(e) => setForm({...form, title: e.target.value})} required />
            <div>
              <label className="mb-1.5 block text-sm font-medium text-polar-300">Tipo *</label>
              <select value={form.type} onChange={(e) => setForm({...form, type: e.target.value})} className="w-full rounded-lg border border-navy-700 bg-navy-900 px-4 py-2.5 text-sm text-white focus:border-cyan-500 focus:outline-none">
                <option value="LEAGUE">Liga (competitiva)</option>
                <option value="CAMPAIGN">Campanha (narrativa)</option>
              </select>
            </div>
            <Input id="c-game" label="Jogo *" placeholder="Warhammer 40.000" value={form.game} onChange={(e) => setForm({...form, game: e.target.value})} required />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Input id="c-duration" label="Duração" placeholder="8 semanas" value={form.duration} onChange={(e) => setForm({...form, duration: e.target.value})} />
            <Input id="c-start" type="date" label="Início" value={form.startDate} onChange={(e) => setForm({...form, startDate: e.target.value})} />
            <div>
              <label className="mb-1.5 block text-sm font-medium text-polar-300">Status</label>
              <select value={form.status} onChange={(e) => setForm({...form, status: e.target.value})} className="w-full rounded-lg border border-navy-700 bg-navy-900 px-4 py-2.5 text-sm text-white focus:border-cyan-500 focus:outline-none">
                <option value="UPCOMING">Em breve</option>
                <option value="ACTIVE">Ativa</option>
                <option value="FINISHED">Finalizada</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-polar-300">Líder da Campanha *</label>
            <select value={form.leaderId} onChange={(e) => setForm({...form, leaderId: e.target.value})} className="w-full rounded-lg border border-navy-700 bg-navy-900 px-4 py-2.5 text-sm text-white focus:border-cyan-500 focus:outline-none" required>
              <option value="">Selecione o líder...</option>
              {members.map(m => (
                <option key={m.id} value={m.id}>{m.name}</option>
              ))}
            </select>
          </div>

          <Input id="c-cover" label="URL da Imagem de Capa" placeholder="https://..." value={(form as any).coverImage || ''} onChange={(e) => setForm({...form, coverImage: e.target.value} as any)} />

          <Textarea id="c-desc" label="Descrição *" placeholder="O que é, como participar..." value={form.description} onChange={(e) => setForm({...form, description: e.target.value})} required className="min-h-[80px]" />
          <Textarea id="c-rules" label="Regras (opcional)" placeholder="Pontuação, restrições..." value={form.rules} onChange={(e) => setForm({...form, rules: e.target.value})} className="min-h-[60px]" />

          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.published} onChange={(e) => setForm({...form, published: e.target.checked})} className="h-4 w-4 rounded border-navy-700 bg-navy-900 text-cyan-500" />
              <span className="text-sm text-polar-200">Publicar imediatamente</span>
            </label>
          </div>

          <Button type="submit" isLoading={submitting}>Criar Campanha</Button>
        </form>
      )}

      {/* List */}
      {isLoading ? (
        <p className="text-polar-400">Carregando...</p>
      ) : campaigns.length === 0 ? (
        <div className="rounded-xl border border-navy-800 bg-navy-900/30 p-12 text-center">
          <Trophy className="mx-auto h-10 w-10 text-polar-600" />
          <p className="mt-3 text-polar-400">Nenhuma campanha criada</p>
        </div>
      ) : (
        <div className="space-y-3">
          {campaigns.map((c) => (
            <div key={c.id} className="rounded-xl border border-navy-800 bg-navy-900/50 p-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-medium text-white">{c.title}</h3>
                    {!c.published && <Badge variant="warning">Rascunho</Badge>}
                  </div>
                  <p className="text-xs text-cyan-400">{c.game} • {c.type === 'CAMPAIGN' ? 'Campanha' : 'Liga'}</p>
                  <p className="mt-1 text-xs text-polar-500">
                    {c._count.players} jogadores • {c._count.matches} partidas • Líder: {c.leader?.name || '—'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={c.status}
                    onChange={(e) => changeStatus(c.id, e.target.value)}
                    className="rounded border border-navy-700 bg-navy-900 px-2 py-1 text-xs text-white"
                  >
                    <option value="UPCOMING">Em breve</option>
                    <option value="ACTIVE">Ativa</option>
                    <option value="FINISHED">Finalizada</option>
                  </select>
                  <button onClick={() => togglePublish(c.id, c.published)} className="rounded-lg p-2 text-polar-400 hover:text-white" title={c.published ? 'Despublicar' : 'Publicar'}>
                    {c.published ? <Eye size={15} /> : <EyeOff size={15} />}
                  </button>
                  <button onClick={() => deleteCampaign(c.id)} className="rounded-lg p-2 text-polar-400 hover:text-red-400" title="Excluir">
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
