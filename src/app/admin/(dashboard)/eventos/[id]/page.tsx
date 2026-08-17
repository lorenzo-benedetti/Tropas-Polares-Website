import { prisma } from '@/lib/db';
import { notFound } from 'next/navigation';
import { EventForm } from '@/components/admin/event-form';

async function getEvent(id: string) {
  try {
    const event = await prisma.event.findUnique({ where: { id } });
    return event;
  } catch {
    return null;
  }
}

export default async function AdminEditEventoPage({
  params,
}: {
  params: { id: string };
}) {
  const event = await getEvent(params.id);

  if (!event) {
    notFound();
  }

  const formData = {
    id: event.id,
    title: event.title,
    description: event.description,
    date: event.date.toISOString().split('T')[0],
    time: event.time,
    location: event.location,
    coverImage: event.coverImage || '',
    maxParticipants: event.maxParticipants?.toString() || '',
    googleFormUrl: event.googleFormUrl || '',
    published: event.published,
    featured: event.featured,
  };

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">Editar Evento</h1>
        <p className="mt-1 text-sm text-polar-400">{event.title}</p>
      </div>
      <div className="rounded-xl border border-navy-800 bg-navy-900/50 p-6">
        <EventForm initialData={formData} isEditing />
      </div>
    </div>
  );
}
