-- Gerado exclusivamente pelo importador. Uma transação, sem publicação.
begin;
select pg_advisory_xact_lock(hashtext('gi.iso9001.import'));
create temporary table source_questions on commit drop as
select row_number() over () seq,r.* from jsonb_to_recordset($questions$@payload$questions$::jsonb)
as r(year text,clause text,question text,origin jsonb,evidence text);
do $import$
declare
 y text; m uuid; v uuid; ph uuid; cl uuid; k text; n integer;
 src text := 'checklist-auditoria-interna-iso-9001.xlsx · SHA256 @digest';
begin
 foreach y in array array['2015','2026'] loop
  m:=null;
  select id into m from public.standards where scope='global' and code='ISO 9001:'||y for update;
  if m is null and y='2015' then
   insert into public.standards(scope,code,name,status)
   values('global','ISO 9001:2015','ISO 9001:2015 — Gestão da qualidade','inactive') returning id into m;
   insert into public.gi_editions(model,revision,title,summary,source)
   values(m,1,'ISO 9001:2015 — Gestão da qualidade','Revisar emenda de 2024 e complementar 9.2 antes da aprovação técnica.',src) returning id into v;
  else
   if exists(select from public.gi_log where model=m and action='checklist_import' and details->>'source'=src) then continue; end if;
   if y='2015' then raise exception 'Modelo preexistente sem origem conciliada'; end if;
   select id into strict v from public.gi_editions where model=m and state='draft' and lock_number=2 for update;
  end if;
  insert into public.gi_nodes(edition,kind,title,position,source)
  select v,'phase',case when y='2015' then 'Diagnóstico e auditoria interna' else 'Preparação para transição · revisão técnica' end,
  coalesce(max(position),0)+1,src from public.gi_nodes where edition=v and kind='phase' returning id into ph;
  n:=0;
  for k in select distinct clause from source_questions where year=y order by clause loop
   n:=n+1;
   insert into public.gi_nodes(edition,parent,kind,title,position,source)
   values(v,ph,'clause','Cláusula '||k,n,src) returning id into cl;
   insert into public.gi_nodes(edition,parent,kind,title,summary,interpretation,response,mandatory,evidence,position,source,note)
   select v,cl,'requirement',left(question,490),question,
   'Identifique o processo aplicável, selecione uma amostra e registre a conclusão com evidência verificável.',
   'text_evidence',false,evidence,row_number() over(order by seq),src||' · '||origin::text,
   'Revisão técnica pendente. Confirmar aplicabilidade, classificação, evidência e responsável antes de publicar.'
   from source_questions where year=y and clause=k order by seq;
  end loop;
  update public.gi_editions set lock_number=lock_number+1 where id=v and state='draft';
  insert into public.gi_log(model,edition,action,details)
  select m,v,'checklist_import',jsonb_build_object('source',src,'year',y,'questions',jsonb_agg(to_jsonb(q) order by seq))
  from source_questions q where year=y;
 end loop;
end $import$;
set constraints all immediate;
commit;
