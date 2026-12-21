-- Journey is a snapshot of the consulting method, independent of normative scoring.
create table public.sgq_work (
 implementation uuid references public.implementations(id) on delete restrict,
 stage smallint not null check(stage between 1 and 5),
 seq smallint not null, topic text not null, refs text not null, guidance text not null, output text not null,
 owner_id uuid references auth.users(id), due date not null,
 state text not null default 'new' check(state in ('new','doing','client','consultant','review','changes','done','na')),
 reason text, submitted_by uuid references auth.users(id), approved_by uuid references auth.users(id), finished timestamptz,
 revision int not null default 1, primary key(implementation,stage,seq)
);
create table public.sgq_history (
 id bigint generated always as identity primary key, implementation uuid, stage smallint, seq smallint,
 actor uuid not null references auth.users(id), recorded timestamptz default now(), comment text not null,
 snapshot jsonb not null, foreign key(implementation,stage,seq) references public.sgq_work
);
create index sgq_trace on public.sgq_history(implementation,stage,seq,id);
alter table public.sgq_work enable row level security;
alter table public.sgq_history enable row level security;
revoke all on public.sgq_work, public.sgq_history from public,anon,authenticated;
create function public.sgq_seed(p_id uuid) returns void language plpgsql security invoker set search_path=pg_catalog,public as $$
declare imp public.implementations%rowtype;
begin
 select * into strict imp from public.implementations where id=p_id;
 insert into public.sgq_work(implementation,stage,seq,refs,topic,guidance,output,owner_id,due)
 select imp.id,step,ord,refs,topic,guidance,output,imp.responsible_user_id,
 coalesce(imp.start_date,current_date)+days from (values
 (1,1,7,'4.1,4.2,4.3','Conhecer a organização','Quais unidades, operações, produtos e serviços entram no escopo? Registre estratégia, motivo da certificação, contratos e expectativas dos clientes.','Ata e escopo preliminar'),
 (1,2,8,'5.1,5.3','Alinhar a equipe','Quem patrocina o SGQ? Registre organograma, gestores, interlocutores e responsabilidades entre empresa e consultoria.','Cadastro de envolvidos e termo de alinhamento'),
 (1,3,10,'4.4,6.2,7.5,9,10','Diagnosticar maturidade','Quais objetivos já são medidos? Compare processos, documentos, controles e indicadores com auditorias e desvios anteriores. Classifique maturidade e riscos do projeto.','Diagnóstico e relatório de lacunas'),
 (1,4,12,'4.3','Validar o escopo preliminar','Após a revisão do diagnóstico pelo consultor, confirme limites e exclusões no portal do cliente.','Aceite do cliente'),
 (2,1,16,'4,6.1','Delimitar o SGQ','Avalie contexto, clima, partes interessadas, obrigações legais e contratuais, riscos e oportunidades. Aprove o escopo.','Matriz de contexto e riscos e escopo aprovado'),
 (2,2,18,'4.4,5','Desenhar a governança','Mapeie entradas, saídas, interações, donos, papéis e autoridade. Revise a política com a direção.','Mapa de processos, responsabilidades e política'),
 (2,3,21,'6.2,9.1','Definir metas','Associe objetivos a indicadores, metas, fontes, frequência, recursos e responsáveis.','Plano de objetivos e indicadores'),
 (2,4,24,'7,9.2','Programar a implantação','Defina recursos, documentos, treinamentos, comunicação, marcos e ritos. Preveja auditores imparciais e critérios de amostragem.','Cronograma e programas de comunicação e auditoria interna'),
 (3,1,35,'4,5,6','Operar a governança','Entreviste donos de processo sobre política, objetivos e atribuições. Confira decisões da direção sobre riscos e oportunidades.','Registro de entrevistas e decisões'),
 (3,2,40,'7.5','Controlar documentos','Amostre elaboração, aprovação, versão em uso, acesso, distribuição, retenção e descarte. Confira a versão no posto de trabalho.','Trilha de revisão e acesso'),
 (3,3,45,'7.2,7.3','Comprovar competência','Compare perfis e lacunas, registre capacitação e conscientização. Observe a execução para avaliar eficácia.','Matriz de competências e avaliação prática'),
 (3,4,55,'7.1,8.1,8.2,8.3,8.4','Controlar a operação','Siga um pedido do cliente. Verifique projeto se aplicável, fornecedores, equipamentos, infraestrutura e controles de processo.','Amostra de pedido e registros de controle'),
 (3,5,60,'8.5,8.6,8.7','Verificar entregas','Teste rastreabilidade pertinente, autorização de liberação e contenção das saídas não conformes.','Registros de inspeção, liberação e bloqueio'),
 (3,6,65,'6.2,9,10','Avaliar e melhorar','Compare indicadores periódicos, metas e satisfação. Investigue desvios e confira a eficácia das ações e análises críticas.','Série de resultados e ações verificadas'),
 (4,1,70,'4,6,7,8,9,10','Conferir a matriz de evidências','Revise escopo, aplicabilidade, questões, vigência documental, treinamentos, riscos e amostras operacionais.','Matriz de verificação com lacunas'),
 (4,2,75,'9.2,10.2','Executar auditoria interna','Registre amostra e constatações, confira causas, correções e eficácia. Documente lacunas da biblioteca.','Relatório de auditoria e tratamento dos achados'),
 (4,3,78,'6.2,9.1,9.3','Revisar desempenho com a direção','Analise tendências e eficácia do monitoramento. Registre decisões, recursos e preparação dos responsáveis.','Ata da análise crítica e histórico de indicadores'),
 (4,4,80,'4,5,6,7,8,9,10','Emitir parecer de prontidão','Consolide o kit, identifique impedimentos e só emita parecer favorável após resolver pendências.','Parecer técnico do consultor'),
 (5,1,85,'4.3,9.2','Coordenar auditoria externa','Confirme agenda, unidades e processos com o certificador. Diferencie etapas 1 e 2 conforme aplicabilidade.','Agenda e registro das etapas'),
 (5,2,90,'6.2,9,10','Atender ao auditor','Apresente resultados e evidências solicitadas. Registre solicitações, constatações externas, não conformidades e acompanhamento das respostas.','Protocolo de respostas e evidências'),
 (5,3,100,'9,10','Registrar decisão independente','Registre a decisão formal do organismo certificador e vincule o certificado se emitido. Planeje o ciclo de manutenção.','Decisão documentada e plano de manutenção')
 ) t(step,ord,days,refs,topic,guidance,output);
end $$;
revoke all on function public.sgq_seed(uuid) from public,anon,authenticated;

-- Deferred so the contract service and its snapshot are in place.
create function public.sgq_start() returns trigger language plpgsql security definer set search_path=pg_catalog,public as $$
begin
 if new.contract_id is null or not exists(
 select from public.gi_adoptions a join public.gi_editions e on e.id=a.edition
 join public.standards s on s.id=e.model
 where a.standard_id=new.source_standard_id and a.organization_id=new.organization_id
 and s.scope='global' and s.code like 'ISO 9001:%' and e.state='published'
 ) then return new; end if;
 perform public.sgq_seed(new.id);
 return new;
end $$;
create constraint trigger sgq_contract after insert on public.implementations
 deferrable initially deferred for each row execute function public.sgq_start();

create function public.sgq_journey(p_id uuid,p_data jsonb default null) returns jsonb
language plpgsql security definer set search_path=pg_catalog,public as $$
declare
 imp public.implementations%rowtype; w public.sgq_work%rowtype;
 actor uuid:=auth.uid(); profile text; client_role text; decision text; msg text;
 review boolean; data jsonb; assignee uuid;
begin
 select * into imp from public.implementations where id=p_id and archived_at is null and status<>'cancelled';
 if not found or actor is null then raise insufficient_privilege;end if;
 if imp.organization_id=public.active_org_id() and public.integral_client_scope(imp.organization_id,imp.customer_id,null) then
 select coalesce(profile_key,role_key) into profile from public.organization_members
 where user_id=actor and organization_id=imp.organization_id and status='active'
 and (coalesce(profile_key,role_key) in ('admin','manager','operational')
 or (coalesce(profile_key,role_key) in ('consultant','project_manager','auditor') and
 (actor=imp.responsible_user_id or exists(select from public.implementation_assignments a where a.implementation_id=p_id
 and a.organization_id=imp.organization_id and a.user_id=actor and a.status='active'
 and (a.starts_at is null or a.starts_at<=now()) and (a.ends_at is null or a.ends_at>=now())))));
 end if;
 select role_key into client_role from public.customer_portal_members where user_id=actor and
 organization_id=imp.organization_id and customer_id=imp.customer_id and status='active'
 and (public.active_org_id() is null or public.active_org_id()=imp.organization_id);
 if profile is null and client_role is null then raise insufficient_privilege;end if;
 review:=coalesce(profile='consultant',false);
 if p_data is not null then
 perform 1 from public.implementations where id=p_id for update;
 select * into strict w from public.sgq_work where implementation=p_id and stage=(p_data->>'stage')::int and seq=(p_data->>'seq')::int for update;
 if w.revision is distinct from (p_data->>'revision')::int then raise serialization_failure;end if;
 decision:=p_data->>'state';msg:=trim(p_data->>'comment');
 if coalesce(length(msg),0) not between 3 and 3000 or decision is null or w.state in ('done','na')
 or profile='auditor' or (profile is null and client_role='viewer') then raise insufficient_privilege;end if;
 if exists(select from public.sgq_work a where a.implementation=p_id and a.state not in ('done','na')
 and (a.stage<w.stage or (a.stage=w.stage and a.seq<w.seq and (w.stage,w.seq) in ((1,4),(4,4),(5,3)))))
 then raise exception 'Etapa anterior pendente';end if;
 if decision='assign' then
 if not coalesce(profile in ('admin','manager','project_manager','consultant'),false) then raise insufficient_privilege;end if;
 assignee:=(p_data->>'owner')::uuid;
 if not exists(select from public.implementation_assignments where implementation_id=p_id and organization_id=imp.organization_id and user_id=assignee and status='active')
 and not exists(select from public.customer_portal_members where customer_id=imp.customer_id and organization_id=imp.organization_id and user_id=assignee and status='active' and role_key<>'viewer')
 then raise insufficient_privilege;end if;
 w.owner_id:=assignee;w.due:=(p_data->>'due')::date;
 elsif decision in ('done','na','changes') then
 if not review or w.state<>'review' or (decision='na')<>(w.reason is not null) and decision<>'changes'
 or (decision='done' and w.stage=4 and w.seq=4 and imp.pre_audit_ready is not true)
 then raise insufficient_privilege;end if;
 if decision<>'changes' then w.approved_by:=actor;w.finished:=now();end if;
 w.state:=decision;
 elsif decision in ('doing','client','consultant','review','request_na') and w.state<>'review' then
 if decision='request_na' and (w.stage,w.seq) in ((1,4),(4,4),(5,3)) then raise insufficient_privilege;end if;
 if decision='review' and w.stage=1 and w.seq=4 and coalesce(client_role,'viewer')='viewer' then raise insufficient_privilege;end if;
 w.reason:=case when decision='request_na' then msg end;
 w.state:=case when decision='request_na' then 'review' else decision end;
 w.submitted_by:=actor;
 else raise insufficient_privilege;end if;
 update public.sgq_work set state=w.state,owner_id=w.owner_id,due=w.due,reason=w.reason,approved_by=w.approved_by,
 finished=w.finished,submitted_by=w.submitted_by,revision=revision+1 where implementation=p_id and stage=w.stage and seq=w.seq returning * into w;
 insert into public.sgq_history(implementation,stage,seq,actor,comment,snapshot) values(p_id,w.stage,w.seq,actor,msg,to_jsonb(w));
 end if;

 if not exists(select from public.sgq_work where implementation=p_id) then return null;end if;
 select jsonb_build_object('review',review,'canEdit',coalesce(profile<>'auditor',client_role<>'viewer',false),
 'people',(select jsonb_agg(jsonb_build_object('id',u.user_id,'name',u.display_name)) from public.user_profiles u
 where profile in ('consultant','manager','project_manager','admin') and u.user_id in
 (select user_id from public.implementation_assignments where implementation_id=p_id and status='active'
 union select user_id from public.customer_portal_members where organization_id=imp.organization_id and customer_id=imp.customer_id and status='active' and role_key<>'viewer')),
 'work',(select jsonb_agg(to_jsonb(a)||jsonb_build_object('owner',u.display_name,'history',
 (select jsonb_agg(jsonb_build_object('comment',h.comment,'at',h.recorded,'state',h.snapshot->>'state','by',p.display_name) order by h.id desc)
 from public.sgq_history h left join public.user_profiles p on p.user_id=h.actor
 where (h.implementation,h.stage,h.seq)=(p_id,a.stage,a.seq))) order by a.stage,a.seq)
 from public.sgq_work a left join public.user_profiles u on u.user_id=a.owner_id where a.implementation=p_id),
 'matrix',(select jsonb_agg(jsonb_build_object('title',i.title,'result',i.execution_status,'owner',u.display_name,
 'clause',c.title,'expected',i.expected_document,'documents',(select string_agg(d.title,', ') from public.implementation_documents d where d.implementation_id=p_id and d.item_id=i.id and d.status<>'archived'),
 'files',(select string_agg(f.file_name,', ') from public.implementation_evidence f where f.implementation_id=p_id and f.item_id=i.id and f.status<>'archived'),
 'activities',(select jsonb_agg(a.topic order by a.stage,a.seq) from public.sgq_work a where a.implementation=p_id
 and exists(select from unnest(string_to_array(a.refs,',')) ref where split_part(c.title,' ',2)=ref or split_part(c.title,' ',2) like ref||'.%')))
 order by c.sort_order,i.sort_order)
 from public.implementation_items i join public.implementation_requirements r on r.id=i.requirement_id and r.implementation_id=p_id
 join public.implementation_clauses c on c.id=r.clause_id and c.implementation_id=p_id
 left join public.user_profiles u on u.user_id=i.responsible_user_id
 where i.implementation_id=p_id and i.organization_id=imp.organization_id and i.status<>'archived')) into data;
 return data;
end $$;
revoke all on function public.sgq_journey(uuid,jsonb) from public,anon;
grant execute on function public.sgq_journey(uuid,jsonb) to authenticated;
