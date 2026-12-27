-- =====================================================================
-- Tropas Polares: Campanhas & Ligas (etapa B)
-- Proposta do membro com aprovação, publicação pelo admin, pontuação
-- escolhida pelo mestre, rodadas, avisos e auditoria por campanha.
-- Rodar no SQL Editor do Supabase ANTES do deploy.
-- Só ADICIONA estruturas (pode rodar de novo sem problema).
-- =====================================================================

-- 1) Campanha: aprovação, publicação, inscrições e pontuação
ALTER TABLE "campaigns"
  ADD COLUMN IF NOT EXISTS "approval_status" "ApprovalStatus" NOT NULL DEFAULT 'APPROVED',
  ADD COLUMN IF NOT EXISTS "rejection_reason" TEXT,
  ADD COLUMN IF NOT EXISTS "publish_requested_at" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "registration_open" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS "max_players" INTEGER,
  ADD COLUMN IF NOT EXISTS "scoring_mode" TEXT NOT NULL DEFAULT 'POINTS',
  ADD COLUMN IF NOT EXISTS "points_win" INTEGER NOT NULL DEFAULT 3,
  ADD COLUMN IF NOT EXISTS "points_draw" INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS "points_loss" INTEGER NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS "campaigns_approval_status_idx" ON "campaigns"("approval_status");

-- 2) Rodadas
CREATE TABLE IF NOT EXISTS "campaign_rounds" (
  "id" TEXT NOT NULL,
  "campaign_id" TEXT NOT NULL,
  "number" INTEGER NOT NULL,
  "title" TEXT,
  "description" TEXT,
  "starts_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "ends_at" TIMESTAMP(3),
  "closed_at" TIMESTAMP(3),
  "reminder_sent_at" TIMESTAMP(3),
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "campaign_rounds_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "campaign_rounds_campaign_id_fkey" FOREIGN KEY ("campaign_id")
    REFERENCES "campaigns"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "campaign_rounds_campaign_id_number_key" ON "campaign_rounds"("campaign_id", "number");

-- 3) Avisos
CREATE TABLE IF NOT EXISTS "campaign_notices" (
  "id" TEXT NOT NULL,
  "campaign_id" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "body" TEXT NOT NULL,
  "author_name" TEXT NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "campaign_notices_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "campaign_notices_campaign_id_fkey" FOREIGN KEY ("campaign_id")
    REFERENCES "campaigns"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "campaign_notices_campaign_id_created_at_idx" ON "campaign_notices"("campaign_id", "created_at");

-- 4) Partida ligada à rodada
ALTER TABLE "campaign_matches" ADD COLUMN IF NOT EXISTS "round_id" TEXT;
DO $$ BEGIN
  ALTER TABLE "campaign_matches" ADD CONSTRAINT "campaign_matches_round_id_fkey"
    FOREIGN KEY ("round_id") REFERENCES "campaign_rounds"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 5) Auditoria por campanha
ALTER TABLE "audit_logs" ADD COLUMN IF NOT EXISTS "campaign_id" TEXT;
CREATE INDEX IF NOT EXISTS "audit_logs_campaign_id_created_at_idx" ON "audit_logs"("campaign_id", "created_at");

-- Conferência: deve retornar 13 linhas
SELECT table_name, column_name FROM information_schema.columns
WHERE (table_name = 'campaigns' AND column_name IN ('approval_status','rejection_reason','publish_requested_at','registration_open','max_players','scoring_mode','points_win','points_draw','points_loss'))
   OR (table_name = 'campaign_matches' AND column_name = 'round_id')
   OR (table_name = 'audit_logs' AND column_name = 'campaign_id')
   OR (table_name IN ('campaign_rounds','campaign_notices') AND column_name = 'id')
ORDER BY table_name, column_name;
