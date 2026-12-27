import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';

const textFields=['id','phase','group','title','orientation','diagnosis','audit','evidence','document','acceptance','responsible','validator','risk','commonError'];
const classification=['OBRIGACAO_DA_NORMA','BOA_PRATICA','PADRAO_G_INTEGRAL','A_CONFIRMAR'];
const present=value=>typeof value==='string'&&value.trim().length>=2&&value.length<=500;
const quote=value=>"'"+String(value).replaceAll("'","''")+"'";
export function validateSeed(seed){
  if(!seed||typeof seed!=='object'||Array.isArray(seed))return ['O seed deve ser um objeto JSON.'];
  const errors=[];
  if(seed.kind!==undefined&&!['standard','award'].includes(seed.kind))errors.push('Categoria inválida.');
  for(const key of ['code','edition','title','objective','scope'])if(!present(seed[key]))errors.push('Campo inválido: '+key);
  if(seed.code?.length>80||seed.schemaVersion!==1||seed.status!=='RASCUNHO'||seed.needsReview!==true)errors.push('Versão do esquema, código ou estado editorial inválido.');
  if(!Array.isArray(seed.sources)||!seed.sources.length||seed.sources.some(url=>typeof url!=='string'||!url.startsWith('https://')))errors.push('Informe referências HTTPS.');
  const phases=Array.isArray(seed.phases)?seed.phases:[];
  if(!Array.isArray(seed.phases)||!seed.phases.length||seed.phases.some(phase=>!present(phase))||new Set(seed.phases).size!==seed.phases.length)errors.push('Fases inválidas ou repetidas.');
  if(!seed.auditPlan||!['identification','sections','schedule','logistics','signatures'].every(k=>Array.isArray(seed.auditPlan[k])&&seed.auditPlan[k].length&&seed.auditPlan[k].every(present))||!present(seed.auditPlan.method))errors.push('Estrutura do plano de auditoria incompleta.');
  if(!Array.isArray(seed.items)||!seed.items.length||seed.items.length>500)return [...errors,'Informe entre 1 e 500 itens.'];
  const seen=new Map(),keys=new Set();
  for(const item of seed.items){
    if(!item||typeof item!=='object'){errors.push('Item inválido.');continue;}
    if(seen.has(item.id)||!/^[A-Z0-9-]+$/.test(item.id||''))errors.push('Identificador inválido ou duplicado: '+item.id);
    const key=[item.phase,item.group,item.title].join('|').toLowerCase();
    if(keys.has(key))errors.push('Requisito repetido: '+item.id);
    keys.add(key);seen.set(item.id,item);
    for(const field of textFields)if(!present(item[field]))errors.push(item.id+' · '+field);
    if(!phases.includes(item.phase)||!classification.includes(item.classification)||item.status!=='RASCUNHO'||item.needsReview!==true)
      errors.push(item.id+' · classificação, fase ou estado inválido');
    if(item.classification==='OBRIGACAO_DA_NORMA'&&(!present(item.clause)||!present(item.licensedReference)))errors.push(item.id+' · obrigação exige cláusula e referência licenciada');
    if(item.deadlineDays!==null||item.periodicity!==null)errors.push(item.id+' · prazo e periodicidade devem aguardar aprovação neste esquema de rascunho');
    if(!Array.isArray(item.dependencies)||new Set(item.dependencies).size!==item.dependencies.length)errors.push(item.id+' · dependências inválidas');
  }
  const visiting=new Set(),done=new Set();
  function visit(id){
    if(done.has(id))return;
    if(!seen.has(id)||visiting.has(id)){errors.push('Dependência ausente ou cíclica: '+id);return;}
    visiting.add(id);
    for(const dep of Array.isArray(seen.get(id).dependencies)?seen.get(id).dependencies:[])visit(dep);
    visiting.delete(id);done.add(id);
  }
  for(const id of seen.keys())visit(id);
  for(const phase of phases)if(!seed.items.some(item=>item?.phase===phase))errors.push('Fase sem conteúdo: '+phase);
  return errors;
}
export function coverage(seed){
  return seed.phases.map(phase=>{
    const items=seed.items.filter(item=>item.phase===phase);
    return {phase,total:items.length,missing:items.flatMap(item=>['diagnosis','audit','evidence','responsible','acceptance']
      .filter(key=>!present(item[key])).map(key=>item.id+' · '+key))};
  });
}
export function seedSql(seed,{commit=false,origin='Arquivo JSON'}={}){
  const errors=validateSeed(seed);
  if(errors.length)throw new Error(errors.join('\n'));
  const digest=createHash('sha256').update(JSON.stringify(seed)).digest('hex');
  const rows=seed.items.map(i=>({
    fase:i.phase,clausula:i.group,requisito:i.title,descricao:i.orientation,pergunta:i.diagnosis,
    evidencia:i.evidence,documento:i.document,responsavel:i.responsible,aprovador:i.validator,prazo:'',aceite:i.acceptance,
    fonte:i.source||i.clause||'Referência temática · confirmar no exemplar licenciado'
  }));
  const sql=`begin;
set local standard_conforming_strings=on;
select pg_advisory_xact_lock(hashtext(${quote(seed.code)}));
do $seed$
declare content jsonb:=${quote(JSON.stringify(seed))}::jsonb;
declare batch jsonb:=${quote(JSON.stringify(rows))}::jsonb;
declare fingerprint text:=${quote(digest)};
declare result jsonb; model_id uuid; edition_id uuid; requirement_id uuid; dep_id uuid;
declare lock_value integer; item jsonb; parent_item jsonb; material_pos integer;
begin
  if not public.gi_editor() then raise insufficient_privilege;end if;
  select id into model_id from public.standards
    where scope='global' and code=upper(content->>'code') and deleted_at is null;
  if model_id is not null then
    if exists(select from public.gi_import_batches b join public.gi_editions e on e.id=b.edition
      where e.model=model_id and b.digest=fingerprint) then return;end if;
    raise check_violation using message='Já existe um modelo com este código. Crie um novo código de rascunho para revisar o seed.';
  end if;
  result:=public.gi_catalog('create',jsonb_build_object('code',content->>'code','title',content->>'title',
    'kind',coalesce(content->>'kind','standard'),'summary',content->>'scope','objective',content->>'objective',
    'edition_label',content->>'edition','source',(select string_agg(value,' · ') from jsonb_array_elements_text(content->'sources'))));
  model_id:=(result->>'id')::uuid;
  edition_id:=(result->>'edition')::uuid;
  select lock_number into strict lock_value from public.gi_editions where id=edition_id;
  result:=public.gi_import_catalog(model_id,edition_id,lock_value,fingerprint,batch);
  for item in select value from jsonb_array_elements(content->'items') loop
    select n.id into strict requirement_id from public.gi_nodes n
      join public.gi_nodes c on c.edition=n.edition and c.id=n.parent
      join public.gi_nodes p on p.edition=c.edition and p.id=c.parent
      where n.edition=edition_id and n.title=item->>'title' and c.title=item->>'group' and p.title=item->>'phase';
    dep_id:=null;
    if jsonb_array_length(item->'dependencies')=1 then
      select value into strict parent_item from jsonb_array_elements(content->'items') where value->>'id'=item#>>'{dependencies,0}';
      select n.id into strict dep_id from public.gi_nodes n
        join public.gi_nodes c on c.edition=n.edition and c.id=n.parent
        join public.gi_nodes p on p.edition=c.edition and p.id=c.parent
        where n.edition=edition_id and n.title=parent_item->>'title' and c.title=parent_item->>'group' and p.title=parent_item->>'phase';
    end if;
    update public.gi_nodes set dependency=dep_id,note=concat_ws(chr(10),'A VALIDAR · RASCUNHO',item->>'id',
      'Classificação: '||(item->>'classification'),
      case when item ? 'maximumPoints' then 'Pontuação máxima de referência: '||(item->>'maximumPoints') end,
      case when item ? 'evaluation' then 'Avaliação: '||(item->>'evaluation') end,'Risco: '||(item->>'risk'),'Erro comum: '||(item->>'commonError'),
      'Dependências: '||(item->'dependencies')::text,'Prazo e periodicidade: a definir na revisão')
      where edition=edition_id and id=requirement_id;
    select coalesce(max(position),0)+1 into material_pos from public.gi_requirement_assets
      where edition=edition_id and requirement=requirement_id and kind='question';
    insert into public.gi_requirement_assets(edition,requirement,kind,title,instructions,position)
      values(edition_id,requirement_id,'question',item->>'audit','Auditoria',material_pos);
    update public.gi_requirement_assets set instructions='Diagnóstico'
      where edition=edition_id and requirement=requirement_id and kind='question' and position=1;
  end loop;
  insert into public.gi_log(model,edition,action,actor,details)
    values(model_id,edition_id,'seed_loaded',auth.uid(),jsonb_build_object('origin',${quote(origin)},'digest',fingerprint,'sources',content->'sources'));
  insert into public.gi_log(model,edition,action,actor,details)
    values(model_id,edition_id,'seed_audit_plan',auth.uid(),jsonb_build_object('title','Plano de auditoria','plan',content->'auditPlan'));
end $seed$;
`;
  if(sql.slice(sql.indexOf('declare content'),sql.indexOf('declare result')).includes('$seed$'))throw new Error('Delimitador SQL presente no conteúdo.');
  return sql+(commit?'commit;':'rollback;')+'\n';
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const [source,output,flag]=process.argv.slice(2);
  if(!source)throw new Error('Uso: node scripts/iso-seed.mjs caminho-do-seed [saida.sql] [--commit]');
  if(flag&&flag!=='--commit')throw new Error('Use somente --commit para gerar uma transação persistente.');
  const seed=JSON.parse(await readFile(source,'utf8'));
  const sql=seedSql(seed,{commit:flag==='--commit'});
  console.table(coverage(seed).map(row=>({fase:row.phase,itens:row.total,lacunas:row.missing.length})));
  if(output)await writeFile(output,sql,{flag:'wx'});
}
