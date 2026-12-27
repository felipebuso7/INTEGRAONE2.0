-- Run after 116, or concatenate both files into a single rollback transaction.
do $$
declare member record; second_org uuid; sid uuid:=gen_random_uuid(); sid_b uuid:=gen_random_uuid();
declare marker text:='audit_validation_'||replace(gen_random_uuid()::text,'-','');
declare result jsonb;
begin
  select m.user_id,m.organization_id into strict member
    from organization_members m join organizations o on o.id=m.organization_id
    where m.status='active' and coalesce(m.profile_key,m.role_key)='admin' and o.status='active'
    and not exists(select from user_profiles p where p.user_id=m.user_id and p.status='inactive')
    limit 1;
  select id into strict second_org from organizations where id<>member.organization_id and status='active'
    and not exists(select from organization_members m where m.organization_id=organizations.id and m.user_id=member.user_id)
    limit 1;
  insert into user_active_organization_sessions(session_id,user_id,organization_id)
    values(sid,member.user_id,member.organization_id);
  insert into audit_events(organization_id,actor_user_id,event_type,metadata_json)
    values(member.organization_id,member.user_id,marker,'{"severity":"critical","private":"never_return"}'),
      (second_org,null,marker,'{}');
  perform set_config('request.jwt.claim.sub',member.user_id::text,true);
  perform set_config('request.headers',jsonb_build_object('x-integral-tenant-session',sid)::text,true);
  result:=read_security_audit(jsonb_build_object('event',marker,'severity','Crítica'));
  if (result->>'total')::int<>1 or (result#>>'{summary,critical}')::int<>1
    or result::text like '%never_return%' then raise exception 'Consulta, resumo ou projeção incorreta'; end if;
  result:=read_security_audit(jsonb_build_object('event',marker,'category','Documentos'));
  if (result->>'total')::int<>0 then raise exception 'Filtro de categoria não aplicado';end if;
  result:=read_security_audit(jsonb_build_object('event',marker,'page',2));
  if (result->>'total')::int<>1 or jsonb_array_length(result->'events')<>0 then
    raise exception 'Paginação incorreta';
  end if;
  if has_table_privilege('authenticated','public.audit_events','select')
    or has_table_privilege('authenticated','public.audit_events','delete')
    or has_table_privilege('authenticated','public.audit_events','update') then
    raise exception 'Acesso direto ao histórico';
  end if;
  perform set_config('request.jwt.claim.sub','',true);
  begin
    perform read_security_audit('{}');
    raise exception 'Consulta anônima permitida';
  exception when insufficient_privilege then null;
  end;
end $$;
select 'Filtro, paginação, projeção, acesso cruzado e privilégios validados' as result;
