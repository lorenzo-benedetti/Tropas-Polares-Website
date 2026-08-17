import { Calendar, FileText, Image, MessageSquare, Users, TrendingUp } from 'lucide-react';
import { StatsCard } from '@/components/admin/stats-card';
import { prisma } from '@/lib/db';

async function getStats() {
  try {
    const [eventsCount, postsCount, galleryCount, messagesCount, unreadMessages, registrationsCount] =
      await Promise.all([
        prisma.event.count({ where: { published: true } }),
        prisma.post.count({ where: { published: true } }),
        prisma.galleryImage.count(),
        prisma.contactMessage.count(),
        prisma.contactMessage.count({ where: { read: false } }),
        prisma.eventRegistration.count(),
      ]);

    return { eventsCount, postsCount, galleryCount, messagesCount, unreadMessages, registrationsCount };
  } catch {
    // Return zeros if database is not connected
    return { eventsCount: 0, postsCount: 0, galleryCount: 0, messagesCount: 0, unreadMessages: 0, registrationsCount: 0 };
  }
}

export default async function AdminDashboardPage() {
  const stats = await getStats();

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">Dashboard</h1>
        <p className="mt-1 text-sm text-polar-400">
          Visão geral do site Tropas Polares
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatsCard
          title="Eventos Publicados"
          value={stats.eventsCount}
          icon={<Calendar size={20} className="text-cyan-400" />}
          description="Eventos ativos no site"
        />
        <StatsCard
          title="Notícias"
          value={stats.postsCount}
          icon={<FileText size={20} className="text-cyan-400" />}
          description="Posts publicados"
        />
        <StatsCard
          title="Fotos na Galeria"
          value={stats.galleryCount}
          icon={<Image size={20} className="text-cyan-400" />}
          description="Imagens disponíveis"
        />
        <StatsCard
          title="Inscrições em Eventos"
          value={stats.registrationsCount}
          icon={<Users size={20} className="text-cyan-400" />}
          description="Total de registros"
        />
        <StatsCard
          title="Mensagens Recebidas"
          value={stats.messagesCount}
          icon={<MessageSquare size={20} className="text-cyan-400" />}
          description={`${stats.unreadMessages} não lidas`}
        />
        <StatsCard
          title="Engajamento"
          value={stats.registrationsCount + stats.messagesCount}
          icon={<TrendingUp size={20} className="text-cyan-400" />}
          description="Interações totais"
        />
      </div>

      {/* Quick Actions */}
      <div className="mt-8">
        <h2 className="mb-4 text-lg font-semibold text-white">Ações Rápidas</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <QuickAction href="/admin/eventos" label="Criar Evento" icon={<Calendar size={16} />} />
          <QuickAction href="/admin/noticias" label="Nova Notícia" icon={<FileText size={16} />} />
          <QuickAction href="/admin/galeria" label="Upload Fotos" icon={<Image size={16} />} />
          <QuickAction href="/admin/mensagens" label="Ver Mensagens" icon={<MessageSquare size={16} />} />
        </div>
      </div>
    </div>
  );
}

function QuickAction({ href, label, icon }: { href: string; label: string; icon: React.ReactNode }) {
  return (
    <a
      href={href}
      className="flex items-center gap-3 rounded-lg border border-navy-800 bg-navy-900/50 px-4 py-3 text-sm text-polar-300 transition-all hover:border-cyan-500/30 hover:bg-navy-800 hover:text-white"
    >
      <span className="text-cyan-400">{icon}</span>
      {label}
    </a>
  );
}
