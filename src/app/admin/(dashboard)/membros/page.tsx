import { prisma } from '@/lib/db';
import { Badge } from '@/components/ui';
import { formatDate } from '@/lib/utils';
import { MemberAdmin } from '@/components/admin/member-admin';

async function getMembers() {
  try {
    return await prisma.member.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        active: true,
        joinedAt: true,
      },
    });
  } catch {
    return [];
  }
}

export default async function AdminMembrosPage() {
  const members = await getMembers();
  const activeCount = members.filter((m) => m.active).length;

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">Membros</h1>
        <p className="mt-1 text-sm text-polar-400">
          {members.length} membros cadastrados ({activeCount} ativos)
        </p>
      </div>
      <MemberAdmin initialMembers={members} />
    </div>
  );
}
