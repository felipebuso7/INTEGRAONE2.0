-- New questionnaires are immutable once pinned to an implementation.
create table public.sgq_questions (
 edition integer not null, position integer not null, section text not null, prompt text not null,
 kind text not null check(kind in ('number','short','long','boolean','choice','date')), gap text,
 primary key(edition,position),unique(edition,prompt)
);
insert into public.sgq_questions(edition,position,section,prompt,kind,gap) values
(1,1,'Conhecendo a empresa','Qual é a principal atividade da organização?','long',null),
(1,2,'Conhecendo a empresa','Quais produtos ou serviços são oferecidos?','long',null),
(1,3,'Conhecendo a empresa','Quais mercados e segmentos são atendidos?','long',null),
(1,4,'Conhecendo a empresa','Quantos colaboradores a organização possui?','number',null),
(1,5,'Conhecendo a empresa','Quantas unidades operacionais estão em funcionamento?','number',null),
(1,6,'Conhecendo a empresa','Quais unidades deverão participar da certificação?','long',null),
(1,7,'Conhecendo a empresa','A empresa possui outras certificações?','boolean',null),
(1,8,'Estrutura e liderança','A empresa possui organograma atualizado?','choice',null),
(1,9,'Estrutura e liderança','Os departamentos estão formalmente definidos?','choice',null),
(1,10,'Estrutura e liderança','Existem responsabilidades e autoridades estabelecidas?','choice',null),
(1,11,'Estrutura e liderança','Quem será o responsável interno pelo SGQ?','short',null),
(1,12,'Estrutura e liderança','Quem será o patrocinador do projeto?','short',null),
(1,13,'Estrutura e liderança','A alta direção participa de reuniões de acompanhamento?','choice',null),
(1,14,'Estrutura e liderança','Existem objetivos estratégicos formalizados?','choice',null),
(1,15,'Processos e operação','Quais são os principais processos da empresa?','long',null),
(1,16,'Processos e operação','Os processos estão formalmente mapeados?','choice','process'),
(1,17,'Processos e operação','Existem responsáveis definidos por processo?','choice','process'),
(1,18,'Processos e operação','A empresa possui procedimentos operacionais?','choice',null),
(1,19,'Processos e operação','Como são controladas as atividades terceirizadas?','long',null),
(1,20,'Processos e operação','A empresa desenvolve projetos ou produtos próprios?','boolean','design'),
(1,21,'Processos e operação','Existem controles de inspeção e liberação de produtos ou serviços?','choice',null),
(1,22,'Documentação existente','A empresa possui uma política da qualidade?','choice','policy'),
(1,23,'Documentação existente','Existem procedimentos documentados?','choice',null),
(1,24,'Documentação existente','Existem instruções de trabalho?','choice',null),
(1,25,'Documentação existente','Existe controle de versões de documentos?','long','versions'),
(1,26,'Documentação existente','Onde os documentos são armazenados?','long',null),
(1,27,'Documentação existente','Existem registros das atividades operacionais?','choice',null),
(1,28,'Documentação existente','A empresa possui algum sistema de gestão documental?','choice',null),
(1,29,'Clientes e fornecedores','Como são identificados os requisitos dos clientes?','long',null),
(1,30,'Clientes e fornecedores','Como são analisados os pedidos e contratos?','long',null),
(1,31,'Clientes e fornecedores','Como são recebidas e tratadas reclamações?','long',null),
(1,32,'Clientes e fornecedores','A empresa monitora a satisfação dos clientes?','choice',null),
(1,33,'Clientes e fornecedores','Existem critérios de homologação de fornecedores?','choice',null),
(1,34,'Clientes e fornecedores','O desempenho dos fornecedores é avaliado?','choice',null),
(1,35,'Gestão de pessoas e recursos','Existem descrições de cargos?','choice',null),
(1,36,'Gestão de pessoas e recursos','As competências necessárias estão definidas?','choice',null),
(1,37,'Gestão de pessoas e recursos','Existem registros de treinamentos?','choice',null),
(1,38,'Gestão de pessoas e recursos','A eficácia dos treinamentos é avaliada?','choice',null),
(1,39,'Gestão de pessoas e recursos','Existem controles de manutenção de equipamentos?','choice',null),
(1,40,'Gestão de pessoas e recursos','A empresa utiliza instrumentos de medição que exigem controle ou calibração?','boolean',null),
(1,41,'Gestão e desempenho','Existem metas e indicadores de desempenho?','choice','metrics'),
(1,42,'Gestão e desempenho','Os indicadores são acompanhados periodicamente?','choice','metrics'),
(1,43,'Gestão e desempenho','A empresa possui uma metodologia de gestão de riscos?','choice','risks'),
(1,44,'Gestão e desempenho','São registradas não conformidades?','choice',null),
(1,45,'Gestão e desempenho','Existem planos de ação corretiva?','choice',null),
(1,46,'Gestão e desempenho','A empresa já realizou auditorias internas?','choice','audit'),
(1,47,'Gestão e desempenho','São realizadas análises críticas pela direção?','choice','management'),
(1,48,'Expectativas do projeto','Por que a organização deseja obter a certificação ISO 9001?','long',null),
(1,49,'Expectativas do projeto','Existe uma exigência contratual para certificação?','boolean',null),
(1,50,'Expectativas do projeto','Existe uma data desejada para certificação?','boolean',null),
(1,51,'Expectativas do projeto','Quais são as principais dificuldades atuais?','long',null),
(1,52,'Expectativas do projeto','Quais resultados a direção espera alcançar?','long',null),
(1,53,'Expectativas do projeto','Quais recursos estarão disponíveis para a implantação?','long',null);
create table public.sgq_forms(
 implementation uuid primary key references public.implementations(id),
 edition integer not null, cursor_position integer not null default 1,
 validated_by uuid references auth.users(id),validated_at timestamptz,
 unique(implementation,edition)
);
create table public.sgq_answers(
 implementation uuid, edition integer, position integer, revision integer not null,
 answer text not null, note text not null, actor uuid not null references auth.users(id),
 at_time timestamptz default clock_timestamp(),primary key(implementation,edition,position,revision),
 foreign key(implementation,edition) references public.sgq_forms(implementation,edition),
 foreign key(edition,position) references public.sgq_questions
);
create table public.sgq_decisions(
 implementation uuid references public.sgq_forms, gap text, justification text not null,
 actor uuid not null references auth.users(id), at_time timestamptz default now(),
 stage smallint,seq smallint,primary key(implementation,gap),
 foreign key(implementation,stage,seq) references public.sgq_work
);
alter table public.sgq_questions enable row level security;
alter table public.sgq_forms enable row level security;
alter table public.sgq_answers enable row level security;
alter table public.sgq_decisions enable row level security;
revoke all on public.sgq_questions,public.sgq_forms,public.sgq_answers,public.sgq_decisions from anon,authenticated,public;
-- Preserve existing rows; the additional maintenance step follows stage 5.

create function public.sgq_attach_form() returns trigger language plpgsql security definer set search_path=pg_catalog,public as $$
begin
 if new.stage=1 and new.seq=1 then
 insert into sgq_forms(implementation,edition) values(new.implementation,1) on conflict do nothing;
 insert into sgq_work(implementation,stage,seq,topic,refs,guidance,output,owner_id,due)
 values(new.implementation,5,4,'Programar manutenção do SGQ','9,10','Defina a frequência das análises e o calendário de acompanhamento.','Agenda de manutenção',new.owner_id,new.due+120);
 end if;return new;
end $$;
create trigger attach_sgq_form after insert on public.sgq_work for each row execute function public.sgq_attach_form();
insert into public.sgq_forms(implementation,edition) select distinct implementation,1 from public.sgq_work;

create function public.sgq_gate() returns trigger language plpgsql security definer set search_path=pg_catalog,public as $$
begin
 if new.stage=1 and new.seq=4 and new.state in ('done','na') and exists(select from sgq_forms where implementation=new.implementation and validated_at is null)
 then raise exception 'Valide o diagnóstico antes de concluir o kickoff';end if;
 if new.stage=5 and new.seq=4 and exists(select from sgq_work where implementation=new.implementation and stage=5 and seq<4 and state not in ('done','na'))
 then raise exception 'Conclua a auditoria antes da manutenção';end if;
 return new;
end $$;
create trigger sgq_gate_update before update on public.sgq_work for each row execute function public.sgq_gate();
create function public.sgq_guided(p_id uuid,p_data jsonb default null) returns jsonb
language plpgsql security definer set search_path=pg_catalog,public as $$
declare
 j jsonb; f sgq_forms%rowtype; q sgq_questions%rowtype; a sgq_answers%rowtype; questions jsonb;
 op text:=p_data->>'state'; val text:=trim(coalesce(p_data->>'answer','')); note text:=trim(coalesce(p_data->>'note',''));
 who uuid:=auth.uid(); cnt int; total int; code text; title text; refs text; num smallint; imp implementations%rowtype;
begin
 j:=sgq_journey(p_id,null);
 if j is null then return null;end if;
 select * into strict imp from implementations where id=p_id;
 select * into strict f from sgq_forms where implementation=p_id for update;
 if p_data is not null and not (j->>'canEdit')::boolean then raise insufficient_privilege;end if;
 if op='answer' then
 if f.validated_at is not null then raise check_violation;end if;
 select * into strict q from sgq_questions where edition=f.edition and position=(p_data->>'position')::int;
 if length(val)>4000 or length(note)>2000 or (val<>'' and (
 (q.kind='number' and val!~'^[0-9]{1,9}$') or (q.kind='short' and length(val)>180) or
 (q.kind='boolean' and val not in ('Sim','Não')) or (q.kind='choice' and val not in ('Sim','Não','Parcialmente','Não sei'))))
 then raise check_violation;end if;
 select * into a from sgq_answers where implementation=p_id and edition=f.edition and position=q.position order by revision desc limit 1;
 if (val,note) is distinct from (a.answer,a.note) then
 if coalesce(a.revision,0) is distinct from (p_data->>'revision')::int then raise serialization_failure;end if;
 insert into sgq_answers(implementation,edition,position,revision,answer,note,actor) values(p_id,f.edition,q.position,coalesce(a.revision,0)+1,val,note,who);
 end if;
 update sgq_forms set cursor_position=q.position where implementation=p_id returning * into f;
 elsif op='decision' then
 if (j->>'review')::boolean is not true or f.validated_at is null then raise insufficient_privilege;end if;
 code:=p_data->>'gap';
 if not exists(select from sgq_questions x join lateral(select answer from sgq_answers where implementation=p_id and edition=f.edition and position=x.position order by revision desc limit 1) y on true
 where x.edition=f.edition and x.gap=code and y.answer in ('Não','Parcialmente','Não sei')) then raise check_violation;end if;
 if length(note)<3 or p_data->>'decision' is null or p_data->>'decision' not in ('accept','reject') then raise check_violation;end if;
 if p_data->>'decision'='accept' then
 title:=trim(p_data->>'topic');
 if coalesce(length(title),0) not between 3 and 250 or nullif(trim(p_data->>'output'),'') is null or not exists(
 select from jsonb_array_elements(j->'people') z where z->>'id'=p_data->>'owner') then raise check_violation;end if;
 select coalesce(max(seq),0)+1 into num from sgq_work where implementation=p_id and stage=2;
 insert into sgq_work(implementation,stage,seq,topic,refs,guidance,output,owner_id,due)
 values(p_id,2,num,title,coalesce(p_data->>'refs',''),note,p_data->>'output',(p_data->>'owner')::uuid,(p_data->>'due')::date);
 end if;
 insert into sgq_decisions(implementation,gap,justification,actor,stage,seq) values(p_id,code,note,who,case when num is null then null else 2 end,num);
 j:=sgq_journey(p_id,null);
 elsif op is not null and op<>'validate' then
 j:=sgq_journey(p_id,p_data);
 end if;
 select jsonb_agg(to_jsonb(x)||jsonb_build_object('answer',coalesce(y.answer,''),'note',coalesce(y.note,''),'revision',coalesce(y.revision,0)) order by x.position),
 count(*) filter(where y.answer<>''),count(*) into questions,cnt,total from sgq_questions x left join lateral
 (select answer,sgq_answers.note,revision from sgq_answers where implementation=p_id and edition=f.edition and position=x.position order by revision desc limit 1) y on true where x.edition=f.edition;
 if op='validate' then
 if (j->>'review')::boolean is not true or total=0 or cnt<>total or f.validated_at is not null then raise insufficient_privilege;end if;
 update sgq_forms set validated_by=who,validated_at=now() where implementation=p_id returning * into f;
 end if;
 return j||jsonb_build_object('completion',round(cnt*100.0/nullif(total,0)),'questions',questions,'answered',cnt,'total',total,'validated',f.validated_at,'cursor',f.cursor_position,
 'decisions',(select jsonb_agg(gap) from sgq_decisions where implementation=p_id),
 'company',(select legal_name from customers where id=imp.customer_id and organization_id=imp.organization_id),
 'consultant',(select display_name from user_profiles where user_id=imp.responsible_user_id),
 'progress',imp.progress,'name',imp.name,'version',imp.source_standard_version,
 'nextMeeting',(select min(starts_at) from calendar_events where organization_id=imp.organization_id and implementation_id=p_id and starts_at>now() and status not in ('cancelled','archived') and client_visible));
end $$;
revoke all on function public.sgq_guided(uuid,jsonb) from public,anon;
grant execute on function public.sgq_guided(uuid,jsonb) to authenticated;
