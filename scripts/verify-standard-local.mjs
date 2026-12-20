// Creates a fresh loopback-only PostgreSQL cluster. No project credentials or remote database connection.
import { randomUUID, randomBytes, createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import pg from 'pg';

const root = mkdtempSync(join(tmpdir(), 'io-ab-'));
const bin = process.env.PG_BIN;
if (!bin) throw Error('Defina PG_BIN com os executáveis do PostgreSQL.');
const port = 15000 + Math.floor(Math.random()*10000);
const password = randomBytes(32).toString('hex');
const data = join(root,'data');
const run = (name,...args)=>execFileSync(join(bin,name),args,{stdio:name==='pg_ctl'?'ignore':['ignore','pipe','pipe'],windowsHide:true});
const migration = n => {
  const file = readdirSync('migrations/postgres').find(f=>f.startsWith(n+'_'));
  return readFileSync(join('migrations/postgres',file),'utf8');
};
const auth = readFileSync(join(bin,'../../../../../auth-schema.sql'),'utf8');
assert.equal(createHash('sha256').update(auth).digest('hex'),'65a4a55ba3248716eb4946a8677be41c94bc90eafaa22c0eb95b09908f96fa4f');
const userDDL = auth.match(/CREATE TABLE auth.users \([\s\S]+?\n\);/)[0];
const uid = auth.match(/create or replace function auth.uid\(\)[\s\S]+?language sql stable;/)[0];
const pw = join(root,'bootstrap');
writeFileSync(pw,password,{mode:0o600});
try {
  run('initdb','-D',data,'-U','postgres','-A','scram-sha-256','--pwfile='+pw,'--encoding=UTF8','--no-locale');
} finally {writeFileSync(pw,'')}
run('pg_ctl','-D',data,'-l',join(root,'postgres.log'),'-o','-h 127.0.0.1 -p '+port,'-w','start');
let db = new pg.Client({host:'127.0.0.1',database:'postgres',user:'postgres',password,port,ssl:false});
const sql = async (s,p)=> (await db.query(s,p)).rows;
try {
  await db.connect();
  await sql('begin');
  await sql('create role authenticated; create role anon; create schema auth;'+userDDL+uid+'grant usage on schema auth to authenticated;');
  // Only the administrative schema fragments, not the full deployment chain.
  const lines=(v,start,end)=>migration(v).split(/\r?\n/).slice(start-1,end).join('\n');
  for (const ddl of [migration('001'),lines('005',1,1),migration('013').replace(/^.*drop policy.*$/gmi,''),migration('018'),
    lines('043',1,23),lines('043',45,48),lines('043',177,194),lines('043',196,198),migration('053'),
    lines('067',1,78),lines('091',1,10),lines('091',27,41)+'\nend $$;',lines('067',171,191)+'\nend $$;',migration('096'),migration('099')]) {
    if(ddl===lines('091',1,10)){
      if(process.env.GI_IMPORT_CHECK==='1'){
        const batch=readFileSync('../matriz-gi-global-20261220.sql','utf8');
        assert.equal(createHash('sha256').update(batch).digest('hex'),'2c3715a74c3f37ce0877be160889b0dd7892b229ac7d8fd45d89b6daeead347d');
        await sql(batch);
      }
      await sql(migration('090'));
    }
    try{await sql(ddl)}catch(err){console.error(ddl.slice(0,54),ddl.slice(err.position-30,+err.position+30));throw err}
  }
  await sql(migration('079'));
  await sql(migration('097'));
  await sql(migration('100'));
  if(process.env.GI_IMPORT_CHECK==='1'){
    const result=await sql("select edition,count(*) filter(where kind='phase') phases,count(*) filter(where kind='requirement') requirements from gi_nodes group by edition");
    assert.equal(result.length,7);
    assert.ok(result.every(r=>+r.phases===6&&+r.requirements===8));
    console.log('Importação real da matriz em banco descartável: 7 modelos, 42 fases e 56 requisitos');
  }
  const admin=randomUUID(),org=randomUUID();
  await sql('insert into auth.users(id) values($1)',[admin]);
  await sql('insert into organizations(id,name,slug,created_by) values($1,$2,$2,$3)',[org,randomUUID(),admin]);
  await sql("insert into organization_members(organization_id,user_id,role_key,profile_key) values($1,$2,'admin','admin')",[org,admin]);
  await sql('insert into user_active_organizations(user_id,organization_id) values($1,$2)',[admin,org]);
  await sql('grant select,insert,update on all tables in schema public to authenticated');
  await sql("set local role authenticated");
  await sql("select set_config('request.jwt.claim.sub',$1,true)",[admin]);
  const seed=async()=> (await sql("select public.seed_iso_20000_1_model($1,$2) as id",[org,admin]))[0].id;
  const id=await seed();assert.equal(await seed(),id);
  await sql("commit");
  await db.end();
  db=new pg.Client({host:'127.0.0.1',database:'postgres',user:'postgres',password,port,ssl:false});
  await db.connect();
  await sql('begin');
  await sql('set local role authenticated');
  await sql("select set_config('request.jwt.claim.sub',$1,true)",[admin]);
  const phases=await sql("select name from standard_phases where standard_id=$1 order by sort_order",[id]);
  assert.deepEqual(phases.map(x=>x.name),['Kickoff','Planejamento','Implantação','Pré-auditoria','Kit de auditoria','Auditoria']);
  const items=await sql("select i.* from standard_items i join standard_requirements r on i.requirement_id=r.id join standard_clauses c on r.clause_id=c.id where i.standard_id=$1",[id]);
  assert.ok(items.length>0 && items.every(x=>x.default_responsible_role_id&&x.expected_document&&x.default_deadline_days&&x.validator_role_id));
  assert.equal((await sql("select * from standard_versions where standard_id=$1 and status='draft'",[id])).length,1);
  assert.equal((await sql("select * from standard_change_history where standard_id=$1",[id])).length,1);
  const denied=async(query,params,code)=>{
    await sql('savepoint protect');
    await assert.rejects(sql(query,params),{code});
    await sql('rollback to protect');
  };
  await denied("select remove_unused_standard($1)",[id],'23503');
  await denied("select seed_iso_20000_1_model($1,$2)",[randomUUID(),admin],'42501');
  await denied("select seed_iso_20000_1_model($1,$2)",[org,randomUUID()],'42501');
  await denied("select gi_catalog('list','{}')",[],'42501');
  assert.equal((await sql('select * from gi_nodes')).length,0);
  await sql('reset role');
  await sql('insert into gi_catalog_editors values ($1,$2)',[org,admin]);
  await sql('set local role authenticated');
  const call=async(action,data)=> (await sql('select gi_catalog($1,$2) result',[action,data]))[0].result;
  const draft=await call('create',{title:'Modelo '+randomUUID(),code:randomUUID(),kind:'standard'});
  const ctx={model:draft.id,edition:draft.edition,lock:1};
  const title=randomUUID();
  await call('save',{...ctx,title,summary:title,source:title,kind:'standard'});
  await denied("select gi_catalog('save',$1)",[ctx],'40001');
  const read=()=>call('get',ctx);
  let parent=null;
  for(const kind of ['phase','clause','requirement','subrequirement']){
    await call('node',{...ctx,lock:++ctx.lock,kind,parent,title:kind+title,position:1,summary:title,interpretation:title,evidence:title,response:'document_approval',choices:'',mandatory:true,responsible:title,deadline:10,frequency:'annual',enabled:true,source:title,note:'',acceptance:title});
    parent=(await read()).nodes.find(x=>x.kind===kind).id;
  }
  await denied("select gi_catalog('remove',$1)",[ctx],'23503');
  await call('publish',{...ctx,lock:++ctx.lock});
  assert.equal((await read()).versions[0].state,'published');
  const adopt=async()=> (await sql('select gi_adopt($1,1) id',[ctx.model]))[0].id;
  const copy=await adopt();
  assert.equal(await adopt(),copy);
  assert.equal((await sql('select gi_published_tree($1) tree',[ctx.model]))[0].tree.length,4);
  await denied("update standards set name=code where id=$1",[copy],'42501');
  const adoptedItems=(await sql("select snapshot from standard_versions where standard_id=$1 and status='active'",[copy]))[0].snapshot.phases[0].clauses[0].requirements[0].items;
  assert.equal(adoptedItems.length,2);
  assert.ok(adoptedItems.every(x=>x.gi_response==='document_approval'&&x.gi_source===title&&x.approval_required));
  await denied("select gi_catalog('save',$1)",[{...ctx,lock:++ctx.lock}],'23514');
  await call('duplicate',ctx);
  assert.equal((await read()).nodes.length,8);
  const orgB=randomUUID(),adminB=randomUUID();
  await sql('reset role');
  await sql('insert into auth.users(id) values($1)',[adminB]);
  await sql('insert into organizations(id,name,slug,created_by) values($1,$2,$2,$3)',[orgB,randomUUID(),adminB]);
  await sql("insert into organization_members(organization_id,user_id,role_key,profile_key) values($1,$2,'admin','admin')",[orgB,adminB]);
  await sql('insert into user_active_organizations(user_id,organization_id) values($1,$2)',[adminB,orgB]);
  await sql('set local role authenticated');
  await sql("select set_config('request.jwt.claim.sub',$1,true)",[adminB]);
  await denied("select gi_catalog('get',$1)",[ctx],'42501');
  await denied("select gi_catalog('publish',$1)",[ctx],'42501');
  assert.equal((await sql("select * from gi_editions")).length,0);
  assert.equal((await sql("select * from standards where id=$1",[copy])).length,0);
  assert.equal((await sql("select gi_published_tree($1) tree",[ctx.model]))[0].tree.length,4);
  const copyB=await adopt();
  assert.notEqual(copyB,copy);
  await denied("update standard_items set title=$1 where standard_id=$2",[randomUUID(),copyB],'42501');
  await sql("select set_config('request.jwt.claim.sub',$1,true)",[admin]);
  assert.equal((await sql("select * from standards where id=$1",[copyB])).length,0);
  console.log('A/B: catálogo reservado, cópias distintas, versões e estrutura protegidas');
  await call('withdraw',ctx);
  assert.equal((await sql('select gi_published_tree($1) tree',[ctx.model]))[0].tree.length,0);
  await denied("select gi_adopt($1,1)",[ctx.model],'P0002');
  assert.equal((await read()).versions[1].state,'withdrawn');
  await call('archive',ctx);
  assert.equal((await read()).model.status,'archived');
  const award=await call('create',{title,code:randomUUID(),kind:'award'});
  await call('save',{model:award.id,edition:award.edition,lock:1,kind:'award',title,summary:title,source:title,notice:title,notice_date:new Date().toISOString().slice(0,10)});
  await call('remove',{model:award.id});
  assert.ok(!(await call('list',{})).some(x=>x.id===award.id));
  console.log('Catálogo global: acesso, rascunho, concorrência, árvore, publicação, cópia e retirada OK');
  const publish=async version=> (await sql("select * from publish_standard_model($1,$2)",[id,version]))[0];
  const v1=(await sql('select id from standard_versions where standard_id=$1',[id]))[0].id;
  const first=await publish(v1);
  assert.equal(first.snapshot.phases.length,6);
  assert.equal(first.status,'active');
  const v2=(await sql("insert into standard_versions(standard_id,organization_id,version,status) values($1,$2,2,'draft') returning id",[id,org]))[0].id;
  await sql("update standard_items set title=title||' (revisado)' where id=$1",[items[0].id]);
  const second=await publish(v2);
  assert.equal(second.version,2);
  assert.notDeepEqual(first.snapshot.phases,second.snapshot.phases);
  const prior=(await sql("select status,snapshot from standard_versions where id=$1",[v1]))[0];
  assert.equal(prior.status,'superseded');
  assert.deepEqual(prior.snapshot,first.snapshot);
  assert.equal((await sql("select id from standard_change_history where standard_id=$1",[id])).length,3);
  console.log('v1 preservada, v2 ativa, trilha de publicação OK');
  const temp=randomUUID();
  await sql("insert into standards(id,organization_id,code,name,created_by) values($1,$2,$3,$3,$4)",[temp,org,randomUUID(),admin]);
  assert.equal((await sql("update standards set status='inactive',name=code where id=$1 returning status",[temp]))[0].status,'inactive');
  assert.equal((await sql("select remove_unused_standard($1) as id",[temp]))[0].id,temp);
  assert.equal((await sql("select id from standards where id=$1 and deleted_at is not null",[temp])).length,1);
  console.log('Postgres: cadastro, reconexão, edição, inativação, exclusão lógica, dependências, autorização OK',phases.length,items.length);

} catch(error){console.error(error.code,error.message.slice(0,180),error.position,error.where?.slice(-150));process.exitCode=1}
finally {await db.query('rollback').catch(()=>{});await db.end();run('pg_ctl','-D',data,'-w','stop')}
