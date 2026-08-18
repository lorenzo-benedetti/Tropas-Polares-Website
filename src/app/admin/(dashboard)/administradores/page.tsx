import { AdminManager } from '@/components/admin/admin-manager';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui';

export default function AdminAdministradoresPage() {
  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">Administradores</h1>
        <p className="mt-1 text-sm text-polar-400">
          Gerencie os administradores do sistema e visualize o histórico de ações
        </p>
      </div>

      <Tabs defaultValue="gerenciar" className="w-full">
        <TabsList className="mb-6">
          <TabsTrigger value="gerenciar">Gerenciar</TabsTrigger>
          <TabsTrigger value="historico">Histórico de Ações</TabsTrigger>
        </TabsList>

        <TabsContent value="gerenciar" className="space-y-6">
          <AdminManager />
        </TabsContent>

        <TabsContent value="historico" className="space-y-6">
          <div className="rounded-lg border border-navy-800 bg-navy-900/30 p-8 text-center text-polar-400">
            <p>Histórico de ações em desenvolvimento</p>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
