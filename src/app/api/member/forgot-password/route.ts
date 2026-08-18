import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { apiError, apiSuccess } from '@/lib/auth-helpers';
import { SignJWT } from 'jose';
import nodemailer from 'nodemailer';

const JWT_SECRET = new TextEncoder().encode(
  process.env.NEXTAUTH_SECRET || 'fallback-secret',
);

/**
 * POST /api/member/forgot-password
 * Public: request password reset email
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email } = body;

    if (!email) return apiError('Email é obrigatório', 400);

    const member = await prisma.member.findUnique({ where: { email } });

    // Always return success to avoid email enumeration
    if (!member) {
      return apiSuccess({ message: 'Se o email existir, você receberá um link de recuperação.' });
    }

    // Generate reset token (expires in 1 hour)
    const resetToken = await new SignJWT({ id: member.id, type: 'reset' })
      .setProtectedHeader({ alg: 'HS256' })
      .setExpirationTime('1h')
      .sign(JWT_SECRET);

    // Send email
    const resetUrl = `${process.env.NEXTAUTH_URL}/membros/reset-senha?token=${resetToken}`;

    try {
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST || 'smtp.gmail.com',
        port: parseInt(process.env.SMTP_PORT || '587'),
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      });

      await transporter.sendMail({
        from: '"Tropas Polares" <noreply@tropaspolares.com.br>',
        to: email,
        subject: 'Recuperação de Senha - Tropas Polares',
        html: `
          <h2>Recuperação de Senha</h2>
          <p>Olá ${member.name},</p>
          <p>Você solicitou a recuperação de senha. Clique no link abaixo:</p>
          <p><a href="${resetUrl}">Redefinir minha senha</a></p>
          <p>Este link expira em 1 hora.</p>
          <p>Se você não solicitou isso, ignore este email.</p>
        `,
      });
    } catch (emailError) {
      console.error('Erro ao enviar email de reset:', emailError);
      // Don't fail - just log
    }

    return apiSuccess({ message: 'Se o email existir, você receberá um link de recuperação.' });
  } catch (error) {
    console.error('POST /api/member/forgot-password error:', error);
    return apiError('Erro ao processar solicitação', 500);
  }
}
