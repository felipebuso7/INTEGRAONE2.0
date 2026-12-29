-- Preserve existing snapshots. The additional settings affect future snapshots only.
create or replace function public.validate_iso_form_field() returns trigger
language plpgsql set search_path=pg_catalog,public,pg_temp as $$
declare cfg jsonb; option_text text;
begin
  if new.kind<>'form_field' then return new; end if;
  cfg:=new.instructions::jsonb;
  if not coalesce(jsonb_typeof(cfg)='object' and cfg->>'type' in ('text','select','multiple','date','number','checklist','attachment')
    and jsonb_typeof(cfg->'required')='boolean' and jsonb_typeof(cfg->'options')='array',false)
  then raise check_violation using message='Definição de campo inválida.'; end if;
  if (cfg ? 'enabled' and jsonb_typeof(cfg->'enabled')<>'boolean')
    or (cfg ? 'visible' and jsonb_typeof(cfg->'visible')<>'boolean')
    or (cfg ? 'position' and not coalesce(cfg->>'position' ~ '^[1-9][0-9]{0,4}$',false))
    or (cfg ? 'description' and (jsonb_typeof(cfg->'description')<>'string' or length(cfg->>'description')>500))
    or (cfg ? 'guidance' and (jsonb_typeof(cfg->'guidance')<>'string' or length(cfg->>'guidance')>500))
    or (cfg ? 'format' and not coalesce(
      (cfg->>'type'='text' and cfg->>'format' in ('short','long','url'))
      or (cfg->>'type'='select' and cfg->>'format'='boolean' and cfg->'options'='["Sim","Não"]'::jsonb)
      or (cfg->>'type'='attachment' and cfg->>'format'='document'),false))
  then raise check_violation using message='Configuração editorial de campo inválida.'; end if;
  if cfg->>'type' in ('select','multiple','checklist') and jsonb_array_length(cfg->'options') not between 1 and 50 then
    raise check_violation using message='Informe entre 1 e 50 opções.';
  end if;
  if exists(select 1 from jsonb_array_elements(cfg->'options') value where jsonb_typeof(value)<>'string' or length(trim(value#>>'{}')) not between 1 and 200)
    or (select count(distinct value) from jsonb_array_elements(cfg->'options') value)<>jsonb_array_length(cfg->'options')
  then raise check_violation using message='As opções devem ser únicas e ter entre 1 e 200 caracteres.'; end if;
  if cfg->>'type'='attachment' and exists(select 1 from public.gi_requirement_assets a where a.edition=new.edition
    and a.requirement=new.requirement and a.id<>new.id and a.kind='form_field' and a.instructions::jsonb->>'type'='attachment')
  then raise check_violation using message='Use um campo de anexos por requisito.'; end if;
  return new;
end $$;

create or replace function public.snapshot_iso_item_form() returns trigger
language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
declare imp public.implementations%rowtype; source_org uuid; fields jsonb;
begin
  if new.source_item_id is null then return new; end if;
  select * into strict imp from public.implementations where id=new.implementation_id and organization_id=new.organization_id;
  source_org:=imp.organization_id;
  if imp.activation_id is not null then
    select organization_id into strict source_org from public.contracted_service_activations
    where id=imp.activation_id and environment_id=imp.organization_id and operational_customer_id=imp.customer_id;
  end if;
  select coalesce(jsonb_agg(a.instructions::jsonb||jsonb_build_object('id',a.id,'label',a.title) order by coalesce((a.instructions::jsonb->>'position')::int,a.position),a.position,a.id),'[]')
  into fields
  from public.standard_items i
  join public.gi_adoptions adoption on adoption.organization_id=i.organization_id and adoption.standard_id=i.standard_id
  join public.gi_editions v on v.id=adoption.edition and v.state in ('published','withdrawn')
  join public.gi_requirement_assets a on a.edition=v.id and a.requirement=i.gi_node and a.kind='form_field'
  where coalesce((a.instructions::jsonb->>'enabled')::boolean,true)
    and coalesce((a.instructions::jsonb->>'visible')::boolean,true)
    and i.id=new.source_item_id and i.standard_id=imp.source_standard_id and i.organization_id=source_org;
  new.editorial_form:=fields;
  return new;
end $$;

create or replace function public.validate_iso_form_submission(p_fields jsonb,p_answers jsonb,p_attached boolean) returns void
language plpgsql set search_path=pg_catalog,public,pg_temp as $$
declare field jsonb; answer jsonb; field_type text; key text;
begin
  if jsonb_typeof(p_answers)<>'object' or octet_length(p_answers::text)>30000 then raise invalid_parameter_value; end if;
  for key in select jsonb_object_keys(p_answers) loop
    if not exists(select from jsonb_array_elements(p_fields) f where f->>'id'=key and f->>'type'<>'attachment')
      then raise invalid_parameter_value using message='Campo de formulário desconhecido.'; end if;
  end loop;
  for field in select value from jsonb_array_elements(p_fields) loop
    answer:=p_answers->(field->>'id');
    field_type:=field->>'type';
    if field_type='attachment' then
      if (field->>'required')::boolean and not p_attached then
        raise check_violation using message='Envie o anexo obrigatório.';
      end if;
      continue;
    end if;
    if answer is null or answer='null' or answer='""' or answer='[]' then
      if (field->>'required')::boolean then raise check_violation using message='Preencha: '||coalesce(field->>'label',field->>'id','Campo'); end if;
      continue;
    end if;
    if not coalesce(case field_type
      when 'text' then jsonb_typeof(answer)='string' and length(trim(answer#>>'{}')) between 1 and case field->>'format' when 'short' then 200 when 'url' then 2000 else 4000 end
        and (field->>'format' is distinct from 'url' or answer#>>'{}' ~ '^https?://[^[:space:]]+$')
      when 'number' then jsonb_typeof(answer)='number'
      when 'date' then jsonb_typeof(answer)='string' and answer#>>'{}' ~ '^\d{4}-\d{2}-\d{2}$'
        and to_char((answer#>>'{}')::date,'YYYY-MM-DD')=answer#>>'{}'
      when 'select' then jsonb_typeof(answer)='string' and (field->'options') @> jsonb_build_array(answer)
      when 'multiple' then jsonb_typeof(answer)='array' and (field->'options') @> answer
      when 'checklist' then jsonb_typeof(answer)='array' and (field->'options') @> answer
      else false end,false) then raise check_violation using message='Resposta inválida: '||coalesce(field->>'label',field->>'id','Campo'); end if;
  end loop;
end $$;
