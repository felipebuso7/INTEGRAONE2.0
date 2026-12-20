// Inventário de leitura. A API de dados não substitui os catálogos PostgreSQL.
import { writeFile } from 'node:fs/promises';
import { loadMigrationInventory } from './db-inventory.mjs';
import { projectRoot } from './load-project-env.mjs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';

const { migrations, duplicates, functionConflicts } = await loadMigrationInventory();
const { SUPABASE_PROJECT_REF: ref, SUPABASE_URL: url, SUPABASE_ANON_KEY: apikey } = process.env;
if (!ref || !/^[a-z0-9]{20}$/.test(ref) || url !== 'https://' + ref + '.supabase.co' ||
    process.argv[2] !== ref || !apikey) throw Error('Confirme o destino e a configuração local.');
const probes = {
  '061':['trainings?select=customer_id'],
  '062':['standard_template_tasks?select=priority,expected_document,depends_on_task_id'],
  '063':['implementation_questions','implementation_evidence?select=question_id','implementation_nonconformities'],
  '065':['standards?select=valid_from'],
  '066':['implementation_items?select=depends_on_item_id'],
  '067':['standard_versions','standard_item_dependencies','standard_roles','service_standard_links','implementations?select=source_standard_version_id'],
  '070':['implementation_assignments','implementation_tasks?select=responsible_role_id'],
  '071':['calendar_events?select=phase_id,periodicity,recurrence_config'],
  '072':['implementation_documents?select=document_type,phase_id,version'],
  '073':['implementation_events?select=agenda_event_id,decisions'],
  '074':['standard_items?select=depends_on_item_id'],
  '077':['calendar_events?select=periodicity,recurrence_config'],
  '081':['customers?select=conversion_setup_status'],
  '083':['contracts?select=description,initial_competence,responsible_user_id,payment_method'],
  '084':['contract_items?select=lpu_version,billing_unit'],
  '086':['calendar_events?select=standard_id','calendar_event_documents'],
  '079':['user_active_organization_sessions?select=session_id,organization_id,status,deactivated_at'],
  '088':['calendar_events?select=implementation_task_id,organization_id','calendar_event_documents'],
  '089':['calendar_event_reminder_configs','calendar_event_reminder_deliveries'],
  '090':['standard_requirements?select=acceptance_criteria,default_weight','standard_acceptance_criteria','standard_progress_rules','standard_kits','standard_kit_items'],
  '091':['standard_items?select=review_periodicity,validator_role_id','implementation_items?select=review_periodicity,validator_role_id'],
  '092':['implementation_requirements','implementation_clauses'],
  '093':['implementation_item_responses','implementation_evidence'],
  '094':['implementations?select=progress_metrics'],
  '095':['implementations?select=pre_audit_ready'],
  history:['integralone_migration_history?select=version,filename,checksum,status']
};
// Consultas independentes para não atribuir a todas as colunas o erro da primeira.
for(const {version,sql} of migrations){
  if(Number(version)<61)continue;
  const paths=new Set();
  for(const path of probes[version]??[]){
    const [table,fields]=path.split('?select=');
    if(fields)for(const field of fields.split(','))paths.add(table+'?select='+field);
    else paths.add(table);
  }
  const ddl=sql.replace(/--[^\n]*/g,'');
  for(const [,table,changes] of ddl.matchAll(/alter\s+table\s+(?:if\s+exists\s+)?public\.(\w+)\s+([^;]+)/gi)){
    for(const [,field] of changes.matchAll(/add\s+column\s+(?:if\s+not\s+exists\s+)?(\w+)/gi)){
      paths.add(table+'?select='+field);
    }
  }
  if(paths.size)probes[version]=[...paths];
}
const observations=[];
const evidence = {};
const catalogs=[];
const history = new Map();
const identities = new Set();
for(const label of ['A','B']){
  const email=process.env['E2E_USER_'+label+'_EMAIL'],password=process.env['E2E_USER_'+label+'_PASSWORD'];
  if(!email||!password)throw Error('Identidade ausente '+label);
  const login=await fetch(url+'/auth/v1/token?grant_type=password',{method:'POST',redirect:'error',
    headers:{apikey,'content-type':'application/json'},body:JSON.stringify({email,password})});
  const data=await login.json();
  if(!login.ok||!data.access_token||!data.user?.id)throw Error('Auth '+label+' HTTP '+login.status);
  identities.add(data.user.id);
  const headers={apikey,authorization:'Bearer '+data.access_token};
  try {
    const official=await fetch(url+'/rest/v1/schema_migrations?select=version&limit=1000',{
      headers:{...headers,'Accept-Profile':'supabase_migrations'},redirect:'error'});
    const result=await official.json();
    const reference=official.headers.get('sb-project-ref');
    if(reference && reference!==ref)throw Error('Referência remota divergente');
    const versions=Array.isArray(result)?result.map(r=>r.version).filter(v=>/^\d+$/.test(v)):[];
    console.log(label,'ref confirmada',reference===ref,'histórico oficial HTTP',official.status,
      versions.length || String(result.code||'').replace(/[^A-Z0-9]/gi,''));
    if(versions.length)console.log(versions.join(','));
    observations.push(label+' · histórico oficial via API HTTP '+official.status+' · '+(versions.join(', ')||String(result.code||'').replace(/[^A-Z0-9]/gi,'')));
    const bucket=await fetch(url+'/storage/v1/bucket/integralone-documents',{headers,redirect:'error'});
    const meta=await bucket.json().catch(()=>null);
    const privacy=bucket.ok && meta?.id==='integralone-documents' && typeof meta.public==='boolean'
      ? (meta.public?'público':'privado'):'visibilidade não confirmada';
    observations.push(label+' · Storage integralone-documents HTTP '+bucket.status+' · '+privacy);
    const schema=await fetch(url+'/rest/v1/',{headers:{...headers,accept:'application/openapi+json'},redirect:'error'});
    const doc=await schema.json().catch(()=>({}));
    const tables=Object.fromEntries(Object.entries(doc.definitions||{}).map(([table,value])=>[table,Object.keys(value.properties||{})]));
    const functions=Object.keys(doc.paths||{}).filter(p=>p.startsWith('/rpc/')).map(p=>p.slice(5));
    catalogs.push({label,status:schema.status,tables,functions});
    console.log('Catálogo visível',label,schema.status,Object.keys(tables).length,functions.length);
    for(const [key,paths] of Object.entries(probes)){
      for(const path of paths){
        const query=path+(path.includes('?')?'&':'?')+'limit='+(key==='history'?1000:0);
        const res=await fetch(url+'/rest/v1/'+query,{headers,redirect:'error'});
        const body=await res.json();
        const result=String(res.status)+(res.ok?'':(' '+String(body.code||'').replace(/[^a-z0-9]/gi,'')));
        (evidence[key]??=[]).push(label+' '+path+' → '+result);
        if(key==='history'&&res.ok&&Array.isArray(body)){
          if(new Set(body.map(row=>row.version)).size!==body.length)throw Error('Versão repetida no histórico '+label);
          const digest=String(body.find(row=>row.version==='061')?.checksum??'');
          observations.push(label+' · 061 · comprimento do campo checksum '+digest.length);
          console.log(label,'061 caracteres',digest.length,'formato SHA-256 hexadecimal',/^[a-f0-9]{64}$/i.test(digest));
          if(label==='B' && body.length!==history.size)throw Error('Quantidade de versões diferente entre contas');
          for(const row of body)if(/^\d{3}$/.test(row.version)){
            const previous=history.get(row.version);
            if(label==='B' && previous?.filename!==row.filename)throw Error('Arquivos incompatíveis '+row.version);
            if(previous && (previous.checksum!==row.checksum||previous.status!==row.status))throw Error('Históricos incompatíveis '+row.version);
            history.set(row.version,row);
          }
          console.log('Histórico visível',label,body.length);
        }
      }
    }
  } finally {
    const logout=await fetch(url+'/auth/v1/logout?scope=local',{method:'POST',headers,redirect:'error'});
    if(!logout.ok)throw Error('Logout HTTP '+logout.status);
  }
}
if(identities.size!==2||history.size===0)throw Error('Evidência insuficiente para atualizar a matriz');

const rows=['# Reconciliação parcial do IntegraOne','',new Date().toISOString()+' · '+url,
  '',migrations.length+' arquivos, '+duplicates.length+' versões duplicadas, '+functionConflicts.length+' funções redefinidas, '+identities.size+' identidades distintas.',
  '','Arquivo local não comprova execução local. Sem histórico PostgreSQL local conectado. O HTTP 200 indica apenas que a consulta foi aceita. HTTP 404 pode refletir o schema exposto ou o cache da API. Nenhum desses códigos comprova aplicação de uma migration.',
  '','|Arquivo|Histórico visível pelo usuário|Indícios a revisar no SQL|SHA-256 local|','|---|---|---|---|'];
for(const {version,filename,checksum,sql,review} of migrations){
  const record=history.get(version);
  const endings=['\n','\r\n'].some(eol=>createHash('sha256').update(sql.replace(/\r?\n/g,eol)).digest('hex')===record?.checksum);
  const status=!record?'Não confirmado':record.filename!==filename?'Arquivo divergente':record.checksum!==checksum?(endings?'Quebras de linha divergentes':'Checksum divergente'):record.status==='applied'?'Aplicado no histórico da aplicação':'Estado incompleto';
  if(record && status!=='Aplicado no histórico da aplicação')console.log(version,status,record.status,/^\d{3}_\w+\.sql$/.test(record.filename)?record.filename:'outro nome');
  rows.push('|'+filename+'|'+status+'|'+(review.join(', ')||'—')+'|'+checksum+'|');
}
rows.push('',...catalogs.map(c=>'OpenAPI '+c.label+' · HTTP '+c.status+' · '+c.functions.length+' RPCs visíveis. Falha de consulta não indica ausência de objetos.'));
rows.push('',...observations.map(x=>'- '+x),'','## Leituras autenticadas sem dados comerciais','');
for(const [version,items] of Object.entries(evidence))rows.push('### '+version,'',...items.map(x=>'- '+x),'');
rows.push('## Redefinições de funções a comparar por assinatura','',...functionConflicts.map(f=>'- '+f.name+' · '+f.versions.join(' → ')));
await writeFile(join(projectRoot,'docs','reconciliacao-autenticada.md'),rows.join('\n')+'\n');
console.log('Identidades distintas',identities.size,'Arquivos',migrations.length);
