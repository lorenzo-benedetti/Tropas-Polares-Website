import { redirect } from 'next/navigation';

/** Endereço antigo: os inscritos agora ficam na página do evento. */
export default function AdminEventInscritosRedirect({ params }: { params: { id: string } }) {
  redirect(`/admin/eventos/${params.id}?aba=inscritos`);
}
