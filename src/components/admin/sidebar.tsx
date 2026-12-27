'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Calendar,
  FileText,
  Image,
  MessageSquare,
  Users,
  ChevronLeft,
  Snowflake,
  ClipboardList,
  Trophy,
  Flag,
  History,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const ADMIN_NAV = [
  { label: 'Dashboard', href: '/admin', icon: LayoutDashboard },
  { label: 'Eventos', href: '/admin/eventos', icon: Calendar },
  { label: 'Notícias', href: '/admin/noticias', icon: FileText },
  { label: 'Galeria', href: '/admin/galeria', icon: Image },
  { label: 'Membros', href: '/admin/membros', icon: Users },
  { label: 'Solicitações', href: '/admin/solicitacoes', icon: ClipboardList },
  { label: 'Mensagens', href: '/admin/mensagens', icon: MessageSquare },
  { label: 'Auditoria', href: '/admin/auditoria', icon: History },
  { label: 'Parade 2027', href: '/admin/parade', icon: Flag },
];

export function AdminSidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const pathname = usePathname();

  return (
    <aside
      className={cn(
        'relative flex h-full flex-col border-r border-navy-800 bg-navy-900 transition-all duration-300',
        collapsed ? 'w-16' : 'w-64',
      )}
    >
      {/* Logo */}
      <div className="flex h-16 items-center gap-3 border-b border-navy-800 px-4">
        <Snowflake className="h-7 w-7 shrink-0 text-cyan-400" />
        {!collapsed && (
          <span className="font-display text-sm font-bold text-white">
            TROPAS POLARES
          </span>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 p-3">
        {ADMIN_NAV.map((item) => {
          const isActive =
            item.href === '/admin'
              ? pathname === '/admin'
              : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all',
                isActive
                  ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20'
                  : 'text-polar-400 hover:bg-white/5 hover:text-white border border-transparent',
                collapsed && 'justify-center px-2',
              )}
              title={collapsed ? item.label : undefined}
            >
              <item.icon size={20} className="shrink-0" />
              {!collapsed && <span>{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      {/* Collapse button */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="flex h-12 items-center justify-center border-t border-navy-800 text-polar-500 transition-colors hover:text-white"
        aria-label={collapsed ? 'Expandir sidebar' : 'Recolher sidebar'}
      >
        <ChevronLeft
          size={18}
          className={cn('transition-transform', collapsed && 'rotate-180')}
        />
      </button>
    </aside>
  );
}
