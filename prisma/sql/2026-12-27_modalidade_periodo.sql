-- Período de inscrição próprio por modalidade (ex.: Parade Aberto abre depois).
-- Rodar UMA vez no SQL Editor do Supabase, ANTES do deploy. Só adiciona colunas.
ALTER TABLE "event_tracks"
  ADD COLUMN IF NOT EXISTS "registration_opens_at" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "registration_closes_at" TIMESTAMP(3);
