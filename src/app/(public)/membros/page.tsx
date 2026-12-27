'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { LogOut, Calendar, Camera, PlusCircle, Shield, Send, Upload, X, Trophy, Settings } from 'lucide-react';
import { Container, Button, Input, Textarea } from '@/components/ui';
import Link from 'next/link';
import { signOut } from 'next-auth/react';
import { MyRegistrations } from '@/components/features/my-registrations';
import { MyEvents } from '@/components/features/my-events';
import { MyCampaigns } from '@/components/features/my-campaigns';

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
  const [activeTab, setActiveTab] = useState<'home' | 'my-registrations' | 'my-events' | 'photos' | 'events' | 'my-campaigns' | 'estatuto' | 'settings'>('home');

  useEffect(() => {
    // Sessão Google: o servidor confirma se o e-mail é de um membro ativo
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
        router.push('/membros/login');
      });
  }, [router]);

  const handleLogout = async () => {
    await signOut({ callbackUrl: '/membros/login' });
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
          <TabButton active={activeTab === 'my-registrations'} onClick={() => setActiveTab('my-registrations')} icon={<Calendar size={14} />}>
            Minhas Inscrições
          </TabButton>
          <TabButton active={activeTab === 'my-events'} onClick={() => setActiveTab('my-events')} icon={<Calendar size={14} />}>
            Meus Eventos
          </TabButton>
          <TabButton active={activeTab === 'events'} onClick={() => setActiveTab('events')} icon={<PlusCircle size={14} />}>
            Solicitar Evento
          </TabButton>
          {/* Qualquer membro propõe campanha (o admin aprova). Cargos são só identificação. */}
          <TabButton active={activeTab === 'my-campaigns'} onClick={() => setActiveTab('my-campaigns')} icon={<Trophy size={14} />}>
            Minhas Campanhas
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
        {activeTab === 'my-registrations' && <MyRegistrations />}
        {activeTab === 'my-events' && <MyEvents onRequestNew={() => setActiveTab('events')} />}
        {activeTab === 'photos' && <PhotosTab />}
        {activeTab === 'events' && <EventRequestTab />}
        {activeTab === 'my-campaigns' && <MyCampaigns />}
        {activeTab === 'estatuto' && <EstatutoTab />}
        {activeTab === 'settings' && <SettingsTab email={member.email} />}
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

// Conta (login é feito pelo Google)
function SettingsTab({ email }: { email: string }) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-white">Configurações da Conta</h2>
        <p className="mt-1 text-sm text-polar-400">Seu acesso é feito com a conta Google abaixo.</p>
      </div>

      <div className="max-w-md space-y-4 rounded-xl border border-navy-800 bg-navy-900/50 p-6">
        <div>
          <p className="text-xs uppercase tracking-wide text-polar-500">Conta Google</p>
          <p className="mt-1 break-all text-sm font-medium text-white">{email}</p>
        </div>
        <p className="text-xs text-polar-400">
          Não há senha para alterar. Para usar outro e-mail, saia e entre com outra conta; a diretoria precisa
          cadastrar o novo e-mail como membro.
        </p>
        <Button type="button" variant="outline" onClick={() => void signOut({ callbackUrl: '/membros/login' })}>
          Sair desta conta
        </Button>
      </div>
    </div>
  );
}