# 📸 Integração Instagram - Guia Completo

## 🎯 O que foi implementado

Este guia descreve como integrar completamente o Instagram do seu site.

### Funcionalidades

1. **Sincronização de Fotos** (Instagram → Galeria do Site)
   - Busca posts do Instagram e os adiciona automaticamente à galeria
   - Rastreia qual foto vem do Instagram
   - Pode ser feita manualmente pelo admin

2. **Publicação de Eventos/Posts** (Site → Instagram)
   - Criar eventos ou posts no site
   - Publicar automaticamente no Instagram (com aprovação)
   - Rastrear o que foi publicado

## 🔧 Configuração Necessária

### 1. Variáveis de Ambiente (`.env.local`)

```env
# Instagram já existente
INSTAGRAM_ACCESS_TOKEN=seu_token_aqui

# Novo: ID da conta Instagram Business
INSTAGRAM_BUSINESS_ACCOUNT_ID=seu_account_id_aqui
```

### 2. Obter as Credenciais

#### a) Token de Acesso Instagram
- Você já tem isso configurado no seu `.env.local`
- Continue usando o mesmo token

#### b) ID da Conta Business
Você precisa de um Meta Business Account. Se não tem, siga:

1. Acesse [developers.facebook.com](https://developers.facebook.com)
2. Crie um app (Type: "Business")
3. Adicione "Instagram Graph API" como produto
4. Vá em "Configurações → Básico" para encontrar seu App ID
5. Configure permissões:
   - `instagram_basic`
   - `instagram_content_publish`

Para obter o Business Account ID:
```bash
curl -X GET \
  'https://graph.instagram.com/me?fields=ig_user_id&access_token=YOUR_TOKEN'
```

## 🗄️ Banco de Dados

### Migração

Execute no terminal do projeto:

```bash
npm run db:generate
npm run db:push
```

Isso criará 3 novas tabelas:
- `instagram_syncs` - Rastreamento de fotos sincronizadas
- `social_media_posts` - Posts aguardando aprovação/publicados
- Atualização em `gallery_images` com campos do Instagram

## 📱 Usando no Admin Dashboard

### Sincronizar Fotos do Instagram

1. Vá para o Admin → Galeria
2. Clique em "Sincronizar Instagram"
3. Aguarde - ele buscará os últimos 50 posts
4. As fotos aparecerão na categoria "instagram" da galeria

### Publicar Evento no Instagram

#### Opção 1: Ao criar o evento
```javascript
// Após criar o evento, há uma opção:
// "Publicar no Instagram?" → Aguarda aprovação
```

#### Opção 2: Programaticamente (API)
```bash
POST /api/instagram/social-media-posts
Content-Type: application/json

{
  "type": "EVENT",
  "contentId": "event-id-aqui",
  "title": "Nome do Evento",
  "description": "Descrição com hashtags\n#tropospolares #evento",
  "imageUrl": "https://..."
}
```

### Aprovar/Rejeitar Publicações

1. Vá para Admin → Social Media Posts
2. Veja posts pendentes
3. Clique "Aprovar" → Publica no Instagram automaticamente
4. Clique "Rejeitar" → Remove o rascunho

## 🔄 Automação Sugerida

Para sincronizar automaticamente a cada hora, adicione a job:

### Opção 1: Usar Vercel Cron Jobs (se deployado no Vercel)

Crie `src/app/api/cron/sync-instagram/route.ts`:

```typescript
import { NextRequest } from 'next/server';
import { syncInstagramToGallery } from '@/lib/instagram-sync';

export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
  // Validar que vem do Vercel
  const authHeader = request.headers.get('authorization');
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return new Response('Unauthorized', { status: 401 });
  }

  const result = await syncInstagramToGallery();
  return Response.json(result);
}
```

Adicione em `vercel.json`:
```json
{
  "crons": [{
    "path": "/api/cron/sync-instagram",
    "schedule": "0 * * * *"
  }]
}
```

### Opção 2: Usar GitHub Actions

Crie `.github/workflows/sync-instagram.yml`:

```yaml
name: Sync Instagram Daily

on:
  schedule:
    - cron: '0 */6 * * *'  # A cada 6 horas
  workflow_dispatch:

jobs:
  sync:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Sync Instagram
        run: |
          curl -X POST https://seu-site.com/api/instagram/sync \
            -H "Authorization: Bearer ${{ secrets.ADMIN_TOKEN }}"
```

## 🚨 Troubleshooting

### "Instagram credentials not configured"
- Verifique se `INSTAGRAM_BUSINESS_ACCOUNT_ID` está no `.env.local`

### "Invalid permissions"
- Seu app precisa ser aprovado pelo Meta
- Verifique as permissões em developers.facebook.com

### "Media does not have required fields"
- Use apenas imagens (não vídeos) para publicação automática
- Certifique-se que `imageUrl` é uma URL pública

### Erro ao sincronizar
- Verifique se o token não expirou
- Token Instagram expira a cada 60 dias
- Renove em: https://instagram.com/accounts/access_tokens/

## 📚 Arquivos Criados

- `src/lib/instagram-sync.ts` - Lógica de sincronização
- `src/app/api/instagram/sync/route.ts` - Endpoint de sincronização manual
- `src/app/api/instagram/social-media-posts/route.ts` - CRUD de posts
- `src/app/api/instagram/social-media-posts/[id]/route.ts` - Detalhes e aprovação
- `src/components/admin/instagram-sync-button.tsx` - Botão de sincronização
- `src/components/admin/social-media-posts-manager.tsx` - Gerenciador de posts

## 🎓 Próximos Passos

1. Configure as variáveis de ambiente
2. Rode `npm run db:push` para criar as tabelas
3. Teste a sincronização do Instagram
4. Teste publicar um evento
5. Configure automação (opcional)

## 💡 Dicas

- As fotos sincronizadas podem ser editadas na galeria (reordenadas, categorias, etc.)
- Posts publicados no Instagram ficarão com status "PUBLISHED"
- Você pode ver histórico completo em `SocialMediaPost` (banco de dados)
- Instagram Insights está disponível no Meta Business Suite

---

**Dúvidas?** Verifique os logs do servidor (`npm run dev`) para debug detalhado.
