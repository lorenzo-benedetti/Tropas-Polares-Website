-- =====================================================================
-- Tropas Polares: novo tipo de pergunta "Imagens" no formulário de inscrição
-- (ex.: fotos das miniaturas do Parade).
-- Rodar no SQL Editor do Supabase ANTES do deploy. Só adiciona; pode rodar de novo.
-- =====================================================================

ALTER TYPE "FormFieldType" ADD VALUE IF NOT EXISTS 'IMAGES';

-- Conferência: deve aparecer IMAGES na lista
SELECT unnest(enum_range(NULL::"FormFieldType")) AS tipo;
