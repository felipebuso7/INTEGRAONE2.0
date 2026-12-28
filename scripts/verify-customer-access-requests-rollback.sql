do $test$
declare admin_a uuid; user_b uuid; org_a uuid; sid uuid:=gen_random_uuid(); c uuid; p uuid; id uuid; retries uuid;
begin
 select m.organization_id,m.user_id into strict org_a,admin_a from public.organization_members m join public.organizations o on o.id=m.organization_id where o.name='PPQG Homologação A' and m.status='active' limit 1;
 select m.user_id into strict user_b from public.organization_members m join public.organizations o on o.id=m.organization_id where o.name='PPQG Homologação B' and m.status='active' limit 1;
 select e.customer_id into strict c from public.customer_environments e where e.organization_id=org_a order by e.created_at desc limit 1;
 insert into public.customer_portal_members(organization_id,customer_id,user_id,role_key,created_by,updated_by)
 values(org_a,c,user_b,'manager',admin_a,admin_a) returning customer_portal_members.id into p;
 perform set_config('request.jwt.claim.sub',user_b::text,true);
 id:=public.request_customer_access(p,'qa-access@example.invalid','responsible');
 retries:=public.request_customer_access(p,'QA-access@example.invalid','responsible');
 if id is null or retries is distinct from id then raise exception 'Retry de solicitação incorreto';end if;
 begin
  perform public.review_customer_access(id,'accepted');
  raise exception 'O solicitante pôde aprovar';
 exception when insufficient_privilege or no_data_found then null;
 end;
 insert into public.user_active_organization_sessions(session_id,user_id,organization_id) values(sid,admin_a,org_a);
 perform set_config('request.jwt.claim.sub',admin_a::text,true);
 perform set_config('request.headers',jsonb_build_object('x-integral-tenant-session',sid)::text,true);
 if public.review_customer_access(id,'accepted') is distinct from id then raise exception 'Revisão não confirmada';end if;
 if exists(select 1 from auth.users where email='qa-access@example.invalid') then raise exception 'Solicitação criou usuário global';end if;
end $test$;
select 'Solicitação e revisão central validadas; nenhuma identidade criada' as result;
