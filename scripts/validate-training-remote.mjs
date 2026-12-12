const base = process.env.SUPABASE_URL.replace(/\/$/, '');
const anon = process.env.SUPABASE_ANON_KEY;
const request = (path, token = anon, init = {}) => fetch(`${base}/rest/v1/${path}`, {
  ...init,
  headers: { apikey: anon, authorization: `Bearer ${token}`, ...(init.headers || {}) }
});

async function authenticate(email, password) {
  const response = await fetch(`${base}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: { apikey: anon, 'content-type': 'application/json' },
    body: JSON.stringify({ email, password })
  });
  const body = await response.json().catch(() => ({}));
  return { status: response.status, token: body.access_token, user: body.user };
}

for (const [label, email, password] of [
  ['A', process.env.E2E_USER_A_EMAIL, process.env.E2E_USER_A_PASSWORD],
  ['B', process.env.E2E_USER_B_EMAIL, process.env.E2E_USER_B_PASSWORD]
]) {
  const session = await authenticate(email, password);
  console.log(`${label}:auth=${session.status}`);
  if (!session.token) continue;
  for (const table of ['trainings', 'training_classes', 'training_participants', 'training_materials', 'training_evidences', 'training_certificates']) {
    const response = await request(`${table}?select=id&limit=1`, session.token);
    console.log(`${label}:${table}=${response.status}`);
  }
  const memberships = await request(`organization_members?user_id=eq.${encodeURIComponent(session.user.id)}&select=organization_id,role_key,profile_key,status`, session.token);
  console.log(`${label}:memberships=${memberships.status}`);
  if (memberships.ok) {
    const rows = await memberships.json();
    console.log(`${label}:membership_count=${rows.length}`);
    for (const row of rows.filter((item) => item.status === 'active').slice(0, 2)) {
      for (const table of ['contracts', 'services', 'projects']) {
        const select = table === 'services' ? 'id,execution_model_code' : 'id';
        const dependency = await request(`${table}?organization_id=eq.${encodeURIComponent(row.organization_id)}&select=${select}&limit=1`, session.token);
        console.log(`${label}:${table}:${dependency.status}`);
      }
    }
  }
}
