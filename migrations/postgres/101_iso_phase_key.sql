-- Prerequisite for 067 on legacy installations without the composite key in 062.
do $$ begin
 if not exists (select 1 from pg_constraint where conrelid='public.implementation_phases'::regclass and conname='implementation_phases_id_org_unique') then
   alter table public.implementation_phases add constraint implementation_phases_id_org_unique unique(id,organization_id);
 end if;
end $$;
