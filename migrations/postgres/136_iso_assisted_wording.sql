-- Explicit, non-destructive rollout of wording changes for untouched items.
create table public.iso_applied_editorial_changes (
  organization_id uuid not null,
  implementation_id uuid not null,
  item_id uuid not null,
  target_edition uuid not null references public.gi_editions(id),
  actor uuid not null references auth.users(id),
  applied_at timestamptz not null default now(),
  before_values jsonb not null,
  after_values jsonb not null,
  primary key(implementation_id,item_id,target_edition),
  foreign key(item_id,organization_id,implementation_id) references public.implementation_items(id,organization_id,implementation_id)
);
alter table public.iso_applied_editorial_changes enable row level security;
revoke all on public.iso_applied_editorial_changes from public,anon,authenticated;

create function public.apply_iso_editorial_wording(p_impl uuid,p_edition uuid,p_nodes uuid[]) returns integer
language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
declare org uuid:=public.active_org_id(); actor uuid:=auth.uid(); allowed jsonb; entry record; selected_count int:=0;
  prior jsonb; result jsonb;
begin
  if actor is null or org is null or not public.has_org_role(org,array['admin','manager']) then raise insufficient_privilege; end if;
  if coalesce(cardinality(p_nodes),0) not between 1 and 100 or array_position(p_nodes,null) is not null
    or (select count(distinct node) from unnest(p_nodes) node)<>cardinality(p_nodes) then raise invalid_parameter_value; end if;
  perform pg_advisory_xact_lock(hashtextextended(p_impl::text,121));
  allowed:=public.preview_iso_edition_update(p_impl,p_edition);
  for entry in
    select item.id,item.status,item.execution_status,item.applicability_decision,item.title,item.description,item.instructions,
      target.title as new_title,target.summary as new_description,target.interpretation as new_instructions
    from public.implementations impl
    join public.implementation_items item on item.implementation_id=impl.id and item.organization_id=impl.organization_id
    join public.standard_items src on src.id=item.source_item_id and src.standard_id=impl.source_standard_id
    join public.gi_adoptions adoption on adoption.standard_id=src.standard_id and adoption.organization_id=src.organization_id
    join public.gi_nodes original on original.id=src.gi_node and original.edition=adoption.edition
    join public.gi_nodes target on target.id=original.id and target.edition=p_edition
    where impl.id=p_impl and impl.organization_id=org and impl.status not in ('cancelled','completed') and impl.archived_at is null
      and target.id=any(p_nodes) and target.enabled and target.kind in ('requirement','subrequirement')
      and (to_jsonb(original)-array['edition','title','summary','interpretation'])=(to_jsonb(target)-array['edition','title','summary','interpretation'])
      and exists(select from jsonb_array_elements(allowed->'changes') d where d->>'id'=target.id::text and d->>'status'='changed')
      and not exists(
        (select id,kind,title,instructions,position from public.gi_requirement_assets where edition=original.edition and requirement=original.id
         except select id,kind,title,instructions,position from public.gi_requirement_assets where edition=target.edition and requirement=target.id)
        union all
        (select id,kind,title,instructions,position from public.gi_requirement_assets where edition=target.edition and requirement=target.id
         except select id,kind,title,instructions,position from public.gi_requirement_assets where edition=original.edition and requirement=original.id)
      )
    order by item.id for update of item
  loop
    selected_count:=selected_count+1;
    if exists(select from public.iso_applied_editorial_changes where implementation_id=p_impl and item_id=entry.id and target_edition=p_edition) then continue; end if;
    if entry.status='archived' or entry.execution_status<>'not_started' or entry.applicability_decision is not null
      or exists(select from public.implementation_item_responses where implementation_id=p_impl and item_id=entry.id)
      or exists(select from public.implementation_evidence where implementation_id=p_impl and item_id=entry.id)
      or exists(select from public.iso_evidence_references where implementation_id=p_impl and item_id=entry.id)
      or exists(select from public.implementation_tasks where implementation_id=p_impl and item_id=entry.id and status not in ('todo','cancelled','archived'))
      or exists(select from public.implementation_documents where implementation_id=p_impl and item_id=entry.id and status not in ('pending','cancelled','archived'))
    then raise check_violation using message='Um requisito selecionado já tem execução ou evidência registrada.'; end if;
    prior:=jsonb_build_object('title',entry.title,'description',entry.description,'instructions',entry.instructions);
    result:=jsonb_build_object('title',entry.new_title,'description',entry.new_description,'instructions',entry.new_instructions);
    update public.implementation_items set title=entry.new_title,description=entry.new_description,instructions=entry.new_instructions,
      updated_by=actor,updated_at=now() where id=entry.id and organization_id=org and implementation_id=p_impl;
    insert into public.iso_applied_editorial_changes(organization_id,implementation_id,item_id,target_edition,actor,before_values,after_values)
    values(org,p_impl,entry.id,p_edition,actor,prior,result);
    insert into public.implementation_history(implementation_id,organization_id,entity_type,entity_id,action,before_state,after_state,changed_by)
    values(p_impl,org,'item',entry.id,'editorial_wording_applied',prior,result||jsonb_build_object('edition',p_edition),actor);
  end loop;
  if selected_count<>cardinality(p_nodes) then
    raise check_violation using message='A seleção inclui mudanças de estrutura, configuração ou materiais. Essas diferenças exigem revisão própria.';
  end if;
  return selected_count;
end $$;
revoke all on function public.apply_iso_editorial_wording(uuid,uuid,uuid[]) from public,anon;
grant execute on function public.apply_iso_editorial_wording(uuid,uuid,uuid[]) to authenticated;
