import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { requireAuth, apiError, apiSuccess } from '@/lib/auth-helpers';
import { z } from 'zod';
import {
  GALLERY_CATEGORY_VALUES,
  galleryCategoryDbValues,
  normalizeGalleryCategory,
  type GalleryCategoryValue,
} from '@/lib/constants';

const createImageSchema = z.object({
  url: z.string().url('URL inválida'),
  title: z.string().optional(),
  // Aceita valores antigos e os normaliza para as categorias atuais
  category: z
    .string()
    .optional()
    .transform((v) => normalizeGalleryCategory(v)),
  eventId: z.string().optional(),
});

/**
 * GET /api/gallery
 * Public: list gallery images
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '24');
    const skip = (page - 1) * limit;

    const where: any = {};
    if (category && category !== 'all') {
      // Inclui registros antigos (ex: "miniaturas" -> "pintura")
      where.category = (GALLERY_CATEGORY_VALUES as string[]).includes(category)
        ? { in: galleryCategoryDbValues(category as GalleryCategoryValue) }
        : category;
    }

    const [images, total] = await Promise.all([
      prisma.galleryImage.findMany({
        where,
        orderBy: [{ order: 'asc' }, { createdAt: 'desc' }],
        skip,
        take: limit,
      }),
      prisma.galleryImage.count({ where }),
    ]);

    return apiSuccess({
      images,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error('GET /api/gallery error:', error);
    return apiError('Erro ao buscar galeria', 500);
  }
}

/**
 * POST /api/gallery
 * Admin only: add image(s) to gallery
 */
export async function POST(request: NextRequest) {
  try {
    const auth = await requireAuth();
    if (!auth.authenticated) return auth.response;

    const body = await request.json();

    // Support single or batch upload
    const images = Array.isArray(body) ? body : [body];

    const results = [];
    for (const img of images) {
      const validation = createImageSchema.safeParse(img);
      if (!validation.success) {
        return apiError(`Imagem inválida: ${validation.error.errors[0]?.message}`, 400);
      }

      const created = await prisma.galleryImage.create({
        data: {
          url: validation.data.url,
          title: validation.data.title || null,
          category: validation.data.category,
          eventId: validation.data.eventId || null,
        },
      });
      results.push(created);
    }

    return apiSuccess({ images: results, count: results.length }, 201);
  } catch (error) {
    console.error('POST /api/gallery error:', error);
    return apiError('Erro ao adicionar imagem', 500);
  }
}
