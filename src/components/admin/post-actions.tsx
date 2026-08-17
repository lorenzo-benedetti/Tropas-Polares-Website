'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Pencil, Trash2 } from 'lucide-react';

interface PostActionsProps {
  postId: string;
}

export function PostActions({ postId }: PostActionsProps) {
  const router = useRouter();
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = async () => {
    if (!confirm('Tem certeza que deseja excluir esta notícia?')) return;

    setIsDeleting(true);
    try {
      const res = await fetch(`/api/posts/${postId}`, { method: 'DELETE' });
      if (res.ok) {
        router.refresh();
      }
    } catch (error) {
      console.error('Erro ao excluir:', error);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="flex items-center gap-1">
      <Link
        href={`/admin/noticias/${postId}`}
        className="rounded-lg p-2 text-polar-400 transition-colors hover:bg-white/5 hover:text-white"
        title="Editar"
      >
        <Pencil size={15} />
      </Link>
      <button
        onClick={handleDelete}
        disabled={isDeleting}
        className="rounded-lg p-2 text-polar-400 transition-colors hover:bg-red-500/10 hover:text-red-400 disabled:opacity-50"
        title="Excluir"
      >
        <Trash2 size={15} />
      </button>
    </div>
  );
}
