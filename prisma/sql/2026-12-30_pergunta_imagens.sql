-- =====================================================================
-- Tropas Polares: novo tipo de pergunta "Imagens" no formulário de inscrição
-- (ex.: fotos das miniaturas do Parade).
-- Rodar no SQL Editor do Supabase ANTES do deploy. Só adiciona; pode rodar de novo.
--
-- ATENÇÃO: rode os dois passos em execuções SEPARADAS.
-- O Supabase roda o editor inteiro numa transação, e o Postgres não deixa usar
-- um valor novo de enum na mesma transação em que ele foi criado (erro 55P04).
-- =====================================================================

-- Passo 1 (rode sozinho)
ALTER TYPE "FormFieldType" ADD VALUE IF NOT EXISTS 'IMAGES';

-- Passo 2 (rode depois, em outra execução): deve aparecer IMAGES na lista
-- SELECT unnest(enum_range(NULL::"FormFieldType")) AS tipo;
