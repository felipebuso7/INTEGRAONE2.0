-- Garante que serviços cujo modelo é implantação ISO tenham uma norma ativa.
-- Migration aditiva e não destrutiva: não remove dados nem altera serviços válidos.

create or replace function public.validate_iso_service_standard_requirement()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_model_code text := new.execution_model_code;
begin
  if v_model_code = 'IMPLANTACAO_ISO' and new.standard_id is null then
    raise exception using errcode = '23514',
      message = 'Serviços de implantação ISO exigem uma norma ativa vinculada.';
  end if;

  if new.standard_id is not null and not exists (
    select 1
      from public.standards s
     where s.id = new.standard_id
       and s.organization_id = new.organization_id
       and s.scope = 'tenant'
       and s.status = 'active'
  ) then
    raise exception using errcode = '23514',
      message = 'A norma vinculada deve estar ativa e pertencer à organização do serviço.';
  end if;

  return new;
end;
$$;

drop trigger if exists services_iso_standard_requirement on public.services;
create trigger services_iso_standard_requirement
before insert or update of execution_model_code, standard_id, organization_id
on public.services
for each row
execute function public.validate_iso_service_standard_requirement();

comment on function public.validate_iso_service_standard_requirement() is
  'Impede serviço de implantação ISO sem norma ativa no mesmo tenant.';
