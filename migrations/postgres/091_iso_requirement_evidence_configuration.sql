-- Configuração operacional dos requisitos ISO.
-- Aditiva e não destrutiva; implantações existentes continuam usando seus snapshots.

alter table public.standard_items
  add column if not exists evidence_example text,
  add column if not exists review_periodicity text not null default 'none',
  add column if not exists validation_required boolean not null default false,
  add column if not exists default_responsible_role_id uuid,
  add column if not exists validator_role_id uuid;

-- O snapshot da execução recebe uma cópia própria destes campos. Assim,
-- alterações futuras no modelo não alteram implantações já iniciadas.
alter table public.implementation_items
  add column if not exists interpretation_internal text,
  add column if not exists acceptance_criteria text,
  add column if not exists evidence_example text,
  add column if not exists review_periodicity text not null default 'none',
  add column if not exists validation_required boolean not null default false,
  add column if not exists default_responsible_role_id uuid,
  add column if not exists validator_role_id uuid,
  add column if not exists response_kind text not null default 'text',
  add column if not exists default_weight numeric(10,2) not null default 1,
  add column if not exists allows_external_link boolean not null default false,
  add column if not exists checklist_schema jsonb not null default '[]'::jsonb,
  add column if not exists approval_required boolean not null default false;

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'standard_items_review_periodicity_check') then
    alter table public.standard_items add constraint standard_items_review_periodicity_check
      check (review_periodicity in ('none','monthly','quarterly','semiannual','annual','custom'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'standard_items_default_role_fk') then
    alter table public.standard_items add constraint standard_items_default_role_fk
      foreign key (default_responsible_role_id, organization_id)
      references public.standard_roles(id, organization_id) on delete restrict;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'standard_items_validator_role_fk') then
    alter table public.standard_items add constraint standard_items_validator_role_fk
      foreign key (validator_role_id, organization_id)
      references public.standard_roles(id, organization_id) on delete restrict;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'implementation_items_review_periodicity_check') then
    alter table public.implementation_items add constraint implementation_items_review_periodicity_check
      check (review_periodicity in ('none','monthly','quarterly','semiannual','annual','custom'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'implementation_items_default_role_fk') then
    alter table public.implementation_items add constraint implementation_items_default_role_fk
      foreign key (default_responsible_role_id, organization_id)
      references public.standard_roles(id, organization_id) on delete restrict;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'implementation_items_validator_role_fk') then
    alter table public.implementation_items add constraint implementation_items_validator_role_fk
      foreign key (validator_role_id, organization_id)
      references public.standard_roles(id, organization_id) on delete restrict;
  end if;
end $$;

create or replace function public.enrich_implementation_item_requirement_config()
returns trigger language plpgsql security definer set search_path = public, pg_temp
as $$
begin
  if new.source_item_id is not null then
    update public.implementation_items target
       set interpretation_internal = source.interpretation_internal,
           acceptance_criteria = source.acceptance_criteria,
           evidence_example = source.evidence_example,
           review_periodicity = source.review_periodicity,
           validation_required = source.validation_required,
           default_responsible_role_id = source.default_responsible_role_id,
           validator_role_id = source.validator_role_id,
           response_kind = coalesce(source.response_kind, case source.response_type when 'text_short' then 'text' when 'text_long' then 'text' when 'select' then 'selection' when 'approval' then 'confirmation' else source.response_type end),
           default_weight = source.default_weight,
           allows_external_link = source.allows_external_link,
           checklist_schema = source.checklist_schema,
           approval_required = source.approval_required
     where target.id = new.id and target.organization_id = new.organization_id;
  end if;
  return new;
end;
$$;

do $$ begin
  if not exists (select 1 from pg_trigger where tgname = 'implementation_items_requirement_config_after_insert' and tgrelid = 'public.implementation_items'::regclass) then
    create trigger implementation_items_requirement_config_after_insert
    after insert on public.implementation_items
    for each row execute function public.enrich_implementation_item_requirement_config();
  end if;
end $$;

create index if not exists standard_items_role_review_idx
  on public.standard_items(organization_id, default_responsible_role_id, validator_role_id, review_periodicity)
  where status <> 'archived';

comment on column public.standard_items.evidence_example is
  'Exemplo orientativo da evidência esperada, sem reproduzir conteúdo protegido da norma.';
comment on column public.standard_items.review_periodicity is
  'Periodicidade da revisão da evidência ou requisito na execução.';
comment on column public.standard_items.validation_required is
  'Indica que a resposta precisa de validação antes da conclusão.';
