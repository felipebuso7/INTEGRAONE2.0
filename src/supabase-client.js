import { AsyncLocalStorage } from 'node:async_hooks';

const sessionScope = new AsyncLocalStorage();
export function withTenantSession(id, callback) { return sessionScope.run(id, callback); }
function requestHeaders(token) {
  const headers = { apikey: anonKey, authorization: 'Bearer ' + (token || anonKey) };
  const session = sessionScope.getStore();
  if (session && token) headers['x-integral-tenant-session'] = session;
  return headers;
}
const required = ['SUPABASE_URL', 'SUPABASE_ANON_KEY'];
for (const name of required) {
  if (!process.env[name]) throw new Error(`SUPABASE_CONFIG_MISSING:${name}`);
}

const baseUrl = process.env.SUPABASE_URL.replace(/\/$/, '');
const anonKey = process.env.SUPABASE_ANON_KEY;
const requestTimeoutMs = Number(process.env.SUPABASE_REQUEST_TIMEOUT_MS || 10000);

async function request(path, options = {}) {
  const read = (options.method ?? 'GET') === 'GET';
  try {
    return await requestOnce(path, options);
  } catch (cause) {
    const transient = [500, 502, 503, 504].includes(cause.status)
      || ['ECONNRESET', 'EAI_AGAIN', 'UND_ERR_SOCKET'].includes(cause.cause?.code);
    if (!read || !transient || cause.code === 'SUPABASE_TIMEOUT') throw cause;
    console.warn(JSON.stringify({ event: 'supabase_read_retry', status: cause.status ?? null }));
    await new Promise(resolve => setTimeout(resolve, 200));
    return requestOnce(path, options);
  }
}

async function requestOnce(path, { token, method = 'GET', body, prefer } = {}) {
  const headers = requestHeaders(token);
  if (body !== undefined) headers['content-type'] = 'application/json';
  if (prefer) headers.prefer = prefer;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), requestTimeoutMs);
  let response;
  try {
    response = await fetch(`${baseUrl}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), signal: controller.signal });
  } catch (cause) {
    if (cause?.name === 'AbortError') {
      const error = new Error('Supabase request timed out.');
      error.status = 503;
      error.code = 'SUPABASE_TIMEOUT';
      error.path = path;
      error.method = method;
      throw error;
    }
    throw cause;
  } finally {
    clearTimeout(timer);
  }
  const text = await response.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  if (!response.ok) {
    const error = new Error(data?.message || data?.error_description || data?.error || `Supabase request failed (${response.status})`);
    error.status = response.status;
    error.details = data;
    error.path = path;
    error.method = method;
    throw error;
  }
  return data;
}

async function storageRequest(path, { token, method = 'GET', body, contentType, prefer } = {}) {
  const headers = requestHeaders(token);
  if (body !== undefined && contentType) headers['content-type'] = contentType;
  if (prefer) headers.prefer = prefer;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), requestTimeoutMs);
  let response;
  try {
    response = await fetch(`${baseUrl}${path}`, { method, headers, body, signal: controller.signal });
  } catch (cause) {
    if (cause?.name === 'AbortError') {
      const error = new Error('Supabase Storage request timed out.');
      error.status = 503;
      error.code = 'SUPABASE_STORAGE_TIMEOUT';
      error.path = path;
      error.method = method;
      throw error;
    }
    throw cause;
  } finally {
    clearTimeout(timer);
  }
  const text = await response.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  if (!response.ok) { const error = new Error(data?.message || data?.error || `Supabase Storage request failed (${response.status})`); error.status = response.status; error.details = data; throw error; }
  return data;
}

export const supabase = {
  async signIn(email, password) { return request('/auth/v1/token?grant_type=password', { method: 'POST', body: { email, password } }); },
  async requestPasswordReset(email, redirectTo) { return request('/auth/v1/recover', { method: 'POST', body: { email, redirect_to: redirectTo } }); },
  async signOut(token) { return request('/auth/v1/logout', { method: 'POST', token }); },
  async currentUser(token) { return request('/auth/v1/user', { token }); },
  async updateUser(token, password) { return request('/auth/v1/user', { method: 'PUT', token, body: { password } }); },
  async table(path, options = {}) {
    const table=path.split('?')[0];
    const documents=table==='implementation_documents';
    const tasks=table==='implementation_tasks';
    if(documents || tasks){
      const field=documents?'review_state':'archived_at';
      path=path.replace(/([?&]select=)([^&]+)/,(_,key,cols)=>{
        const names=cols.split(',');
        return key+cols+(names.includes('status')&&!names.includes(field)?','+field:'');
      });
    }
    const rows=await request(`/rest/v1/${path}`, options);
    if(!Array.isArray(rows)||(!documents&&!tasks))return rows;
    return rows.map(row=>{
      if(documents && row.review_state)return {...row,status:row.review_state};
      if(tasks && row.status==='cancelled' && row.archived_at)return {...row,status:'archived'};
      return row;
    });
  },
  async rpc(name, body, token) { return request(`/rest/v1/rpc/${name}`, { method: 'POST', token, body }); },
  async storageUpload(bucket, path, content, contentType, token) { return storageRequest(`/storage/v1/object/${encodeURIComponent(bucket)}/${path.split('/').map(encodeURIComponent).join('/')}`, { method: 'POST', token, body: content, contentType, prefer: 'return=representation' }); },
  async storageDownload(bucket, path, token) { const headers = requestHeaders(token); const controller = new AbortController(); const timer = setTimeout(() => controller.abort(), requestTimeoutMs); let response; try { response = await fetch(`${baseUrl}/storage/v1/object/${encodeURIComponent(bucket)}/${path.split('/').map(encodeURIComponent).join('/')}`, { headers, signal: controller.signal }); } catch (cause) { if (cause?.name === 'AbortError') { const error = new Error('Supabase Storage request timed out.'); error.status = 503; error.code = 'SUPABASE_STORAGE_TIMEOUT'; throw error; } throw cause; } finally { clearTimeout(timer); } if (!response.ok) { const error = new Error(`Supabase Storage request failed (${response.status})`); error.status = response.status; throw error; } return Buffer.from(await response.arrayBuffer()); },
  async storageSignedUrl(bucket, path, expiresIn, token) { return storageRequest(`/storage/v1/object/sign/${encodeURIComponent(bucket)}/${path.split('/').map(encodeURIComponent).join('/')}`, { method: 'POST', token, body: JSON.stringify({ expiresIn }), contentType: 'application/json' }); }
};
