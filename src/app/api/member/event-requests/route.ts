import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { requireMemberAuth } from '@/lib/member-auth';
import { apiError, apiSuccess } from '@/lib/auth-helpers';

/**
 * GET /api/member/event-requests
 * Member: list own event requests
 */
export async function GET(request: NextRequest) {
  const auth = await requireMemberAuth(request);
  if (!auth.authenticated) return apiError('Não autorizado', 401);

  try {
    const requests = await prisma.eventRequest.findMany({
      where: { memberId: auth.member.id },
      orderBy: { createdAt: 'desc' },
    });

    return apiSuccess({ requests });
  } catch (error) {
    console.error('GET /api/member/event-requests error:', error);
    return apiError('Erro ao buscar solicitações', 500);
  }
}

/**
 * POST /api/member/event-requests
 * Member: submit an event request for admin approval
 */
export async function POST(request: NextRequest) {
  const auth = await requireMemberAuth(request);
  if (!auth.authenticated) return apiError('Não autorizado', 401);

  try {
    const body = await request.json();
    const { title, description, date, time } = body;

    if (!title || !description || !date) {
      return apiError('Título, descrição e data são obrigatórios', 400);
    }

    const eventRequest = await prisma.eventRequest.create({
      data: {
        memberId: auth.member.id,
        title,
        description,
        date,
        time: time || null,
        status: 'PENDING',
      },
    });

    return apiSuccess({ eventRequest, message: 'Solicitação enviada! A administração irá analisar.' }, 201);
  } catch (error) {
    console.error('POST /api/member/event-requests error:', error);
    return apiError('Erro ao enviar solicitação', 500);
  }
}

/**
 * DELETE /api/member/event-requests
 * Member: delete own event request (only if pending)
 */
export async function DELETE(request: NextRequest) {
  const auth = await requireMemberAuth(request);
  if (!auth.authenticated) return apiError('Não autorizado', 401);

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) return apiError('ID é obrigatório', 400);

    const eventRequest = await prisma.eventRequest.findUnique({ where: { id } });
    if (!eventRequest) return apiError('Solicitação não encontrada', 404);
    if (eventRequest.memberId !== auth.member.id) return apiError('Você só pode deletar suas próprias solicitações', 403);

    await prisma.eventRequest.delete({ where: { id } });
    return apiSuccess({ message: 'Solicitação removida' });
  } catch (error) {
    console.error('DELETE /api/member/event-requests error:', error);
    return apiError('Erro ao remover solicitação', 500);
  }
}
