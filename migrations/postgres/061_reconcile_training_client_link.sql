-- Reconcilia o vínculo cliente -> treinamento usado pela Agenda.
-- A instalação remota legada não possuía customer_id, embora a API e o
-- guard de vínculos da Agenda já dependessem dele. Operação somente aditiva.

alter table public.trainings
  add column if not exists customer_id uuid;

create index if not exists trainings_org_customer_idx
  on public.trainings(organization_id, customer_id, status);

comment on column public.trainings.customer_id is
  'Cliente do treinamento; usado para validar escopo e vínculos da Agenda.';
