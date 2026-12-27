import { redirect } from 'next/navigation';
import { PARADE_2027_SLUG } from '@/lib/migrations/parade-2027';

/** Endereço antigo (já divulgado): o Parade agora é um evento cadastrado. */
export default function Parade2027Redirect() {
  redirect(`/eventos/${PARADE_2027_SLUG}`);
}
