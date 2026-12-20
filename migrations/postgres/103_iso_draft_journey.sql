-- Enrich only untouched, unassigned GI drafts. Deadlines are internal, in days.
do $load$
declare
 cfg record; item record; v uuid; m uuid; ph uuid; cl uuid;
begin
 for cfg in select * from jsonb_to_recordset($models$[
 {
  "code": "ISO/IEC 20000-1:2018",
  "source": "https://www.iso.org/standard/70636.html",
  "role": "Responsável de TI",
  "metric": "percentual de incidentes resolvidos dentro do prazo acordado",
  "risk": "interrupção de serviço ou descumprimento de acordos",
  "topic": "Serviços e acordos",
  "focus": "Incidentes e requisições"
 },
 {
  "code": "ISO 9001:2026",
  "source": "https://www.iso.org/standard/9001",
  "role": "Analista de qualidade",
  "metric": "percentual de entregas aceitas na primeira verificação",
  "risk": "liberação de entrega fora da especificação",
  "topic": "Requisitos do cliente",
  "focus": "Controle da entrega"
 },
 {
  "code": "ISO 45001:2018",
  "source": "https://www.iso.org/standard/45001",
  "role": "Responsável de SST",
  "metric": "percentual de medidas preventivas verificadas em campo",
  "risk": "exposição de trabalhadores a perigos sem tratamento",
  "topic": "Participação dos trabalhadores",
  "focus": "Controle dos riscos"
 },
 {
  "code": "ISO 41001:2018",
  "source": "https://www.iso.org/standard/68021.html",
  "role": "Responsável de facilities",
  "metric": "percentual de ordens atendidas no prazo acordado",
  "risk": "indisponibilidade de instalações críticas",
  "topic": "Demanda de serviços",
  "focus": "Ofertas integradas"
 },
 {
  "code": "ISO/IEC 27001:2022",
  "source": "https://www.iso.org/standard/27001",
  "role": "Responsável de segurança da informação",
  "metric": "percentual de controles com eficácia demonstrada",
  "risk": "tratamento insuficiente de riscos de informação",
  "topic": "Avaliação de risco",
  "focus": "Aplicabilidade de controles"
 },
 {
  "code": "ISO 56001:2024",
  "source": "https://www.iso.org/standard/79278.html",
  "role": "Responsável de inovação",
  "metric": "percentual de experimentos com decisão fundamentada",
  "risk": "investimento em iniciativas sem valor demonstrado",
  "topic": "Oportunidades",
  "focus": "Experimentação"
 },
 {
  "code": "ISO/IEC 42001:2023",
  "source": "https://www.iso.org/standard/42001",
  "role": "Gestor do sistema de gestão",
  "metric": "percentual de sistemas de IA com avaliação de impacto atualizada",
  "risk": "impactos de IA sem supervisão adequada",
  "topic": "Inventário de IA",
  "focus": "Avaliação de impactos"
 }
]$models$)
 as x(code text,source text,role text,metric text,risk text,topic text,focus text)
 loop
  select e.id,s.id into strict v,m from public.gi_editions e join public.standards s on s.id=e.model
   where s.scope='global' and s.organization_id is null and s.code=cfg.code and s.status='inactive'
   and s.deleted_at is null and e.revision=1 and e.state='draft' and e.lock_number=1 and e.kind='standard'
   and not exists(select from public.gi_adoptions where edition=e.id) for update of e,s;
  if (select count(*) from public.gi_nodes where edition=v and kind='requirement')<>8
    or (select string_agg(title,',' order by position) from public.gi_nodes where edition=v and kind='phase')
      is distinct from 'Kickoff,Planejamento,Implantação,Pré-auditoria,Kit de auditoria,Auditoria'
    then raise exception 'Estrutura inicial divergente %',cfg.code; end if;
  insert into public.gi_log(model,edition,action,details)
   select m,v,'baseline_103',jsonb_build_object('nodes',jsonb_agg(n),'source',(select source from public.gi_editions where id=v))
    from public.gi_nodes n where edition=v;
  update public.gi_editions set source=cfg.source,lock_number=2 where id=v;
  update public.gi_nodes set position=(array[1,3,4,6,7,8])[position] where edition=v and kind='phase';
  for item in select * from (values
   (2,'Diagnóstico inicial',cfg.topic,'Mapear lacunas de '||lower(cfg.topic),
    'Compare práticas e registros atuais com o escopo acordado. Identifique lacunas por unidade.',
    'Matriz com fonte, amostra, lacuna, impacto e prioridade','text_evidence',
    'Cada lacuna tem uma amostra verificável e prioridade justificada.'),
   (5,'Verificação',cfg.focus,'Medir '||cfg.metric,
    'Defina período, universo, numerador, denominador e meta. Explique desvios.',
    'Memória de cálculo e base rastreável do indicador','indicator',
    'O valor pode ser reproduzido com a mesma base e período, com denominador positivo.'),
   (9,'Encerramento','Aceite do ciclo','Formalizar decisões sobre '||lower(cfg.focus),
    'Relacione cada achado à decisão de aceite ou ao plano de tratamento. Registre os riscos residuais.',
    'Ata aprovada e lista de itens em aberto com dono e prazo','document_approval',
    'A direção confirmou as decisões e nenhum achado aberto foi dado como resolvido.'),
   (10,'Melhoria contínua','Eficácia das ações','Reavaliar '||cfg.metric,
    'Compare períodos equivalentes antes e depois da ação. Decida manter, ajustar ou repetir.',
    'Histórico do indicador, ação executada e decisão fundamentada','text_evidence',
    'A ação foi rastreada até o resultado e houve decisão registrada sobre a eficácia.')
   ) as a(pos,phase,subject,title,task,proof,answer,approval)
  loop
   insert into public.gi_nodes(edition,kind,title,position) values(v,'phase',item.phase,item.pos) returning id into ph;
   insert into public.gi_nodes(edition,parent,kind,title,position) values(v,ph,'clause',item.subject,1) returning id into cl;
   insert into public.gi_nodes(edition,parent,kind,title,position,summary,interpretation,evidence,response,acceptance)
    values(v,cl,'requirement',item.title,1,item.task,item.task,item.proof,item.answer,item.approval);
  end loop;
  with ordered as (
   select n.id,p.position k,lag(n.id) over(order by p.position,c.position,n.position) prior_id
   from public.gi_nodes n join public.gi_nodes c on (c.edition,c.id)=(n.edition,n.parent)
    join public.gi_nodes p on (p.edition,p.id)=(c.edition,c.parent)
   where n.edition=v and n.kind='requirement' and c.kind='clause' and p.kind='phase')
  update public.gi_nodes n set
   dependency=o.prior_id,source=cfg.source,
   responsible=(array['Alta liderança do cliente',cfg.role,'Gestor do sistema de gestão',cfg.role,'Responsável operacional','Auditor interno','Consultor','Auditor líder','Gestor do sistema de gestão',cfg.role])[k],
   deadline=(array[5,10,15,30,10,10,5,5,7,30])[k],
   frequency=(array['none','annual','quarterly','monthly','monthly','annual','annual','annual','annual','quarterly'])[k],
   acceptance=regexp_replace(acceptance,'^Perfil sugerido .*Aceitar quando ','Aceitar quando '),
   note='Estado inicial — Pendente. Validação — '||
    (array['Consultor','Consultor','Alta liderança do cliente','Consultor','Analista de qualidade','Auditor líder','Administrador G Integral','Gestor do sistema de gestão','Alta liderança do cliente','Consultor'])[k]||
    '. Solicitar correção se faltar '||n.evidence||' ou se a amostra não comprovar o resultado de '||n.title||
    '. Risco — '||cfg.risk||'.'
  from ordered o where n.edition=v and n.id=o.id;
  if (select count(distinct lower(trim(title))) from public.gi_nodes where edition=v and kind='requirement'
      and enabled and deadline>0 and responsible<>'' and evidence<>'' and acceptance<>'' and summary<>'' and note like 'Estado inicial%')<>12
   or (select count(dependency) from public.gi_nodes where edition=v and kind='requirement')<>11
   then raise exception 'Requisitos incompletos %',cfg.code; end if;
  insert into public.gi_log(model,edition,action,details) values(m,v,'draft_103',jsonb_build_object('phases',10,'requirements',12,'source',cfg.source));
 end loop;
end $load$;
