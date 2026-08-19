import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { requireAuth, apiError, apiSuccess } from '@/lib/auth-helpers';
import { requireMemberAuth } from '@/lib/member-auth';
import { slugify } from '@/lib/utils';
import { revalidatePath } from 'next/cache';

/**
 * GET /api/campaigns
 * Public: list campaigns (published only unless includeAll=true and admin)
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const type = searchParams.get('type');
    const includeAll = searchParams.get('includeAll') === 'true';

    const where: any = {};

    // If not requesting all, only show published
    if (!includeAll) {
      where.published = true;
    }

    if (status) where.status = status;
    if (type) where.type = type;

    const campaigns = await prisma.campaign.findMany({
      where,
      orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
      include: {
        leader: { select: { id: true, name: true } },
        players: {
          select: { id: true, memberId: true, faction: true, approved: true, wins: true, losses: true, draws: true, points: true, member: { select: { id: true, name: true } } },
          orderBy: { points: 'desc' },
        },
        _count: { select: { matches: true, players: true } },
      },
    });

    return apiSuccess({ campaigns });
  } catch (error) {
    console.error('GET /api/campaigns error:', error);
    return apiError('Erro ao buscar campanhas', 500);
  }
}

/**
 * POST /api/campaigns
 * Admin: creates campaign directly (published)
 * Leader Member: creates campaign (needs admin to publish)
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { title, type, game, description, rules, lore, coverImage, startDate, endDate, duration, leaderId, published, status } = body;

    if (!title || !type || !game || !description) {
      return apiError('Título, tipo, jogo e descrição são obrigatórios', 400);
    }

    // Generate slug
    let slug = slugify(title);
    const existing = await prisma.campaign.findUnique({ where: { slug } });
    if (existing) slug = `${slug}-${Date.now().toString(36)}`;

    // Try admin auth first (NextAuth session)
    const adminAuth = await requireAuth();
    if (adminAuth.authenticated) {
      // Admin creating - find a member to be leader (or use first admin as placeholder)
      let finalLeaderId = leaderId;

      if (!finalLeaderId) {
        // Try to find a member with the admin's email
        const adminMember = await prisma.member.findUnique({ where: { email: adminAuth.user.email! } });
        if (adminMember) {
          finalLeaderId = adminMember.id;
        } else {
          // Create a placeholder or use first member
          const firstMember = await prisma.member.findFirst({ where: { active: true } });
          finalLeaderId = firstMember?.id;
          if (!finalLeaderId) {
            return apiError('Cadastre pelo menos um membro antes de criar campanhas', 400);
          }
        }
      }

      const campaign = await prisma.campaign.create({
        data: {
          title, slug, type, game, description,
          rules: rules || null,
          lore: lore || null,
          coverImage: coverImage || null,
          startDate: startDate ? new Date(startDate) : null,
          endDate: endDate ? new Date(endDate) : null,
          duration: duration || null,
          leaderId: finalLeaderId,
          status: status || 'UPCOMING',
          published: published ?? true,
        },
      });

      // Auto-register the leader as a player
      await prisma.campaignPlayer.create({
        data: { campaignId: campaign.id, memberId: campaign.leaderId },
      }).catch(() => {}); // Ignore if already exists

      revalidatePath('/campanhas');
      revalidatePath('/admin/campanhas');
      return apiSuccess({ campaign }, 201);
    }

    // Try member auth (cookie or header)
    const memberAuth = await requireMemberAuth(request);
    if (!memberAuth.authenticated) {
      return apiError('Não autorizado. Faça login.', 401);
    }

    if (memberAuth.member.role !== 'LIDER_CAMPANHA') {
      return apiError('Apenas líderes de campanha podem criar campanhas pela zona do membro', 403);
    }

    const campaign = await prisma.campaign.create({
      data: {
        title, slug, type, game, description,
        rules: rules || null,
        lore: lore || null,
        coverImage: coverImage || null,
        startDate: startDate ? new Date(startDate) : null,
        endDate: endDate ? new Date(endDate) : null,
        duration: duration || null,
        leaderId: memberAuth.member.id,
        status: 'UPCOMING',
        published: false, // Líder cria, admin publica
      },
    });

    // Auto-register the leader as a player
    await prisma.campaignPlayer.create({
      data: { campaignId: campaign.id, memberId: memberAuth.member.id },
    }).catch(() => {});

    revalidatePath('/campanhas');
    return apiSuccess({ campaign, message: 'Campanha criada! Aguardando publicação pela administração.' }, 201);
  } catch (error) {
    console.error('POST /api/campaigns error:', error);
    return apiError('Erro ao criar campanha', 500);
  }
}
