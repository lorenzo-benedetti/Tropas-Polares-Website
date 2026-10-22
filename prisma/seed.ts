import { PrismaClient } from '@prisma/client';
import { hash } from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Create admin user
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@tropaspolares.com.br';
  const adminPassword = process.env.ADMIN_PASSWORD || 'TropasPolares2024!';

  const passwordHash = await hash(adminPassword, 12);

  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      passwordHash,
      role: 'ADMIN',
    },
    create: {
      name: 'Administrador',
      email: adminEmail,
      passwordHash,
      role: 'ADMIN',
    },
  });

  console.log(`✅ Admin user created: ${admin.email}`);

  // Create sample events
  const event1 = await prisma.event.upsert({
    where: { slug: 'encontro-sabado-pintura' },
    update: {},
    create: {
      title: 'Encontro de Sábado - Pintura de Miniaturas',
      slug: 'encontro-sabado-pintura',
      description:
        'Venha pintar suas miniaturas com a galera! Trazemos tintas, pincéis e materiais. Evento aberto para membros e convidados.',
      date: new Date('2024-12-14T14:30:00'),
      time: '14:30',
      location: 'R. Mal. Deodoro, 2413 - Alto da XV, Curitiba/PR',
      maxParticipants: 30,
      published: true,
      featured: true,
    },
  });

  const event2 = await prisma.event.upsert({
    where: { slug: 'torneio-warhammer-40k' },
    update: {},
    create: {
      title: 'Torneio Warhammer 40K - Tropas Polares',
      slug: 'torneio-warhammer-40k',
      description:
        'Torneio competitivo de Warhammer 40.000 com premiação! Formato 2000 pontos, 3 rodadas. Inscrições limitadas.',
      date: new Date('2024-12-21T10:00:00'),
      time: '10:00',
      location: 'R. Mal. Deodoro, 2413 - Alto da XV, Curitiba/PR',
      maxParticipants: 16,
      published: true,
      featured: true,
    },
  });

  console.log(`✅ Events created: ${event1.title}, ${event2.title}`);

  // Create sample posts
  const post1 = await prisma.post.upsert({
    where: { slug: 'bem-vindos-ao-novo-site' },
    update: {},
    create: {
      title: 'Bem-vindos ao Novo Site!',
      slug: 'bem-vindos-ao-novo-site',
      content:
        '<h2>Nosso novo site está no ar!</h2><p>Estamos muito felizes em apresentar o novo site da Tropas Polares. Aqui você vai encontrar todas as informações sobre nossos eventos, notícias, galeria de fotos e muito mais.</p><p>Fique ligado nas atualizações e não perca nenhum evento!</p>',
      excerpt: 'Conheça o novo site da Tropas Polares com todas as informações sobre eventos, notícias e muito mais.',
      tags: ['novidades', 'site'],
      published: true,
      featured: true,
      authorId: admin.id,
    },
  });

  console.log(`✅ Posts created: ${post1.title}`);

  console.log('');
  console.log('🎉 Seed complete!');
  console.log('');
  console.log('📧 Admin Login:');
  console.log(`   Email: ${adminEmail}`);
  console.log(`   Senha: ${adminPassword}`);
  console.log('');
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error('❌ Seed failed:', e);
    await prisma.$disconnect();
    process.exit(1);
  });
