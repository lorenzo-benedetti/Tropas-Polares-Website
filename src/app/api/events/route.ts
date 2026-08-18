import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { requireAuth, apiError, apiSuccess } from '@/lib/auth-helpers';
import { createEventSchema } from '@/lib/validators/event';
import { slugify } from '@/lib/utils';

/**
 * GET /api/events
 * Public: list published events
 * Admin: list all events (with query param ?all=true)
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const all = searchParams.get('all') === 'true';
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '12');
    const filter = searchParams.get('filter'); // upcoming, past

    const skip = (page - 1) * limit;
    const now = new Date();

    // Build where clause
    const where: any = {};

    if (!all) {
      where.published = true;
    }

    if (filter === 'upcoming') {
      where.date = { gte: now };
    } else if (filter === 'past') {
      where.date = { lt: now };
    }

    const [events, total] = await Promise.all([
      prisma.event.findMany({
        where,
        orderBy: { date: filter === 'past' ? 'desc' : 'asc' },
        skip,
        take: limit,
        include: {
          _count: { select: { registrations: true } },
        },
      }),
      prisma.event.count({ where }),
    ]);

    return apiSuccess({
      events,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('GET /api/events error:', error);
    return apiError('Erro ao buscar eventos', 500);
  }
}

/**
 * POST /api/events
 * Admin only: create a new event
 */
export async function POST(request: NextRequest) {
  try {
    const auth = await requireAuth();
    if (!auth.authenticated) return auth.response;

    const body = await request.json();
    const validation = createEventSchema.safeParse(body);

    if (!validation.success) {
      return apiError(validation.error.errors[0]?.message || 'Dados inválidos', 400);
    }

    const data = validation.data;

    // Generate unique slug
    let slug = slugify(data.title);
    const existingSlug = await prisma.event.findUnique({ where: { slug } });
    if (existingSlug) {
      slug = `${slug}-${Date.now().toString(36)}`;
    }

    const event = await prisma.event.create({
      data: {
        title: data.title,
        slug,
        description: data.description,
        date: new Date(data.date),
        time: data.time,
        location: data.location,
        coverImage: data.coverImage || null,
        maxParticipants: data.maxParticipants || null,
        googleFormUrl: data.googleFormUrl || null,
        published: data.published,
        featured: data.featured,
        recurrence: (body.recurrence as string) || null,
        recurrenceDay: (body.recurrenceDay as string) || null,
      },
    });

    return apiSuccess(event, 201);
  } catch (error) {
    console.error('POST /api/events error:', error);
    return apiError('Erro ao criar evento', 500);
  }
}
