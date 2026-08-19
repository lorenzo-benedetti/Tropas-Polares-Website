import { NextRequest } from 'next/server';
import { requireAuth, apiError, apiSuccess } from '@/lib/auth-helpers';
import { createClient } from '@supabase/supabase-js';

export const dynamic = 'force-dynamic';

/**
 * POST /api/upload
 * Admin only: upload image file to Supabase Storage
 * Accepts multipart/form-data with file field
 */
export async function POST(request: NextRequest) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
    const auth = await requireAuth();
    if (!auth.authenticated) return auth.response;

    // Check if Supabase is configured
    if (!supabaseUrl || !supabaseServiceKey) {
      return apiError('Supabase Storage não configurado. Preencha NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY no .env', 500);
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const folder = (formData.get('folder') as string) || 'galeria';

    if (!file) {
      return apiError('Nenhum arquivo enviado', 400);
    }

    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowedTypes.includes(file.type)) {
      return apiError('Tipo de arquivo não permitido. Use: JPG, PNG, WebP ou GIF', 400);
    }

    // Validate file size (max 5MB)
    const maxSize = 5 * 1024 * 1024;
    if (file.size > maxSize) {
      return apiError('Arquivo muito grande. Máximo: 5MB', 400);
    }

    // Generate unique filename
    const ext = file.name.split('.').pop() || 'png';
    const timestamp = Date.now();
    const random = Math.random().toString(36).slice(2, 8);
    const fileName = `${folder}/${timestamp}-${random}.${ext}`;

    // Upload to Supabase Storage
    const buffer = Buffer.from(await file.arrayBuffer());

    const { data, error } = await supabase.storage
      .from('images')
      .upload(fileName, buffer, {
        contentType: file.type,
        upsert: false,
      });

    if (error) {
      console.error('Supabase upload error:', error);
      return apiError(`Erro no upload: ${error.message}`, 500);
    }

    // Get public URL
    const { data: urlData } = supabase.storage
      .from('images')
      .getPublicUrl(fileName);

    return apiSuccess({
      url: urlData.publicUrl,
      path: fileName,
      size: file.size,
      type: file.type,
    });
  } catch (error) {
    console.error('POST /api/upload error:', error);
    return apiError('Erro ao fazer upload', 500);
  }
}
