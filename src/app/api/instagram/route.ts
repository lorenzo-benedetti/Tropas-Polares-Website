import { NextRequest } from 'next/server';
import { apiError, apiSuccess } from '@/lib/auth-helpers';

/**
 * GET /api/instagram
 * Public: fetch latest Instagram posts (cached)
 */
export const revalidate = 3600; // Revalidate every hour

interface InstagramPost {
  id: string;
  caption?: string;
  media_type: 'IMAGE' | 'VIDEO' | 'CAROUSEL_ALBUM';
  media_url: string;
  permalink: string;
  timestamp: string;
}

export async function GET(request: NextRequest) {
  try {
    const token = process.env.INSTAGRAM_ACCESS_TOKEN;

    if (!token) {
      // Return empty array if no token configured
      return apiSuccess({ posts: [], message: 'Instagram não configurado' });
    }

    const response = await fetch(
      `https://graph.instagram.com/me/media?fields=id,caption,media_type,media_url,permalink,timestamp&limit=12&access_token=${token}`,
      { next: { revalidate: 3600 } },
    );

    if (!response.ok) {
      console.error('Instagram API error:', response.status);
      return apiSuccess({ posts: [], message: 'Erro ao conectar com Instagram' });
    }

    const data = await response.json();
    const posts: InstagramPost[] = data.data || [];

    // Filter only images and carousel albums
    const imagePosts = posts.filter(
      (p) => p.media_type === 'IMAGE' || p.media_type === 'CAROUSEL_ALBUM',
    );

    return apiSuccess({ posts: imagePosts });
  } catch (error) {
    console.error('GET /api/instagram error:', error);
    return apiSuccess({ posts: [], message: 'Erro ao buscar Instagram' });
  }
}
