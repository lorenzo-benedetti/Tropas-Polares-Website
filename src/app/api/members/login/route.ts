import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { compare } from 'bcryptjs';
import { apiError, apiSuccess } from '@/lib/auth-helpers';
import { SignJWT } from 'jose';

const JWT_SECRET = new TextEncoder().encode(
  process.env.NEXTAUTH_SECRET || 'fallback-secret',
);

/**
 * POST /api/members/login
 * Public: member login - returns a JWT token
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, password } = body;

    if (!email || !password) {
      return apiError('Email e senha são obrigatórios', 400);
    }

    const member = await prisma.member.findUnique({
      where: { email },
    });

    if (!member) {
      return apiError('Credenciais inválidas', 401);
    }

    if (!member.active) {
      return apiError('Sua conta está desativada. Entre em contato com a diretoria.', 403);
    }

    const isPasswordValid = await compare(password, member.passwordHash);

    if (!isPasswordValid) {
      return apiError('Credenciais inválidas', 401);
    }

    // Generate JWT token
    const token = await new SignJWT({
      id: member.id,
      name: member.name,
      email: member.email,
      type: 'member',
    })
      .setProtectedHeader({ alg: 'HS256' })
      .setExpirationTime('7d')
      .sign(JWT_SECRET);

    return apiSuccess({
      token,
      member: {
        id: member.id,
        name: member.name,
        email: member.email,
      },
    });
  } catch (error) {
    console.error('POST /api/members/login error:', error);
    return apiError('Erro ao fazer login', 500);
  }
}
