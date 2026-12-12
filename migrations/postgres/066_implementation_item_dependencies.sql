-- Dependências operacionais da implantação ISO.
-- Migration aditiva: não remove dados nem altera registros existentes.

alter table public.implementation_items
  add column if not exists depends_on_item_id uuid;

do $$ begin
  if not exists (
    select 1 from pg_constraint where conname = 'implementation_items_id_scope_unique'
  ) then
    alter table public.implementation_items
      add constraint implementation_items_id_scope_unique
      unique (id, implementation_id, organization_id);
  end if;
  if not exists (
    select 1 from pg_constraint where conname = 'implementation_items_dependency_fk'
  ) then
    alter table public.implementation_items
      add constraint implementation_items_dependency_fk
      foreign key (depends_on_item_id, implementation_id, organization_id)
      references public.implementation_items(id, implementation_id, organization_id)
      on delete restrict;
  end if;
  if not exists (
    select 1 from pg_constraint where conname = 'implementation_items_not_self_dependent'
  ) then
    alter table public.implementation_items
      add constraint implementation_items_not_self_dependent
      check (depends_on_item_id is null or depends_on_item_id <> id);
  end if;
end $$;

create index if not exists implementation_items_dependency_idx
  on public.implementation_items(organization_id, implementation_id, depends_on_item_id)
  where depends_on_item_id is not null;

