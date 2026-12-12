const required = ['SUPABASE_URL', 'SUPABASE_ANON_KEY'];
for (const name of required) if (!process.env[name]) throw new Error(`Variável ausente: ${name}`);
const response = await fetch(`${process.env.SUPABASE_URL.replace(/\/$/, '')}/rest/v1/organizations?select=id&limit=1`, { headers: { apikey: process.env.SUPABASE_ANON_KEY, authorization: `Bearer ${process.env.SUPABASE_ANON_KEY}` } });
console.log(JSON.stringify({ status: response.status, ok: response.ok, rows: response.ok ? (await response.json()).length : undefined }));
if (!response.ok) process.exitCode = 1;
