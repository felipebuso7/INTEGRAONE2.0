do $test$
declare who uuid; outsider uuid; outsider_org uuid; outsider_session uuid:=gen_random_uuid(); org uuid; sid uuid:=gen_random_uuid(); lead_a uuid; lead_b uuid; failure_lead uuid; first jsonb; second jsonb; bad_name text:='QA falha 125 '||gen_random_uuid();
begin
 select m.user_id,m.organization_id into strict who,org from public.organization_members m join public.organizations o on o.id=m.organization_id where o.name='PPQG Homologação A' and m.status='active' limit 1;
 insert into public.user_active_organization_sessions(session_id,user_id,organization_id) values(sid,who,org);
 perform set_config('request.jwt.claim.sub',who::text,true);
 perform set_config('request.headers',jsonb_build_object('x-integral-tenant-session',sid)::text,true);
 insert into public.leads(organization_id,company_name,contact_name,created_by,updated_by) values(org,'QA 125 A','QA contato',who,who) returning id into lead_a;
 insert into public.leads(organization_id,company_name,contact_name,created_by,updated_by) values(org,'QA 125 B','QA contato',who,who) returning id into lead_b;
 first:=public.start_guided_lead_conversion(lead_a,'QA 125 A',null,'11.222.333/0001-81',null,null,null,'{}',who,'active',null);
 second:=public.convert_lead_to_customer(lead_b,'QA 125 B',null,'04.252.011/0001-10',null,null,null,'{}',who,'active',null);
 if first#>>'{environment,id}'=second#>>'{environment,id}' or first->'environment' is null or second->'environment' is null then raise exception 'Ambientes não isolados';end if;
 if (public.start_guided_lead_conversion(lead_a,'QA 125 A',null,'11.222.333/0001-81',null,null,null,'{}',who,'active',null)->'environment') is distinct from first->'environment' then raise exception 'Retry duplicou ambiente';end if;
 insert into public.leads(organization_id,company_name,contact_name,created_by,updated_by) values(org,bad_name,'QA contato',who,who) returning id into failure_lead;
 begin
  perform public.start_guided_lead_conversion(failure_lead,bad_name,null,'11222333000181',null,null,null,'{}',who,'active',null);
  raise exception 'Conversão pendente reutilizada indevidamente';
 exception when check_violation then null;
 end;
 begin
  perform public.start_guided_lead_conversion(failure_lead,bad_name,null,'33.000.167/0001-01',null,null,null,'{}',who,'active',null);
  raise check_violation using message='Falha QA após provisionamento';
 exception when check_violation then if sqlerrm<>'Falha QA após provisionamento' then raise; end if;
 end;
 if exists(select 1 from public.customers where source_lead_id=failure_lead) or exists(select 1 from public.organizations where name=bad_name) then raise exception 'Rollback deixou órfão';end if;
 if exists(select 1 from public.organization_members where organization_id=(first#>>'{environment,id}')::uuid and user_id<>who) then raise exception 'Permissão herdada indevida';end if;
 first:=public.start_guided_lead_conversion(failure_lead,bad_name,null,'04252011000110',null,null,null,'{}',who,'active',null);
 if not (first->>'reused')::boolean or first#>>'{environment,id}'<>second#>>'{environment,id}' then raise exception 'Cliente existente criou outro ambiente';end if;
 select m.user_id,m.organization_id into strict outsider,outsider_org from public.organization_members m
 where m.organization_id<>org and m.user_id<>who and m.status='active' limit 1;
 insert into public.user_active_organization_sessions(session_id,user_id,organization_id) values(outsider_session,outsider,outsider_org);
 perform set_config('request.jwt.claim.sub',outsider::text,true);
 perform set_config('request.headers',jsonb_build_object('x-integral-tenant-session',outsider_session)::text,true);
 set local role authenticated;
 if exists(select 1 from public.customer_environments where customer_id in ((first#>>'{customer,id}')::uuid,(second#>>'{customer,id}')::uuid))
    or exists(select 1 from public.organizations where id in ((first#>>'{environment,id}')::uuid,(second#>>'{environment,id}')::uuid)) then
   raise exception 'RLS permitiu acesso cruzado';
 end if;
 begin
   perform public.start_guided_lead_conversion(lead_a,'Acesso cruzado',null,null,null,null,null,'{}',outsider,'active',null);
   raise exception 'Conversão cruzada permitida';
 exception when insufficient_privilege or no_data_found then null;
 end;
 reset role;
end $test$;
select 'Conversão, retry, documento, administrador e rollback aprovados' as result;
