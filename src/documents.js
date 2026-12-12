const q = (value) => encodeURIComponent(String(value));
const text = (value, max = 180) => typeof value === 'string' && value.trim().length >= 2 && value.trim().length <= max;
const statuses = new Set(['draft', 'pending', 'approved', 'rejected', 'archived']);
const safeName = (value) => String(value || 'arquivo').replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 160);
const BUCKET = 'integralone-documents';
const MAX_FILE_BYTES = 15 * 1024 * 1024;
function absoluteSignedUrl(value) {
  const raw = String(value || '');
  if (/^https?:\/\//i.test(raw)) return raw;
  const base = String(process.env.SUPABASE_URL || '').replace(/\/$/, '');
  return `${base}${raw.startsWith('/storage/v1/') ? raw : `/storage/v1${raw.startsWith('/') ? raw : `/${raw}`}`}`;
}

function createDocumentRoutes({ supabase, requirePermission, requireOrganization, readBody, error, failure, requestId, now }) {
  async function document(current, id) { return (await supabase.table(`documents?id=eq.${q(id)}&organization_id=eq.${q(current.organization.id)}&status=neq.archived&select=*`, { token: current.token }))[0] || null; }
  async function member(current, userId) { return Boolean((await supabase.table(`organization_members?organization_id=eq.${q(current.organization.id)}&user_id=eq.${q(userId)}&status=eq.active&select=user_id`, { token: current.token }))[0]); }
  async function standardLink(current, id) { return Boolean((await supabase.table(`standards?id=eq.${q(id)}&status=neq.archived&or=(organization_id.eq.${q(current.organization.id)},organization_id.is.null)&select=id`, { token: current.token }))[0]); }
  async function versions(current, id) { return supabase.table(`document_versions?document_id=eq.${q(id)}&organization_id=eq.${q(current.organization.id)}&select=*&order=version.desc`, { token: current.token }); }
  function filePayload(body) {
    if (!text(body.fileName, 160) || !text(body.contentType, 120) || typeof body.contentBase64 !== 'string' || !body.contentBase64) return null;
    const content = Buffer.from(body.contentBase64, 'base64');
    if (!content.length || content.length > MAX_FILE_BYTES) return null;
    return { content, fileName: safeName(body.fileName), contentType: body.contentType, size: content.length };
  }
  async function validateLinks(current, body) {
    const rows = {};
    for (const [field, table] of [['customerId', 'customers'], ['contractId', 'contracts'], ['projectId', 'projects'], ['projectTaskId', 'project_tasks'], ['implementationTaskId', 'implementation_tasks']]) {
      if (!body[field]) continue;
      const result = await supabase.table(`${table}?id=eq.${q(body[field])}&organization_id=eq.${q(current.organization.id)}&status=neq.archived&select=*`, { token: current.token });
      if (!result[0]) return field;
      rows[field] = result[0];
    }
    const customerId = body.customerId || rows.contractId?.customer_id || rows.projectId?.client_id;
    if (rows.contractId?.customer_id && customerId && rows.contractId.customer_id !== customerId) return 'customer-contract';
    if (rows.projectId?.client_id && customerId && rows.projectId.client_id !== customerId) return 'customer-project';
    if (rows.projectId?.contract_id && body.contractId && rows.projectId.contract_id !== body.contractId) return 'project-contract';
    if (rows.projectTaskId?.project_id && body.projectId && rows.projectTaskId.project_id !== body.projectId) return 'project-task';
    if (rows.implementationTaskId) {
      const implementation = (await supabase.table(`implementations?id=eq.${q(rows.implementationTaskId.implementation_id)}&organization_id=eq.${q(current.organization.id)}&select=customer_id,project_id,contract_id`, { token: current.token }))[0];
      if (!implementation) return 'implementationTaskId';
      if (customerId && implementation.customer_id !== customerId) return 'customer-implementation';
      if (body.projectId && implementation.project_id && implementation.project_id !== body.projectId) return 'project-implementation';
      if (body.contractId && implementation.contract_id && implementation.contract_id !== body.contractId) return 'contract-implementation';
    }
    if (body.standardId && !await standardLink(current, body.standardId)) return 'standardId';
    if (body.authorUserId && !await member(current, body.authorUserId)) return 'authorUserId';
    return null;
  }
  async function detail(current, row) { return { ...row, versions: await versions(current, row.id) }; }
  return {
    'GET /api/documents': async (req, res) => { const current = await requirePermission(req, res, 'documents.read'); if (!current) return; const organization = await requireOrganization(current, res); if (!organization) return; const url = new URL(req.url, 'http://localhost'); const requestedStatus = url.searchParams.get('status'); const params = [`organization_id=eq.${q(organization.id)}`, requestedStatus ? `status=eq.${q(requestedStatus)}` : 'status=neq.archived', 'select=*', 'order=updated_at.desc']; if (url.searchParams.get('search')) params.push(`title=ilike.*${q(url.searchParams.get('search'))}*`); try { return json(res, 200, { documents: await supabase.table(`documents?${params.join('&')}`, { token: current.token }) }); } catch (cause) { return failure(res, cause); } },
    'GET /api/documents/:id': async (req, res, params) => { const current = await requirePermission(req, res, 'documents.read'); if (!current) return; await requireOrganization(current, res); try { const row = await document(current, params.id); if (!row) return error(res, 404, 'Documento não encontrado.', requestId()); return json(res, 200, { document: await detail(current, row) }); } catch (cause) { return failure(res, cause); } },
    'POST /api/documents': async (req, res, params) => { void params; const current = await requirePermission(req, res, 'documents.manage'); if (!current) return; const organization = await requireOrganization(current, res); if (!organization) return; const body = await readBody(req); if (!text(body.title) || !text(body.classification)) return error(res, 400, 'Título e classificação são obrigatórios.', requestId()); const file = filePayload(body); if (!file) return error(res, 400, 'Arquivo inválido ou acima do limite de 15 MB.', requestId()); try { const invalid = await validateLinks(current, body); if (invalid) return error(res, 400, `Vínculo inválido: ${invalid}.`, requestId()); const author = body.authorUserId || current.user.id; if (!await member(current, author)) return error(res, 400, 'O autor deve pertencer à organização ativa.', requestId()); const doc = (await supabase.table('documents', { method: 'POST', token: current.token, prefer: 'return=representation', body: { organization_id: organization.id, title: body.title.trim(), classification: body.classification.trim(), customer_id: body.customerId || null, contract_id: body.contractId || null, project_id: body.projectId || null, standard_id: body.standardId || null, project_task_id: body.projectTaskId || null, implementation_task_id: body.implementationTaskId || null, client_visible: body.clientVisible === true, author_user_id: author, created_by: current.user.id, updated_by: current.user.id } }))[0]; const path = `${organization.id}/${doc.id}/v1-${file.fileName}`; await supabase.storageUpload(BUCKET, path, file.content, file.contentType, current.token); const version = (await supabase.table('document_versions', { method: 'POST', token: current.token, prefer: 'return=representation', body: { document_id: doc.id, organization_id: organization.id, version: 1, file_name: file.fileName, content_type: file.contentType, file_size: file.size, storage_path: path, created_by: current.user.id } }))[0]; return json(res, 201, { document: await detail(current, { ...doc, current_version: version.version }) }); } catch (cause) { return failure(res, cause); } },
    'POST /api/documents/:id/versions': async (req, res, params) => { const current = await requirePermission(req, res, 'documents.manage'); if (!current) return; const organization = await requireOrganization(current, res); if (!organization) return; const body = await readBody(req); const file = filePayload(body); if (!file) return error(res, 400, 'Arquivo inválido ou acima do limite de 15 MB.', requestId()); try { const existing = await document(current, params.id); if (!existing || existing.status === 'archived') return error(res, 404, 'Documento não encontrado.', requestId()); const path = `${organization.id}/${existing.id}/v${existing.current_version + 1}-${file.fileName}`; await supabase.storageUpload(BUCKET, path, file.content, file.contentType, current.token); const version = (await supabase.table('document_versions', { method: 'POST', token: current.token, prefer: 'return=representation', body: { document_id: existing.id, organization_id: organization.id, version: existing.current_version + 1, file_name: file.fileName, content_type: file.contentType, file_size: file.size, storage_path: path, created_by: current.user.id } }))[0]; const updated = (await supabase.table(`documents?id=eq.${q(existing.id)}&organization_id=eq.${q(organization.id)}`, { method: 'PATCH', token: current.token, prefer: 'return=representation', body: { current_version: version.version, status: 'pending', updated_by: current.user.id, updated_at: now() } }))[0]; return json(res, 201, { document: await detail(current, updated) }); } catch (cause) { return failure(res, cause); } },
    'POST /api/documents/:id/approve': async (req, res, params) => { const current = await requirePermission(req, res, 'documents.approve'); if (!current) return; const organization = await requireOrganization(current, res); if (!organization) return; try { const existing = await document(current, params.id); if (!existing || existing.status === 'archived') return error(res, 404, 'Documento não encontrado.', requestId()); const updated = (await supabase.table(`documents?id=eq.${q(existing.id)}&organization_id=eq.${q(organization.id)}`, { method: 'PATCH', token: current.token, prefer: 'return=representation', body: { status: 'approved', approved_by: current.user.id, approved_at: now(), updated_by: current.user.id, updated_at: now() } }))[0]; return json(res, 200, { document: updated }); } catch (cause) { return failure(res, cause); } },
    'POST /api/documents/:id/archive': async (req, res, params) => { const current = await requirePermission(req, res, 'documents.manage'); if (!current) return; const organization = await requireOrganization(current, res); if (!organization) return; try { const updated = (await supabase.table(`documents?id=eq.${q(params.id)}&organization_id=eq.${q(organization.id)}`, { method: 'PATCH', token: current.token, prefer: 'return=representation', body: { status: 'archived', archived_at: now(), updated_by: current.user.id, updated_at: now() } }))[0]; if (!updated) return error(res, 404, 'Documento não encontrado.', requestId()); return json(res, 200, { document: updated }); } catch (cause) { return failure(res, cause); } },
    'GET /api/documents/:id/download': async (req, res, params) => { const current = await requirePermission(req, res, 'documents.read'); if (!current) return; await requireOrganization(current, res); try { const existing = await document(current, params.id); if (!existing || existing.status === 'archived') return error(res, 404, 'Documento não encontrado.', requestId()); const latest = (await versions(current, existing.id))[0]; if (!latest) return error(res, 404, 'Versão não encontrada.', requestId()); const signed = await supabase.storageSignedUrl(BUCKET, latest.storage_path, 300, current.token); return json(res, 200, { url: absoluteSignedUrl(signed.signedURL || signed.signedUrl), expiresIn: 300 }); } catch (cause) { return failure(res, cause); } }
  };
}
function json(res, status, body) { res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(body)); }
export { createDocumentRoutes };
