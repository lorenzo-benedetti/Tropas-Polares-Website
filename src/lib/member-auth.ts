import { jwtVerify } from 'jose';
import { NextRequest } from 'next/server';

const JWT_SECRET = new TextEncoder().encode(
  process.env.NEXTAUTH_SECRET || 'fallback-secret',
);

interface MemberPayload {
  id: string;
  name: string;
  email: string;
  role: string;
  type: 'member';
}

/**
 * Verify member JWT token from Authorization header or cookie
 */
export async function verifyMemberToken(request: NextRequest): Promise<MemberPayload | null> {
  try {
    let token: string | undefined;

    // Priority 1: Cookie (always set by the last login, most reliable)
    token = request.cookies.get('member_session')?.value;

    // Priority 2: Authorization header (fallback)
    if (!token) {
      const authHeader = request.headers.get('authorization');
      if (authHeader?.startsWith('Bearer ')) {
        token = authHeader.slice(7);
      }
    }

    if (!token) return null;

    const { payload } = await jwtVerify(token, JWT_SECRET);

    if (payload.type !== 'member') return null;

    return {
      id: payload.id as string,
      name: payload.name as string,
      email: payload.email as string,
      role: (payload.role as string) || 'MEMBRO',
      type: 'member',
    };
  } catch {
    return null;
  }
}

/**
 * Require member authentication for API routes
 */
export async function requireMemberAuth(request: NextRequest) {
  const member = await verifyMemberToken(request);

  if (!member) {
    return { authenticated: false as const, member: null };
  }

  return { authenticated: true as const, member };
}
