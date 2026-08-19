import { NextRequest } from 'next/server';
import { requireMemberAuth } from '@/lib/member-auth';
import { apiError, apiSuccess } from '@/lib/auth-helpers';
import { createClient } from '@supabase/supabase-js';

export const dynamic = 'force-dynamic';

function getSupabase() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  );
}

/**
 * POST /api/member/upload
 * Member: upload a file (photos)
 */
export async function POST(request: NextRequest) {
  const auth = await requireMemberAuth(request);
  if (!auth.authenticated) return apiError('Não autorizado', 401);

  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return apiError('Nenhum arquivo enviado', 400);
    }

    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowedTypes.includes(file.type)) {
      return apiError('Tipo de arquivo não suportado. Use JPEG, PNG, WebP ou GIF.', 400);
    }

    // Validate file size (5MB max)
    if (file.size > 5 * 1024 * 1024) {
      return apiError('Arquivo muito grande. Máximo 5MB.', 400);
    }

    // Generate unique filename
    const ext = file.name.split('.').pop();
    const filename = `member-photos/${auth.member.id}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

    // Upload to Supabase Storage
    const buffer = Buffer.from(await file.arrayBuffer());
    const supabase = getSupabase();
    const { error: uploadError } = await supabase.storage
      .from('images')
      .upload(filename, buffer, {
        contentType: file.type,
        upsert: false,
      });

    if (uploadError) {
      console.error('Upload error:', uploadError);
      return apiError('Erro ao fazer upload', 500);
    }

    // Get public URL
    const { data: urlData } = supabase.storage.from('images').getPublicUrl(filename);

    return apiSuccess({
      url: urlData.publicUrl,
      path: filename,
      size: file.size,
      type: file.type,
    });
  } catch (error) {
    console.error('POST /api/member/upload error:', error);
    return apiError('Erro ao fazer upload', 500);
  }
}
