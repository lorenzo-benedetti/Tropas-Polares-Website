import { prisma } from '@/lib/db';
import { Badge } from '@/components/ui';
import { formatDate } from '@/lib/utils';
import { MessageActions } from '@/components/admin/message-actions';
import { AdminMessageForm } from '@/components/admin/admin-message-form';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui';

export const dynamic = 'force-dynamic';

async function getMessages() {
  try {
    return await prisma.contactMessage.findMany({
      orderBy: { createdAt: 'desc' },
    });
  } catch {
    return [];
  }
}

export default async function AdminMensagensPage() {
  const messages = await getMessages();
  const unread = messages.filter((m) => !m.read).length;

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">Mensagens</h1>
        <p className="mt-1 text-sm text-polar-400">
          {messages.length} mensagens recebidas
          {unread > 0 && <span className="ml-2 text-cyan-400">({unread} não lidas)</span>}
        </p>
      </div>

      <Tabs defaultValue="recebidas" className="w-full">
        <TabsList className="mb-6">
          <TabsTrigger value="recebidas">Mensagens Recebidas</TabsTrigger>
          <TabsTrigger value="enviar">Enviar para Membro</TabsTrigger>
        </TabsList>

        <TabsContent value="recebidas" className="space-y-6">
          {messages.length === 0 ? (
            <div className="rounded-xl border border-navy-800 bg-navy-900 p-12 text-center">
              <p className="text-polar-400">Nenhuma mensagem recebida ainda.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`rounded-xl border p-5 transition-all ${
                    msg.read
                      ? 'border-navy-800 bg-navy-900/30'
                      : 'border-cyan-500/20 bg-cyan-500/5'
                  }`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3">
                        <h3 className="text-sm font-semibold text-white">{msg.name}</h3>
                        <Badge variant={typeVariant(msg.type)} size="sm">
                          {typeLabel(msg.type)}
                        </Badge>
                        {!msg.read && <Badge variant="info" size="sm">Nova</Badge>}
                      </div>
                      <p className="mt-0.5 text-xs text-polar-500">{msg.email}</p>
                      <p className="mt-3 text-sm text-polar-300 leading-relaxed">
                        {msg.message}
                      </p>
                      <p className="mt-2 text-xs text-polar-600">
                        {formatDate(msg.createdAt)}
                      </p>
                    </div>
                    <MessageActions messageId={msg.id} isRead={msg.read} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="enviar" className="space-y-6">
          <AdminMessageForm />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function typeLabel(type: string): string {
  const map: Record<string, string> = {
    MEMBRO: 'Quero ser membro',
    DUVIDA: 'Dúvida',
    PARCERIA: 'Parceria',
    OUTRO: 'Outro',
  };
  return map[type] || type;
}

function typeVariant(type: string) {
  const map: Record<string, 'success' | 'info' | 'warning' | 'default'> = {
    MEMBRO: 'success',
    DUVIDA: 'info',
    PARCERIA: 'warning',
    OUTRO: 'default',
  };
  return map[type] || 'default';
}
