import QRCode from 'qrcode';
import { prisma } from '@/lib/db';
import { apiError, apiSuccess, getSession } from '@/lib/auth-helpers';
import { encryptTotpSecret, generateTotpSecret, totpUri } from '@/lib/totp';

export const dynamic = 'force-dynamic';

/** Administrador logado pelo Google (o 2º fator ainda pode estar pendente). */
async function getPendingAdmin() {
  const session = await getSession();
  const user = session?.user;
  if (!user?.role || !user.id) return null;
  return prisma.user.findUnique({
    where: { id: user.id },
    select: { id: true, email: true, totpSecret: true, totpEnabledAt: true, totpLockedUntil: true },
  });
}

/**
 * GET /api/admin/2fa
 * Estado do 2FA do administrador logado.
 */
export async function GET() {
  try {
    const admin = await getPendingAdmin();
    if (!admin) return apiError('Não autorizado', 401);
    return apiSuccess({
      enabled: Boolean(admin.totpEnabledAt),
      lockedUntil:
        admin.totpLockedUntil && admin.totpLockedUntil.getTime() > Date.now()
          ? admin.totpLockedUntil.toISOString()
          : null,
    });
  } catch (error) {
    console.error('GET /api/admin/2fa error:', error);
    return apiError('Erro ao consultar 2FA', 500);
  }
}

/**
 * POST /api/admin/2fa
 * Gera o segredo e o QR Code para cadastrar o app autenticador.
 * Só é permitido enquanto o 2FA ainda não foi ativado. Para trocar de celular,
 * um administrador principal redefine o 2FA no painel.
 */
export async function POST() {
  try {
    const admin = await getPendingAdmin();
    if (!admin) return apiError('Não autorizado', 401);
    if (admin.totpEnabledAt) {
      return apiError('O 2FA já está ativo. Peça a um administrador principal para redefini-lo.', 409);
    }

    const secret = generateTotpSecret();
    await prisma.user.update({
      where: { id: admin.id },
      data: { totpSecret: encryptTotpSecret(secret), totpFailedCount: 0, totpLockedUntil: null },
    });

    const uri = totpUri(secret, admin.email);
    const qrDataUrl = await QRCode.toDataURL(uri, { margin: 1, width: 220 });

    return apiSuccess({ secret, qrDataUrl });
  } catch (error) {
    console.error('POST /api/admin/2fa error:', error);
    return apiError('Erro ao configurar 2FA', 500);
  }
}
