-- Gestão operacional de alocações: vínculos, jornada e ciclo de aprovação.
-- Migration aditiva: preserva as colunas e registros da 021.

alter table public.professional_allocations
  add column if not exists customer_id uuid,
  add column if not exists service_id uuid,
  add column if not exists service_execution_instance_id uuid,
  add column if not exists workflow_status text not null default 'planned',
  add column if not exists workplace_name text,
  add column if not exists department_name text,
  add column if not exists period_type text not null default 'monthly',
  add column if not exists shift_break_minutes integer not null default 0,
  add column if not exists planned_hours numeric(10,2) not null default 0,
  add column if not exists kickoff jsonb not null default '{}'::jsonb,
  add column if not exists planning jsonb not null default '{}'::jsonb,
  add column if not exists journey jsonb not null default '{}'::jsonb;

do $$ begin
  alter table public.professional_allocations
    add constraint allocations_customer_org_fk foreign key (customer_id, organization_id)
      references public.customers(id, organization_id) on delete restrict;
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.professional_allocations
    add constraint allocations_service_org_fk foreign key (service_id, organization_id)
      references public.services(id, organization_id) on delete restrict;
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.professional_allocations
    add constraint allocations_execution_instance_org_fk foreign key (service_execution_instance_id, organization_id)
      references public.service_execution_instances(id, organization_id) on delete restrict;
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.professional_allocations
    add constraint allocations_workflow_status_check check (workflow_status in ('planned','awaiting_approval','active','suspended','closed','cancelled'));
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.professional_allocations
    add constraint allocations_period_type_check check (period_type in ('daily','weekly','monthly','custom'));
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.professional_allocations
    add constraint allocations_break_check check (shift_break_minutes >= 0 and shift_break_minutes <= 1440);
exception when duplicate_object then null; end $$;

update public.professional_allocations a
set customer_id = c.customer_id
from public.contracts c
where a.customer_id is null and c.id = a.contract_id and c.organization_id = a.organization_id;

update public.professional_allocations
set workflow_status = case status when 'paused' then 'suspended' else status end
where workflow_status = 'planned' and status <> 'planned';

create or replace function public.validate_professional_allocation_links()
returns trigger language plpgsql security definer set search_path = public, pg_temp
as $$
declare v_contract public.contracts%rowtype; v_item public.contract_items%rowtype; v_instance public.service_execution_instances%rowtype;
begin
  select * into v_contract from public.contracts where id = new.contract_id and organization_id = new.organization_id;
  if not found then raise exception using errcode='23503', message='Contrato da alocação não encontrado.'; end if;
  if new.customer_id is null then new.customer_id := v_contract.customer_id; end if;
  if new.customer_id <> v_contract.customer_id then raise exception using errcode='23514', message='Cliente incompatível com o contrato da alocação.'; end if;
  if new.service_id is not null then
    select * into v_item from public.contract_items where organization_id=new.organization_id and contract_id=new.contract_id and service_id=new.service_id and status='active' order by created_at desc limit 1;
    if not found then raise exception using errcode='23514', message='Serviço não está contratado neste contrato.'; end if;
  end if;
  if new.service_execution_instance_id is not null then
    select * into v_instance from public.service_execution_instances where id=new.service_execution_instance_id and organization_id=new.organization_id;
    if not found or v_instance.contract_id <> new.contract_id or v_instance.customer_id <> new.customer_id or (new.service_id is not null and v_instance.service_id <> new.service_id) then
      raise exception using errcode='23514', message='Jornada operacional incompatível com a alocação.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists professional_allocation_links_guard on public.professional_allocations;
create trigger professional_allocation_links_guard before insert or update on public.professional_allocations
for each row execute function public.validate_professional_allocation_links();

create index if not exists allocations_customer_service_idx on public.professional_allocations(organization_id, customer_id, service_id, start_date, end_date);
create index if not exists allocations_workflow_status_idx on public.professional_allocations(organization_id, workflow_status, end_date);

alter table public.professional_allocations enable row level security;

comment on column public.professional_allocations.workflow_status is 'Ciclo de negócio da alocação; status legado permanece para compatibilidade.';
comment on column public.professional_allocations.journey is 'Dados persistidos da jornada de kickoff, planejamento e alocação.';
