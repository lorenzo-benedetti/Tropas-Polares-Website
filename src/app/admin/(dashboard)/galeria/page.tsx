import { prisma } from '@/lib/db';
import { GalleryAdmin } from '@/components/admin/gallery-admin';

async function getImages() {
  try {
    return await prisma.galleryImage.findMany({
      orderBy: [{ order: 'asc' }, { createdAt: 'desc' }],
    });
  } catch {
    return [];
  }
}

export default async function AdminGaleriaPage() {
  const images = await getImages();

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">Galeria</h1>
        <p className="mt-1 text-sm text-polar-400">
          Gerencie as fotos da galeria ({images.length} imagens)
        </p>
      </div>
      <GalleryAdmin initialImages={images} />
    </div>
  );
}
