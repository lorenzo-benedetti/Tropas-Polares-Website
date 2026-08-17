import { prisma } from '@/lib/db';
import { Container, SectionTitle } from '@/components/ui';
import { GalleryGrid } from '@/components/features/gallery-grid';
import { InstagramFeed } from '@/components/features/instagram-feed';

export const metadata = {
  title: 'Galeria',
  description: 'Fotos de eventos, miniaturas e encontros da Tropas Polares.',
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
          subtitle="Miniaturas, eventos e encontros"
        />

        {/* Gallery Grid with filters */}
        <GalleryGrid images={images} />

        {/* Instagram Feed Section */}
        <div className="mt-20">
          <SectionTitle
            title="Nosso Instagram"
            subtitle="Acompanhe nossas últimas postagens"
          />
          <InstagramFeed />
        </div>
      </Container>
    </section>
  );
}
