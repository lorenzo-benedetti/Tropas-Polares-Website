import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { apiError, apiSuccess } from '@/lib/auth-helpers';
import { contactMessageSchema } from '@/lib/validators/contact';

/**
 * POST /api/contact
 * Public: submit a contact message
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validation = contactMessageSchema.safeParse(body);

    if (!validation.success) {
      return apiError(validation.error.errors[0]?.message || 'Dados inválidos', 400);
    }

    const data = validation.data;

    const message = await prisma.contactMessage.create({
      data: {
        name: data.name,
        email: data.email,
        type: data.type,
        message: data.message,
      },
    });

    return apiSuccess(
      { message: 'Mensagem enviada com sucesso! Entraremos em contato em breve.', id: message.id },
      201,
    );
  } catch (error) {
    console.error('POST /api/contact error:', error);
    return apiError('Erro ao enviar mensagem', 500);
  }
}
