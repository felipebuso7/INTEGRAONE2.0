import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
const {SUPABASE_URL:url,SUPABASE_ANON_KEY:key}=process.env;
assert.equal(url,'https://ovqjsrtjfonacmegjpzp.supabase.co');
const sessions=[];
process.env.NODE_ENV='test';
const {server}=await import('../src/server.js');
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const origin='http://127.0.0.1:'+server.address().port;
async function send(u,path,body){
 const r=await fetch(url+path,{method:body?'POST':'GET',redirect:'error',signal:AbortSignal.timeout(12000),
 headers:{apikey:key,authorization:'Bearer '+(u.token||key),'x-integral-tenant-session':u.sid,
 'Content-Type':typeof body==='string'?'text/plain':'application/json'},
 body:typeof body==='string'?body:JSON.stringify(body)});
 return {status:r.status,data:await r.json().catch(()=>null)};
}
async function read(u,q){
 const r=await send(u,'/rest/v1/'+q);
 assert.equal(r.status,200,q.split('?')[0]+' HTTP '+r.status);
 return r.data;
}
async function change(u,id){
 const r=await send(u,'/rest/v1/rpc/switch_integral_tenant',{target:id,expected:u.org});
 assert.equal(r.status,200,'troca HTTP '+r.status);
 u.org=id;
 assert.equal(await read(u,'rpc/active_org_id'),id);
}
try{
 for(const label of ['A','B']){
  const u={sid:randomUUID(),label};
  const r=await send(u,'/auth/v1/token?grant_type=password',{email:process.env['E2E_USER_'+label+'_EMAIL'],password:process.env['E2E_USER_'+label+'_PASSWORD']});
  assert.equal(r.status,200);
  u.token=r.data.access_token;sessions.push(u);
  u.initial=u.org=await read(u,'rpc/active_org_id');
  u.orgs=await read(u,'organization_members?select=organization_id,role_key,organizations(name)&status=eq.active&user_id=eq.'+r.data.user.id);
 }
 for(const u of sessions){

  const other=sessions.find(x=>x!==u);
  const m=u.orgs.find(x=>['admin','operational'].includes(x.role_key)&&/\bE2E\b/i.test(x.organizations?.name)&&!other.orgs.some(y=>y.organization_id===x.organization_id))
  ;
  assert.ok(m,'Sem ambiente E2E exclusivo com acesso operacional '+u.label);
  await change(u,m.organization_id);
  const [customer]=await read(u,'customers?select=id&organization_id=eq.'+u.org+'&limit=1');
  assert.ok(customer?.id);u.id=customer.id;
  if(!m.organizations.name.includes('E2E'))throw Error('Ambiente inválido');
  if(process.env.ALLOW_E2E_STORAGE==='existing-document'){
   const [version]=await read(u,'document_versions?select=storage_path&organization_id=eq.'+u.org+'&limit=1');
   assert.ok(version?.storage_path.startsWith(u.org+'/'));
   u.path='integralone-documents/'+version.storage_path.split('/').map(encodeURIComponent).join('/');
   continue;
  }
  const prefix=u.org+'/qa-isolamento/';
  const objects=await send(u,'/storage/v1/object/list/integralone-documents',{prefix,limit:1});
  assert.equal(objects.status,200);
  const prior=objects.data.find(x=>/^[0-9a-f-]{36}\.txt$/.test(x.name));
  u.path='integralone-documents/'+prefix+(prior?.name||randomUUID()+'.txt');
  if(!prior){
   assert.equal(process.env.ALLOW_E2E_STORAGE,'yes');
   const result=await send(u,'/storage/v1/object/'+u.path,'Verificação de isolamento '+new Date().toISOString());
   assert.ok([200,201].includes(result.status),'upload '+u.label+' HTTP '+result.status);
  }
 }
 for(const u of sessions){
  assert.ok(sessions[0].org!==sessions[1].org);
  for(const owner of sessions){
   const own=u===owner;
   const rows=await read(u,'customers?select=id&id=eq.'+owner.id);
   assert.equal(rows.length,own?1:0);
   const detail=await fetch(origin+'/api/crm/customers/'+owner.id,{
    headers:{cookie:'integral_access_token='+encodeURIComponent(u.token),'x-integral-tenant-session':u.sid},
    redirect:'error',signal:AbortSignal.timeout(15000)});
   console.log(u.label,'→',owner.label,'API HTTP',detail.status);
   assert.equal(detail.status,own?200:404);
   if(own)assert.ok((await detail.json()).customer?.id===owner.id);
   const r=await send(u,'/storage/v1/object/sign/'+owner.path,{expiresIn:15});
   console.log(u.label,'→',owner.label,'clientes',rows.length,'Storage HTTP',r.status);
   assert.ok(own?r.status===200&&r.data?.signedURL:[400,403,404].includes(r.status)&&!r.data?.signedURL);
  }
 }
}finally{
 server.close();
 for(const u of sessions){
  try{if(u.initial&&u.org!==u.initial)await change(u,u.initial)}
  finally{await send(u,'/auth/v1/logout?scope=local',{})}
 }
}
