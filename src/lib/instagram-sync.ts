import { prisma } from '@/lib/db';

/**
 * Sincroniza posts do Instagram para a galeria do site
 * Deve ser executado periodicamente (ex: a cada hora)
 */
export async function syncInstagramToGallery() {
  try {
    const token = process.env.INSTAGRAM_ACCESS_TOKEN;

    if (!token) {
      console.log('Instagram token não configurado');
      return { success: false, message: 'Token não configurado' };
    }

    // Buscar posts do Instagram
    const response = await fetch(
      `https://graph.instagram.com/me/media?fields=id,caption,media_type,media_url,permalink,timestamp&limit=50&access_token=${token}`,
    );

    if (!response.ok) {
      throw new Error(`Instagram API error: ${response.status}`);
    }

    const data = await response.json();
    const posts = data.data || [];

    let syncedCount = 0;
    let errors = [];

    for (const post of posts) {
      try {
        // Verificar se já foi sincronizado
        const existing = await prisma.instagramSync.findUnique({
          where: { instagramPostId: post.id },
        });

        if (existing) {
          continue; // Já sincronizado
        }

        // Filtrar apenas imagens
        if (post.media_type !== 'IMAGE' && post.media_type !== 'CAROUSEL_ALBUM') {
          continue;
        }

        // Criar registro de sincronização
        const sync = await prisma.instagramSync.create({
          data: {
            instagramPostId: post.id,
            caption: post.caption || null,
            mediaUrl: post.media_url,
            permalink: post.permalink,
            mediaType: post.media_type,
          },
        });

        // Criar imagem na galeria
        await prisma.galleryImage.create({
          data: {
            url: post.media_url,
            title: post.caption || `Instagram Post ${post.id.slice(0, 8)}`,
            category: 'instagram',
            instagramPostId: post.id,
            instagramUrl: post.permalink,
          },
        });

        syncedCount++;
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : String(error);
        errors.push(`Post ${post.id}: ${errorMsg}`);
      }
    }

    console.log(`Instagram sync completed: ${syncedCount} images synced`);

    return {
      success: true,
      syncedCount,
      errors: errors.length > 0 ? errors : undefined,
    };
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : String(error);
    console.error('Instagram sync error:', errorMsg);
    return { success: false, message: errorMsg };
  }
}

/**
 * Publica um post/evento no Instagram
 * Requer Meta Business Account com Instagram Graph API v18.0+
 */
export async function publishToInstagram(
  imageUrl: string,
  caption: string,
  contentType: 'EVENT' | 'POST' | 'GALLERY_IMAGE',
  contentId: string,
) {
  try {
    const token = process.env.INSTAGRAM_ACCESS_TOKEN;
    const instagramUserId = process.env.INSTAGRAM_BUSINESS_ACCOUNT_ID;

    if (!token || !instagramUserId) {
      throw new Error('Instagram credentials not configured');
    }

    // Primeiro criar a imagem como draft (media object)
    const mediaResponse = await fetch(
      `https://graph.instagram.com/${instagramUserId}/media`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          image_url: imageUrl,
          caption: caption,
          access_token: token,
        }),
      },
    );

    if (!mediaResponse.ok) {
      const errorData = await mediaResponse.json();
      throw new Error(
        `Instagram API error: ${errorData.error?.message || mediaResponse.status}`,
      );
    }

    const mediaData = await mediaResponse.json();
    const mediaId = mediaData.id;

    // Depois publicar (publish)
    const publishResponse = await fetch(
      `https://graph.instagram.com/${instagramUserId}/media_publish`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          creation_id: mediaId,
          access_token: token,
        }),
      },
    );

    if (!publishResponse.ok) {
      const errorData = await publishResponse.json();
      throw new Error(
        `Instagram publish error: ${errorData.error?.message || publishResponse.status}`,
      );
    }

    const publishData = await publishResponse.json();

    // Registrar na base de dados
    const captionText = caption || 'Post';
    const parts = captionText.split('\n');
    const captionTitle = (parts[0] || 'Post').slice(0, 100);
    const socialMediaPost = await prisma.socialMediaPost.create({
      data: {
        type: contentType,
        contentId,
        title: captionTitle,
        description: captionText,
        imageUrl,
        status: 'PUBLISHED',
        instagramPostId: publishData.id,
        publishedAt: new Date(),
      },
    });

    return {
      success: true,
      instagramPostId: publishData.id,
      databaseId: socialMediaPost.id,
    };
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : String(error);
    console.error('Instagram publish error:', errorMsg);

    // Registrar falha na base de dados
    try {
      const captionText = caption || 'Post';
      const parts = captionText.split('\n');
      const captionTitle = (parts[0] || 'Post').slice(0, 100);
      
      await prisma.socialMediaPost.create({
        data: {
          type: contentType,
          contentId,
          title: captionTitle,
          description: captionText,
          imageUrl,
          status: 'FAILED',
          failureReason: errorMsg,
        },
      });
    } catch (dbError) {
      console.error('Failed to log error to database:', dbError);
    }

    return { success: false, message: errorMsg };
  }
}

/**
 * Aprova uma publicação pendente
 */
export async function approveSocialMediaPost(postId: string) {
  try {
    const post = await prisma.socialMediaPost.findUnique({
      where: { id: postId },
    });

    if (!post) {
      throw new Error('Post not found');
    }

    if (post.status !== 'DRAFT') {
      throw new Error(`Cannot approve post with status: ${post.status}`);
    }

    // Publicar no Instagram
    const result = await publishToInstagram(
      post.imageUrl || '',
      post.description || '',
      post.type,
      post.contentId,
    );

    if (!result.success) {
      // Atualizar status para FAILED
      await prisma.socialMediaPost.update({
        where: { id: postId },
        data: {
          status: 'FAILED',
          failureReason: result.message,
        },
      });

      return result;
    }

    // Atualizar com sucesso
    await prisma.socialMediaPost.update({
      where: { id: postId },
      data: {
        status: 'PUBLISHED',
        instagramPostId: result.instagramPostId,
        publishedAt: new Date(),
      },
    });

    return {
      success: true,
      message: 'Post publicado com sucesso',
      instagramPostId: result.instagramPostId,
    };
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : String(error);
    console.error('Error approving social media post:', errorMsg);
    return { success: false, message: errorMsg };
  }
}

/**
 * Rejeita uma publicação pendente
 */
export async function rejectSocialMediaPost(postId: string, reason?: string) {
  try {
    const post = await prisma.socialMediaPost.findUnique({
      where: { id: postId },
    });

    if (!post) {
      throw new Error('Post not found');
    }

    if (post.status !== 'DRAFT') {
      throw new Error(`Cannot reject post with status: ${post.status}`);
    }

    // Deletar o post
    await prisma.socialMediaPost.delete({
      where: { id: postId },
    });

    return { success: true, message: 'Post rejeitado e removido' };
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : String(error);
    console.error('Error rejecting social media post:', errorMsg);
    return { success: false, message: errorMsg };
  }
}
