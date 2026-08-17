import { EventForm } from '@/components/admin/event-form';

export default function AdminNovoEventoPage() {
  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">Criar Evento</h1>
        <p className="mt-1 text-sm text-polar-400">
          Preencha os campos para criar um novo evento
        </p>
      </div>
      <div className="rounded-xl border border-navy-800 bg-navy-900/50 p-6">
        <EventForm />
      </div>
    </div>
  );
}
