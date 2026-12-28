import { summarize } from './governance.js';
import { randomUUID } from 'node:crypto';
const q = (value) => encodeURIComponent(String(value));
const text = (value, max = 4000) => typeof value === 'string' && value.trim().length >= 2 && value.trim().length <= max;
const safeName = (value) => String(value || 'evidence').replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 160);
const BUCKET = 'integralone-documents';
const MAX_FILE_BYTES = 15 * 1024 * 1024;
function absoluteSignedUrl(value) {
  const raw = String(value || '');
  if (/^https?:\/\//i.test(raw)) return raw;
  const base = String(process.env.SUPABASE_URL || '').replace(/\/$/, '');
  return `${base}${raw.startsWith('/storage/v1/') ? raw : `/storage/v1${raw.startsWith('/') ? raw : `/${raw}`}`}`;
}

function createPortalRoutes({ supabase, readBody, error, failure, requestId, now, portalCookie }) {
  async function context(req) {
    const cookie = (req.headers.cookie || '').split(';').map((x) => x.trim()).find((x) => x.startsWith('integral_portal_access_token='));
    const token = cookie ? decodeURIComponent(cookie.slice('integral_portal_access_token='.length)) : null;
    if (!token) return null;
    try {
      const user = await supabase.currentUser(token);
      const members = await supabase.table(`customer_portal_members?user_id=eq.${q(user.id)}&status=eq.active&select=*`, { token });
      if (members.length !== 1) return null;
      return { token, user, member: members[0] };
    } catch (cause) { console.warn(JSON.stringify({ event: 'portal_session_lookup_failed', status: cause.status || null })); return null; }
  }
  async function requirePortal(req, res) { const current = await context(req); if (!current) { res.setHeader('set-cookie', portalCookie('', 0)); error(res, 401, 'Acesso do portal necessário.', requestId()); return null; } return current; }
  async function projectAllowed(current, projectId) { return Boolean((await supabase.table(`customer_portal_project_access?portal_member_id=eq.${q(current.member.id)}&project_id=eq.${q(projectId)}&organization_id=eq.${q(current.member.organization_id)}&select=id`, { token: current.token }))[0]); }
  async function allowedProjectIds(current) { return (await supabase.table(`customer_portal_project_access?portal_member_id=eq.${q(current.member.id)}&organization_id=eq.${q(current.member.organization_id)}&select=project_id`, { token: current.token })).map((row) => row.project_id).filter(Boolean); }
  async function documentAllowed(current, documentId) {
    const document = (await supabase.table(`documents?id=eq.${q(documentId)}&organization_id=eq.${q(current.member.organization_id)}&client_visible=eq.true&status=neq.archived&select=id,customer_id,project_id`, { token: current.token }))[0];
    if (!document) return null;
    if (document.customer_id === current.member.customer_id) return document;
    return document.project_id && await projectAllowed(current, document.project_id) ? document : null;
  }
  async function audit(current, action, targetType = null, targetId = null, metadata = {}) { await supabase.table('customer_portal_audit', { method: 'POST', token: current.token, prefer: 'return=minimal', body: { organization_id: current.member.organization_id, portal_member_id: current.member.id, user_id: current.user.id, action, target_type: targetType, target_id: targetId, metadata } }); }
  async function targetAllowed(current, body) {
    let task = null;
    if (body.projectId && !await projectAllowed(current, body.projectId)) return false;
    if (body.taskId) { task = (await supabase.table(`project_tasks?id=eq.${q(body.taskId)}&organization_id=eq.${q(current.member.organization_id)}&select=project_id,responsible_user_id`, { token: current.token }))[0]; if (!task || (body.projectId && task.project_id !== body.projectId) || !await projectAllowed(current, task.project_id) || (current.member.role_key === 'operational' && task.responsible_user_id !== current.user.id)) return false; }
    if (body.documentId && !await documentAllowed(current, body.documentId)) return false;
    if (body.eventId) { const event = (await supabase.table(`calendar_events?id=eq.${q(body.eventId)}&organization_id=eq.${q(current.member.organization_id)}&client_visible=eq.true&select=id,client_id,project_id`, { token: current.token }))[0]; if (!event || (event.client_id !== current.member.customer_id && !(event.project_id && await projectAllowed(current, event.project_id)))) return false; }
    return Boolean(body.projectId || body.taskId || body.documentId || body.eventId);
  }
  function filePayload(body) { if (!text(body.fileName, 160) || !text(body.contentType, 120) || typeof body.contentBase64 !== 'string') return null; const content = Buffer.from(body.contentBase64, 'base64'); if (!content.length || content.length > MAX_FILE_BYTES) return null; return { content, fileName: safeName(body.fileName), contentType: body.contentType, size: content.length }; }
  return {
    'POST /api/portal/login': async (req, res) => { const body = await readBody(req); try { const result = await supabase.signIn(String(body.email || '').trim().toLowerCase(), String(body.password || '')); const members = await supabase.table(`customer_portal_members?user_id=eq.${q(result.user.id)}&status=eq.active&select=id,organization_id,customer_id,role_key`, { token: result.access_token }); if (!members[0]) return error(res, 403, 'Usuário sem acesso ao portal.', requestId()); res.setHeader('set-cookie', portalCookie(result.access_token, result.expires_in || 3600)); return json(res, 200, { user: { id: result.user.id, email: result.user.email }, memberships: members }); } catch (cause) { return error(res, cause.status === 400 ? 401 : 503, cause.status === 400 ? 'Credenciais inválidas.' : 'Portal indisponível.', requestId()); } },
    'POST /api/portal/logout': async (req, res) => { const current = await context(req); if (current) { try { await supabase.signOut(current.token); } catch (cause) { console.warn(JSON.stringify({ event: 'portal_logout_failed', status: cause.status || null })); } } res.setHeader('set-cookie', portalCookie('', 0)); return json(res, 200, { ok: true }); },
    'GET /api/portal/dedicated-services': async (req,res) => {
      const current=await requirePortal(req,res);if(!current)return;
      try {
        const services=await supabase.rpc('portal_dedicated_services',{p_org:current.member.organization_id},current.token);
        return json(res,200,{services,canRequestAccess:current.member.role_key==='manager'});
      } catch(cause){return failure(res,cause);}
    },
    'POST /api/portal/access-requests': async (req,res) => {
      const current=await requirePortal(req,res);if(!current)return;
      if(current.member.role_key!=='manager')return error(res,403,'Somente o responsável do cliente pode solicitar acessos.',requestId());
      const body=await readBody(req);
      if(!['access','responsible'].includes(body.kind)||typeof body.email!=='string'||body.email.length>254||!/^\S+@\S+\.\S+$/.test(body.email.trim()))return error(res,400,'Informe o tipo da solicitação e o e-mail.',requestId());
      try {
        const id=await supabase.rpc('request_customer_access',{p_member:current.member.id,p_email:body.email,p_kind:body.kind},current.token);
        return json(res,201,{id,status:'pending'});
      } catch(cause){return failure(res,cause);}
    },
    'GET /api/portal/session': async (req, res) => { const current = await requirePortal(req, res); if (!current) return; await audit(current, 'session_viewed'); return json(res, 200, { user: { id: current.user.id, email: current.user.email }, membership: current.member }); },
    'GET /api/portal/branding': async (req, res) => { const current = await requirePortal(req, res); if (!current) return; try { const branding = (await supabase.table(`organizations?id=eq.${q(current.member.organization_id)}&select=name,display_name,logo_path,primary_color,secondary_color,document_settings`, { token: current.token }))[0] || null; if (branding?.logo_path) { const signed = await supabase.storageSignedUrl(BUCKET, branding.logo_path, 300, current.token); branding.logo_url = absoluteSignedUrl(signed.signedURL || signed.signedUrl); branding.logo_url_expires_in = 300; } return json(res, 200, { branding }); } catch (cause) { return failure(res, cause); } },
    'GET /api/portal/projects': async (req, res) => { const current = await requirePortal(req, res); if (!current) return; try { const access = await supabase.table(`customer_portal_project_access?portal_member_id=eq.${q(current.member.id)}&organization_id=eq.${q(current.member.organization_id)}&select=project_id`, { token: current.token }); const projects = []; for (const row of access) { const project = (await supabase.table(`projects?id=eq.${q(row.project_id)}&organization_id=eq.${q(current.member.organization_id)}&select=*`, { token: current.token }))[0]; if (project) projects.push(project); } await audit(current, 'projects_viewed'); return json(res, 200, { projects }); } catch (cause) { return failure(res, cause); } },
    'GET /api/portal/tasks': async (req, res) => { const current = await requirePortal(req, res); if (!current) return; try { const access = await supabase.table(`customer_portal_project_access?portal_member_id=eq.${q(current.member.id)}&organization_id=eq.${q(current.member.organization_id)}&select=project_id`, { token: current.token }); const tasks = []; for (const row of access) { const filter = current.member.role_key === 'operational' ? `&responsible_user_id=eq.${q(current.user.id)}` : ''; tasks.push(...await supabase.table(`project_tasks?project_id=eq.${q(row.project_id)}&organization_id=eq.${q(current.member.organization_id)}${filter}&select=*`, { token: current.token })); } return json(res, 200, { tasks }); } catch (cause) { return failure(res, cause); } },
    'PATCH /api/portal/tasks/:id/status': async (req, res, params) => { const current = await requirePortal(req, res); if (!current) return; if (current.member.role_key === 'viewer') return error(res, 403, 'Perfil visualizador não pode editar tarefas.', requestId()); const body = await readBody(req); if (!['todo','in_progress','blocked','done','cancelled'].includes(body.status)) return error(res, 400, 'Status inválido.', requestId()); try { const task = (await supabase.table(`project_tasks?id=eq.${q(params.id)}&organization_id=eq.${q(current.member.organization_id)}&select=*`, { token: current.token }))[0]; if (!task || !await projectAllowed(current, task.project_id) || (current.member.role_key === 'operational' && task.responsible_user_id !== current.user.id)) return error(res, 404, 'Tarefa não encontrada.', requestId()); const updated = (await supabase.table(`project_tasks?id=eq.${q(params.id)}&organization_id=eq.${q(current.member.organization_id)}`, { method: 'PATCH', token: current.token, prefer: 'return=representation', body: { status: body.status, completed_at: body.status === 'done' ? now() : null, updated_at: now() } }))[0]; await audit(current, 'task_status_changed', 'task', params.id, { status: body.status }); return json(res, 200, { task: updated }); } catch (cause) { return failure(res, cause); } },
    'GET /api/portal/documents': async (req, res) => { const current = await requirePortal(req, res); if (!current) return; try { const projects = await allowedProjectIds(current); const filters = [`customer_id.eq.${q(current.member.customer_id)}`]; if (projects.length) filters.push(`project_id.in.(${projects.map(q).join(',')})`); const documents = await supabase.table(`documents?organization_id=eq.${q(current.member.organization_id)}&client_visible=eq.true&status=neq.archived&or=(${filters.join(',')})&select=*&order=updated_at.desc`, { token: current.token }); await audit(current, 'documents_viewed'); return json(res, 200, { documents }); } catch (cause) { return failure(res, cause); } },
    'GET /api/portal/events': async (req, res) => { const current = await requirePortal(req, res); if (!current) return; try { const projects = await allowedProjectIds(current); const filters = [`client_id.eq.${q(current.member.customer_id)}`]; if (projects.length) filters.push(`project_id.in.(${projects.map(q).join(',')})`); const events = await supabase.table(`calendar_events?organization_id=eq.${q(current.member.organization_id)}&client_visible=eq.true&status=not.in.(cancelled,archived)&or=(${filters.join(',')})&select=*&order=starts_at.asc`, { token: current.token }); return json(res, 200, { events }); } catch (cause) { return failure(res, cause); } },
    ...Object.fromEntries(['GET','POST'].map(method=>[method+' /api/portal/implementations/:implementationId/items/:itemId/workflow',async(req,res,params)=>{
      const current=await requirePortal(req,res);
      if(!current)return;
      try{
        const body=method==='POST'?await readBody(req):{};
        if(method==='POST'&&!['submit'].includes(body.action))
          return error(res,400,'Ação inválida.',requestId());
        const workflow=await supabase.rpc('iso_requirement_workflow',{p_impl:params.implementationId,p_item:params.itemId,
          p_action:method==='GET'?'read':body.action,p_data:body},current.token);
        return json(res,200,{workflow});
      }catch(cause){
        if(['42501','P0002'].includes(cause.details?.code))return error(res,404,'Requisito indisponível no seu contexto.',requestId());
        return failure(res,cause);
      }
    }])),
    'POST /api/portal/implementations/:implementationId/items/:itemId/response': async (req, res, params) => {
      const current = await requirePortal(req, res); if (!current) return;
      if (current.member.role_key === 'viewer') return error(res, 403, 'Perfil visualizador não pode enviar respostas.', requestId());
      const body = await readBody(req);
      if (!body.response || typeof body.response !== 'object' || Array.isArray(body.response)) return error(res, 400, 'Resposta inválida.', requestId());
      try {
        const implementation = (await supabase.table(`implementations?id=eq.${q(params.implementationId)}&organization_id=eq.${q(current.member.organization_id)}&customer_id=eq.${q(current.member.customer_id)}&status=neq.cancelled&select=id,organization_id,customer_id`, { token: current.token }))[0];
        const item = (await supabase.table(`implementation_items?id=eq.${q(params.itemId)}&implementation_id=eq.${q(params.implementationId)}&organization_id=eq.${q(current.member.organization_id)}&status=neq.archived&select=id,is_required`, { token: current.token }))[0];
        if (!implementation || !item) return error(res, 404, 'Requisito não encontrado.', requestId());
        const hasValue = Object.values(body.response).some((value) => String(value ?? '').trim().length > 0);
        if (item.is_required && !hasValue) return error(res, 400, 'A resposta obrigatória não pode ficar vazia.', requestId());
        const rows = await supabase.table('implementation_item_responses', { method: 'POST', token: current.token, prefer: 'resolution=merge-duplicates,return=representation', body: { implementation_id: implementation.id, organization_id: implementation.organization_id, item_id: item.id, response: body.response, status: 'submitted', answered_by: current.user.id, answered_at: now(), review_comment: null, rejection_reason: null, updated_by: current.user.id, updated_at: now() } });
        await supabase.table(`implementation_items?id=eq.${q(item.id)}&implementation_id=eq.${q(implementation.id)}&organization_id=eq.${q(current.member.organization_id)}`, { method: 'PATCH', token: current.token, prefer: 'return=minimal', body: { execution_status: 'submitted', updated_by: current.user.id, updated_at: now() } });
        await audit(current, 'iso_requirement_response_submitted', 'implementation_item', item.id);
        return json(res, 200, { response: rows[0] });
      } catch (cause) { return failure(res, cause); }
    },
    'POST /api/portal/implementations/:implementationId/items/:itemId/evidence': async (req, res, params) => {
      const current = await requirePortal(req, res); if (!current) return;
      if (current.member.role_key === 'viewer') return error(res, 403, 'Perfil visualizador não pode enviar evidências.', requestId());
      const body = await readBody(req); const file = filePayload(body); if (!file) return error(res, 400, 'Arquivo inválido ou acima do limite de 15 MB.', requestId());
      try {
        const implementation = (await supabase.table(`implementations?id=eq.${q(params.implementationId)}&organization_id=eq.${q(current.member.organization_id)}&customer_id=eq.${q(current.member.customer_id)}&status=neq.cancelled&select=id,organization_id,customer_id`, { token: current.token }))[0];
        const item = (await supabase.table(`implementation_items?id=eq.${q(params.itemId)}&implementation_id=eq.${q(params.implementationId)}&organization_id=eq.${q(current.member.organization_id)}&status=neq.archived&select=id,accepted_extensions`, { token: current.token }))[0];
        if (!implementation || !item) return error(res, 404, 'Requisito não encontrado.', requestId());
        if (item.accepted_extensions?.length && !item.accepted_extensions.some((extension) => file.fileName.toLowerCase().endsWith(String(extension).toLowerCase().replace(/^\./, '')))) return error(res, 400, 'A extensão do arquivo não é aceita para este requisito.', requestId());
        const previous = await supabase.table(`implementation_evidence?implementation_id=eq.${q(implementation.id)}&item_id=eq.${q(item.id)}&organization_id=eq.${q(current.member.organization_id)}&status=neq.archived&select=version&order=version.desc&limit=1`, { token: current.token });
        const version = Number(previous[0]?.version || 0) + 1;
        const path = `${current.member.organization_id}/implementations/${implementation.id}/${item.id}/v${version}-portal-${current.user.id}-${file.fileName}`;
        await supabase.storageUpload(BUCKET, path, file.content, file.contentType, current.token);
        const evidence = (await supabase.table('implementation_evidence', { method: 'POST', token: current.token, prefer: 'return=representation', body: { implementation_id: implementation.id, organization_id: implementation.organization_id, item_id: item.id, question_id: body.questionId || null, description: body.description || null, storage_path: path, file_name: file.fileName, file_size: file.size, mime_type: file.contentType, version, status: 'submitted', uploaded_by: current.user.id, uploaded_at: now() } }))[0];
        await supabase.table(`implementation_items?id=eq.${q(item.id)}&implementation_id=eq.${q(implementation.id)}&organization_id=eq.${q(current.member.organization_id)}`, { method: 'PATCH', token: current.token, prefer: 'return=minimal', body: { execution_status: 'submitted', updated_by: current.user.id, updated_at: now() } });
        await audit(current, 'iso_evidence_submitted', 'implementation_evidence', evidence.id, { implementationId: implementation.id, itemId: item.id, version });
        return json(res, 201, { evidence });
      } catch (cause) { return failure(res, cause); }
    },
    'GET /api/portal/implementations/:implementationId/evidence/:evidenceId/download': async (req, res, params) => {
      const current = await requirePortal(req, res); if (!current) return;
      try {
        const evidence = (await supabase.table(`implementation_evidence?id=eq.${q(params.evidenceId)}&implementation_id=eq.${q(params.implementationId)}&organization_id=eq.${q(current.member.organization_id)}&status=neq.archived&select=id,storage_path,file_name,version,status`, { token: current.token }))[0];
        const implementation = (await supabase.table(`implementations?id=eq.${q(params.implementationId)}&organization_id=eq.${q(current.member.organization_id)}&customer_id=eq.${q(current.member.customer_id)}&status=neq.cancelled&select=id`, { token: current.token }))[0];
        if (!evidence || !implementation) return error(res, 404, 'Evidência não encontrada.', requestId());
        const signed = await supabase.storageSignedUrl(BUCKET, evidence.storage_path, 300, current.token);
        await audit(current, 'iso_evidence_download_requested', 'implementation_evidence', evidence.id, { version: evidence.version });
        return json(res, 200, { url: absoluteSignedUrl(signed.signedURL || signed.signedUrl), expiresIn: 300, fileName: evidence.file_name, version: evidence.version, status: evidence.status });
      } catch (cause) { return failure(res, cause); }
    },
    'GET /api/portal/comments': async (req, res) => { const current = await requirePortal(req, res); if (!current) return; try { return json(res, 200, { comments: await supabase.table(`customer_portal_comments?organization_id=eq.${q(current.member.organization_id)}&portal_member_id=eq.${q(current.member.id)}&select=*&order=created_at.desc`, { token: current.token }) }); } catch (cause) { return failure(res, cause); } },
    'POST /api/portal/comments': async (req, res) => { const current = await requirePortal(req, res); if (!current) return; if (current.member.role_key === 'viewer') return error(res, 403, 'Perfil visualizador não pode enviar comentários.', requestId()); const body = await readBody(req); if (!text(body.body)) return error(res, 400, 'Comentário inválido.', requestId()); try { if (!await targetAllowed(current, body)) return error(res, 404, 'Destino não encontrado.', requestId()); const comment = (await supabase.table('customer_portal_comments', { method: 'POST', token: current.token, prefer: 'return=representation', body: { organization_id: current.member.organization_id, portal_member_id: current.member.id, author_user_id: current.user.id, project_id: body.projectId || null, task_id: body.taskId || null, document_id: body.documentId || null, event_id: body.eventId || null, body: body.body.trim() } }))[0]; await audit(current, 'comment_created', 'comment', comment.id); return json(res, 201, { comment }); } catch (cause) { return failure(res, cause); } },
    'POST /api/portal/evidence': async (req, res) => { const current = await requirePortal(req, res); if (!current) return; if (current.member.role_key === 'viewer') return error(res, 403, 'Perfil visualizador não pode enviar evidências.', requestId()); const body = await readBody(req); const file = filePayload(body); if (!file) return error(res, 400, 'Arquivo inválido ou acima do limite de 15 MB.', requestId()); try { if (!await targetAllowed(current, body)) return error(res, 404, 'Destino não encontrado.', requestId()); const id = randomUUID(); const path = `${current.member.organization_id}/portal/${current.user.id}/${id}-${file.fileName}`; await supabase.storageUpload(BUCKET, path, file.content, file.contentType, current.token); const evidence = (await supabase.table('customer_portal_evidence', { method: 'POST', token: current.token, prefer: 'return=representation', body: { organization_id: current.member.organization_id, portal_member_id: current.member.id, uploaded_by: current.user.id, project_id: body.projectId || null, task_id: body.taskId || null, document_id: body.documentId || null, title: body.title?.trim() || file.fileName, storage_path: path, content_type: file.contentType, file_size: file.size } }))[0]; await audit(current, 'evidence_uploaded', 'evidence', evidence.id); return json(res, 201, { evidence }); } catch (cause) { return failure(res, cause); } },
    'GET /api/portal/documents/:id/download': async (req, res, params) => { const current = await requirePortal(req, res); if (!current) return; try { const doc = await documentAllowed(current, params.id); if (!doc) return error(res, 404, 'Documento não encontrado.', requestId()); const version = (await supabase.table(`document_versions?document_id=eq.${q(doc.id)}&organization_id=eq.${q(current.member.organization_id)}&select=*&order=version.desc&limit=1`, { token: current.token }))[0]; if (!version) return error(res, 404, 'Versão não encontrada.', requestId()); const signed = await supabase.storageSignedUrl(BUCKET, version.storage_path, 300, current.token); await audit(current, 'document_download_requested', 'document', doc.id, { version: version.version }); return json(res, 200, { url: absoluteSignedUrl(signed.signedURL || signed.signedUrl), expiresIn: 300 }); } catch (cause) { return failure(res, cause); } },
    'GET /api/portal/evidence': async (req, res) => { const current = await requirePortal(req, res); if (!current) return; try { return json(res, 200, { evidence: await supabase.table(`customer_portal_evidence?organization_id=eq.${q(current.member.organization_id)}&portal_member_id=eq.${q(current.member.id)}&select=id,project_id,task_id,document_id,title,status,content_type,file_size,created_at,updated_at&order=created_at.desc`, { token: current.token }) }); } catch (cause) { return failure(res, cause); } },
    'GET /api/portal/allocation-adjustments': async (req, res) => { const current = await requirePortal(req, res); if (!current) return; try { const allocations = await supabase.table(`professional_allocations?organization_id=eq.${q(current.member.organization_id)}&customer_id=eq.${q(current.member.customer_id)}&select=id`, { token: current.token }); const ids = allocations.map(item => item.id).filter(Boolean); const adjustments = ids.length ? await supabase.table(`allocation_adjustments?organization_id=eq.${q(current.member.organization_id)}&allocation_id=in.(${ids.map(q).join(',')})&status=eq.approved&select=id,allocation_id,competency_id,bulletin_id,adjustment_type,amount,justification,approved_at,created_at&order=approved_at.desc`, { token: current.token }) : []; return json(res, 200, { adjustments }); } catch (cause) { return failure(res, cause); } },
    'POST /api/portal/allocation-attendance/:id/approve': async (req, res, params) => { const current = await requirePortal(req, res); if (!current) return; if (current.member.role_key !== 'manager') return error(res, 403, 'Apenas o gestor do cliente pode aprovar apontamentos.', requestId()); try { const rows = await supabase.table(`allocation_attendance?id=eq.${q(params.id)}&client_approved_at=is.null&select=*`, { token: current.token }); const row = rows[0]; if (!row) return error(res, 404, 'Apontamento não encontrado ou já aprovado.', requestId()); const allocation = (await supabase.table(`professional_allocations?id=eq.${q(row.allocation_id)}&organization_id=eq.${q(current.member.organization_id)}&customer_id=eq.${q(current.member.customer_id)}&select=id`, { token: current.token }))[0]; if (!allocation) return error(res, 404, 'Apontamento não encontrado para este cliente.', requestId()); const updated = (await supabase.table(`allocation_attendance?id=eq.${q(row.id)}&organization_id=eq.${q(current.member.organization_id)}`, { method: 'PATCH', token: current.token, prefer: 'return=representation', body: { client_approved_by: current.user.id, client_approved_at: now(), updated_at: now() } }))[0]; await audit(current, 'allocation_attendance_client_approved', 'allocation_attendance', row.id); return json(res, 200, { attendance: updated }); } catch (cause) { return failure(res, cause); } },
    'POST /api/portal/measurements/:id/decision': async (req, res, params) => { const current = await requirePortal(req, res); if (!current) return; if (current.member.role_key !== 'manager') return error(res, 403, 'Apenas o gestor do cliente pode decidir sobre medições.', requestId()); const body = await readBody(req); if (!['approve','contest'].includes(body.decision)) return error(res, 400, 'Decisão inválida.', requestId()); try { const row = (await supabase.table(`measurement_competencies?id=eq.${q(params.id)}&organization_id=eq.${q(current.member.organization_id)}&customer_id=eq.${q(current.member.customer_id)}&status=eq.in_review&select=*`, { token: current.token }))[0]; if (!row) return error(res, 404, 'Medição não encontrada ou não está aguardando decisão.', requestId()); const status = body.decision === 'approve' ? 'client_approved' : 'contested'; const updated = (await supabase.table(`measurement_competencies?id=eq.${q(params.id)}&organization_id=eq.${q(current.member.organization_id)}&customer_id=eq.${q(current.member.customer_id)}&status=eq.in_review`, { method: 'PATCH', token: current.token, prefer: 'return=representation', body: { status, approved_by: body.decision === 'approve' ? current.user.id : null, approved_at: body.decision === 'approve' ? now() : null, notes: body.notes?.trim() || row.notes, updated_by: current.user.id, updated_at: now() } }))[0]; await supabase.table('measurement_history', { method: 'POST', token: current.token, prefer: 'return=minimal', body: { competency_id: row.id, organization_id: row.organization_id, action: status, changed_by: current.user.id, snapshot: updated } }); await audit(current, `measurement_${body.decision}`, 'measurement', row.id); return json(res, 200, { measurement: updated }); } catch (cause) { return failure(res, cause); } }
    ,'POST /api/portal/measurements/:id/approve': async (req, res, params) => { const current = await requirePortal(req, res); if (!current) return; if (current.member.role_key !== 'manager') return error(res, 403, 'Apenas o gestor do cliente pode aprovar medições.', requestId()); try { const row = (await supabase.table(`measurement_competencies?id=eq.${q(params.id)}&organization_id=eq.${q(current.member.organization_id)}&customer_id=eq.${q(current.member.customer_id)}&status=eq.in_review&select=*`, { token: current.token }))[0]; if (!row) return error(res, 404, 'Medição não encontrada ou não está aguardando aprovação.', requestId()); const updated = (await supabase.table(`measurement_competencies?id=eq.${q(params.id)}&organization_id=eq.${q(current.member.organization_id)}&customer_id=eq.${q(current.member.customer_id)}&status=eq.in_review`, { method: 'PATCH', token: current.token, prefer: 'return=representation', body: { status: 'client_approved', approved_by: current.user.id, approved_at: now(), updated_by: current.user.id, updated_at: now() } }))[0]; await supabase.table('measurement_history', { method: 'POST', token: current.token, prefer: 'return=minimal', body: { competency_id: row.id, organization_id: row.organization_id, action: 'client_approved', changed_by: current.user.id, snapshot: updated } }); await audit(current, 'measurement_client_approved', 'measurement', row.id); return json(res, 200, { measurement: updated }); } catch (cause) { return failure(res, cause); } }
    ,
    // ISO client journey: same portal scope, enriched only with the persisted
    // implementation hierarchy. The previous route remains compatible; this
    // last declaration is the canonical response consumed by the remodeled UI.
    ...Object.fromEntries(['GET','POST'].map(method=>[method+' /api/portal/implementations/:implementationId/journey',async(req,res,params)=>{
      const id=params.implementationId;
      if(!/^[a-f0-9-]{36}$/i.test(id))return error(res,400,'Identificador inválido.',requestId());
      try {
        const current=await requirePortal(req,res); if(!current)return;
        const {organization_id,customer_id,role_key}=current.member;
        if(role_key==='viewer'&&req.method==='POST')return error(res,403,'Somente leitura.',requestId());
        const [allowed]=await supabase.table('implementations?id=eq.'+q(id)+'&organization_id=eq.'+q(organization_id)+'&customer_id=eq.'+q(customer_id)+'&select=id',{token:current.token});
        if(!allowed)return error(res,404,'Implantação não encontrada.',requestId());
        const data=method==='POST'?await readBody(req):null;
        if(method==='POST'&&(!data?.state||(!['answer','validate','decision'].includes(data.state)&&(!Number.isInteger(data.revision)||!text(data.comment,3000)))))
          return error(res,422,'Informe a ação e um comentário.',requestId());
        let journey;
        try{journey=await supabase.rpc('sgq_guided',{p_id:id,p_data:data},current.token);}
        catch(cause){
          if(cause.details?.code!=='PGRST202'||['answer','validate','decision'].includes(data?.state))throw cause;
          journey=await supabase.rpc('sgq_journey',{p_id:id,p_data:data},current.token);
        }
        return json(res,200,{journey});
      }catch(cause){return failure(res,cause)}
    }])),
    'GET /api/portal/implementations/:implementationId/overview': async (req,res,params)=>{
      const current=await requirePortal(req,res);
      if(!current)return;
      try{
        const raw=await supabase.rpc('read_iso_client_overview',{p_id:params.implementationId},current.token);
        const overview=summarize(raw);
        const scope='implementations?id=eq.'+q(params.implementationId)+'&organization_id=eq.'+q(current.member.organization_id)+'&customer_id=eq.'+q(current.member.customer_id)+'&select=progress,progress_metrics,pre_audit_ready_at';
        const [implementation]=await supabase.table(scope,{token:current.token});
        const basis=implementation?.progress_metrics;
        const advance=basis?.basis==='required_applicable_requirements'
          ? [{name:'Avanço dos requisitos obrigatórios aplicáveis',numerator:basis.completed,denominator:basis.total,percent:basis.total?Number(implementation.progress):null}]
          : [];
        return json(res,200,{
          consultant:raw.consultant,
          metrics:[...advance,...overview.metrics.slice(0,6).filter((_,index)=>index!==1).map(({name,numerator,denominator,percent})=>({name,numerator,denominator,percent}))],
          auditReady:Boolean(implementation?.pre_audit_ready_at),
          clauses:overview.clauses,
          trend:overview.trend.slice(-12),
          evidencePending:[...overview.files,...overview.documents].filter(file=>['submitted','pending','under_review'].includes(file.status)).length,
          overdueTasks:overview.tasks.filter(task=>task.status!=='done'&&task.due&&task.due<new Date().toISOString().slice(0,10)).length,
          upcomingRites:overview.rites.filter(rite=>rite.starts&&!rite.finished&&Date.parse(rite.starts)>Date.now()).length,
          nextMeeting:overview.rites.filter(rite=>rite.starts&&!rite.finished&&Date.parse(rite.starts)>Date.now()).map(rite=>rite.starts).sort()[0]||null
        });
      }catch(cause){
        if(cause.details?.code==='42501')return error(res,404,'Implantação não encontrada.',requestId());
        return failure(res,cause);
      }
    },
    'GET /api/portal/implementations': async (req, res) => {
      const current = await requirePortal(req, res); if (!current) return;
      try {
        const org = q(current.member.organization_id), customer = q(current.member.customer_id);
        const implementations = await supabase.table(`implementations?organization_id=eq.${org}&customer_id=eq.${customer}&status=neq.cancelled&select=id,name,status,source_standard_id,source_standard_version,start_date,due_date,progress,phase_progress,progress_metrics,updated_at&order=updated_at.desc`, { token: current.token });
        const result = [];
        for (const implementation of implementations) {
          const base = `implementation_id=eq.${q(implementation.id)}&organization_id=eq.${org}&status=neq.archived`;
          const [phases, clauses, requirements, items, tasks, documents, standard] = await Promise.all([
            supabase.table(`implementation_phases?${base}&select=id,name,description,sort_order,status&order=sort_order.asc`, { token: current.token }),
            supabase.table(`implementation_clauses?${base}&select=id,phase_id,code,title,description,sort_order,status&order=sort_order.asc`, { token: current.token }),
            supabase.table(`implementation_requirements?${base}&select=id,clause_id,code,title,description,sort_order,status&order=sort_order.asc`, { token: current.token }),
            supabase.table(`implementation_items?${base}&select=id,requirement_id,title,description,status,execution_status,sort_order,response_type,is_required,instructions,expected_document,due_date,responsible_user_id&order=sort_order.asc`, { token: current.token }),
            supabase.table(`implementation_tasks?${base}&status=neq.cancelled&select=id,item_id,title,status,due_date,responsible_user_id&order=due_date.asc.nullslast`, { token: current.token }),
            supabase.table(`implementation_documents?${base}&status=neq.cancelled&select=id,item_id,title,status,due_date,responsible_user_id&order=due_date.asc.nullslast`, { token: current.token }),
            supabase.table(`standards?id=eq.${q(implementation.source_standard_id)}&organization_id=eq.${org}&select=name`, { token: current.token })
          ]);
          const clauseById = new Map(clauses.map(row => [row.id, row]));
          const requirementById = new Map(requirements.map(row => [row.id, row]));
          const itemRows = items.map(item => ({ ...item, phase_id: clauseById.get(requirementById.get(item.requirement_id)?.clause_id)?.phase_id || null, tasks: tasks.filter(task => task.item_id === item.id), documents: documents.filter(document => document.item_id === item.id) }));
          const hierarchy = phases.map(phase => ({ ...phase, clauses: clauses.filter(clause => clause.phase_id === phase.id).map(clause => ({ ...clause, requirements: requirements.filter(requirement => requirement.clause_id === clause.id).map(requirement => ({ ...requirement, items: itemRows.filter(item => item.requirement_id === requirement.id) })) })) }));
          result.push({ ...implementation, standard_name: standard[0]?.name || 'Norma ISO contratada', phases: hierarchy, items: itemRows, tasks, documents });
        }
        await audit(current, 'implementations_viewed');
        return json(res, 200, { implementations: result });
      } catch (cause) { return failure(res, cause); }
    },
  };
}
function json(res, status, body) { res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(body)); }
export { createPortalRoutes };
