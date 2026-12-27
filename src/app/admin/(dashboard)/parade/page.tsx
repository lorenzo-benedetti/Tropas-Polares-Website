import { redirect } from 'next/navigation';
import { prisma } from '@/lib/db';
import { PARADE_2027_SLUG } from '@/lib/migrations/parade-2027';

export const dynamic = 'force-dynamic';

/** Tela antiga do Parade: agora o Parade é gerenciado em Eventos. */
export default async function AdminParadeRedirect() {
  const event = await prisma.event
    .findUnique({ where: { slug: PARADE_2027_SLUG }, select: { id: true } })
    .catch(() => null);
  redirect(event ? `/admin/eventos/${event.id}` : '/admin/eventos');
}
