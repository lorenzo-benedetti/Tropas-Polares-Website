-- =====================================================================
-- Tropas Polares: eventos com modalidades, campos livres, lista de espera,
-- taxa (controle manual), retirada com motivo e auditoria.
-- Rodar UMA vez no SQL Editor do Supabase, ANTES do deploy.
-- Só ADICIONA estruturas. Nenhuma tabela ou dado é apagado.
-- =====================================================================

-- 1) Novos valores de status das inscrições
ALTER TYPE "RegistrationStatus" ADD VALUE IF NOT EXISTS 'WAITLIST';
ALTER TYPE "RegistrationStatus" ADD VALUE IF NOT EXISTS 'CANCELLED';
ALTER TYPE "RegistrationStatus" ADD VALUE IF NOT EXISTS 'REMOVED';

-- 2) Tipos de campo livre do formulário
CREATE TYPE "FormFieldType" AS ENUM ('RADIO', 'CHECKBOXES', 'SELECT', 'SHORT_TEXT', 'LONG_TEXT', 'NUMBER', 'ACCEPT');

-- 3) Novos campos do evento
ALTER TABLE "events"
  ADD COLUMN "responsible_name" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "registration_enabled" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN "registration_opens_at" TIMESTAMP(3),
  ADD COLUMN "registration_closes_at" TIMESTAMP(3),
  ADD COLUMN "waitlist_enabled" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN "show_participants" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "fee_note" TEXT,
  ADD COLUMN "highlight_on_home" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "regulation_text" TEXT,
  ADD COLUMN "regulation_pdf_url" TEXT,
  ADD COLUMN "requested_by_member_id" TEXT,
  ADD COLUMN "cancelled_at" TIMESTAMP(3);

-- 4) Modalidades de inscrição
CREATE TABLE "event_tracks" (
  "id" TEXT NOT NULL,
  "event_id" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "description" TEXT,
  "members_only" BOOLEAN NOT NULL DEFAULT false,
  "capacity" INTEGER,
  "requires_approval" BOOLEAN NOT NULL DEFAULT false,
  "generate_code" BOOLEAN NOT NULL DEFAULT false,
  "sort_order" INTEGER NOT NULL DEFAULT 0,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "event_tracks_pkey" PRIMARY KEY ("id")
);

-- Cada evento existente ganha a modalidade padrão "Inscrição"
-- (herda "só membros" do evento).
INSERT INTO "event_tracks" ("id", "event_id", "title", "members_only", "requires_approval")
SELECT gen_random_uuid()::text, e."id", 'Inscrição', e."members_only", false
FROM "events" e;

-- 5) Campos livres do formulário
CREATE TABLE "event_form_fields" (
  "id" TEXT NOT NULL,
  "event_id" TEXT NOT NULL,
  "track_id" TEXT,
  "label" TEXT NOT NULL,
  "type" "FormFieldType" NOT NULL,
  "options" TEXT[],
  "required" BOOLEAN NOT NULL DEFAULT false,
  "help_text" TEXT,
  "sort_order" INTEGER NOT NULL DEFAULT 0,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "event_form_fields_pkey" PRIMARY KEY ("id")
);

-- 6) Inscrições: novos campos
ALTER TABLE "event_registrations"
  ADD COLUMN "track_id" TEXT,
  ADD COLUMN "answers" JSONB,
  ADD COLUMN "validation_code" TEXT,
  ADD COLUMN "fee_paid" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "fee_paid_at" TIMESTAMP(3),
  ADD COLUMN "removed_reason" TEXT,
  ADD COLUMN "removed_at" TIMESTAMP(3),
  ADD COLUMN "removed_by" TEXT,
  ADD COLUMN "cancelled_at" TIMESTAMP(3),
  ADD COLUMN "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- Inscrições existentes vão para a modalidade padrão do seu evento
UPDATE "event_registrations" r
SET "track_id" = t."id"
FROM "event_tracks" t
WHERE t."event_id" = r."event_id" AND r."track_id" IS NULL;

ALTER TABLE "event_registrations" ALTER COLUMN "track_id" SET NOT NULL;

-- Unicidade: uma inscrição por e-mail em cada modalidade
DROP INDEX IF EXISTS "event_registrations_event_id_email_key";
CREATE UNIQUE INDEX "event_registrations_track_id_email_key" ON "event_registrations"("track_id", "email");
CREATE UNIQUE INDEX "event_registrations_validation_code_key" ON "event_registrations"("validation_code");
CREATE INDEX "event_registrations_event_id_status_idx" ON "event_registrations"("event_id", "status");

-- 7) Auditoria
CREATE TABLE "audit_logs" (
  "id" TEXT NOT NULL,
  "actor_type" TEXT NOT NULL,
  "actor_id" TEXT,
  "actor_name" TEXT NOT NULL,
  "actor_email" TEXT,
  "action" TEXT NOT NULL,
  "entity" TEXT NOT NULL,
  "entity_id" TEXT,
  "event_id" TEXT,
  "summary" TEXT NOT NULL,
  "changes" JSONB,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- 8) Índices
CREATE INDEX "event_tracks_event_id_idx" ON "event_tracks"("event_id");
CREATE INDEX "event_form_fields_event_id_idx" ON "event_form_fields"("event_id");
CREATE INDEX "audit_logs_event_id_created_at_idx" ON "audit_logs"("event_id", "created_at");
CREATE INDEX "audit_logs_created_at_idx" ON "audit_logs"("created_at");
CREATE INDEX "audit_logs_actor_email_idx" ON "audit_logs"("actor_email");
CREATE INDEX "events_highlight_on_home_idx" ON "events"("highlight_on_home");

-- 9) Chaves estrangeiras
ALTER TABLE "events" ADD CONSTRAINT "events_requested_by_member_id_fkey"
  FOREIGN KEY ("requested_by_member_id") REFERENCES "members"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "event_tracks" ADD CONSTRAINT "event_tracks_event_id_fkey"
  FOREIGN KEY ("event_id") REFERENCES "events"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "event_form_fields" ADD CONSTRAINT "event_form_fields_event_id_fkey"
  FOREIGN KEY ("event_id") REFERENCES "events"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "event_form_fields" ADD CONSTRAINT "event_form_fields_track_id_fkey"
  FOREIGN KEY ("track_id") REFERENCES "event_tracks"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "event_registrations" ADD CONSTRAINT "event_registrations_track_id_fkey"
  FOREIGN KEY ("track_id") REFERENCES "event_tracks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- 10) Segurança: bloqueia a API pública do Supabase nas tabelas novas
-- (o site acessa pelo servidor, que não é afetado)
ALTER TABLE "event_tracks" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "event_form_fields" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "audit_logs" ENABLE ROW LEVEL SECURITY;
