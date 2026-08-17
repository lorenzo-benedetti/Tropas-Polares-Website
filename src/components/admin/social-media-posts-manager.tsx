'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';
import { useToast } from '@/components/ui/toast';
import { Check, X, Loader } from 'lucide-react';

interface SocialMediaPost {
  id: string;
  type: 'EVENT' | 'POST' | 'GALLERY_IMAGE';
  title: string;
  description?: string;
  imageUrl?: string;
  status: 'DRAFT' | 'APPROVED' | 'PUBLISHED' | 'FAILED';
  createdAt: string;
  failureReason?: string;
}

export function SocialMediaPostsManager() {
  const [posts, setPosts] = useState<SocialMediaPost[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    loadPosts();
  }, []);

  const loadPosts = async () => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/instagram/social-media-posts?status=DRAFT');
      const data = await response.json();

      if (response.ok) {
        setPosts(data.data.posts);
      }
    } catch (error) {
      console.error('Erro ao carregar posts:', error);
      toast('error', 'Erro', 'Erro ao carregar posts pendentes');
    } finally {
      setIsLoading(false);
    }
  };

  const handleApprove = async (postId: string) => {
    setActionLoading(postId);

    try {
      const response = await fetch(
        `/api/instagram/social-media-posts/${postId}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'approve' }),
        },
      );

      const data = await response.json();

      if (response.ok) {
        setPosts(posts.filter((p) => p.id !== postId));
        toast('success', 'Sucesso', 'Post publicado no Instagram!');
      } else {
        toast('error', 'Erro', data.error || 'Erro ao aprovar');
      }
    } catch (error) {
      toast(
        'error',
        'Erro',
        error instanceof Error ? error.message : 'Erro desconhecido',
      );
    } finally {
      setActionLoading(null);
    }
  };

  const handleReject = async (postId: string) => {
    setActionLoading(postId);

    try {
      const response = await fetch(
        `/api/instagram/social-media-posts/${postId}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'reject' }),
        },
      );

      const data = await response.json();

      if (response.ok) {
        setPosts(posts.filter((p) => p.id !== postId));
        toast('success', 'Sucesso', 'Post rejeitado e removido');
      } else {
        toast('error', 'Erro', data.error || 'Erro ao rejeitar');
      }
    } catch (error) {
      toast(
        'error',
        'Erro',
        error instanceof Error ? error.message : 'Erro desconhecido',
      );
    } finally {
      setActionLoading(null);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Spinner />
      </div>
    );
  }

  if (posts.length === 0) {
    return (
      <Card className="bg-blue-50 p-6 text-center text-blue-900">
        <p>Nenhum post pendente de aprovação</p>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold">Posts Pendentes ({posts.length})</h3>

      {posts.map((post) => (
        <Card key={post.id} className="p-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
            {post.imageUrl && (
              <div className="flex items-center justify-center overflow-hidden rounded-lg bg-gray-100">
                <img
                  src={post.imageUrl}
                  alt={post.title}
                  className="h-32 w-32 object-cover"
                />
              </div>
            )}

            <div className="md:col-span-2 space-y-2">
              <h4 className="font-semibold">
                <span className="mr-2 inline-block rounded bg-gray-200 px-2 py-1 text-xs">
                  {post.type}
                </span>
                {post.title}
              </h4>

              {post.description && (
                <p className="line-clamp-3 text-sm text-gray-600">
                  {post.description}
                </p>
              )}

              <p className="text-xs text-gray-400">
                {new Date(post.createdAt).toLocaleDateString('pt-BR')}
              </p>
            </div>

            <div className="flex flex-col justify-center gap-2">
              <Button
                onClick={() => handleApprove(post.id)}
                disabled={actionLoading === post.id}
                className="flex items-center justify-center gap-2 bg-green-600 hover:bg-green-700"
                size="sm"
              >
                {actionLoading === post.id ? (
                  <Loader className="h-4 w-4 animate-spin" />
                ) : (
                  <Check className="h-4 w-4" />
                )}
                Aprovar
              </Button>

              <Button
                onClick={() => handleReject(post.id)}
                disabled={actionLoading === post.id}
                variant="danger"
                size="sm"
                className="flex items-center justify-center gap-2"
              >
                {actionLoading === post.id ? (
                  <Loader className="h-4 w-4 animate-spin" />
                ) : (
                  <X className="h-4 w-4" />
                )}
                Rejeitar
              </Button>
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}
