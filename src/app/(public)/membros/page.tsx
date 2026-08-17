'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { LogOut, Calendar, User, Shield } from 'lucide-react';
import { Container, Button } from '@/components/ui';
import Link from 'next/link';

interface MemberInfo {
  id: string;
  name: string;
  email: string;
}

export default function MembrosAreaPage() {
  const router = useRouter();
  const [member, setMember] = useState<MemberInfo | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('member_token');
    const info = localStorage.getItem('member_info');

    if (!token || !info) {
      router.push('/membros/login');
      return;
    }

    try {
      setMember(JSON.parse(info));
    } catch {
      router.push('/membros/login');
    }
    setIsLoading(false);
  }, [router]);

  const handleLogout = () => {
    localStorage.removeItem('member_token');
    localStorage.removeItem('member_info');
    router.push('/membros/login');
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
              <p className="mt-1 text-xs text-emerald-400">Membro ativo</p>
            </div>
          </div>
        </div>

        {/* Quick actions */}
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
              <User size={24} className="text-cyan-400" />
              <h3 className="mt-3 font-semibold text-white">Galeria</h3>
              <p className="mt-1 text-sm text-polar-400">Fotos dos encontros e miniaturas</p>
            </div>
          </Link>
        </div>

        {/* Info */}
        <div className="mt-8 rounded-xl border border-navy-800 bg-navy-900/50 p-6">
          <h2 className="text-lg font-semibold text-white">Avisos para Membros</h2>
          <p className="mt-2 text-sm text-polar-400">
            Novidades e avisos exclusivos serão publicados aqui em breve.
            Enquanto isso, fique ligado no grupo do WhatsApp!
          </p>
        </div>
      </Container>
    </section>
  );
}
