# ❄️ Tropas Polares - Site Oficial

Site institucional da **Tropas Polares**, Associação Curitibana de Tabletop Games & Miniaturismo.

## Stack

- **Framework:** Next.js 14 (App Router)
- **Linguagem:** TypeScript (strict mode)
- **Estilização:** Tailwind CSS + Framer Motion
- **Banco de Dados:** PostgreSQL (Supabase)
- **ORM:** Prisma
- **Autenticação:** NextAuth.js (Credentials Provider)
- **Validação:** Zod
- **Deploy:** Vercel (free tier)
- **PWA:** Service Worker + Web App Manifest

## Funcionalidades

### Público
- 🏠 Home page impactante com partículas animadas
- 📅 Eventos com RSVP + integração Google Forms
- 📰 Blog/Notícias da diretoria
- 🖼️ Galeria com filtros e lightbox
- 📸 Feed do Instagram integrado
- 📍 Quem Somos com mapa e informações
- 📬 Formulário de contato
- 📱 PWA instalável como app no celular

### Admin (`/admin`)
- 📊 Dashboard com métricas
- ✏️ CRUD de Eventos (criar, editar, excluir, ver inscritos)
- ✏️ CRUD de Notícias (com editor HTML e tags)
- 🖼️ Gerenciamento da Galeria
- 💬 Visualização de mensagens de contato

## Configuração Local

### Pré-requisitos
- Node.js 18+
- npm
- PostgreSQL (ou conta Supabase)

### 1. Clonar e instalar

```bash
git clone <repo-url>
cd Frontend
npm install
```

### 2. Configurar variáveis de ambiente

```bash
cp .env.example .env.local
```

Preencha o `.env.local` com suas credenciais:

```env
DATABASE_URL="postgresql://postgres:SENHA@db.PROJETO.supabase.co:5432/postgres"
NEXT_PUBLIC_SUPABASE_URL="https://PROJETO.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="sua-anon-key"
SUPABASE_SERVICE_ROLE_KEY="sua-service-role-key"
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="gere-com-openssl-rand-base64-32"
INSTAGRAM_ACCESS_TOKEN="opcional-token-instagram"
ADMIN_EMAIL="admin@tropaspolares.com.br"
ADMIN_PASSWORD="SuaSenhaSegura123!"
```

### 3. Configurar banco de dados

```bash
npx prisma generate
npx prisma db push
npm run db:seed
```

### 4. Rodar em desenvolvimento

```bash
npm run dev
```

Acesse: http://localhost:3000

### Login Admin
- **URL:** http://localhost:3000/admin/login
- **Email:** conforme ADMIN_EMAIL no .env
- **Senha:** conforme ADMIN_PASSWORD no .env

## Scripts Disponíveis

| Comando | Descrição |
|---------|-----------|
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Build de produção |
| `npm run start` | Servidor de produção |
| `npm run lint` | Verificar linting |
| `npm run format` | Formatar código |
| `npm run db:generate` | Gerar Prisma Client |
| `npm run db:push` | Push schema para o banco |
| `npm run db:migrate` | Criar migration |
| `npm run db:seed` | Popular banco com dados iniciais |
| `npm run db:studio` | Abrir Prisma Studio (GUI do banco) |

## Deploy na Vercel

### 1. Conectar repositório
1. Acesse [vercel.com](https://vercel.com)
2. Importe o repositório Git
3. Selecione a pasta `Frontend` como root directory

### 2. Configurar variáveis de ambiente
Na dashboard da Vercel, adicione todas as variáveis do `.env.example` em **Settings → Environment Variables**.

### 3. Deploy
O deploy é automático a cada push na branch `main`.

### 4. Configurar domínio (opcional)
Em **Settings → Domains**, adicione seu domínio personalizado.

## Estrutura do Projeto

```
Frontend/
├── prisma/
│   ├── schema.prisma     # Schema do banco de dados
│   └── seed.ts           # Dados iniciais
├── public/
│   ├── icons/            # Ícones PWA (192x192, 512x512)
│   ├── manifest.json     # PWA manifest
│   ├── sw.js             # Service Worker
│   ├── offline.html      # Página offline
│   └── robots.txt        # Regras para crawlers
├── src/
│   ├── app/
│   │   ├── (public)/     # Páginas públicas (com Header/Footer)
│   │   ├── admin/        # Painel administrativo
│   │   └── api/          # API Routes
│   ├── components/
│   │   ├── ui/           # Design System (Button, Card, etc.)
│   │   ├── layout/       # Header, Footer
│   │   ├── admin/        # Componentes do admin
│   │   ├── features/     # Componentes específicos
│   │   └── providers/    # Context providers
│   ├── lib/
│   │   ├── validators/   # Schemas Zod
│   │   ├── auth.ts       # Config NextAuth
│   │   ├── auth-helpers.ts
│   │   ├── constants.ts  # Constantes do site
│   │   ├── db.ts         # Prisma Client
│   │   └── utils.ts      # Utilidades
│   └── types/            # Type definitions
├── .env.example
├── next.config.js
├── tailwind.config.ts
└── tsconfig.json
```

## Configuração do Supabase

1. Crie um projeto em [supabase.com](https://supabase.com)
2. Copie a `DATABASE_URL` de **Settings → Database → Connection String (URI)**
3. Copie `SUPABASE_URL` e `ANON_KEY` de **Settings → API**
4. Execute `npx prisma db push` para criar as tabelas
5. Execute `npm run db:seed` para popular dados iniciais

## Configuração do Instagram (Opcional)

1. Crie um app em [developers.facebook.com](https://developers.facebook.com)
2. Adicione o produto "Instagram Basic Display"
3. Gere um token de acesso de longa duração
4. Adicione em `INSTAGRAM_ACCESS_TOKEN` no .env

## Ícones PWA

Coloque os ícones do logo em `public/icons/`:
- `icon-192x192.png` (192x192px)
- `icon-512x512.png` (512x512px)

Use o logo da Tropas Polares com fundo navy (#0f172a).

## Adicionando Novas Funcionalidades

### Nova página pública
1. Crie em `src/app/(public)/nome-da-pagina/page.tsx`
2. Adicione o link em `src/lib/constants.ts` → `NAV_LINKS`

### Nova API Route
1. Crie em `src/app/api/nome/route.ts`
2. Use `requireAuth()` para rotas protegidas
3. Use `apiSuccess()` e `apiError()` para respostas padronizadas
4. Valide entrada com Zod schemas em `src/lib/validators/`

### Nova tabela no banco
1. Adicione o model em `prisma/schema.prisma`
2. Execute `npx prisma db push` (ou `npx prisma migrate dev`)
3. Execute `npx prisma generate`

## Licença

Projeto privado da Associação Tropas Polares.
