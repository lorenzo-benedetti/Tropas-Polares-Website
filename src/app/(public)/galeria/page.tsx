import { prisma } from '@/lib/db';
import { Container, SectionTitle } from '@/components/ui';
import { GalleryGrid } from '@/components/features/gallery-grid';

export const metadata = {
  title: 'Galeria',
  description: 'Fotos de eventos, workshops, pintura e torneios da Tropas Polares.',
};

async function getImages() {
  try {
    return await prisma.galleryImage.findMany({
      orderBy: [{ order: 'asc' }, { createdAt: 'desc' }],
    });
  } catch {
    return [];
  }
}

export default async function GaleriaPage() {
  const images = await getImages();

  return (
    <section className="py-16">
      <Container>
        <SectionTitle
          title="Galeria"
          subtitle="Eventos, workshops, pintura e torneios"
        />

        {/* Gallery Grid with filters */}
        <GalleryGrid images={images} />
      </Container>
    </section>
  );
}
