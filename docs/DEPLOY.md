# 🚀 Guia de Deploy - Tropas Polares

## Opção 1: Deploy na Vercel (Recomendado - Gratuito)

### Passo 1: Preparar repositório
```bash
git init
git add .
git commit -m "feat: site Tropas Polares v1.0"
git remote add origin https://github.com/SEU-USUARIO/tropas-polares-site.git
git push -u origin main
```

### Passo 2: Configurar Supabase
1. Acesse [supabase.com](https://supabase.com) e crie um projeto
2. Anote:
   - Database URL (Settings → Database → URI)
   - Project URL (Settings → API)
   - Anon Key (Settings → API)
   - Service Role Key (Settings → API)

### Passo 3: Criar tabelas
```bash
# Localmente, com o DATABASE_URL configurado
npx prisma db push
npm run db:seed
```

### Passo 4: Deploy na Vercel
1. Acesse [vercel.com](https://vercel.com) e conecte sua conta GitHub
2. Clique "Import Project"
3. Selecione o repositório
4. Configure:
   - **Framework Preset:** Next.js
   - **Root Directory:** `Frontend`
   - **Build Command:** `npx prisma generate && next build`
   - **Install Command:** `npm install`

### Passo 5: Variáveis de ambiente
Na Vercel, vá em **Settings → Environment Variables** e adicione:

| Variável | Valor |
|----------|-------|
| `DATABASE_URL` | URL do Supabase (com pooler: porta 6543) |
| `NEXT_PUBLIC_SUPABASE_URL` | URL do projeto Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Anon key do Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | Service role key |
| `NEXTAUTH_URL` | URL do site (ex: https://tropaspolares.vercel.app) |
| `NEXTAUTH_SECRET` | String aleatória (gerar com `openssl rand -base64 32`) |
| `INSTAGRAM_ACCESS_TOKEN` | Token do Instagram (opcional) |
| `ADMIN_EMAIL` | Email do admin |
| `ADMIN_PASSWORD` | Senha do admin |

### Passo 6: Deploy!
Clique "Deploy". A Vercel vai buildar e publicar automaticamente.

### Passo 7: Domínio customizado (opcional)
1. Na Vercel, vá em **Settings → Domains**
2. Adicione `tropaspolares.com.br`
3. Configure os DNS do seu registrador conforme instruções da Vercel

---

## Custos

| Serviço | Plano | Custo |
|---------|-------|-------|
| Vercel | Hobby | Gratuito (100GB/mês) |
| Supabase | Free | Gratuito (500MB DB, 1GB Storage) |
| Domínio .com.br | Registro.br | ~R$40/ano |

**Total: R$0/mês** (+ domínio opcional)

---

## Manutenção

### Atualizar o site
```bash
# Faça suas alterações
git add .
git commit -m "feat: nova funcionalidade"
git push
# Deploy automático na Vercel!
```

### Backup do banco
O Supabase faz backups automáticos diários no plano free.

### Monitoramento
- **Vercel Analytics:** métricas de performance (gratuito)
- **Supabase Dashboard:** monitorar uso do banco e storage
