-- Integral One V2 — validação final somente leitura
-- Executar manualmente no SQL Editor do projeto Supabase IntegraOne.
-- Este arquivo não aplica alterações, não cria dados e não contém DDL/DML.

-- 1. Confirmar RLS habilitado nas tabelas reais do projeto.
SELECT n.nspname AS schema_name, c.relname AS table_name, c.relrowsecurity AS rls_enabled
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public' AND c.relkind = 'r'
  AND c.relname IN (
    'organizations', 'organization_members', 'leads', 'lead_activities',
    'customers', 'customer_contacts', 'service_categories', 'services',
    'service_price_history', 'contracts', 'contract_items', 'projects',
    'project_tasks', 'standards', 'implementations'
  )
ORDER BY c.relname;

-- 2. Listar policies das tabelas reais.
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN (
    'organizations', 'organization_members', 'leads', 'lead_activities',
    'customers', 'customer_contacts', 'service_categories', 'services',
    'service_price_history', 'contracts', 'contract_items', 'projects',
    'project_tasks', 'standards', 'implementations'
  )
ORDER BY tablename, policyname;

-- 3. Identificar tabelas reais sem RLS habilitado.
SELECT n.nspname AS schema_name, c.relname AS table_name, c.relrowsecurity AS rls_enabled
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public' AND c.relkind = 'r'
  AND c.relname IN (
    'organizations', 'organization_members', 'leads', 'lead_activities',
    'customers', 'customer_contacts', 'service_categories', 'services',
    'service_price_history', 'contracts', 'contract_items', 'projects',
    'project_tasks', 'standards', 'implementations'
  )
  AND NOT c.relrowsecurity
ORDER BY c.relname;

-- 4. Identificar tabelas reais sem tenant_id ou organization_id.
WITH business_tables(table_name) AS (
  VALUES
    ('organizations'), ('organization_members'), ('leads'), ('lead_activities'),
    ('customers'), ('customer_contacts'), ('service_categories'), ('services'),
    ('service_price_history'), ('contracts'), ('contract_items'), ('projects'),
    ('project_tasks'), ('standards'), ('implementations')
)
SELECT bt.table_name
FROM business_tables bt
WHERE NOT EXISTS (
  SELECT 1
  FROM information_schema.columns c
  WHERE c.table_schema = 'public'
    AND c.table_name = bt.table_name
    AND c.column_name IN ('tenant_id', 'organization_id')
)
ORDER BY bt.table_name;
