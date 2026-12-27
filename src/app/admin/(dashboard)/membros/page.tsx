import { prisma } from '@/lib/db';
import { getSession } from '@/lib/auth-helpers';
import { MemberAdmin } from '@/components/admin/member-admin';
import { AdminList } from '@/components/admin/admin-list';
import { getSuperAdminEmails } from '@/lib/admin-access';

async function getMembers() {
  try {
    return await prisma.member.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        active: true,
        joinedAt: true,
      },
    });
  } catch {
    return [];
  }
}

async function getAdmins() {
  try {
    return await prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
      },
    });
  } catch {
    return [];
  }
}

export default async function AdminMembrosPage() {
  const [members, admins, session] = await Promise.all([
    getMembers(),
    getAdmins(),
    getSession(),
  ]);

  const activeCount = members.filter((m) => m.active).length;
  const currentUserEmail = session?.user?.email || '';
  // Admin chefe: admin@tropaspolares.com.br (seed) ou e-mails de ADMIN_GOOGLE_EMAILS
  const chiefEmails = ['admin@tropaspolares.com.br', ...getSuperAdminEmails()];
  const isChiefAdmin = chiefEmails.includes(currentUserEmail.trim().toLowerCase());

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">Membros & Administradores</h1>
        <p className="mt-1 text-sm text-polar-400">
          {members.length} membros cadastrados ({activeCount} ativos) • {admins.length} administradores
        </p>
      </div>

      {/* Admin list */}
      <AdminList
        admins={admins}
        isChiefAdmin={isChiefAdmin}
        currentUserEmail={currentUserEmail}
        chiefEmails={chiefEmails}
      />

      {/* Members */}
      <div className="mt-10">
        <h2 className="mb-4 text-lg font-semibold text-white">Membros do Clube</h2>
        <MemberAdmin initialMembers={members} />
      </div>
    </div>
  );
}
