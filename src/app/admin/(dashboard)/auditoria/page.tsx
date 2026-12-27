import { AuditLogList } from '@/components/admin/audit-log-list';

export const dynamic = 'force-dynamic';

export default function AdminAuditoriaPage() {
  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">Auditoria</h1>
        <p className="mt-1 text-sm text-polar-400">
          Histórico permanente de ações no site: eventos, inscrições, exportações e administração. Não pode ser
          editado nem apagado.
        </p>
      </div>
      <AuditLogList />
    </div>
  );
}
