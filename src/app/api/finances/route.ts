import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { requireAuth, apiError, apiSuccess } from '@/lib/auth-helpers';
import { requireMemberAuth } from '@/lib/member-auth';
import { revalidatePath } from 'next/cache';

/**
 * GET /api/finances
 * Member only: view club finances
 */
export async function GET(request: NextRequest) {
  try {
    // Check member auth (via cookie or header)
    const memberAuth = await requireMemberAuth(request);
    const adminAuth = await requireAuth();

    if (!memberAuth.authenticated && !adminAuth.authenticated) {
      return apiError('Acesso restrito a membros do clube', 401);
    }

    const { searchParams } = new URL(request.url);
    const year = searchParams.get('year') ? parseInt(searchParams.get('year')!) : new Date().getFullYear();

    const finances = await prisma.clubFinance.findMany({
      where: { year },
      orderBy: [{ month: 'desc' }, { createdAt: 'desc' }],
    });

    // Calculate summary
    const income = finances.filter(f => f.type === 'INCOME').reduce((sum, f) => sum + f.amount, 0);
    const expenses = finances.filter(f => f.type === 'EXPENSE').reduce((sum, f) => sum + f.amount, 0);
    const balance = income - expenses;

    // Monthly breakdown
    const monthly: Record<number, { income: number; expense: number }> = {};
    for (let m = 1; m <= 12; m++) {
      const monthData = finances.filter(f => f.month === m);
      monthly[m] = {
        income: monthData.filter(f => f.type === 'INCOME').reduce((s, f) => s + f.amount, 0),
        expense: monthData.filter(f => f.type === 'EXPENSE').reduce((s, f) => s + f.amount, 0),
      };
    }

    return apiSuccess({ finances, summary: { income, expenses, balance, year }, monthly });
  } catch (error) {
    console.error('GET /api/finances error:', error);
    return apiError('Erro ao buscar finanças', 500);
  }
}

/**
 * POST /api/finances
 * Admin only: add finance entry
 */
export async function POST(request: NextRequest) {
  try {
    const auth = await requireAuth();
    if (!auth.authenticated) return auth.response;

    const body = await request.json();
    const { month, year, type, category, description, amount } = body;

    if (!month || !year || !type || !category || !description || amount === undefined) {
      return apiError('Todos os campos são obrigatórios', 400);
    }

    const entry = await prisma.clubFinance.create({
      data: {
        month: parseInt(month),
        year: parseInt(year),
        type,
        category,
        description,
        amount: parseFloat(amount),
        adminId: auth.user.id,
      },
    });

    revalidatePath('/membros');
    return apiSuccess({ entry }, 201);
  } catch (error) {
    console.error('POST /api/finances error:', error);
    return apiError('Erro ao adicionar entrada', 500);
  }
}

/**
 * DELETE /api/finances
 * Admin only: delete a finance entry
 */
export async function DELETE(request: NextRequest) {
  try {
    const auth = await requireAuth();
    if (!auth.authenticated) return auth.response;

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) return apiError('ID é obrigatório', 400);

    await prisma.clubFinance.delete({ where: { id } });
    revalidatePath('/admin/financas');
    return apiSuccess({ message: 'Lançamento removido' });
  } catch (error) {
    console.error('DELETE /api/finances error:', error);
    return apiError('Erro ao remover lançamento', 500);
  }
}
