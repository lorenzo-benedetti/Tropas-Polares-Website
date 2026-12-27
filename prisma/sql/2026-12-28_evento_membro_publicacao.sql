-- Evento criado por membro: ele envia para publicação e o admin aprova.
-- Rodar UMA vez no SQL Editor do Supabase, ANTES do deploy. Só adiciona coluna.
ALTER TABLE "events"
  ADD COLUMN IF NOT EXISTS "publish_requested_at" TIMESTAMP(3);
