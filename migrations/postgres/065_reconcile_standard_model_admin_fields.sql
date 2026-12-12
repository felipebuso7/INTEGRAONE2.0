-- Reconciliacao nao destrutiva dos campos administrativos do modelo de normas.
-- Necessaria quando a migration 053 foi registrada no historico, mas o schema
-- remoto ainda nao expoe os campos ao PostgREST.

alter table public.standards
  add column if not exists valid_from date;

alter table public.standard_items
  add column if not exists depends_on_item_id uuid;

do $$ begin
  alter table public.standard_items
    add constraint standard_items_dependency_fk
    foreign key (depends_on_item_id)
    references public.standard_items(id)
    on delete restrict;
exception
  when duplicate_object then null;
end $$;

create index if not exists standard_items_dependency_idx
  on public.standard_items (depends_on_item_id);

comment on column public.standards.valid_from is
  'Data de vigencia do modelo administrativo.';
comment on column public.standard_items.depends_on_item_id is
  'Dependencia opcional entre itens do mesmo modelo.';
