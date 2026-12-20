import assert from 'node:assert/strict';
import { test } from 'node:test';

const base=process.env.SUPABASE_URL;
const key=process.env.SUPABASE_ANON_KEY;
const tables=['leads','customers','contracts','contract_items','projects','project_tasks','calendar_events','documents','standards','implementations','trainings','professional_allocations','measurement_competencies','measurement_bulletins'];
async function request(path,token,body,session){
  const response=await fetch(base+path,{
    method:body?'POST':'GET',redirect:'error',signal:AbortSignal.timeout(15000),
    headers:{...(session?{'x-integral-tenant-session':session}:{}),apikey:key,authorization:'Bearer '+token,'content-type':'application/json'},
    body:body?JSON.stringify(body):undefined
  });
  return {status:response.status,data:await response.json().catch(()=>null)};
}
async function read(user,query){
  const r=await request('/rest/v1/'+query,user.token,undefined,user.session);
  assert.ok(r.status===200&&Array.isArray(r.data),query.split('?')[0]+' HTTP '+r.status);
  return r.data;
}
test('Isolamento bilateral de leitura com duas sessões reais',async t=>{
  assert.ok(key&&/^[a-z0-9]{20}$/.test(process.env.SUPABASE_PROJECT_REF)&&base==='https://'+process.env.SUPABASE_PROJECT_REF+'.supabase.co');
  const users=[];
  t.after(async()=>{for(const u of users)assert.equal((await request('/auth/v1/logout?scope=local',u.token,{})).status,204)});
  for(const name of ['A','B']){
    const email=process.env['E2E_USER_'+name+'_EMAIL'],password=process.env['E2E_USER_'+name+'_PASSWORD'];
    assert.ok(email&&password);
    const login=await request('/auth/v1/token?grant_type=password',key,{email,password});
    assert.ok(login.data?.access_token,'login '+name+' HTTP '+login.status);
    const user={name,session:crypto.randomUUID(),token:login.data.access_token,id:login.data.user.id};
    users.push(user);
    const orgs=await read(user,'user_active_organizations?select=organization_id&user_id=eq.'+user.id);
    assert.ok(orgs.length===1&&orgs[0].organization_id);
    user.org=orgs[0].organization_id;
    const memberships=await read(user,'organization_members?select=organization_id&status=eq.active&user_id=eq.'+user.id);
    console.log(name,'vínculos ativos',memberships.length);
    user.memberships=new Set(memberships.map(m=>m.organization_id));assert.ok(memberships.some(m=>m.organization_id===user.org));
  }
  assert.ok(users[0].id!==users[1].id,'Identidades iguais');
  assert.ok(users[0].org!==users[1].org,'Os dois usuários estão no mesmo ambiente ativo');
  for(const user of users){
    const other=users.find(v=>v!==user);
    for(const table of tables)await t.test(user.name+' '+table,async()=>{
      const rows=await read(user,table+'?select=id,organization_id&limit=50');
      const outside=rows.filter(r=>r.organization_id!==user.org);
      if(outside.length)console.log('ESCOPO',user.name,table,'total',rows.length,'fora',outside.length,'sem vínculo ativo',outside.filter(r=>!user.memberships.has(r.organization_id)).length);
      assert.ok(rows.every(r=>r.organization_id===user.org),'Outro tenant na consulta');
      assert.ok(rows[0]?.id,'Sem amostra autorizada');
      const id=rows[0].id;
      const foreign=await read(other,table+'?select=id&id=eq.'+id);
      assert.equal(foreign.length,0,'Registro retornado fora do ambiente ativo');
      assert.equal((await read(user,table+'?select=id&id=eq.'+id)).length,1);
    });
    await t.test(user.name+' Storage privado',async()=>{
      const [version]=await read(user,'document_versions?select=storage_path&organization_id=eq.'+user.org+'&limit=1');
      assert.ok(version?.storage_path,'Nenhum arquivo autorizado para validar');
      const path='/storage/v1/object/sign/integralone-documents/'+version.storage_path.split('/').map(encodeURIComponent).join('/');
      const own=await request(path,user.token,{expiresIn:15},user.session);
      assert.ok(own.status===200&&own.data?.signedURL,'Assinatura própria HTTP '+own.status);
      const denied=await request(path,other.token,{expiresIn:15},other.session);
      assert.ok([400,403,404].includes(denied.status)&&!denied.data?.signedURL,'Assinatura cruzada HTTP '+denied.status);
    });
  }
});
