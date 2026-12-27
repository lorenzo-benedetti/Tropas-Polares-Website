-- 1) Pergunta extra pode valer para VÁRIAS modalidades (lista vazia = todas).
-- 2) Taxa própria por modalidade (ex.: R$ 60,00 só no Parade Aberto).
-- Rodar UMA vez no SQL Editor do Supabase, ANTES do deploy. Não apaga dados.

-- Lista de modalidades da pergunta
ALTER TABLE "event_form_fields"
  ADD COLUMN IF NOT EXISTS "track_ids" TEXT[] NOT NULL DEFAULT '{}';

-- Copia o valor antigo (uma modalidade) para a lista
UPDATE "event_form_fields"
SET "track_ids" = ARRAY["track_id"]
WHERE "track_id" IS NOT NULL AND cardinality("track_ids") = 0;

-- Esvazia a coluna antiga (deixa de ser usada). Assim, apagar uma modalidade
-- não apaga mais perguntas que valem para outras modalidades também.
UPDATE "event_form_fields" SET "track_id" = NULL WHERE "track_id" IS NOT NULL;

-- Taxa por modalidade
ALTER TABLE "event_tracks"
  ADD COLUMN IF NOT EXISTS "fee_amount" DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS "fee_note" TEXT;
