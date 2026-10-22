import { Calendar, MessageSquare, FileText, Image as ImageIcon } from 'lucide-react';
import { StatsCard } from '@/components/admin/stats-card';
import { prisma } from '@/lib/db';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

async function getStats() {
  try {
    const [eventsCount, postsCount, galleryCount, unreadMessages] =
      await Promise.all([
        prisma.event.count({ where: { published: true } }),
        prisma.post.count({ where: { published: true } }),
        prisma.galleryImage.count(),
        prisma.contactMessage.count({ where: { read: false } }),
      ]);

    return { eventsCount, postsCount, galleryCount, unreadMessages };
  } catch {
    return { eventsCount: 0, postsCount: 0, galleryCount: 0, unreadMessages: 0 };
  }
}

export default async function AdminDashboardPage() {
  const stats = await getStats();

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">Painel Administrativo</h1>
        <p className="mt-1 text-sm text-polar-400">
          Gerenciamento simplificado de eventos, notícias e galeria do Tropas Polares
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatsCard
          title="Eventos Publicados"
          value={stats.eventsCount}
          icon={<Calendar size={20} className="text-cyan-400" />}
          description="Encontros e torneios ativos"
        />
        <StatsCard
          title="Notícias Publicadas"
          value={stats.postsCount}
          icon={<FileText size={20} className="text-cyan-400" />}
          description="Artigos e novidades no site"
        />
        <StatsCard
          title="Fotos na Galeria"
          value={stats.galleryCount}
          icon={<ImageIcon size={20} className="text-cyan-400" />}
          description="Imagens publicadas"
        />
        <StatsCard
          title="Mensagens de Contato"
          value={stats.unreadMessages}
          icon={<MessageSquare size={20} className="text-cyan-400" />}
          description="Mensagens não lidas"
        />
      </div>

      {/* Quick Actions */}
      <div className="mt-8">
        <h2 className="mb-4 text-lg font-semibold text-white">Ações Rápidas</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Link
            href="/admin/eventos/novo"
            className="flex items-center gap-3 rounded-xl border border-navy-800 bg-navy-900/50 p-4 transition-all hover:border-cyan-500/40 hover:bg-navy-800"
          >
            <div className="rounded-lg bg-cyan-500/10 p-2 text-cyan-400">
              <Calendar size={20} />
            </div>
            <div>
              <p className="font-medium text-white">Criar Novo Evento</p>
              <p className="text-xs text-polar-400">Publicar encontro, torneio ou oficina</p>
            </div>
          </Link>

          <Link
            href="/admin/noticias/nova"
            className="flex items-center gap-3 rounded-xl border border-navy-800 bg-navy-900/50 p-4 transition-all hover:border-cyan-500/40 hover:bg-navy-800"
          >
            <div className="rounded-lg bg-cyan-500/10 p-2 text-cyan-400">
              <FileText size={20} />
            </div>
            <div>
              <p className="font-medium text-white">Publicar Notícia</p>
              <p className="text-xs text-polar-400">Postar novidade ou anúncio da comunidade</p>
            </div>
          </Link>

          <Link
            href="/admin/galeria"
            className="flex items-center gap-3 rounded-xl border border-navy-800 bg-navy-900/50 p-4 transition-all hover:border-cyan-500/40 hover:bg-navy-800"
          >
            <div className="rounded-lg bg-cyan-500/10 p-2 text-cyan-400">
              <ImageIcon size={20} />
            </div>
            <div>
              <p className="font-medium text-white">Gerenciar Galeria</p>
              <p className="text-xs text-polar-400">Adicionar e organizar fotos de miniaturas</p>
            </div>
          </Link>

          <Link
            href="/admin/eventos"
            className="flex items-center gap-3 rounded-xl border border-navy-800 bg-navy-900/50 p-4 transition-all hover:border-cyan-500/40 hover:bg-navy-800"
          >
            <div className="rounded-lg bg-cyan-500/10 p-2 text-cyan-400">
              <Calendar size={20} />
            </div>
            <div>
              <p className="font-medium text-white">Lista de Eventos</p>
              <p className="text-xs text-polar-400">Editar ou remover eventos cadastrados</p>
            </div>
          </Link>

          <Link
            href="/admin/noticias"
            className="flex items-center gap-3 rounded-xl border border-navy-800 bg-navy-900/50 p-4 transition-all hover:border-cyan-500/40 hover:bg-navy-800"
          >
            <div className="rounded-lg bg-cyan-500/10 p-2 text-cyan-400">
              <FileText size={20} />
            </div>
            <div>
              <p className="font-medium text-white">Lista de Notícias</p>
              <p className="text-xs text-polar-400">Editar posts publicados</p>
            </div>
          </Link>

          <Link
            href="/admin/mensagens"
            className="flex items-center gap-3 rounded-xl border border-navy-800 bg-navy-900/50 p-4 transition-all hover:border-cyan-500/40 hover:bg-navy-800"
          >
            <div className="rounded-lg bg-cyan-500/10 p-2 text-cyan-400">
              <MessageSquare size={20} />
            </div>
            <div>
              <p className="font-medium text-white">Mensagens de Contato</p>
              <p className="text-xs text-polar-400">Ler mensagens enviadas pelo formulário</p>
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}
