import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { requireMemberAuth } from '@/lib/member-auth';
import { apiError, apiSuccess } from '@/lib/auth-helpers';

/**
 * GET /api/member/photos
 * Member: list own photos
 */
export async function GET(request: NextRequest) {
  const auth = await requireMemberAuth(request);
  if (!auth.authenticated) return apiError('Não autorizado', 401);

  try {
    const photos = await prisma.memberPhoto.findMany({
      where: { memberId: auth.member.id },
      orderBy: { createdAt: 'desc' },
    });

    return apiSuccess({ photos });
  } catch (error) {
    console.error('GET /api/member/photos error:', error);
    return apiError('Erro ao buscar fotos', 500);
  }
}

/**
 * POST /api/member/photos
 * Member: submit a photo for approval
 */
export async function POST(request: NextRequest) {
  const auth = await requireMemberAuth(request);
  if (!auth.authenticated) return apiError('Não autorizado', 401);

  try {
    const body = await request.json();
    const { url, title, description } = body;

    if (!url) {
      return apiError('URL da foto é obrigatória', 400);
    }

    const photo = await prisma.memberPhoto.create({
      data: {
        memberId: auth.member.id,
        url,
        title: title || null,
        description: description || null,
        status: 'PENDING',
      },
    });

    return apiSuccess({ photo, message: 'Foto enviada para aprovação!' }, 201);
  } catch (error) {
    console.error('POST /api/member/photos error:', error);
    return apiError('Erro ao enviar foto', 500);
  }
}

/**
 * DELETE /api/member/photos
 * Member: delete own photo submission
 */
export async function DELETE(request: NextRequest) {
  const auth = await requireMemberAuth(request);
  if (!auth.authenticated) return apiError('Não autorizado', 401);

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) return apiError('ID é obrigatório', 400);

    const photo = await prisma.memberPhoto.findUnique({ where: { id } });
    if (!photo) return apiError('Foto não encontrada', 404);
    if (photo.memberId !== auth.member.id) return apiError('Você só pode deletar suas próprias fotos', 403);

    await prisma.memberPhoto.delete({ where: { id } });
    return apiSuccess({ message: 'Foto removida' });
  } catch (error) {
    console.error('DELETE /api/member/photos error:', error);
    return apiError('Erro ao remover foto', 500);
  }
}
