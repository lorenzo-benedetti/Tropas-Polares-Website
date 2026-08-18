import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { requireAuth, apiError, apiSuccess } from '@/lib/auth-helpers';
import { hash } from 'bcryptjs';
import { z } from 'zod';
import { sendMemberWelcomeEmail } from '@/lib/email';
import { revalidatePath } from 'next/cache';

const createMemberSchema = z.object({
  name: z.string().min(2, 'Nome deve ter pelo menos 2 caracteres'),
  email: z.string().email('Email inválido'),
  password: z.string().min(6, 'Senha deve ter pelo menos 6 caracteres'),
  phone: z.string().optional(),
});

/**
 * GET /api/members
 * Admin only: list all members
 */
export async function GET(request: NextRequest) {
  try {
    const auth = await requireAuth();
    if (!auth.authenticated) return auth.response;

    const members = await prisma.member.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        active: true,
        joinedAt: true,
        createdAt: true,
      },
    });

    return apiSuccess({ members });
  } catch (error) {
    console.error('GET /api/members error:', error);
    return apiError('Erro ao buscar membros', 500);
  }
}

/**
 * POST /api/members
 * Admin only: create a new member
 */
export async function POST(request: NextRequest) {
  try {
    const auth = await requireAuth();
    if (!auth.authenticated) return auth.response;

    const body = await request.json();
    const validation = createMemberSchema.safeParse(body);

    if (!validation.success) {
      return apiError(validation.error.errors[0]?.message || 'Dados inválidos', 400);
    }

    const data = validation.data;

    // Check if email already exists
    const existing = await prisma.member.findUnique({ where: { email: data.email } });
    if (existing) {
      return apiError('Já existe um membro com este email', 400);
    }

    const passwordHash = await hash(data.password, 12);

    const member = await prisma.member.create({
      data: {
        name: data.name,
        email: data.email,
        passwordHash,
        phone: data.phone || null,
      },
    });

    // Log action
    await prisma.adminLog.create({
      data: {
        adminId: auth.user?.id || 'system',
        adminName: auth.user?.name || 'Sistema',
        action: 'CREATE',
        entity: 'Member',
        entityId: member.id,
        details: JSON.stringify({
          name: member.name,
          email: member.email,
        }),
      },
    });

    // Send welcome email with credentials (non-blocking)
    let emailSent = false;
    try {
      const emailResult = await sendMemberWelcomeEmail(
        data.email,
        data.name,
        data.email,
        data.password
      );
      emailSent = emailResult.success;
    } catch (emailError) {
      console.error('Erro ao enviar email de boas-vindas:', emailError);
      // Don't fail the request if email fails
    }

    revalidatePath('/admin/membros');
    return apiSuccess(
      { 
        message: 'Membro cadastrado com sucesso',
        member: { id: member.id, name: member.name, email: member.email },
        emailSent,
      },
      201,
    );
  } catch (error) {
    console.error('POST /api/members error:', error);
    return apiError('Erro ao cadastrar membro', 500);
  }
}
