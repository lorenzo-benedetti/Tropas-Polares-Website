import { redirect } from 'next/navigation';
import { PARADE_2027_SLUG } from '@/lib/migrations/parade-2027';

/** Endereço antigo do regulamento: agora fica dentro do evento. */
export default function Parade2027RegulamentoRedirect() {
  redirect(`/eventos/${PARADE_2027_SLUG}/regulamento`);
}
