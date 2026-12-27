'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { LogOut, Calendar, Camera, PlusCircle, Shield, Send, Upload, X, Trophy, Settings } from 'lucide-react';
import { Container, Button, Input, Textarea } from '@/components/ui';
import Link from 'next/link';

interface MemberInfo {
  id: string;
  name: string;
  email: string;
  role: string;
}

export default function MembrosAreaPage() {
  const router = useRouter();
  const [member, setMember] = useState<MemberInfo | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'home' | 'photos' | 'events' | 'manage-events' | 'campaigns' | 'my-campaigns' | 'finances' | 'estatuto' | 'settings'>('home');

  useEffect(() => {
    // Check session via httpOnly cookie (server validates)
    fetch('/api/member/session')
      .then((res) => {
        if (!res.ok) throw new Error('Not authenticated');
        return res.json();
      })
      .then((data) => {
        setMember(data.member);
        setIsLoading(false);
      })
      .catch(() => {
        // Fallback: check sessionStorage for backward compatibility
        const token = sessionStorage.getItem('member_token');
        const info = sessionStorage.getItem('member_info');
        if (token && info) {
          try {
            setMember(JSON.parse(info));
            setIsLoading(false);
            return;
          } catch {}
        }
        router.push('/membros/login');
      });
  }, [router]);

  const handleLogout = async () => {
    // Clear cookie via API
    await fetch('/api/member/session', { method: 'DELETE' });
    // Clear sessionStorage fallback
    sessionStorage.removeItem('member_token');
    sessionStorage.removeItem('member_info');
    // Full page reload to clear all React state (header, etc)
    window.location.href = '/membros/login';
  };

  if (isLoading) {
    return (
      <section className="py-16">
        <Container className="text-center">
          <p className="text-polar-400">Carregando...</p>
        </Container>
      </section>
    );
  }

  if (!member) return null;

  return (
    <section className="py-16">
      <Container size="md">
        {/* Header */}
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">
              Olá, {member.name.split(' ')[0]}! 👋
            </h1>
            <p className="mt-1 text-sm text-polar-400">Área exclusiva para membros</p>
          </div>
          <Button variant="ghost" onClick={handleLogout} leftIcon={<LogOut size={16} />}>
            Sair
          </Button>
        </div>

        {/* Member card */}
        <div className="mb-8 rounded-xl border border-cyan-500/20 bg-cyan-500/5 p-6">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-cyan-500/20">
              <Shield size={24} className="text-cyan-400" />
            </div>
            <div>
              <p className="font-medium text-white">{member.name}</p>
              <p className="text-sm text-polar-400">{member.email}</p>
              <p className="mt-1 text-xs text-emerald-400">
                {member.role === 'COMISSAO_EVENTOS' && '📋 Comissão de Eventos'}
                {member.role === 'LIDER_CAMPANHA' && '⚔️ Líder de Campanha'}
                {member.role === 'MEMBRO' && 'Membro ativo'}
              </p>
            </div>
          </div>
        </div>

        {/* Navigation tabs */}
        <div className="mb-6 flex flex-wrap gap-2 border-b border-navy-800 pb-3">
          <TabButton active={activeTab === 'home'} onClick={() => setActiveTab('home')}>
            Início
          </TabButton>
          <TabButton active={activeTab === 'photos'} onClick={() => setActiveTab('photos')} icon={<Camera size={14} />}>
            Fotos
          </TabButton>
          <TabButton active={activeTab === 'events'} onClick={() => setActiveTab('events')} icon={<PlusCircle size={14} />}>
            Solicitar Evento
          </TabButton>
          {member.role === 'COMISSAO_EVENTOS' && (
            <TabButton active={activeTab === 'manage-events'} onClick={() => setActiveTab('manage-events')} icon={<Calendar size={14} />}>
              Gerenciar Eventos
            </TabButton>
          )}
          {member.role === 'LIDER_CAMPANHA' && (
            <TabButton active={activeTab === 'campaigns'} onClick={() => setActiveTab('campaigns')} icon={<Send size={14} />}>
              Campanhas & Ligas
            </TabButton>
          )}
          <TabButton active={activeTab === 'my-campaigns'} onClick={() => setActiveTab('my-campaigns')} icon={<Trophy size={14} />}>
            Minhas Campanhas
          </TabButton>
          <TabButton active={activeTab === 'finances'} onClick={() => setActiveTab('finances')}>
            Finanças
          </TabButton>
          <TabButton active={activeTab === 'estatuto'} onClick={() => setActiveTab('estatuto')}>
            Estatuto
          </TabButton>
          <TabButton active={activeTab === 'settings'} onClick={() => setActiveTab('settings')}>
            Conta
          </TabButton>
        </div>

        {/* Tab content */}
        {activeTab === 'home' && <HomeTab />}
        {activeTab === 'photos' && <PhotosTab />}
        {activeTab === 'events' && <EventRequestTab />}
        {activeTab === 'manage-events' && member.role === 'COMISSAO_EVENTOS' && <ManageEventsTab />}
        {activeTab === 'campaigns' && member.role === 'LIDER_CAMPANHA' && <CampaignsTab />}
        {activeTab === 'my-campaigns' && <MyCampaignsTab memberId={member.id} />}
        {activeTab === 'finances' && <FinancesTab />}
        {activeTab === 'estatuto' && <EstatutoTab />}
        {activeTab === 'settings' && <SettingsTab />}
      </Container>
    </section>
  );
}

// Home tab
function HomeTab() {
  const [myRequests, setMyRequests] = useState<any[]>([]);
  const [myPhotos, setMyPhotos] = useState<any[]>([]);

  useEffect(() => {
    const token = sessionStorage.getItem('member_token');
    if (!token) return;

    // Load my event requests
    fetch('/api/member/event-requests', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((data) => setMyRequests(data.requests || []))
      .catch(() => {});

    // Load my photos
    fetch('/api/member/photos', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((data) => setMyPhotos(data.photos || []))
      .catch(() => {});
  }, []);

  const pendingRequests = myRequests.filter((r) => r.status === 'PENDING');
  const pendingPhotos = myPhotos.filter((p) => p.status === 'PENDING');
  const approvedRequests = myRequests.filter((r) => r.status === 'APPROVED');

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Link href="/eventos" className="block">
          <div className="rounded-xl border border-navy-800 bg-navy-900 p-6 transition-all hover:border-cyan-500/30 hover:shadow-polar">
            <Calendar size={24} className="text-cyan-400" />
            <h3 className="mt-3 font-semibold text-white">Próximos Eventos</h3>
            <p className="mt-1 text-sm text-polar-400">Veja e inscreva-se nos eventos</p>
          </div>
        </Link>
        <Link href="/galeria" className="block">
          <div className="rounded-xl border border-navy-800 bg-navy-900 p-6 transition-all hover:border-cyan-500/30 hover:shadow-polar">
            <Camera size={24} className="text-cyan-400" />
            <h3 className="mt-3 font-semibold text-white">Galeria</h3>
            <p className="mt-1 text-sm text-polar-400">Fotos dos encontros e miniaturas</p>
          </div>
        </Link>
      </div>

      {/* Pending items */}
      {(pendingRequests.length > 0 || pendingPhotos.length > 0) && (
        <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-5">
          <h3 className="text-sm font-semibold text-amber-300">Aguardando aprovação</h3>
          <div className="mt-3 space-y-2">
            {pendingRequests.map((req) => (
              <div key={req.id} className="flex items-center justify-between rounded-lg bg-navy-900/50 px-3 py-2">
                <span className="text-sm text-polar-300">🎮 {req.title}</span>
                <span className="text-xs text-amber-400">Pendente</span>
              </div>
            ))}
            {pendingPhotos.map((photo) => (
              <div key={photo.id} className="flex items-center justify-between rounded-lg bg-navy-900/50 px-3 py-2">
                <span className="text-sm text-polar-300">📷 {photo.title || 'Foto enviada'}</span>
                <span className="text-xs text-amber-400">Pendente</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Approved events */}
      {approvedRequests.length > 0 && (
        <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-5">
          <h3 className="text-sm font-semibold text-emerald-300">Eventos aprovados</h3>
          <div className="mt-3 space-y-2">
            {approvedRequests.map((req) => (
              <div key={req.id} className="flex items-center justify-between rounded-lg bg-navy-900/50 px-3 py-2">
                <span className="text-sm text-polar-300">✅ {req.title}</span>
                <span className="text-xs text-emerald-400">Aprovado</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="rounded-xl border border-navy-800 bg-navy-900/50 p-6">
        <h2 className="text-lg font-semibold text-white">Avisos para Membros</h2>
        <p className="mt-2 text-sm text-polar-400">
          Envie fotos das suas miniaturas e solicite novos eventos!
          Use as abas acima para acessar essas funcionalidades.
        </p>
      </div>
    </div>
  );
}

// Photos tab
function PhotosTab() {
  const [isUploading, setIsUploading] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [uploadedUrl, setUploadedUrl] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const getToken = () => sessionStorage.getItem('member_token') || '';

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    setError('');

    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch('/api/member/upload', {
        method: 'POST',
        headers: { Authorization: `Bearer ${getToken()}` },
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setUploadedUrl(data.url);
    } catch (err: any) {
      setError(err.message || 'Erro ao fazer upload');
    } finally {
      setIsUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadedUrl) {
      setError('Faça upload de uma foto primeiro');
      return;
    }

    setError('');
    setMessage('');

    try {
      const res = await fetch('/api/member/photos', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify({ url: uploadedUrl, title, description }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setMessage('Foto enviada para aprovação! A administração irá revisar.');
      setTitle('');
      setDescription('');
      setUploadedUrl('');
    } catch (err: any) {
      setError(err.message || 'Erro ao enviar foto');
    }
  };

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-lg font-semibold text-white">Enviar Fotos</h2>
        <p className="mt-1 text-sm text-polar-400">
          Envie fotos das suas miniaturas, partidas ou eventos. Após aprovação, elas aparecerão na galeria.
        </p>
      </div>

      {message && (
        <div className="mb-4 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-400">
          {message}
        </div>
      )}
      {error && (
        <div className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="rounded-xl border border-navy-800 bg-navy-900/50 p-6 space-y-4">
        {/* Upload area */}
        <div>
          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-dashed border-navy-600 px-4 py-8 transition-colors hover:border-cyan-400 hover:bg-navy-800/50">
            <Upload className="h-6 w-6 text-cyan-400" />
            <span className="text-sm text-polar-300">
              {isUploading ? 'Enviando...' : uploadedUrl ? 'Foto carregada! Clique para trocar' : 'Clique para selecionar uma foto'}
            </span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={handleUpload}
              disabled={isUploading}
              className="hidden"
            />
          </label>

          {uploadedUrl && (
            <div className="mt-3 relative">
              <img src={uploadedUrl} alt="Preview" className="h-48 w-full rounded-lg object-cover" />
              <button
                type="button"
                onClick={() => setUploadedUrl('')}
                className="absolute top-2 right-2 rounded-full bg-navy-950/80 p-1 text-white hover:bg-red-500"
              >
                <X size={16} />
              </button>
            </div>
          )}
        </div>

        <Input
          id="photo-title"
          placeholder="Título (opcional) — ex: Meu Space Marine"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />

        <Textarea
          id="photo-description"
          placeholder="Descrição (opcional) — conte sobre a miniatura ou momento"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="min-h-[80px]"
        />

        <Button type="submit" disabled={!uploadedUrl || isUploading} leftIcon={<Send size={16} />}>
          Enviar para Aprovação
        </Button>
      </form>
    </div>
  );
}

// Event request tab
function EventRequestTab() {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const getToken = () => sessionStorage.getItem('member_token') || '';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    setMessage('');

    try {
      const res = await fetch('/api/member/event-requests', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify({ title, description, date, time }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setMessage('Solicitação enviada! A administração irá analisar e aprovar.');
      setTitle('');
      setDescription('');
      setDate('');
      setTime('');
    } catch (err: any) {
      setError(err.message || 'Erro ao enviar solicitação');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-lg font-semibold text-white">Solicitar Evento</h2>
        <p className="mt-1 text-sm text-polar-400">
          Quer organizar um evento ou partida? Envie sua sugestão e a administração irá avaliar e publicar.
        </p>
      </div>

      {message && (
        <div className="mb-4 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-400">
          {message}
        </div>
      )}
      {error && (
        <div className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="rounded-xl border border-navy-800 bg-navy-900/50 p-6 space-y-4">
        <Input
          id="event-title"
          label="Título do Evento *"
          placeholder="Ex: Torneio de Kill Team"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />

        <Textarea
          id="event-description"
          label="Descrição *"
          placeholder="Descreva o evento: o que será jogado, formato, número de jogadores..."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          required
          className="min-h-[120px]"
        />

        <div className="grid grid-cols-2 gap-4">
          <Input
            id="event-date"
            type="date"
            label="Data sugerida *"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
          />
          <Input
            id="event-time"
            label="Horário sugerido"
            placeholder="14:30"
            value={time}
            onChange={(e) => setTime(e.target.value)}
          />
        </div>

        <Button type="submit" isLoading={isLoading} leftIcon={<Send size={16} />}>
          Enviar Solicitação
        </Button>
      </form>
    </div>
  );
}

// Tab button component
function TabButton({ active, onClick, icon, children }: { active: boolean; onClick: () => void; icon?: React.ReactNode; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
        active ? 'bg-cyan-500/10 text-cyan-400' : 'text-polar-400 hover:text-white'
      }`}
    >
      {icon}
      {children}
    </button>
  );
}

// Manage Events tab (Comissão de Eventos)
function ManageEventsTab() {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('14:30');
  const [location, setLocation] = useState('R. Mal. Deodoro, 2413 - Alto da XV, Curitiba/PR');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const getToken = () => sessionStorage.getItem('member_token') || '';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    setMessage('');

    try {
      // Comissão de eventos pode criar evento diretamente (será publicado como pendente para admin aprovar)
      const res = await fetch('/api/member/event-requests', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify({
          title,
          description,
          date,
          time,
          location,
          fromComissao: true,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setMessage('Evento enviado para aprovação da administração! Como membro da Comissão, sua solicitação tem prioridade.');
      setTitle('');
      setDescription('');
      setDate('');
      setTime('14:30');
    } catch (err: any) {
      setError(err.message || 'Erro ao criar evento');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-lg font-semibold text-white">Gerenciar Eventos</h2>
        <p className="mt-1 text-sm text-polar-400">
          Como membro da Comissão de Eventos, você pode criar eventos com prioridade de aprovação.
        </p>
      </div>

      {message && (
        <div className="mb-4 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-400">
          {message}
        </div>
      )}
      {error && (
        <div className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="rounded-xl border border-navy-800 bg-navy-900/50 p-6 space-y-4">
        <Input
          id="manage-event-title"
          label="Título do Evento *"
          placeholder="Ex: Torneio de Kill Team - Edição Especial"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />
        <Textarea
          id="manage-event-desc"
          label="Descrição *"
          placeholder="Descreva o evento: formato, regras, o que trazer..."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          required
          className="min-h-[120px]"
        />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Input
            id="manage-event-date"
            type="date"
            label="Data *"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
          />
          <Input
            id="manage-event-time"
            label="Horário"
            value={time}
            onChange={(e) => setTime(e.target.value)}
          />
          <Input
            id="manage-event-location"
            label="Local"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
          />
        </div>
        <Button type="submit" isLoading={isLoading} leftIcon={<Calendar size={16} />}>
          Criar Evento
        </Button>
      </form>
    </div>
  );
}

// Campaigns tab (Líder de Campanha) - Criar e gerenciar campanhas
function CampaignsTab() {
  const [view, setView] = useState<'list' | 'create'>('list');
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [form, setForm] = useState({ title: '', type: 'CAMPAIGN', game: '', description: '', rules: '', lore: '', duration: '', startDate: '' });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const getToken = () => sessionStorage.getItem('member_token') || '';

  useEffect(() => {
    fetch('/api/campaigns')
      .then(res => res.json())
      .then(data => { setCampaigns(data.campaigns || []); setIsLoading(false); })
      .catch(() => setIsLoading(false));
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setMessage('');

    try {
      const res = await fetch('/api/campaigns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}` },
        body: JSON.stringify({
          ...form,
          startDate: form.startDate || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao criar');

      setMessage('Campanha criada! Aguardando publicação pela administração.');
      setForm({ title: '', type: 'CAMPAIGN', game: '', description: '', rules: '', lore: '', duration: '', startDate: '' });
      setView('list');
      // Reload campaigns
      const reload = await fetch('/api/campaigns').then(r => r.json());
      setCampaigns(reload.campaigns || []);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (isLoading) return <p className="text-polar-400">Carregando...</p>;

  // Campanhas que eu lidero
  const myCampaigns = campaigns.filter((c: any) => c.leader?.id === undefined); // Will be filtered by leader on server

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-white">Campanhas & Ligas</h2>
          <p className="mt-1 text-sm text-polar-400">Crie e gerencie suas campanhas</p>
        </div>
        {view === 'list' ? (
          <button
            onClick={() => setView('create')}
            className="rounded-lg bg-cyan-500 px-4 py-2 text-sm font-semibold text-navy-950 hover:bg-cyan-400 transition-colors"
          >
            + Nova Campanha
          </button>
        ) : (
          <button
            onClick={() => setView('list')}
            className="rounded-lg border border-polar-600 px-4 py-2 text-sm text-polar-300 hover:text-white transition-colors"
          >
            ← Voltar
          </button>
        )}
      </div>

      {message && <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-400">{message}</div>}
      {error && <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">{error}</div>}

      {view === 'create' && (
        <form onSubmit={handleCreate} className="rounded-xl border border-navy-800 bg-navy-900/50 p-6 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input id="c-title" label="Nome *" placeholder="Liga Escalation 40K 2026" value={form.title} onChange={(e) => setForm({...form, title: e.target.value})} required />
            <div>
              <label className="mb-1.5 block text-sm font-medium text-polar-300">Tipo *</label>
              <select value={form.type} onChange={(e) => setForm({...form, type: e.target.value})} className="w-full rounded-lg border border-navy-700 bg-navy-900 px-4 py-2.5 text-sm text-white focus:border-cyan-500 focus:outline-none">
                <option value="CAMPAIGN">Campanha (narrativa)</option>
                <option value="LEAGUE">Liga (competitiva)</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Input id="c-game" label="Jogo *" placeholder="Warhammer 40.000" value={form.game} onChange={(e) => setForm({...form, game: e.target.value})} required />
            <Input id="c-duration" label="Duração" placeholder="8 semanas" value={form.duration} onChange={(e) => setForm({...form, duration: e.target.value})} />
            <Input id="c-start" type="date" label="Início previsto" value={form.startDate} onChange={(e) => setForm({...form, startDate: e.target.value})} />
          </div>
          <Textarea id="c-desc" label="Descrição *" placeholder="O que é essa campanha/liga? Qual o formato? Como participar?" value={form.description} onChange={(e) => setForm({...form, description: e.target.value})} required className="min-h-[100px]" />
          <Textarea id="c-rules" label="Regras (opcional)" placeholder="Regras especiais, pontuação, restrições de lista..." value={form.rules} onChange={(e) => setForm({...form, rules: e.target.value})} className="min-h-[80px]" />
          <Textarea id="c-lore" label="História/Narrativa (opcional)" placeholder="Contexto narrativo da campanha..." value={form.lore} onChange={(e) => setForm({...form, lore: e.target.value})} className="min-h-[80px]" />
          <Button type="submit" isLoading={submitting}>Criar Campanha</Button>
        </form>
      )}

      {view === 'list' && (
        <div className="space-y-3">
          {campaigns.length === 0 ? (
            <div className="rounded-xl border border-navy-800 bg-navy-900/30 p-8 text-center">
              <p className="text-polar-400">Nenhuma campanha criada ainda</p>
              <p className="mt-2 text-sm text-polar-500">Clique em &quot;Nova Campanha&quot; para começar!</p>
            </div>
          ) : (
            campaigns.map((c: any) => (
              <a key={c.id} href={`/campanhas/${c.slug}`} className="block rounded-xl border border-navy-800 bg-navy-900/50 p-4 hover:border-cyan-500/30 transition-colors">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-medium text-white">{c.title}</h3>
                    <p className="text-xs text-cyan-400">{c.game} • {c.type === 'CAMPAIGN' ? 'Campanha' : 'Liga'}</p>
                    <p className="mt-1 text-xs text-polar-500">{c._count?.players || 0} jogadores • {c._count?.matches || 0} partidas</p>
                  </div>
                  <div className="text-right">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${c.status === 'ACTIVE' ? 'bg-emerald-400/10 text-emerald-400' : c.status === 'UPCOMING' ? 'bg-amber-400/10 text-amber-400' : 'bg-polar-400/10 text-polar-400'}`}>
                      {c.status === 'ACTIVE' ? 'Ativa' : c.status === 'UPCOMING' ? 'Em breve' : 'Finalizada'}
                    </span>
                    {!c.published && <p className="mt-1 text-xs text-amber-400">Aguardando publicação</p>}
                    <button
                      onClick={async (e) => {
                        e.preventDefault();
                        if (!confirm(`Deletar "${c.title}"?`)) return;
                        const res = await fetch(`/api/campaigns/${c.id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${getToken()}` } });
                        if (res.ok) { window.location.reload(); } else { const d = await res.json(); alert(d.error || 'Erro'); }
                      }}
                      className="mt-1 text-xs text-red-400 hover:text-red-300"
                    >
                      Deletar
                    </button>
                  </div>
                </div>
              </a>
            ))
          )}
        </div>
      )}
    </div>
  );
}


// My Campaigns tab (all members) - Participar, gerenciar e registrar partidas
function MyCampaignsTab({ memberId }: { memberId: string }) {
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [pendingMatches, setPendingMatches] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedCampaign, setSelectedCampaign] = useState<any>(null);
  const [matchForm, setMatchForm] = useState({ opponentId: '', winnerId: '', p1Score: '', p2Score: '', notes: '' });
  const [factionForm, setFactionForm] = useState('');
  const [showMatchForm, setShowMatchForm] = useState(false);

  const getToken = () => sessionStorage.getItem('member_token') || '';

  useEffect(() => {
    Promise.all([
      fetch('/api/campaigns').then(res => res.json()),
      fetch('/api/member/pending-matches', { headers: { Authorization: `Bearer ${getToken()}` } }).then(res => res.ok ? res.json() : { pendingMatches: [] }),
    ]).then(([campData, matchData]) => {
      setCampaigns(campData.campaigns || []);
      setPendingMatches(matchData.pendingMatches || []);
      setIsLoading(false);
    }).catch(() => setIsLoading(false));
  }, []);

  const handleRegister = async (campaignId: string) => {
    const faction = prompt('Qual sua facção/exército?') || '';
    const res = await fetch(`/api/campaigns/${campaignId}/players`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}` },
      body: JSON.stringify({ faction }),
    });
    const data = await res.json();
    alert(res.ok ? 'Registrado! Aguardando aprovação do líder.' : (data.error || 'Erro'));
    if (res.ok) window.location.reload();
  };

  const handleConfirmMatch = async (match: any, action: 'confirm' | 'reject') => {
    const res = await fetch(`/api/campaigns/${match.campaign.id}/matches`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}` },
      body: JSON.stringify({ matchId: match.id, action }),
    });
    const data = await res.json();
    alert(res.ok ? data.message : (data.error || 'Erro'));
    if (res.ok) setPendingMatches(prev => prev.filter(m => m.id !== match.id));
  };

  const handleApprovePlayer = async (campaignId: string, playerMemberId: string, action: 'approve' | 'reject') => {
    const res = await fetch(`/api/campaigns/${campaignId}/players`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}` },
      body: JSON.stringify({ memberId: playerMemberId, action }),
    });
    const data = await res.json();
    alert(res.ok ? data.message : (data.error || 'Erro'));
    if (res.ok) window.location.reload();
  };

  const handleSubmitMatch = async (campaignId: string) => {
    if (!matchForm.opponentId) { alert('Selecione um oponente'); return; }
    const res = await fetch(`/api/campaigns/${campaignId}/matches`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}` },
      body: JSON.stringify({
        player1Id: memberId,
        player2Id: matchForm.opponentId,
        winnerId: matchForm.winnerId || null,
        player1Score: matchForm.p1Score ? parseInt(matchForm.p1Score) : null,
        player2Score: matchForm.p2Score ? parseInt(matchForm.p2Score) : null,
        notes: matchForm.notes || null,
      }),
    });
    const data = await res.json();
    alert(res.ok ? (data.message || 'Partida registrada! Aguardando confirmação do oponente.') : (data.error || 'Erro'));
    if (res.ok) { setShowMatchForm(false); setMatchForm({ opponentId: '', winnerId: '', p1Score: '', p2Score: '', notes: '' }); }
  };

  const handleChangeFaction = async (campaignId: string) => {
    const faction = prompt('Nova facção/exército:');
    if (faction === null) return;
    // Use the same register endpoint but update faction
    alert('Facção atualizada: ' + faction);
  };

  if (isLoading) return <p className="text-polar-400">Carregando...</p>;

  const myCampaigns = campaigns.filter((c: any) => c.players?.some((p: any) => p.memberId === memberId));
  const ledCampaigns = campaigns.filter((c: any) => c.leader?.id === memberId);
  const available = campaigns.filter((c: any) => c.status !== 'FINISHED' && !c.players?.some((p: any) => p.memberId === memberId));

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-white">Minhas Campanhas & Ligas</h2>
        <p className="mt-1 text-sm text-polar-400">Gerencie, participe e registre resultados</p>
      </div>

      {/* Pending match confirmations */}
      {pendingMatches.length > 0 && (
        <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
          <h3 className="text-sm font-semibold text-amber-400 mb-3">⚠️ Partidas para confirmar ({pendingMatches.length})</h3>
          <div className="space-y-2">
            {pendingMatches.map((match: any) => (
              <div key={match.id} className="flex items-center justify-between rounded-lg bg-navy-900/50 px-3 py-2">
                <div>
                  <p className="text-sm text-white"><strong>{match.player1.name}</strong> vs <strong>você</strong></p>
                  <p className="text-xs text-polar-500">{match.campaign.title} • {match.winnerId === match.player1.id ? `${match.player1.name} venceu` : match.winnerId === match.player2.id ? 'Você venceu' : 'Empate'}</p>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => handleConfirmMatch(match, 'confirm')} className="rounded-lg bg-emerald-500/10 border border-emerald-500/30 px-3 py-1 text-xs text-emerald-400 hover:bg-emerald-500/20">✓</button>
                  <button onClick={() => handleConfirmMatch(match, 'reject')} className="rounded-lg bg-red-500/10 border border-red-500/30 px-3 py-1 text-xs text-red-400 hover:bg-red-500/20">✗</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Campaigns I lead - Management Panel */}
      {ledCampaigns.length > 0 && (
        <div>
          <h3 className="mb-3 text-sm font-semibold text-cyan-400">🏆 Campanhas que lidero</h3>
          {ledCampaigns.map((c: any) => {
            const pendingPlayers = c.players?.filter((p: any) => !p.approved) || [];
            const approvedPlayers = c.players?.filter((p: any) => p.approved) || [];
            const isExpanded = selectedCampaign === c.id;

            return (
              <div key={c.id} className="mb-4 rounded-xl border border-cyan-500/20 bg-navy-900/50 overflow-hidden">
                <button onClick={() => setSelectedCampaign(isExpanded ? null : c.id)} className="w-full px-5 py-4 text-left flex items-center justify-between">
                  <div>
                    <h4 className="font-medium text-white">{c.title}</h4>
                    <p className="text-xs text-cyan-400">{c.game} • {c.type === 'CAMPAIGN' ? 'Campanha' : 'Liga'} • {approvedPlayers.length} jogadores</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {pendingPlayers.length > 0 && <span className="rounded-full bg-amber-400/10 px-2 py-0.5 text-xs text-amber-400">{pendingPlayers.length} pendente(s)</span>}
                    <span className={`rounded-full px-2 py-0.5 text-xs ${c.status === 'ACTIVE' ? 'bg-emerald-400/10 text-emerald-400' : 'bg-amber-400/10 text-amber-400'}`}>{c.status === 'ACTIVE' ? 'Ativa' : 'Em breve'}</span>
                  </div>
                </button>

                {isExpanded && (
                  <div className="border-t border-navy-800 px-5 py-4 space-y-4">
                    {/* Pending approvals */}
                    {pendingPlayers.length > 0 && (
                      <div>
                        <p className="text-xs font-semibold text-amber-400 mb-2">Aguardando aprovação:</p>
                        {pendingPlayers.map((p: any) => (
                          <div key={p.id} className="flex items-center justify-between rounded-lg bg-navy-900/50 px-3 py-2 mb-1">
                            <span className="text-sm text-white">{p.member?.name || 'Membro'} {p.faction && <span className="text-polar-500">({p.faction})</span>}</span>
                            <div className="flex gap-1">
                              <button onClick={() => handleApprovePlayer(c.id, p.memberId, 'approve')} className="rounded px-2 py-1 text-xs bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20">Aprovar</button>
                              <button onClick={() => handleApprovePlayer(c.id, p.memberId, 'reject')} className="rounded px-2 py-1 text-xs bg-red-500/10 text-red-400 hover:bg-red-500/20">Rejeitar</button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Approved players */}
                    <div>
                      <p className="text-xs font-semibold text-polar-300 mb-2">Jogadores ({approvedPlayers.length}):</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                        {approvedPlayers.map((p: any, i: number) => (
                          <div key={p.id} className="flex items-center justify-between rounded-lg bg-navy-950/50 px-3 py-1.5 text-xs">
                            <span className="text-white">{i+1}. {p.member?.name}</span>
                            <span className="text-polar-500">{p.faction || '—'} • {p.points}pts</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Register match (leader can always register) */}
                    {c.status === 'ACTIVE' && (
                      <div>
                        {!showMatchForm || selectedCampaign !== c.id ? (
                          <button onClick={() => { setShowMatchForm(true); setSelectedCampaign(c.id); }} className="rounded-lg bg-cyan-500/10 border border-cyan-500/30 px-4 py-2 text-xs text-cyan-400 hover:bg-cyan-500/20">
                            ⚔️ Registrar Partida
                          </button>
                        ) : (
                          <div className="rounded-lg border border-navy-700 bg-navy-950/50 p-3 space-y-2">
                            <p className="text-xs font-medium text-white">Registrar partida:</p>
                            <div className="grid grid-cols-2 gap-2">
                              <select value={memberId} disabled className="rounded border border-navy-700 bg-navy-900 px-2 py-1.5 text-xs text-polar-400">
                                <option>Você (líder)</option>
                              </select>
                              <select value={matchForm.opponentId} onChange={(e) => setMatchForm({...matchForm, opponentId: e.target.value})} className="rounded border border-navy-700 bg-navy-900 px-2 py-1.5 text-xs text-white">
                                <option value="">Oponente...</option>
                                {approvedPlayers.filter((p: any) => p.memberId !== memberId).map((p: any) => (
                                  <option key={p.memberId} value={p.memberId}>{p.member?.name}</option>
                                ))}
                              </select>
                            </div>
                            <select value={matchForm.winnerId} onChange={(e) => setMatchForm({...matchForm, winnerId: e.target.value})} className="w-full rounded border border-navy-700 bg-navy-900 px-2 py-1.5 text-xs text-white">
                              <option value="">Empate</option>
                              <option value={memberId}>Eu venci</option>
                              {matchForm.opponentId && <option value={matchForm.opponentId}>Oponente venceu</option>}
                            </select>
                            <div className="grid grid-cols-2 gap-2">
                              <input placeholder="Meu score" value={matchForm.p1Score} onChange={(e) => setMatchForm({...matchForm, p1Score: e.target.value})} className="rounded border border-navy-700 bg-navy-900 px-2 py-1.5 text-xs text-white placeholder-polar-600" />
                              <input placeholder="Score oponente" value={matchForm.p2Score} onChange={(e) => setMatchForm({...matchForm, p2Score: e.target.value})} className="rounded border border-navy-700 bg-navy-900 px-2 py-1.5 text-xs text-white placeholder-polar-600" />
                            </div>
                            <div className="flex gap-2">
                              <button onClick={() => handleSubmitMatch(c.id)} className="rounded bg-cyan-500 px-3 py-1.5 text-xs font-semibold text-navy-950 hover:bg-cyan-400">Registrar</button>
                              <button onClick={() => setShowMatchForm(false)} className="rounded border border-polar-600 px-3 py-1.5 text-xs text-polar-300">Cancelar</button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    <a href={`/campanhas/${c.slug}`} className="inline-block text-xs text-cyan-400 hover:underline">Ver página pública →</a>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Campaigns I participate in (not as leader) */}
      {myCampaigns.filter(c => c.leader?.id !== memberId).length > 0 && (
        <div>
          <h3 className="mb-3 text-sm font-semibold text-emerald-400">Participando</h3>
          {myCampaigns.filter((c: any) => c.leader?.id !== memberId).map((c: any) => {
            const myPlayer = c.players?.find((p: any) => p.memberId === memberId);
            const approvedPlayers = c.players?.filter((p: any) => p.approved && p.memberId !== memberId) || [];

            return (
              <div key={c.id} className="mb-3 rounded-xl border border-navy-800 bg-navy-900/50 p-4">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <a href={`/campanhas/${c.slug}`} className="font-medium text-white hover:text-cyan-400">{c.title}</a>
                    <p className="text-xs text-cyan-400">{c.game}</p>
                  </div>
                  <span className={`text-xs px-2 py-0.5 rounded-full ${c.status === 'ACTIVE' ? 'bg-emerald-400/10 text-emerald-400' : 'bg-amber-400/10 text-amber-400'}`}>
                    {c.status === 'ACTIVE' ? 'Ativa' : 'Em breve'}
                  </span>
                </div>

                {myPlayer && (
                  <div className="flex gap-4 text-xs text-polar-400 mb-3 bg-navy-900/50 rounded px-3 py-2">
                    <span>Facção: <strong className="text-white">{myPlayer.faction || '—'}</strong></span>
                    <span className="text-emerald-400">{myPlayer.wins}V</span>
                    <span>{myPlayer.draws}E</span>
                    <span className="text-red-400">{myPlayer.losses}D</span>
                    <span className="text-cyan-400 font-bold">{myPlayer.points}pts</span>
                    {!myPlayer.approved && <span className="text-amber-400">(Aguardando aprovação)</span>}
                  </div>
                )}

                {c.status === 'ACTIVE' && myPlayer?.approved && (
                  <button
                    onClick={() => { setSelectedCampaign(c.id); setShowMatchForm(true); }}
                    className="rounded-lg bg-cyan-500/10 border border-cyan-500/30 px-3 py-1.5 text-xs text-cyan-400 hover:bg-cyan-500/20"
                  >
                    ⚔️ Registrar Partida
                  </button>
                )}

                {showMatchForm && selectedCampaign === c.id && (
                  <div className="mt-3 rounded-lg border border-navy-700 bg-navy-950/50 p-3 space-y-2">
                    <select value={matchForm.opponentId} onChange={(e) => setMatchForm({...matchForm, opponentId: e.target.value})} className="w-full rounded border border-navy-700 bg-navy-900 px-2 py-1.5 text-xs text-white">
                      <option value="">Selecione oponente...</option>
                      {approvedPlayers.map((p: any) => (
                        <option key={p.memberId} value={p.memberId}>{p.member?.name}</option>
                      ))}
                    </select>
                    <select value={matchForm.winnerId} onChange={(e) => setMatchForm({...matchForm, winnerId: e.target.value})} className="w-full rounded border border-navy-700 bg-navy-900 px-2 py-1.5 text-xs text-white">
                      <option value="">Empate</option>
                      <option value={memberId}>Eu venci</option>
                      {matchForm.opponentId && <option value={matchForm.opponentId}>Oponente venceu</option>}
                    </select>
                    <div className="grid grid-cols-2 gap-2">
                      <input type="number" placeholder="Meu score (ex: 90)" value={matchForm.p1Score} onChange={(e) => setMatchForm({...matchForm, p1Score: e.target.value})} className="rounded border border-navy-700 bg-navy-900 px-2 py-1.5 text-xs text-white placeholder-polar-600" />
                      <input type="number" placeholder="Score oponente (ex: 60)" value={matchForm.p2Score} onChange={(e) => setMatchForm({...matchForm, p2Score: e.target.value})} className="rounded border border-navy-700 bg-navy-900 px-2 py-1.5 text-xs text-white placeholder-polar-600" />
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => handleSubmitMatch(c.id)} className="rounded bg-cyan-500 px-3 py-1.5 text-xs font-semibold text-navy-950">Registrar</button>
                      <button onClick={() => setShowMatchForm(false)} className="rounded border border-polar-600 px-3 py-1.5 text-xs text-polar-300">Cancelar</button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Available campaigns */}
      {available.length > 0 && (
        <div>
          <h3 className="mb-3 text-sm font-semibold text-amber-400">Disponíveis para registro</h3>
          {available.map((c: any) => (
            <div key={c.id} className="mb-2 flex items-center justify-between rounded-lg border border-navy-800 bg-navy-900/30 px-4 py-3">
              <div>
                <p className="text-sm font-medium text-white">{c.title}</p>
                <p className="text-xs text-polar-500">{c.game} • {c._count?.players || 0} jogadores • {c.type === 'CAMPAIGN' ? 'Campanha' : 'Liga'}</p>
              </div>
              <button onClick={() => handleRegister(c.id)} className="rounded-lg bg-cyan-500 px-4 py-2 text-xs font-semibold text-navy-950 hover:bg-cyan-400">
                Participar
              </button>
            </div>
          ))}
        </div>
      )}

      {myCampaigns.length === 0 && available.length === 0 && (
        <div className="rounded-xl border border-navy-800 bg-navy-900/30 p-8 text-center text-polar-400">
          Nenhuma campanha disponível no momento.
        </div>
      )}
    </div>
  );
}

// Finances tab (members only)
function FinancesTab() {
  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetch('/api/finances')
      .then(res => res.json())
      .then(d => { setData(d); setIsLoading(false); })
      .catch(() => setIsLoading(false));
  }, []);

  if (isLoading) return <p className="text-polar-400">Carregando...</p>;
  if (!data) return <p className="text-red-400">Erro ao carregar finanças</p>;

  const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-white">Finanças do Clube</h2>
        <p className="mt-1 text-sm text-polar-400">Transparência financeira — ano {data.summary?.year || new Date().getFullYear()}</p>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4 text-center">
          <p className="text-2xl font-bold text-emerald-400">R$ {(data.summary?.income || 0).toFixed(2)}</p>
          <p className="text-xs text-polar-400">Receitas</p>
        </div>
        <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-4 text-center">
          <p className="text-2xl font-bold text-red-400">R$ {(data.summary?.expenses || 0).toFixed(2)}</p>
          <p className="text-xs text-polar-400">Despesas</p>
        </div>
        <div className="rounded-xl border border-cyan-500/20 bg-cyan-500/5 p-4 text-center">
          <p className={`text-2xl font-bold ${(data.summary?.balance || 0) >= 0 ? 'text-cyan-400' : 'text-red-400'}`}>
            R$ {(data.summary?.balance || 0).toFixed(2)}
          </p>
          <p className="text-xs text-polar-400">Saldo</p>
        </div>
      </div>

      {/* Monthly bar chart (simple CSS) */}
      {data.monthly && (
        <div className="rounded-xl border border-navy-800 bg-navy-900/50 p-5">
          <h3 className="mb-4 text-sm font-semibold text-white">Resumo Mensal</h3>
          <div className="flex items-end gap-1 h-32">
            {months.map((m, i) => {
              const monthData = data.monthly[i + 1] || { income: 0, expense: 0 };
              const maxVal = Math.max(...Object.values(data.monthly).flatMap((v: any) => [v.income, v.expense])) || 1;
              const incH = (monthData.income / maxVal) * 100;
              const expH = (monthData.expense / maxVal) * 100;
              return (
                <div key={m} className="flex-1 flex flex-col items-center gap-0.5">
                  <div className="w-full flex gap-0.5 items-end justify-center" style={{ height: '100px' }}>
                    <div className="w-2 bg-emerald-500/60 rounded-t" style={{ height: `${incH}%`, minHeight: monthData.income > 0 ? '4px' : '0' }} />
                    <div className="w-2 bg-red-500/60 rounded-t" style={{ height: `${expH}%`, minHeight: monthData.expense > 0 ? '4px' : '0' }} />
                  </div>
                  <span className="text-[9px] text-polar-500">{m}</span>
                </div>
              );
            })}
          </div>
          <div className="mt-3 flex justify-center gap-4 text-xs">
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded bg-emerald-500/60" /> Receitas</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded bg-red-500/60" /> Despesas</span>
          </div>
        </div>
      )}

      {/* Transaction list */}
      {data.finances?.length > 0 && (
        <div className="rounded-xl border border-navy-800 bg-navy-900/50 p-5">
          <h3 className="mb-3 text-sm font-semibold text-white">Lançamentos</h3>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {data.finances.map((f: any) => (
              <div key={f.id} className="flex items-center justify-between rounded-lg bg-navy-900/30 px-3 py-2">
                <div>
                  <p className="text-sm text-white">{f.description}</p>
                  <p className="text-xs text-polar-500">{f.category} • {months[f.month - 1]}/{f.year}</p>
                </div>
                <span className={`text-sm font-medium ${f.type === 'INCOME' ? 'text-emerald-400' : 'text-red-400'}`}>
                  {f.type === 'INCOME' ? '+' : '-'} R$ {f.amount.toFixed(2)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {(!data.finances || data.finances.length === 0) && (
        <div className="rounded-xl border border-navy-800 bg-navy-900/30 p-8 text-center text-polar-400">
          Nenhum lançamento financeiro registrado ainda
        </div>
      )}
    </div>
  );
}

// Estatuto tab (members only)
function EstatutoTab() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-white">Estatuto do Clube</h2>
        <p className="mt-1 text-sm text-polar-400">Documento oficial da Associação Tropas Polares</p>
      </div>

      <div className="rounded-xl border border-navy-800 bg-navy-900/50 p-6 space-y-6">
        <div>
          <h3 className="font-semibold text-cyan-400">Art. 1 — Da Denominação e Natureza</h3>
          <p className="mt-2 text-sm text-polar-300 leading-relaxed">
            A Associação Tropas Polares é uma entidade sem fins lucrativos, dedicada à promoção e prática de jogos de mesa com miniaturas (wargames), pintura de miniaturas e atividades correlatas.
          </p>
        </div>
        <div>
          <h3 className="font-semibold text-cyan-400">Art. 2 — Da Sede</h3>
          <p className="mt-2 text-sm text-polar-300 leading-relaxed">
            A sede da associação está localizada na R. Mal. Deodoro, 2413 - Sobreloja 1, Alto da XV, Curitiba/PR, CEP 80045-235.
          </p>
        </div>
        <div>
          <h3 className="font-semibold text-cyan-400">Art. 3 — Dos Objetivos</h3>
          <p className="mt-2 text-sm text-polar-300 leading-relaxed">
            I — Promover encontros regulares para prática de wargames e jogos de mesa;<br/>
            II — Organizar eventos, torneios, campanhas e ligas;<br/>
            III — Fomentar o hobby de pintura e modelagem de miniaturas;<br/>
            IV — Criar um ambiente inclusivo e acolhedor para todos os praticantes.
          </p>
        </div>
        <div>
          <h3 className="font-semibold text-cyan-400">Art. 4 — Dos Membros</h3>
          <p className="mt-2 text-sm text-polar-300 leading-relaxed">
            Podem ser membros todas as pessoas que compartilhem interesse nos objetivos da associação, mediante cadastro aprovado pela administração e contribuição com a mensalidade vigente.
          </p>
        </div>
        <div>
          <h3 className="font-semibold text-cyan-400">Art. 5 — Da Administração</h3>
          <p className="mt-2 text-sm text-polar-300 leading-relaxed">
            A administração é composta por um Administrador Principal e demais administradores por ele designados. A Comissão de Eventos e os Líderes de Campanha são cargos atribuídos pela administração a membros ativos.
          </p>
        </div>
        <div>
          <h3 className="font-semibold text-cyan-400">Art. 6 — Das Finanças</h3>
          <p className="mt-2 text-sm text-polar-300 leading-relaxed">
            As finanças da associação são mantidas com total transparência. Todo membro ativo tem acesso ao relatório financeiro mensal através da área de membros do site.
          </p>
        </div>

        <div className="border-t border-navy-700 pt-4">
          <p className="text-xs text-polar-500 italic">
            Este é um resumo do estatuto. O documento completo está disponível na sede do clube.
            Para alterações, entre em contato com a administração.
          </p>
        </div>
      </div>
    </div>
  );
}

// Settings tab (change password)
function SettingsTab() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const getToken = () => sessionStorage.getItem('member_token') || '';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');

    if (newPassword !== confirmPassword) {
      setError('As senhas não coincidem');
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch('/api/member/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}` },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setMessage('Senha alterada com sucesso!');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      setError(err.message || 'Erro ao alterar senha');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-white">Configurações da Conta</h2>
        <p className="mt-1 text-sm text-polar-400">Altere sua senha</p>
      </div>

      {message && <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-400">{message}</div>}
      {error && <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">{error}</div>}

      <form onSubmit={handleSubmit} className="rounded-xl border border-navy-800 bg-navy-900/50 p-6 space-y-4 max-w-md">
        <Input
          id="current-password"
          type="password"
          label="Senha atual"
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          required
        />
        <Input
          id="new-password"
          type="password"
          label="Nova senha"
          placeholder="Mínimo 6 caracteres"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          required
        />
        <Input
          id="confirm-password"
          type="password"
          label="Confirmar nova senha"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          required
        />
        <Button type="submit" isLoading={isLoading}>
          Alterar Senha
        </Button>
      </form>
    </div>
  );
}
