const base = process.env.SUPABASE_URL.replace(/\/$/, '');
const anon = process.env.SUPABASE_ANON_KEY;
const request = (path, token, method = 'GET', body) => fetch(`${base}/rest/v1/${path}`, {
  method,
  headers: { apikey: anon, authorization: `Bearer ${token}`, ...(body === undefined ? {} : { 'content-type': 'application/json', prefer: 'return=representation' }) },
  body: body === undefined ? undefined : JSON.stringify(body)
});
const result = async (response) => ({ status: response.status, body: await response.json().catch(() => null) });
const auth = async (email, password) => {
  const response = await fetch(`${base}/auth/v1/token?grant_type=password`, { method: 'POST', headers: { apikey: anon, 'content-type': 'application/json' }, body: JSON.stringify({ email, password }) });
  const body = await response.json();
  return { status: response.status, token: body.access_token, user: body.user };
};
const mustCreate = async (label, path, token, body) => {
  const response = await request(path, token, 'POST', body);
  const outcome = await result(response);
  console.log(`${label}=${outcome.status}`);
  if (outcome.status < 200 || outcome.status >= 300 || !outcome.body?.[0]) {
    console.log(`${label}_error=${JSON.stringify(outcome.body?.message || outcome.body?.hint || outcome.body?.details || 'remote insert rejected')}`);
    process.exit(10);
  }
  return outcome.body[0];
};

const session = await auth(process.env.E2E_USER_A_EMAIL, process.env.E2E_USER_A_PASSWORD);
console.log(`auth=${session.status}`);
if (!session.token) process.exit(2);
const membershipsResponse = await request(`organization_members?user_id=eq.${encodeURIComponent(session.user.id)}&status=eq.active&select=organization_id,role_key,profile_key`, session.token);
const memberships = (await result(membershipsResponse)).body || [];
const organizationId = memberships[0]?.organization_id;
const role = memberships[0]?.profile_key || memberships[0]?.role_key;
console.log(`organization=${organizationId ? 'found' : 'missing'} role=${role || 'missing'}`);
if (!organizationId || !['admin', 'manager'].includes(role)) process.exit(3);

const category = await mustCreate('category', 'service_categories', session.token, {
  organization_id: organizationId, name: `E2E Treinamentos ${Date.now()}`, code: `E2E-TR-${Date.now()}`,
  created_by: session.user.id, updated_by: session.user.id
});
const service = await mustCreate('service', 'services', session.token, {
  organization_id: organizationId, category_id: category.id, code: `E2E-SRV-${Date.now()}`, name: `E2E Treinamento ${Date.now()}`,
  description: 'Serviço criado para validação real da cadeia de treinamentos.', billing_unit: 'hour', periodicity: 'one_time', default_term_days: 1,
  reference_price: 100, minimum_price: 80, status: 'active', execution_model_code: 'TREINAMENTO', created_by: session.user.id, updated_by: session.user.id
});
const customer = await mustCreate('customer', 'customers', session.token, {
  organization_id: organizationId, legal_name: `Cliente E2E ${Date.now()}`, trade_name: 'Cliente E2E', contact_name: 'Contato E2E',
  email: 'cliente-e2e@example.invalid', responsible_user_id: session.user.id, status: 'active', converted_by: session.user.id
});
const contract = await mustCreate('contract', 'contracts', session.token, {
  organization_id: organizationId, customer_id: customer.id, contract_number: `E2E-${Date.now()}`, start_date: new Date().toISOString().slice(0, 10),
  status: 'active', notes: 'Contrato criado para validação real da cadeia.', created_by: session.user.id, updated_by: session.user.id
});
const item = await mustCreate('contract_item', 'contract_items', session.token, {
  organization_id: organizationId, contract_id: contract.id, service_id: service.id, quantity: 1, reference_unit_price: 100,
  minimum_unit_price: 80, discount_amount: 0, final_unit_price: 100, line_total: 100, status: 'active', created_by: session.user.id, updated_by: session.user.id
});
const project = await mustCreate('project', 'projects', session.token, {
  organization_id: organizationId, client_id: customer.id, contract_id: contract.id, name: `Projeto E2E Treinamento ${Date.now()}`,
  description: 'Projeto criado para validação real da cadeia.', responsible_user_id: session.user.id, status: 'planned', created_by: session.user.id, updated_by: session.user.id
});
const training = await mustCreate('training', 'trainings', session.token, {
  organization_id: organizationId, contract_id: contract.id, service_id: service.id, project_id: project.id, execution_model_code: 'TREINAMENTO',
  name: `Treinamento E2E ${Date.now()}`, description: 'Treinamento criado para validação real.', instructor_user_id: session.user.id, status: 'draft', measurement_mode: 'class',
  created_by: session.user.id, updated_by: session.user.id
});
const trainingClass = await mustCreate('class', 'training_classes', session.token, {
  training_id: training.id, organization_id: organizationId, code: `T-${Date.now()}`, scheduled_at: new Date().toISOString(), duration_hours: 2,
  status: 'scheduled', instructor_user_id: session.user.id, created_by: session.user.id, updated_by: session.user.id
});
const participant = await mustCreate('participant', 'training_participants', session.token, {
  class_id: trainingClass.id, organization_id: organizationId, name: 'Participante E2E', email: 'participante-e2e@example.invalid', created_by: session.user.id, updated_by: session.user.id
});

const reload = await request(`trainings?id=eq.${training.id}&organization_id=eq.${organizationId}&select=id,name`, session.token);
const reloadResult = await result(reload);
console.log(`reload=${reloadResult.status}:${Array.isArray(reloadResult.body) && reloadResult.body.length === 1 ? 'persisted' : 'missing'}`);
console.log(`chain=category:${Boolean(category.id)} service:${Boolean(service.id)} customer:${Boolean(customer.id)} contract:${Boolean(contract.id)} item:${Boolean(item.id)} project:${Boolean(project.id)} training:${Boolean(training.id)} class:${Boolean(trainingClass.id)} participant:${Boolean(participant.id)}`);
