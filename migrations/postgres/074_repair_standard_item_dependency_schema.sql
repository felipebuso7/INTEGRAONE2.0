-- Reparo não destrutivo da dependência entre itens do modelo de norma.
-- Reaplicável quando a migration 065 foi registrada/localizada, mas o schema
-- remoto ainda não expôs a coluna ao PostgREST.

alter table public.standard_items
  add column if not exists depends_on_item_id uuid;

do $$
begin
  if not exists (
    select 1
      from pg_constraint
     where conname = 'standard_items_dependency_fk'
       and conrelid = 'public.standard_items'::regclass
  ) then
    alter table public.standard_items
      add constraint standard_items_dependency_fk
      foreign key (depends_on_item_id)
      references public.standard_items(id)
      on delete restrict;
  end if;
end $$;

create index if not exists standard_items_dependency_idx
  on public.standard_items (depends_on_item_id);

comment on column public.standard_items.depends_on_item_id is
  'Dependência opcional entre itens do mesmo modelo.';

-- Solicita ao PostgREST a atualização do schema cache após o DDL.
notify pgrst, 'reload schema';
