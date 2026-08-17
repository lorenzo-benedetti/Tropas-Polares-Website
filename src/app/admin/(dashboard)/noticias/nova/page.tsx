import { PostForm } from '@/components/admin/post-form';

export default function AdminNovaNoticiaPage() {
  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">Nova Notícia</h1>
        <p className="mt-1 text-sm text-polar-400">
          Escreva e publique uma notícia ou aviso
        </p>
      </div>
      <div className="rounded-xl border border-navy-800 bg-navy-900/50 p-6">
        <PostForm />
      </div>
    </div>
  );
}
