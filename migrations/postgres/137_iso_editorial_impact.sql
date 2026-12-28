-- Match the review preview and the apply transaction against the same rules.
create function public.iso_editorial_change_state(p_impl uuid,p_org uuid,p_item uuid,p_edition uuid)
returns text language plpgsql stable set search_path=pg_catalog,public,pg_temp as $$
declare entry record;
begin
  select item.id,item.status,item.execution_status,item.applicability_decision into entry
    from public.implementations impl
    join public.implementation_items item on item.implementation_id=impl.id and item.organization_id=impl.organization_id
    join public.standard_items src on src.id=item.source_item_id and src.standard_id=impl.source_standard_id
    join public.gi_adoptions adoption on adoption.standard_id=src.standard_id and adoption.organization_id=src.organization_id
    join public.gi_nodes original on original.id=src.gi_node and original.edition=adoption.edition
    join public.gi_nodes target on target.id=original.id and target.edition=p_edition
    where impl.id=p_impl and impl.organization_id=p_org and impl.status not in ('cancelled','completed') and impl.archived_at is null
      and item.id=p_item and target.enabled and target.kind in ('requirement','subrequirement')
      and (to_jsonb(original)-array['edition','title','summary','interpretation'])=(to_jsonb(target)-array['edition','title','summary','interpretation'])
      and not exists(
        (select id,kind,title,instructions,position from public.gi_requirement_assets where edition=original.edition and requirement=original.id
         except select id,kind,title,instructions,position from public.gi_requirement_assets where edition=target.edition and requirement=target.id)
        union all
        (select id,kind,title,instructions,position from public.gi_requirement_assets where edition=target.edition and requirement=target.id
         except select id,kind,title,instructions,position from public.gi_requirement_assets where edition=original.edition and requirement=original.id)
      );
  if not found then return 'requires_review'; end if;
  if exists(select from public.iso_applied_editorial_changes where implementation_id=p_impl and item_id=p_item and target_edition=p_edition) then return 'applied'; end if;
    if entry.status='archived' or entry.execution_status<>'not_started' or entry.applicability_decision is not null
      or exists(select from public.implementation_item_responses where implementation_id=p_impl and item_id=entry.id)
      or exists(select from public.implementation_evidence where implementation_id=p_impl and item_id=entry.id)
      or exists(select from public.iso_evidence_references where implementation_id=p_impl and item_id=entry.id)
      or exists(select from public.implementation_tasks where implementation_id=p_impl and item_id=entry.id and status not in ('todo','cancelled','archived'))
      or exists(select from public.implementation_documents where implementation_id=p_impl and item_id=entry.id and status not in ('pending','cancelled','archived'))
    then return 'execution_exists'; end if;
  return 'eligible';
end $$;
revoke all on function public.iso_editorial_change_state(uuid,uuid,uuid,uuid) from public,anon,authenticated;

create or replace function public.preview_iso_edition_update(p_implementation uuid,p_edition uuid) returns jsonb
language plpgsql stable security definer set search_path=pg_catalog,public,pg_temp as $$
declare org uuid:=public.active_org_id(); impl public.implementations%rowtype;
  origin public.gi_editions%rowtype; target public.gi_editions%rowtype; result jsonb;
begin
  if auth.uid() is null or org is null or not public.has_org_role(org,array['admin','manager']) then raise insufficient_privilege; end if;
  select * into strict impl from public.implementations where id=p_implementation and organization_id=org and archived_at is null;
  select e.* into origin from public.gi_adoptions a join public.gi_editions e on e.id=a.edition
  where a.standard_id=impl.source_standard_id and (a.organization_id=org or exists(
    select 1 from public.contracted_service_activations cs where cs.id=impl.activation_id and cs.organization_id=a.organization_id
      and cs.source_version_id is not null));
  if not found then raise check_violation using message='A origem editorial da implantação não está vinculada ao catálogo global.'; end if;
  if p_edition is null then
    return jsonb_build_object('currentRevision',origin.revision,'editions',coalesce((
      select jsonb_agg(jsonb_build_object('id',e.id,'revision',e.revision,'title',e.title) order by e.revision desc)
      from public.gi_editions e where e.model=origin.model and e.state='published' and e.revision>origin.revision
    ),'[]'));
  end if;
  select * into strict target from public.gi_editions where id=p_edition and model=origin.model and state='published';
  if target.revision<origin.revision then raise check_violation using message='Selecione a edição publicada da mesma norma.'; end if;

  with old_tree as (
    select id,to_jsonb(n)-'edition' data from public.gi_nodes n where edition=origin.id
  ), new_tree as (
    select id,to_jsonb(n)-'edition' data from public.gi_nodes n where edition=target.id
  ), diff as (
    select coalesce(o.id,n.id) id,coalesce(n.data,o.data)->>'kind' kind,
      coalesce(n.data,o.data)->>'title' title,
      case when o.id is null then 'added' when n.id is null then 'removed' else 'changed' end as status
    from old_tree o full join new_tree n using(id)
    where o.data is distinct from n.data
  )
  select jsonb_build_object('currentRevision',origin.revision,'targetRevision',target.revision,
      'changes',coalesce(jsonb_agg(to_jsonb(diff)||jsonb_build_object('applyState',coalesce(public.iso_editorial_change_state(p_implementation,org,applied.id,p_edition),'requires_review')) order by diff.kind,diff.title,diff.id),'[]'))
  into result from diff
  left join lateral (
    select i.id from public.implementation_items i
    join public.standard_items src on src.id=i.source_item_id and src.standard_id=impl.source_standard_id
    where i.organization_id=org and i.implementation_id=p_implementation and src.gi_node=diff.id
  ) applied on diff.status='changed';
  return result;
end $$;
revoke all on function public.preview_iso_edition_update(uuid,uuid) from public,anon;
grant execute on function public.preview_iso_edition_update(uuid,uuid) to authenticated;


create or replace function public.apply_iso_editorial_wording(p_impl uuid,p_edition uuid,p_nodes uuid[]) returns integer
language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
declare org uuid:=public.active_org_id(); actor uuid:=auth.uid(); allowed jsonb; entry record; selected_count int:=0;
  prior jsonb; result jsonb; impact text;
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
    order by item.id for update of item
  loop
    selected_count:=selected_count+1;
    impact:=public.iso_editorial_change_state(p_impl,org,entry.id,p_edition);
    if impact='applied' then continue; end if;
    if impact<>'eligible' then
      raise check_violation using message='A mudança não está elegível. Atualize a prévia e confira o motivo.';
    end if;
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

create function public.iso_context_team_candidates(p_impl uuid)
returns jsonb language plpgsql stable security definer set search_path=pg_catalog,public,pg_temp as $$
declare org uuid:=public.active_org_id(); customer uuid; result jsonb;
begin
  if auth.uid() is null or org is null or not public.has_org_role(org,array['admin','manager']) then raise insufficient_privilege; end if;
  select customer_id into strict customer from public.implementations
    where id=p_impl and organization_id=org and archived_at is null;
  with assignments as (
    select m.user_id,case coalesce(m.profile_key,m.role_key)
      when 'consultant' then array['consultant','responsible','collaborator']
      when 'auditor' then array['auditor','responsible','collaborator']
      else array['responsible','collaborator'] end roles,false portal
    from public.organization_members m where m.organization_id=org and m.status='active'
    union all
    select m.user_id,array['responsible','collaborator'],true
    from public.customer_portal_members m where m.organization_id=org and m.customer_id=customer
      and m.status='active' and m.role_key in ('manager','operational')
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'userId',a.user_id,'roles',a.roles,'portal',a.portal,'name',coalesce(u.display_name,account.email))
    order by a.portal,coalesce(u.display_name,account.email),a.user_id),'[]')
  into result from assignments a join auth.users account on account.id=a.user_id
  left join public.user_profiles u on u.user_id=a.user_id
  where u.status is distinct from 'inactive';
  return result;
end $$;
revoke all on function public.iso_context_team_candidates(uuid) from public,anon;
grant execute on function public.iso_context_team_candidates(uuid) to authenticated;
