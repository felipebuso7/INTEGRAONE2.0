-- Correção versionada da migration 029.
-- Não remove tabelas, colunas ou registros.
-- As novas constraints são criadas e validadas antes da remoção das
-- constraints CHECK antigas que restringiam os modelos operacionais.
-- Requer migrations 019 e 028/029 parcialmente aplicadas.

do $$
begin
  if to_regclass('public.service_execution_models') is not null
    and not exists (select 1 from pg_constraint where conname = 'service_execution_models_code_check_v2') then
    alter table public.service_execution_models add constraint service_execution_models_code_check_v2
      check (code in ('IMPLANTACAO_ISO','TREINAMENTO','ALOCACAO_PROFISSIONAL','OPERACAO_RECORRENTE','SERVICO_AVULSO','ASO','DOCUMENTACAO','PLATAFORMA_TERCEIROS','OUTRO_SERVICO_OPERACIONAL')) not valid;
  end if;
  if to_regclass('public.contract_items') is not null
    and not exists (select 1 from pg_constraint where conname = 'contract_items_execution_model_code_check_v2') then
    alter table public.contract_items add constraint contract_items_execution_model_code_check_v2
      check (execution_model_code in ('IMPLANTACAO_ISO','TREINAMENTO','ALOCACAO_PROFISSIONAL','OPERACAO_RECORRENTE','SERVICO_AVULSO','ASO','DOCUMENTACAO','PLATAFORMA_TERCEIROS','OUTRO_SERVICO_OPERACIONAL')) not valid;
  end if;
  if to_regclass('public.service_operations') is not null
    and not exists (select 1 from pg_constraint where conname = 'service_operations_execution_model_code_check_v2') then
    alter table public.service_operations add constraint service_operations_execution_model_code_check_v2
      check (execution_model_code in ('OPERACAO_RECORRENTE','SERVICO_AVULSO','ASO','DOCUMENTACAO','PLATAFORMA_TERCEIROS','OUTRO_SERVICO_OPERACIONAL')) not valid;
  end if;
end $$;

do $$
begin
  if exists (select 1 from pg_constraint where conname = 'service_execution_models_code_check_v2') then
    alter table public.service_execution_models validate constraint service_execution_models_code_check_v2;
  end if;
  if exists (select 1 from pg_constraint where conname = 'contract_items_execution_model_code_check_v2') then
    alter table public.contract_items validate constraint contract_items_execution_model_code_check_v2;
  end if;
  if exists (select 1 from pg_constraint where conname = 'service_operations_execution_model_code_check_v2') then
    alter table public.service_operations validate constraint service_operations_execution_model_code_check_v2;
  end if;
end $$;

do $$
declare
  constraint_row record;
begin
  for constraint_row in
    select conname, conrelid::regclass as relation_name
    from pg_constraint
    where contype = 'c'
      and conrelid in ('public.service_execution_models'::regclass,
                       'public.contract_items'::regclass,
                       'public.service_operations'::regclass)
      and pg_get_constraintdef(oid) like '%SERVICO_AVULSO%'
      and conname not in ('service_execution_models_code_check_v2',
                          'contract_items_execution_model_code_check_v2',
                          'service_operations_execution_model_code_check_v2')
  loop
    execute format('alter table %s drop constraint if exists %I', constraint_row.relation_name, constraint_row.conname);
  end loop;
end $$;
