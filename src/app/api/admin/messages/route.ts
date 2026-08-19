import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { requireAuth, apiError, apiSuccess } from '@/lib/auth-helpers';

/**
 * GET /api/admin/messages
 * List messages (received for admin)
 */
export async function GET(request: NextRequest) {
  try {
    const auth = await requireAuth();
    if (!auth.authenticated) return auth.response;

    if (auth.user?.role !== 'ADMIN') {
      return apiError('Acesso negado', 403);
    }

    // Get messages sent to members by this admin
    const messages = await prisma.adminMessage.findMany({
      where: {
        fromAdminId: auth.user?.id,
      },
      include: {
        toMember: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return apiSuccess(messages);
  } catch (error) {
    console.error('GET /api/admin/messages error:', error);
    return apiError('Erro ao listar mensagens', 500);
  }
}

/**
 * POST /api/admin/messages
 * Send message to member
 */
export async function POST(request: NextRequest) {
  try {
    const auth = await requireAuth();
    if (!auth.authenticated) return auth.response;

    if (auth.user?.role !== 'ADMIN') {
      return apiError('Acesso negado', 403);
    }

    const body = await request.json();
    const { toMemberId, subject, message } = body;

    if (!toMemberId || !message) {
      return apiError('ID do membro e mensagem são obrigatórios', 400);
    }

    // Send to ALL members
    if (toMemberId === 'ALL') {
      const allMembers = await prisma.member.findMany({ where: { active: true }, select: { id: true } });
      
      for (const m of allMembers) {
        await prisma.adminMessage.create({
          data: {
            fromAdminId: auth.user?.id || 'system',
            toMemberId: m.id,
            subject: subject || 'Mensagem da Administração',
            message,
          },
        });
      }

      return apiSuccess({ message: `Mensagem enviada para ${allMembers.length} membros` }, 201);
    }

    // Verify member exists
    const member = await prisma.member.findUnique({
      where: { id: toMemberId },
    });

    if (!member) {
      return apiError('Membro não encontrado', 404);
    }

    // Create message
    const adminMessage = await prisma.adminMessage.create({
      data: {
        fromAdminId: auth.user?.id || 'system',
        toMemberId,
        subject: subject || 'Mensagem da Administração',
        message,
      },
      include: {
        toMember: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    // Log action
    await prisma.adminLog.create({
      data: {
        adminId: auth.user?.id || 'system',
        adminName: auth.user?.name || 'Sistema',
        action: 'CREATE',
        entity: 'AdminMessage',
        entityId: adminMessage.id,
        details: JSON.stringify({
          toMemberId,
          subject,
          message: message.substring(0, 100),
        }),
      },
    });

    return apiSuccess(adminMessage, 201);
  } catch (error: any) {
    console.error('POST /api/admin/messages error:', error);
    return apiError(error.message || 'Erro ao enviar mensagem', 500);
  }
}
