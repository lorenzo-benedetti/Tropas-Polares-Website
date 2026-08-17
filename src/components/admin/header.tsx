'use client';

import { useSession, signOut } from 'next-auth/react';
import { LogOut, User } from 'lucide-react';

export function AdminHeader() {
  const { data: session } = useSession();

  return (
    <header className="flex h-16 items-center justify-between border-b border-navy-800 bg-navy-900/50 px-6">
      <div>
        <h2 className="text-sm font-medium text-polar-300">Painel Administrativo</h2>
      </div>

      <div className="flex items-center gap-4">
        {/* User info */}
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-cyan-500/10 border border-cyan-500/30">
            <User size={14} className="text-cyan-400" />
          </div>
          <div className="hidden sm:block">
            <p className="text-sm font-medium text-white">
              {session?.user?.name || 'Admin'}
            </p>
            <p className="text-xs text-polar-500">{session?.user?.email}</p>
          </div>
        </div>

        {/* Logout */}
        <button
          onClick={() => signOut({ callbackUrl: '/admin/login' })}
          className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm text-polar-400 transition-colors hover:bg-red-500/10 hover:text-red-400"
          title="Sair"
        >
          <LogOut size={16} />
          <span className="hidden sm:inline">Sair</span>
        </button>
      </div>
    </header>
  );
}
