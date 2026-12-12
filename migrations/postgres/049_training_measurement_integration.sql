-- Integração transacional entre treinamento concluído, medição e BM.
-- Requer 025 (medições), 040 (BM) e 044 (jornada de treinamento).

alter table public.measurement_competencies add column if not exists training_id uuid;
do $$ begin
  if not exists (select 1 from pg_constraint where conname='measurement_competencies_training_org_fk') then
    alter table public.measurement_competencies add constraint measurement_competencies_training_org_fk foreign key (training_id, organization_id) references public.trainings(id, organization_id) on delete restrict;
  end if;
end $$;
create unique index if not exists measurement_competencies_training_month_unique on public.measurement_competencies(organization_id, training_id, competence_month) where training_id is not null;

create or replace function public.prepare_training_measurement(p_training_id uuid, p_project_id uuid, p_competence_month date)
returns jsonb language plpgsql security definer set search_path=public,pg_temp
as $$
declare v_org uuid := public.active_org_id(); v_training public.trainings%rowtype; v_item public.contract_items%rowtype; v_competency public.measurement_competencies%rowtype; v_quantity numeric; v_unit numeric;
begin
  if auth.uid() is null or v_org is null or not public.has_org_role(v_org,array['admin','manager','finance','operational']) then raise exception using errcode='42501', message='Permissão insuficiente para preparar a medição.'; end if;
  select * into v_training from public.trainings where id=p_training_id and organization_id=v_org;
  if not found then raise exception using errcode='P0002', message='Treinamento não encontrado.'; end if;
  if v_training.status <> 'completed' then raise exception using errcode='55000', message='O treinamento precisa estar encerrado antes da medição.'; end if;
  if p_project_id is null or v_training.project_id is distinct from p_project_id then raise exception using errcode='22023', message='O projeto do treinamento é obrigatório para a medição.'; end if;
  if p_competence_month is null or p_competence_month <> date_trunc('month',p_competence_month)::date then raise exception using errcode='22023', message='A competência deve ser o primeiro dia do mês.'; end if;
  if not exists (select 1 from public.training_evidences where training_id=v_training.id and organization_id=v_org and evidence_type='attendance_list' and status='approved') or not exists (select 1 from public.training_evidences where training_id=v_training.id and organization_id=v_org and evidence_type='instructor_report' and status='approved') then raise exception using errcode='55000', message='A lista de presença e o relatório do instrutor precisam estar aprovados.'; end if;
  if exists (select 1 from public.measurement_competencies where organization_id=v_org and training_id=v_training.id and competence_month=p_competence_month) then raise exception using errcode='23505', message='Já existe medição para este treinamento e competência.'; end if;
  select * into v_item from public.contract_items where organization_id=v_org and contract_id=v_training.contract_id and service_id=v_training.service_id and status='active' order by created_at desc limit 1;
  if not found then raise exception using errcode='P0002', message='Serviço contratado não encontrado.'; end if;
  select count(*) into v_quantity from public.training_participants p join public.training_classes c on c.id=p.class_id and c.organization_id=p.organization_id where c.training_id=v_training.id and p.organization_id=v_org and p.attendance_status='present';
  if v_quantity <= 0 then raise exception using errcode='22023', message='Registre ao menos um participante presente antes da medição.'; end if;
  v_unit := v_item.final_unit_price;
  insert into public.measurement_competencies(organization_id,customer_id,contract_id,project_id,service_id,training_id,competence_month,status,total_quantity,total_amount,created_by,updated_by)
  values(v_org,v_training.customer_id,v_training.contract_id,p_project_id,v_training.service_id,v_training.id,p_competence_month,'draft',0,0,auth.uid(),auth.uid()) returning * into v_competency;
  insert into public.measurement_entries(competency_id,organization_id,activity_date,description,quantity,unit_value,adjustment_amount,total_value,idempotency_key,performed_by,created_by,updated_by)
  values(v_competency.id,v_org,current_date,'Treinamento concluído — participantes presentes',v_quantity,v_unit,0,round(v_quantity*v_unit,2),format('training:%s:%s',v_training.id,p_competence_month),v_training.instructor_user_id,auth.uid(),auth.uid());
  insert into public.measurement_history(competency_id,organization_id,action,changed_by,snapshot) values(v_competency.id,v_org,'training_measurement_prepared',auth.uid(),jsonb_build_object('training_id',v_training.id,'quantity',v_quantity,'unit_value',v_unit));
  return (select jsonb_build_object('measurement',to_jsonb(c),'quantity',v_quantity,'unit_value',v_unit,'total_amount',round(v_quantity*v_unit,2)) from public.measurement_competencies c where c.id=v_competency.id);
end;
$$;
revoke all on function public.prepare_training_measurement(uuid,uuid,date) from public;
grant execute on function public.prepare_training_measurement(uuid,uuid,date) to authenticated;
