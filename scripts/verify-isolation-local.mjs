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
const db = new pg.Client({host:'127.0.0.1',database:'postgres',user:'postgres',password,port,ssl:false});
const sql = async (s,p)=> (await db.query(s,p)).rows;
try {
  await db.connect();
  await sql('begin');
  await sql('create role authenticated; create role anon; create schema auth;'+userDDL+uid+'grant usage on schema auth to authenticated;');
  for (const n of ['001','002','003','014','024','079']) {
    let s=migration(n);
    if(n==='014') s=s.replace(/^drop policy if exists .*;$/gmi,'');
    if(n==='024') s=s.slice(s.indexOf('create table if not exists public.customer_portal_members'),s.indexOf('create table if not exists public.customer_portal_comments'))+
      s.slice(s.indexOf('create or replace function public.portal_member_for_org'),s.indexOf('alter table public.customer_portal_comments'))+
      s.slice(s.indexOf('create policy portal_members_self_read'),s.indexOf('create policy portal_comments_read'))+
      s.slice(s.indexOf('create policy projects_portal_read'),s.indexOf('create policy calendar_events_portal_read'));
    assert.doesNotMatch(s,/^\s*(drop|truncate|delete from)\b/im);
    await sql(s);
  }
  await sql('grant select,insert,update on all tables in schema public to authenticated');
  const both=randomUUID(), a=randomUUID(), b=randomUUID(), tab=randomUUID(), second=randomUUID();
  await sql('insert into auth.users(id) values($1)',[both]);
  const seed = async(org,create)=>{
    const customer=randomUUID(),project=randomUUID(),client=randomUUID(),member=randomUUID();
    if(create){
      await sql('insert into public.organizations(id,name,slug,created_by) values($1,$2,$2,$3)',[org,randomUUID(),both]);
      await sql("insert into organization_members(organization_id,user_id,role_key) values($1,$2,'manager')",[org,both]);
    }
    await sql('insert into customers(id,organization_id,legal_name,responsible_user_id,converted_by) values($1,$2,$3,$4,$4)',[customer,org,randomUUID(),both]);
    await sql('insert into projects(id,organization_id,client_id,name,responsible_user_id,created_by,updated_by) values($1,$2,$3,$4,$5,$5,$5)',[project,org,customer,randomUUID(),both]);
    await sql('insert into project_tasks(organization_id,project_id,title,responsible_user_id,created_by,updated_by) values($1,$2,$3,$4,$4,$4)',[org,project,randomUUID(),both]);
    await sql('insert into auth.users(id) values($1)',[client]);
    await sql("insert into customer_portal_members(id,organization_id,customer_id,user_id,role_key,created_by,updated_by) values($1,$2,$3,$4,'viewer',$5,$5)",[member,org,customer,client,both]);
    await sql('insert into customer_portal_project_access(organization_id,portal_member_id,project_id,created_by) values($1,$2,$3,$4)',[org,member,project,both]);
    return {project,customer,client,member};
  };
  const A=await seed(a,true), C=await seed(a,false), B=await seed(b,true);
  await sql('insert into user_active_organizations(user_id,organization_id) values($1,$2)',[both,a]);
  const asUser=async(user,sid)=>{
    await sql('set local role authenticated');
    await sql("select set_config('request.jwt.claim.sub',$1,true),set_config('request.headers',$2,true)",[user,JSON.stringify({'x-integral-tenant-session':sid})]);
  };
  await asUser(both,tab);
  assert.equal((await sql('select id from projects where organization_id=$1',[b])).length,1);
  console.log('Before: B visible from A under original 014 policies');
  await sql('reset role');
  for(const n of ['097','098','097','098']) await sql(migration(n));
  const switchTo=async(target,expected)=>assert.equal((await sql('select switch_integral_tenant($1,$2) as id',[target,expected]))[0].id,target);
  const check=async(org,foreign,expected)=>{
    assert.equal((await sql('select active_org_id() as id'))[0].id,org);
    for(const table of ['customers','projects','project_tasks']){
      const rows=await sql('select organization_id from '+table);
      assert.equal(rows.length,expected);
      assert.ok(rows.every(row=>row.organization_id===org));
    }
    assert.equal((await sql('select id from projects where id=$1',[foreign])).length,0);
    assert.equal((await sql('update projects set name=name where id=$1 returning id',[foreign])).length,0);
  };
  await asUser(both,second);await switchTo(a,a);
  await asUser(both,tab);await switchTo(a,a);await check(a,B.project,2);
  await switchTo(b,a);await check(b,A.project,1);
  await asUser(both,second);await check(a,B.project,2);
  await asUser(both,tab);await switchTo(a,b);await check(a,B.project,2);
  await sql('savepoint denied');
  await assert.rejects(switchTo(randomUUID(),a),{code:'42501'});
  await sql('rollback to savepoint denied');
  await sql('reset role');
  assert.equal((await sql("select id from audit_events where event_type='active_organization_changed'")).length,2);
  await sql('insert into customer_portal_project_access(organization_id,portal_member_id,project_id,created_by) values($1,$2,$3,$4)',[a,A.member,C.project,both]);
  for(const client of [A,B,C]){
    await asUser(client.client,randomUUID());
    assert.deepEqual(await sql('select id from projects'),[{id:client.project}]);
    assert.deepEqual(await sql('select project_id from project_tasks'),[{project_id:client.project}]);
    assert.equal((await sql('update projects set name=name returning id')).length,0);
  }
  console.log('PostgreSQL: A/B/A, two tabs, cross ID/read/write, three portal viewers, stale project grant, audit OK');
} catch(error){console.error(error.code,error.message.slice(0,180));process.exitCode=1}
finally {await db.query('rollback').catch(()=>{});await db.end();run('pg_ctl','-D',data,'-w','stop')}
