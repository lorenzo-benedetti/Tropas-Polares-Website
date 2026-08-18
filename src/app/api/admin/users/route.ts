import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { requireAuth, apiError, apiSuccess } from '@/lib/auth-helpers';
import { hash } from 'bcryptjs';
import { revalidatePath } from 'next/cache';

/**
 * GET /api/admin/users
 * List all admin users
 */
export async function GET(request: NextRequest) {
  try {
    const auth = await requireAuth();
    if (!auth.authenticated) return auth.response;

    // Only ADMIN role can list users
    if (auth.user?.role !== 'ADMIN') {
      return apiError('Acesso negado', 403);
    }

    const users = await prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return apiSuccess(users);
  } catch (error) {
    console.error('GET /api/admin/users error:', error);
    return apiError('Erro ao listar administradores', 500);
  }
}

/**
 * POST /api/admin/users
 * Create new admin user
 */
export async function POST(request: NextRequest) {
  try {
    const auth = await requireAuth();
    if (!auth.authenticated) return auth.response;

    // Only ADMIN role can create users
    if (auth.user?.role !== 'ADMIN') {
      return apiError('Acesso negado', 403);
    }

    const body = await request.json();
    const { name, email, password, role } = body;

    // Validation
    if (!name || !email || !password) {
      return apiError('Nome, email e senha são obrigatórios', 400);
    }

    if (password.length < 6) {
      return apiError('Senha deve ter pelo menos 6 caracteres', 400);
    }

    // Check if email already exists
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      return apiError('Email já cadastrado', 409);
    }

    // Hash password
    const passwordHash = await hash(password, 12);

    // Create user
    const user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        role: role || 'ADMIN',
      },
    });

    // Log action
    await prisma.adminLog.create({
      data: {
        adminId: auth.user?.id || 'system',
        adminName: auth.user?.name || 'Sistema',
        action: 'CREATE',
        entity: 'User',
        entityId: user.id,
        details: JSON.stringify({
          name,
          email,
          role: user.role,
        }),
      },
    });

    revalidatePath('/admin/membros');
    return apiSuccess(
      {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        message: 'Administrador criado com sucesso',
      },
      201
    );
  } catch (error: any) {
    console.error('POST /api/admin/users error:', error);
    return apiError(error.message || 'Erro ao criar administrador', 500);
  }
}
