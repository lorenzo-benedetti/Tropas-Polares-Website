import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { useToast } from '@/components/ui/toast';

interface SyncResult {
  message: string;
  syncedCount?: number;
  errors?: string[];
}

export function InstagramSyncButton() {
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const handleSync = async () => {
    setIsLoading(true);

    try {
      const response = await fetch('/api/instagram/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });

      const data = await response.json();

      if (!response.ok) {
        toast('error', 'Erro ao sincronizar', data.error || 'Erro desconhecido');
        return;
      }

      const syncedCount = data.data?.syncedCount || 0;
      const errors = data.data?.errors || [];

      toast(
        'success',
        'Sincronização concluída',
        `${syncedCount} imagens sincronizadas${errors.length > 0 ? ` (${errors.length} erros)` : ''}`,
      );
    } catch (error) {
      toast(
        'error',
        'Erro ao sincronizar',
        error instanceof Error ? error.message : 'Erro desconhecido',
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Button
      onClick={handleSync}
      disabled={isLoading}
      className="flex items-center gap-2"
    >
      {isLoading && <Spinner className="h-4 w-4" />}
      Sincronizar Instagram
    </Button>
  );
}
