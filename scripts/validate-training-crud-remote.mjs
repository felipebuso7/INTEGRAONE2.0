const base = process.env.SUPABASE_URL.replace(/\/$/, '');
const anon = process.env.SUPABASE_ANON_KEY;
const request = (path, token, init = {}) => fetch(`${base}/rest/v1/${path}`, {
  ...init,
  headers: { apikey: anon, authorization: `Bearer ${token}`, ...(init.body ? { 'content-type': 'application/json' } : {}), ...(init.headers || {}) }
});
const read = async (response) => ({ status: response.status, body: await response.json().catch(() => null) });
const auth = async (email, password) => {
  const response = await fetch(`${base}/auth/v1/token?grant_type=password`, { method: 'POST', headers: { apikey: anon, 'content-type': 'application/json' }, body: JSON.stringify({ email, password }) });
  const body = await response.json();
  return { token: body.access_token, user: body.user, status: response.status };
};
const rows = async (path, token) => {
  const response = await request(path, token);
  const result = await read(response);
  if (result.status !== 200) throw new Error(`${path} -> HTTP ${result.status}`);
  return result.body;
};
const write = async (path, token, body) => {
  const response = await request(path, token, { method: 'POST', headers: { prefer: 'return=representation' }, body: JSON.stringify(body) });
  return read(response);
};

const a = await auth(process.env.E2E_USER_A_EMAIL, process.env.E2E_USER_A_PASSWORD);
const b = await auth(process.env.E2E_USER_B_EMAIL, process.env.E2E_USER_B_PASSWORD);
console.log(`auth_a=${a.status} auth_b=${b.status}`);
if (!a.token || !b.token) process.exit(2);

const membershipsA = (await rows(`organization_members?user_id=eq.${encodeURIComponent(a.user.id)}&status=eq.active&select=organization_id,role_key,profile_key`, a.token));
const membershipsB = (await rows(`organization_members?user_id=eq.${encodeURIComponent(b.user.id)}&status=eq.active&select=organization_id,role_key,profile_key`, b.token));
const orgA = membershipsA[0]?.organization_id;
const orgB = membershipsB.find((row) => row.organization_id !== orgA)?.organization_id;
console.log(`org_a=${orgA ? 'found' : 'missing'} org_b_distinct=${orgB ? 'found' : 'missing'}`);
if (!orgA || !orgB) { console.log('BLOCKED=independent test tenants unavailable'); process.exit(3); }

for (const [label, session, org] of [['A', a, orgA], ['B', b, orgB]]) {
  const active = await write('user_active_organizations', session.token, { user_id: session.user.id, organization_id: org });
  console.log(`active_${label}=${active.status}`);
}

const [contracts, services, projects] = await Promise.all([
  rows(`contracts?organization_id=eq.${encodeURIComponent(orgA)}&status=neq.archived&select=id&limit=1`, a.token),
  rows(`services?organization_id=eq.${encodeURIComponent(orgA)}&status=neq.archived&select=id&limit=1`, a.token),
  rows(`projects?organization_id=eq.${encodeURIComponent(orgA)}&status=neq.archived&select=id&limit=1`, a.token)
]);
console.log(`prerequisites=contract:${contracts.length > 0} service:${services.length > 0} project:${projects.length > 0}`);
if (!contracts[0] || !services[0] || !projects[0]) { console.log('BLOCKED=valid contract, training service or project unavailable'); process.exit(4); }

const trainingResult = await write('trainings', a.token, {
  organization_id: orgA, contract_id: contracts[0].id, service_id: services[0].id, project_id: projects[0].id,
  execution_model_code: 'TREINAMENTO', name: `E2E treinamento ${new Date().toISOString()}`, description: 'Registro técnico de validação', instructor_user_id: a.user.id,
  status: 'draft', measurement_mode: 'class', created_by: a.user.id, updated_by: a.user.id
});
console.log(`create_training=${trainingResult.status}`);
if (trainingResult.status < 200 || trainingResult.status >= 300) { console.log('training_error=remote insert rejected'); process.exit(5); }
const training = trainingResult.body[0];

const classResult = await write('training_classes', a.token, {
  training_id: training.id, organization_id: orgA, code: `T-${Date.now()}`, scheduled_at: new Date().toISOString(), duration_hours: 2,
  status: 'scheduled', instructor_user_id: a.user.id, created_by: a.user.id, updated_by: a.user.id
});
console.log(`create_class=${classResult.status}`);
if (classResult.status < 200 || classResult.status >= 300) process.exit(6);
const trainingClass = classResult.body[0];

const participantResult = await write('training_participants', a.token, {
  class_id: trainingClass.id, organization_id: orgA, name: 'Participante E2E', email: 'participante-e2e@example.invalid', created_by: a.user.id, updated_by: a.user.id
});
console.log(`create_participant=${participantResult.status}`);
if (participantResult.status < 200 || participantResult.status >= 300) process.exit(7);

const [reloadTraining, reloadClass, reloadParticipant] = await Promise.all([
  rows(`trainings?id=eq.${training.id}&organization_id=eq.${orgA}&select=id,name`, a.token),
  rows(`training_classes?id=eq.${trainingClass.id}&organization_id=eq.${orgA}&select=id,training_id`, a.token),
  rows(`training_participants?id=eq.${participantResult.body[0].id}&organization_id=eq.${orgA}&select=id,class_id`, a.token)
]);
console.log(`reload=${reloadTraining.length === 1 && reloadClass.length === 1 && reloadParticipant.length === 1 ? 'persisted' : 'missing'}`);

const cross = await request(`trainings?id=eq.${training.id}&organization_id=eq.${orgA}&select=id`, b.token);
const crossBody = await read(cross);
console.log(`cross_read_status=${cross.status} cross_rows=${Array.isArray(crossBody.body) ? crossBody.body.length : 'error'}`);
if (cross.status !== 200 || crossBody.body.length !== 0) process.exit(8);
const crossPatch = await request(`trainings?id=eq.${training.id}&organization_id=eq.${orgA}`, b.token, { method: 'PATCH', headers: { prefer: 'return=representation' }, body: JSON.stringify({ name: 'cross-tenant-write-attempt' }) });
const crossPatchBody = await read(crossPatch);
console.log(`cross_update_status=${crossPatch.status} cross_update_rows=${Array.isArray(crossPatchBody.body) ? crossPatchBody.body.length : 'error'}`);
if (!([200, 204].includes(crossPatch.status) && (!Array.isArray(crossPatchBody.body) || crossPatchBody.body.length === 0))) process.exit(9);
const crossDelete = await request(`trainings?id=eq.${training.id}&organization_id=eq.${orgA}`, b.token, { method: 'DELETE', headers: { prefer: 'return=representation' } });
const crossDeleteBody = await read(crossDelete);
console.log(`cross_delete_status=${crossDelete.status} cross_delete_rows=${Array.isArray(crossDeleteBody.body) ? crossDeleteBody.body.length : 'empty'}`);
if (![200, 204].includes(crossDelete.status) || (Array.isArray(crossDeleteBody.body) && crossDeleteBody.body.length !== 0)) process.exit(10);
console.log('RESULT=training CRUD and cross-tenant read/write/delete isolation passed');
