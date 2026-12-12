-- Campos administrativos do modelo de norma e validação de duplicidade por fase.
-- Migration aditiva e não destrutiva.

alter table public.standards add column if not exists valid_from date;
alter table public.standard_items add column if not exists depends_on_item_id uuid;

do $$ begin
  alter table public.standard_items add constraint standard_items_dependency_fk
    foreign key (depends_on_item_id) references public.standard_items(id) on delete restrict;
exception when duplicate_object then null; end $$;

create or replace function public.prevent_duplicate_standard_item_title()
returns trigger language plpgsql security definer set search_path = public, pg_temp
as $$
begin
  if new.status <> 'archived' and exists (
    select 1
      from public.standard_items other
      join public.standard_requirements r on r.id = other.requirement_id
      join public.standard_clauses c on c.id = r.clause_id
      where other.id <> new.id
        and other.standard_id = new.standard_id
        and other.standard_scope = new.standard_scope
        and other.organization_id is not distinct from new.organization_id
        and lower(trim(other.title)) = lower(trim(new.title))
        and other.status <> 'archived'
        and c.phase_id in (
          select c2.phase_id from public.standard_requirements r2
          join public.standard_clauses c2 on c2.id = r2.clause_id
          where r2.id = new.requirement_id
        )
  ) then
    raise exception using errcode='23505', message='Já existe um item com este título nesta fase.';
  end if;
  return new;
end;
$$;

create trigger standard_items_title_phase_guard
before insert or update of title, requirement_id, status on public.standard_items
for each row execute function public.prevent_duplicate_standard_item_title();

comment on column public.standards.valid_from is 'Data de vigência do modelo administrativo.';
comment on column public.standard_items.depends_on_item_id is 'Dependência opcional entre itens do mesmo modelo.';
