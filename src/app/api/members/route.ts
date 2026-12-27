import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { requireAuth, apiError, apiSuccess } from '@/lib/auth-helpers';
import { hash } from 'bcryptjs';
import { randomBytes } from 'crypto';
import { z } from 'zod';
import { sendMemberWelcomeEmail } from '@/lib/email';
import { revalidatePath } from 'next/cache';

const createMemberSchema = z.object({
  name: z.string().min(2, 'Nome deve ter pelo menos 2 caracteres'),
  email: z.string().trim().toLowerCase().email('Email inválido'),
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

    // Check if email already exists (sem diferenciar maiúsculas)
    const existing = await prisma.member.findFirst({
      where: { email: { equals: data.email, mode: 'insensitive' } },
    });
    if (existing) {
      return apiError('Já existe um membro com este email', 400);
    }

    // Login é feito só pelo Google: a senha é aleatória e nunca usada
    const passwordHash = await hash(randomBytes(32).toString('hex'), 10);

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
