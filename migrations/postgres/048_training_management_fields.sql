-- Campos de gestão do treinamento. Aditiva e não destrutiva; requer 020 e 044.
alter table public.trainings add column if not exists responsible_user_id uuid;
alter table public.trainings add column if not exists customer_id uuid;
do $$ begin
  if not exists (select 1 from pg_constraint where conname='trainings_responsible_org_fk') then
    alter table public.trainings add constraint trainings_responsible_org_fk foreign key (organization_id, responsible_user_id) references public.organization_members(organization_id, user_id) on delete restrict;
  end if;
end $$;
do $$ begin
  if not exists (select 1 from pg_constraint where conname='trainings_customer_org_fk') then
    alter table public.trainings add constraint trainings_customer_org_fk foreign key (customer_id, organization_id) references public.customers(id, organization_id) on delete restrict;
  end if;
end $$;
update public.trainings t set customer_id=c.customer_id from public.contracts c where t.customer_id is null and c.id=t.contract_id and c.organization_id=t.organization_id;
update public.trainings set responsible_user_id=instructor_user_id where responsible_user_id is null;
create index if not exists trainings_customer_idx on public.trainings(organization_id, customer_id, status);
create index if not exists trainings_responsible_idx on public.trainings(organization_id, responsible_user_id, status);
