import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { compare } from 'bcryptjs';
import { apiError } from '@/lib/auth-helpers';
import { SignJWT } from 'jose';

const JWT_SECRET = new TextEncoder().encode(
  process.env.NEXTAUTH_SECRET || 'fallback-secret',
);

/**
 * POST /api/members/login
 * Public: member login - returns JWT and sets httpOnly cookie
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
      role: member.role,
      type: 'member',
    })
      .setProtectedHeader({ alg: 'HS256' })
      .setExpirationTime('7d')
      .sign(JWT_SECRET);

    // Create response with httpOnly cookie
    const response = NextResponse.json({
      token,
      member: {
        id: member.id,
        name: member.name,
        email: member.email,
        role: member.role,
      },
    });

    // Set httpOnly cookie for persistent session
    response.cookies.set('member_session', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7, // 7 days
      path: '/',
    });

    return response;
  } catch (error) {
    console.error('POST /api/members/login error:', error);
    return apiError('Erro ao fazer login', 500);
  }
}
