'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Flag } from 'lucide-react';
import { Button } from '@/components/ui';

/** Aviso único: transforma o Parade 2027 (formato antigo) em evento cadastrado. */
export function ParadeMigrationBanner({ oldRegistrations }: { oldRegistrations: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const run = async () => {
    if (!confirm('Criar o "Tropas Parade 2027" em Eventos (3 modalidades, regulamento e PDF) e copiar as inscrições antigas?')) return;
    setBusy(true);
    try {
      const res = await fetch('/api/admin/migrations/parade-2027', { method: 'POST' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Erro na migração');
      alert(data.message);
      if (data.eventId) router.push(`/admin/eventos/${data.eventId}`);
      router.refresh();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erro na migração');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mb-6 flex flex-col gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 sm:flex-row sm:items-center">
      <Flag className="h-6 w-6 shrink-0 text-amber-300" />
      <div className="flex-1 text-sm">
        <p className="font-semibold text-white">Parade 2027 ainda está no formato antigo</p>
        <p className="text-polar-300">
          Clique para criá-lo como evento normal (Mostra, Troféus e Parade Aberto, com perguntas, regulamento e PDF).
          {oldRegistrations > 0 && ` As ${oldRegistrations} inscrição(ões) existentes serão copiadas.`} Ele já entra como
          destaque na Home; depois é só revisar e ajustar como qualquer evento.
        </p>
      </div>
      <Button type="button" onClick={() => void run()} isLoading={busy}>
        Migrar Parade 2027
      </Button>
    </div>
  );
}
