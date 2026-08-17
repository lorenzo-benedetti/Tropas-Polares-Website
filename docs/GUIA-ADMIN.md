# 📋 Guia do Painel Administrativo - Tropas Polares

## Acessando o Painel

1. Acesse: `seusite.com/admin/login`
2. Use o email e senha fornecidos pela diretoria
3. Após login, você será redirecionado ao Dashboard

---

## Dashboard

O dashboard mostra uma visão geral:
- **Eventos Publicados** — quantos eventos estão ativos
- **Notícias** — posts publicados no blog
- **Fotos na Galeria** — imagens disponíveis
- **Inscrições** — total de RSVPs em eventos
- **Mensagens** — contatos recebidos (com indicador de não lidas)

---

## Gerenciando Eventos

### Criar evento
1. Vá em **Eventos** no menu lateral
2. Clique em **Criar Evento**
3. Preencha:
   - **Título** — Nome do evento
   - **Descrição** — Detalhes (o que vai acontecer, o que levar)
   - **Data e Horário** — Quando será
   - **Local** — Endereço (já vem preenchido com nosso endereço)
   - **Máximo de participantes** — deixe vazio para ilimitado
   - **Link Google Forms** — se quiser usar formulário externo
   - **Publicar** — marque para aparecer no site
   - **Destacar** — marque para aparecer na home
4. Clique **Criar Evento**

### Editar evento
1. Na lista de eventos, clique no ícone de lápis ✏️
2. Altere o que precisar
3. Clique **Salvar Alterações**

### Ver inscritos
1. Na lista de eventos, clique no ícone de pessoas 👥
2. Veja nome, email e telefone de cada inscrito

### Excluir evento
1. Clique no ícone de lixeira 🗑️
2. Confirme a exclusão

---

## Gerenciando Notícias

### Criar notícia
1. Vá em **Notícias** no menu lateral
2. Clique em **Nova Notícia**
3. Preencha:
   - **Título** — Título da publicação
   - **Conteúdo** — Texto da notícia (aceita HTML para formatação)
   - **Resumo** — Breve descrição (opcional, gerado automaticamente se vazio)
   - **Tags** — Categorias (digite e pressione Enter para adicionar)
   - **Publicar** — marque para aparecer no site
   - **Destacar** — marque para aparecer na home
4. Clique **Publicar Notícia**

### Dicas de formatação HTML
```html
<h2>Subtítulo</h2>
<p>Parágrafo de texto.</p>
<strong>Texto em negrito</strong>
<em>Texto em itálico</em>
<a href="https://link.com">Link</a>
<ul><li>Item de lista</li></ul>
```

---

## Gerenciando a Galeria

### Adicionar imagem
1. Vá em **Galeria** no menu lateral
2. Clique em **Adicionar Imagem**
3. Preencha:
   - **URL da imagem** — Link direto para a imagem (usar Supabase Storage)
   - **Título** — Descrição da foto (opcional)
   - **Categoria** — Eventos, Miniaturas, Encontros ou Pinturas
4. Clique **Adicionar**

### Upload de imagens
Para obter a URL, faça upload da imagem no Supabase Storage:
1. Acesse o dashboard do Supabase
2. Vá em **Storage** → seu bucket
3. Faça upload da imagem
4. Copie a URL pública
5. Cole no campo "URL da imagem"

### Excluir imagem
- Passe o mouse sobre a imagem e clique no ícone de lixeira

---

## Mensagens de Contato

### Visualizar mensagens
1. Vá em **Mensagens** no menu lateral
2. Mensagens não lidas têm borda azul e badge "Nova"
3. Cada mensagem mostra: nome, email, tipo de assunto e conteúdo

### Tipos de assunto
- 🟢 **Quero ser membro** — Pessoas interessadas em participar
- 🔵 **Dúvida** — Perguntas gerais
- 🟡 **Parceria** — Propostas comerciais/parcerias
- ⚪ **Outro** — Outros assuntos

### Ações
- ✅ **Marcar como lida** — Remove o destaque de "nova"
- 🗑️ **Excluir** — Remove a mensagem permanentemente

---

## Dicas

- O site atualiza automaticamente quando você publica/edita conteúdo
- Use imagens de boa qualidade mas otimizadas (WebP ou JPEG < 500KB)
- Mantenha os eventos atualizados — eventos passados ficam em "Eventos Passados"
- Verifique as mensagens regularmente, especialmente as de "Quero ser membro"
- O site é um PWA — pode ser instalado como app no celular!
