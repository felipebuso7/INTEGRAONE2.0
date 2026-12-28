import { auditPlanPdf } from './iso-audit-pdf.js';
import { consultantOverview } from './iso-overview.js';
import {summarize} from './governance.js';
const q = (value) => encodeURIComponent(String(value));
const text = (value, max = 180) => typeof value === 'string' && value.trim().length >= 2 && value.trim().length <= max;
const statuses = new Set(['pending', 'in_progress', 'blocked', 'waiting_customer', 'completed', 'cancelled']);
const taskStatuses = new Set(['todo', 'in_progress', 'blocked', 'done', 'cancelled', 'archived']);
const itemStatuses = new Set(['not_started', 'in_progress', 'awaiting_customer', 'awaiting_consultant', 'submitted', 'needs_correction', 'approved', 'completed', 'blocked', 'archived']);
const responseStatuses = new Set(['draft', 'submitted', 'approved', 'rejected', 'completed']);
const responseTypes = new Set(['text_short', 'text_long', 'date', 'number', 'select', 'checklist', 'upload', 'approval']);
const questionStatuses = new Set(['not_started', 'in_progress', 'awaiting_evidence', 'in_review', 'needs_correction', 'approved', 'completed', 'blocked']);
const actionPlanStatuses = new Set(['planned', 'in_progress', 'pending_validation', 'completed', 'cancelled']);
const priorities = new Set(['low', 'normal', 'high', 'urgent']);
const riteTypes = new Set(['kickoff','scope_analysis','planning','critical_analysis','internal_audit','pre_audit','stage_1','stage_2','meeting','document_review','follow_up','phase_closure']);
const EVIDENCE_BUCKET = 'integralone-documents';
function absoluteSignedUrl(value) {
  const raw = String(value || '');
  if (/^https?:\/\//i.test(raw)) return raw;
  const base = String(process.env.SUPABASE_URL || '').replace(/\/$/, '');
  return `${base}${raw.startsWith('/storage/v1/') ? raw : `/storage/v1${raw.startsWith('/') ? raw : `/${raw}`}`}`;
}

function createImplementationRoutes({ supabase, requirePermission, requireOrganization, readBody, error, failure, requestId, now }) {
  // A sessão pode expor a chave persistida do catálogo de perfis, enquanto
  // algumas rotas legadas ainda usam os aliases curtos. Os dois formatos
  // precisam compartilhar o mesmo escopo tenant-wide autorizado.
  const tenantWideRoles = new Set(['admin', 'manager', 'operational', 'master_admin', 'organization_admin']);
  const scopedRoles = new Set(['consultant', 'auditor', 'project_manager']);
  async function canAccessImplementation(current, implementation) {
    if (!implementation || implementation.organization_id !== current.organization.id) return false;
    if (tenantWideRoles.has(current.role)) return true;
    if (!scopedRoles.has(current.role)) return false;
    if (implementation.responsible_user_id === current.user.id) return true;
    try {
      const [direct, profileAssignments] = await Promise.all([
        supabase.table(`implementation_assignments?implementation_id=eq.${q(implementation.id)}&organization_id=eq.${q(current.organization.id)}&user_id=eq.${q(current.user.id)}&status=eq.active&select=id`, { token: current.token }),
        supabase.table(`organization_profile_assignments?organization_id=eq.${q(current.organization.id)}&user_id=eq.${q(current.user.id)}&profile_code=eq.${q(current.role)}&status=eq.active&select=id`, { token: current.token })
      ]);
      if (direct.length) return true;
      if (!profileAssignments.length) return false;
      const assignmentIds = profileAssignments.map((row) => row.id).join(',');
      const scopes = await supabase.table(`organization_profile_assignment_scopes?organization_id=eq.${q(current.organization.id)}&assignment_id=in.(${assignmentIds})&select=customer_id,project_id`, { token: current.token });
      return scopes.some((scope) => (scope.customer_id && scope.customer_id === implementation.customer_id) || (scope.project_id && scope.project_id === implementation.project_id));
    } catch {
      // Fail closed when the scope catalog is unavailable; tenant isolation must not
      // degrade to a broad read during a migration or API outage.
      return false;
    }
  }
  async function getImplementation(current, id) {
    const row = (await supabase.table(`implementations?id=eq.${q(id)}&organization_id=eq.${q(current.organization.id)}&select=*`, { token: current.token }))[0] || null;
    return await canAccessImplementation(current, row) ? row : null;
  }
  async function member(current, userId) { return Boolean((await supabase.table(`organization_members?organization_id=eq.${q(current.organization.id)}&user_id=eq.${q(userId)}&status=eq.active&select=user_id`, { token: current.token }))[0]); }
  async function addProgress(current, rows) {
    if (!rows.length) return [];
    const ids = rows.map((x) => x.id).join(',');
    const [items, tasks, documents, responses] = await Promise.all([
      // implementation_items is linked to a phase through the copied
      // requirement/clause hierarchy; phase_id belongs to implementation_tasks
      // in the current schema and must not be requested from this table.
      supabase.table(`implementation_items?organization_id=eq.${q(current.organization.id)}&implementation_id=in.(${ids})&execution_status=neq.archived&select=id,implementation_id,execution_status`, { token: current.token }),
      supabase.table(`implementation_tasks?organization_id=eq.${q(current.organization.id)}&implementation_id=in.(${ids})&status=not.in.(cancelled,archived)&select=implementation_id,item_id,status`, { token: current.token }),
      supabase.table(`implementation_documents?organization_id=eq.${q(current.organization.id)}&implementation_id=in.(${ids})&status=not.in.(cancelled,archived)&select=implementation_id,item_id,status`, { token: current.token }),
      supabase.table(`implementation_item_responses?organization_id=eq.${q(current.organization.id)}&implementation_id=in.(${ids})&select=implementation_id,item_id,status`, { token: current.token })
    ]);
    return rows.map((row) => {
      const ownItems = items.filter((x) => x.implementation_id === row.id);
      const completed = ownItems.filter((item) => {
        const response = responses.find((x) => x.implementation_id === row.id && x.item_id === item.id);
        const ownTasks = tasks.filter((x) => x.implementation_id === row.id && x.item_id === item.id);
        const ownDocuments = documents.filter((x) => x.implementation_id === row.id && x.item_id === item.id);
        return ['approved', 'completed'].includes(item.execution_status) || ['approved', 'completed'].includes(response?.status) || (ownTasks.length > 0 && ownTasks.every((x) => x.status === 'done')) || (ownDocuments.length > 0 && ownDocuments.every((x) => x.status === 'approved'));
      }).length;
      const ownTasks = tasks.filter((x) => x.implementation_id === row.id);
      const phases = ownItems.reduce((acc, item) => { const key = item.phase_id || 'sem_fase'; const phaseItems = acc[key] || { total: 0, completed: 0 }; phaseItems.total += 1; const response = responses.find((x) => x.implementation_id === row.id && x.item_id === item.id); const itemTasks = tasks.filter((task) => task.implementation_id === row.id && task.item_id === item.id); const itemDocuments = documents.filter((doc) => doc.implementation_id === row.id && doc.item_id === item.id); const isCompleted = ['approved', 'completed'].includes(item.execution_status) || ['approved', 'completed'].includes(response?.status) || (itemTasks.length > 0 && itemTasks.every((task) => task.status === 'done')) || (itemDocuments.length > 0 && itemDocuments.every((doc) => doc.status === 'approved')); if (isCompleted) phaseItems.completed += 1; acc[key] = phaseItems; return acc; }, {});
      const phaseProgress = Object.fromEntries(Object.entries(phases).map(([key, value]) => [key, { ...value, progress: value.total ? Math.round(value.completed * 100 / value.total * 100) / 100 : 0 }]));
      return { ...row, item_count: ownItems.length, completed_item_count: completed, task_count: ownTasks.length, completed_task_count: ownTasks.filter((x) => x.status === 'done').length, progress: Number.isFinite(Number(row.progress)) ? Number(row.progress) : (ownItems.length ? Math.round(completed * 100 / ownItems.length * 100) / 100 : 0), phase_progress: row.phase_progress && Object.keys(row.phase_progress).length ? row.phase_progress : phaseProgress, progress_metrics: row.progress_metrics || {} };
    });
  }
  async function item(current, implementationId, itemId) {
    if (!await getImplementation(current, implementationId)) return null;
    return (await supabase.table(`implementation_items?id=eq.${q(itemId)}&implementation_id=eq.${q(implementationId)}&organization_id=eq.${q(current.organization.id)}&status=neq.archived&select=*`, { token: current.token }))[0] || null;
  }
  async function implementationDocument(current, implementationId, documentId) {
    if (!await getImplementation(current, implementationId)) return null;
    return (await supabase.table(`implementation_documents?id=eq.${q(documentId)}&implementation_id=eq.${q(implementationId)}&organization_id=eq.${q(current.organization.id)}&status=not.in.(cancelled,archived)&select=*`, { token: current.token }))[0] || null;
  }
  async function implementationEvent(current, implementationId, eventId) {
    if (!await getImplementation(current, implementationId)) return null;
    return (await supabase.table(`implementation_events?id=eq.${q(eventId)}&implementation_id=eq.${q(implementationId)}&organization_id=eq.${q(current.organization.id)}&select=*`, { token: current.token }))[0] || null;
  }
  async function eventHistory(current, event, action, before, after) {
    await supabase.table('implementation_event_history', { method: 'POST', token: current.token, prefer: 'return=minimal', body: { event_id: event.id, implementation_id: event.implementation_id, organization_id: current.organization.id, action, before_state: before || null, after_state: after || null, changed_by: current.user.id } });
  }
  async function scheduleDocumentReview(current, implementation, document) {
    if (!document.next_review_date) return null;
    const responsible = document.responsible_user_id || implementation.responsible_user_id;
    if (!responsible || !await member(current, responsible)) return null;
    const startsAt = `${document.next_review_date}T09:00:00-03:00`;
    const endsAt = `${document.next_review_date}T10:00:00-03:00`;
    const origin = `iso_document_review:${document.id}`;
    const existing = (await supabase.table(`calendar_events?organization_id=eq.${q(current.organization.id)}&origin=eq.${q(origin)}&starts_at=eq.${q(startsAt)}&status=neq.archived&select=id`, { token: current.token }))[0];
    if (existing) return existing;
    const periodicity = document.review_periodicity || 'none';
    const rule = { monthly: 'FREQ=MONTHLY;INTERVAL=1', quarterly: 'FREQ=MONTHLY;INTERVAL=3', semiannual: 'FREQ=MONTHLY;INTERVAL=6', annual: 'FREQ=YEARLY;INTERVAL=1' }[periodicity] || null;
    const row = (await supabase.table('calendar_events', { method: 'POST', token: current.token, prefer: 'return=representation', body: { organization_id: current.organization.id, title: `Revisar documento: ${document.title}`, description: 'Revisão programada do documento ISO.', event_type: 'ritual', starts_at: startsAt, ends_at: endsAt, timezone: 'America/Sao_Paulo', status: 'scheduled', visibility_scope: 'consulting', client_id: implementation.customer_id, contract_id: implementation.contract_id || null, service_id: implementation.service_id || null, implementation_id: implementation.id, phase_id: document.phase_id || null, responsible_user_id: responsible, rite_type: 'document_review', rite_status: 'planned', periodicity, recurrence_rule: rule, recurrence_until: rule ? `${Number(document.next_review_date.slice(0, 4)) + 5}-12-31` : null, origin, created_by: current.user.id, updated_by: current.user.id } }))[0];
    if (row) {
      await supabase.table('calendar_event_occurrences?on_conflict=event_id,occurrence_starts_at', { method: 'POST', token: current.token, prefer: 'resolution=merge-duplicates,return=minimal', body: { organization_id: current.organization.id, event_id: row.id, occurrence_starts_at: row.starts_at, occurrence_ends_at: row.ends_at, status: row.status, created_by: current.user.id, updated_by: current.user.id } });
    }
    return row || null;
  }
  async function documentHistory(current, document, action, before, after, version = null) {
    await supabase.table('implementation_document_history', { method: 'POST', token: current.token, prefer: 'return=minimal', body: { implementation_document_id: document.id, implementation_id: document.implementation_id, organization_id: current.organization.id, version, action, before_state: before || null, after_state: after || null, changed_by: current.user.id } });
  }
  async function recalculate(current, implementationId) {
    const result = await supabase.rpc('recalculate_implementation_progress', { p_implementation_id: implementationId }, current.token);
    return Array.isArray(result) ? result[0] : result;
  }
  async function preAuditKit(current, implementationId, filters = {}) {
    const organization = current.organization;
    const implementation = await getImplementation(current, implementationId);
    if (!implementation) return null;
    const [phases, clauses, requirements, items, responses, documents, evidence, events, minutes, historyRows, nonconformities, customerRows, standardRows] = await Promise.all([
      supabase.table(`implementation_phases?implementation_id=eq.${q(implementationId)}&organization_id=eq.${q(organization.id)}&status=neq.archived&select=id,name,sort_order,status`, { token: current.token }),
      supabase.table(`implementation_clauses?implementation_id=eq.${q(implementationId)}&organization_id=eq.${q(organization.id)}&status=neq.archived&select=id,phase_id,code,title,sort_order`, { token: current.token }),
      supabase.table(`implementation_requirements?implementation_id=eq.${q(implementationId)}&organization_id=eq.${q(organization.id)}&status=neq.archived&select=id,clause_id,code,title,sort_order,status`, { token: current.token }),
      supabase.table(`implementation_items?implementation_id=eq.${q(implementationId)}&organization_id=eq.${q(organization.id)}&status=neq.archived&execution_status=neq.archived&select=*`, { token: current.token }),
      supabase.table(`implementation_item_responses?implementation_id=eq.${q(implementationId)}&organization_id=eq.${q(organization.id)}&select=item_id,status,response,review_comment,answered_by,answered_at,reviewed_by,reviewed_at`, { token: current.token }),
      supabase.table(`implementation_documents?implementation_id=eq.${q(implementationId)}&organization_id=eq.${q(organization.id)}&status=not.in.(cancelled,archived)&select=id,item_id,title,status,due_date,responsible_user_id,version,updated_at`, { token: current.token }),
      supabase.table(`implementation_evidence?implementation_id=eq.${q(implementationId)}&organization_id=eq.${q(organization.id)}&status=neq.archived&select=id,item_id,file_name,version,status,uploaded_by,uploaded_at,reviewed_by,reviewed_at,review_comment`, { token: current.token }),
      supabase.table(`implementation_events?implementation_id=eq.${q(implementationId)}&organization_id=eq.${q(organization.id)}&status=neq.cancelled&select=id,event_type,title,starts_at,ends_at,status,minutes_status,agenda_event_id`, { token: current.token }),
      supabase.table(`implementation_event_minutes?implementation_id=eq.${q(implementationId)}&organization_id=eq.${q(organization.id)}&select=id,event_id,version,status,approved_by,approved_at,created_at`, { token: current.token }),
      supabase.table(`implementation_history?implementation_id=eq.${q(implementationId)}&organization_id=eq.${q(organization.id)}&select=*&order=changed_at.desc`, { token: current.token }),
      supabase.table(`implementation_nonconformities?implementation_id=eq.${q(implementationId)}&organization_id=eq.${q(organization.id)}&status=neq.cancelled&select=*`, { token: current.token }),
      supabase.table(`customers?id=eq.${q(implementation.customer_id)}&organization_id=eq.${q(organization.id)}&select=id,legal_name,trade_name`, { token: current.token }),
      supabase.table(`standards?id=eq.${q(implementation.source_standard_id)}&organization_id=eq.${q(organization.id)}&select=id,name,code,version`, { token: current.token })
    ]);
    const clauseById = new Map(clauses.map(row => [row.id, row]));
    const requirementById = new Map(requirements.map(row => [row.id, row]));
    const phaseById = new Map(phases.map(row => [row.id, row]));
    const responseByItem = new Map(responses.map(row => [row.item_id, row]));
    const completed = item => {
      if (['approved', 'completed'].includes(item.execution_status)) return true;
      const response = responseByItem.get(item.id)?.status;
      return ['approved', 'completed'].includes(response);
    };
    const enriched = items.map(item => { const requirement = requirementById.get(item.requirement_id); const clause = requirement && clauseById.get(requirement.clause_id); const phase = clause && phaseById.get(clause.phase_id); const itemDocuments = documents.filter(row => row.item_id === item.id); const itemEvidence = evidence.filter(row => row.item_id === item.id); const response = responseByItem.get(item.id) || null; const isComplete = completed(item) || itemDocuments.length > 0 && itemDocuments.every(row => row.status === 'approved') || itemEvidence.some(row => row.status === 'approved'); return { ...item, response, phase_id: phase?.id || null, phase_name: phase?.name || 'Sem fase', clause_id: clause?.id || null, clause_title: clause?.title || null, requirement_title: requirement?.title || null, documents: itemDocuments, evidence: itemEvidence, is_complete: isComplete }; });
    const filtered = enriched.filter(item => (!filters.phaseId || item.phase_id === filters.phaseId) && (!filters.clauseId || item.clause_id === filters.clauseId) && (!filters.status || item.execution_status === filters.status) && (!filters.responsibleUserId || item.responsible_user_id === filters.responsibleUserId));
    const counts = filtered.reduce((acc, item) => { const key = item.execution_status || 'not_started'; acc[key] = (acc[key] || 0) + 1; if (item.due_date && item.due_date < new Date().toISOString().slice(0, 10) && !item.is_complete) acc.overdue += 1; if (item.is_complete) acc.completed += 1; return acc; }, { overdue: 0, completed: 0 });
    const mandatoryPending = enriched.filter(item => item.is_required && !item.is_complete && item.execution_status !== 'archived');
    const nextSteps = enriched.filter(item => !item.is_complete && item.execution_status !== 'archived').sort((a, b) => String(a.due_date || '9999-12-31').localeCompare(String(b.due_date || '9999-12-31'))).slice(0, 10);
    return { implementation: { ...implementation, customer: customerRows[0] || null, standard: standardRows[0] || null }, scope: { customerId: implementation.customer_id, organizationId: organization.id, projectId: implementation.project_id || null }, phases, clauses, requirements, items: filtered, allItems: enriched, documents, approvedDocuments: documents.filter(row => row.status === 'approved'), pendingDocuments: documents.filter(row => row.status !== 'approved'), evidence, events, minutes, history: historyRows, risks: nonconformities.filter(row => row.severity === 'major' || row.severity === 'critical'), pendingIssues: nonconformities.filter(row => row.status !== 'closed'), counts, mandatoryPending, nextSteps, readyForAudit: implementation.pre_audit_ready === true, canMarkReady: mandatoryPending.length === 0 };
  }
  function filePayload(body) {
    if (!body.fileContentBase64 || !text(body.fileName, 180)) return null;
    const content = Buffer.from(body.fileContentBase64, 'base64');
    if (!content.length || content.length > 15 * 1024 * 1024) return null;
    return { content, fileName: body.fileName.trim(), contentType: body.contentType || 'application/octet-stream', size: content.length };
  }
  async function history(current, implementationId, entityType, entityId, beforeState, afterState, action) {
    await supabase.table('implementation_history', { method: 'POST', token: current.token, prefer: 'return=minimal', body: { implementation_id: implementationId, organization_id: current.organization.id, entity_type: entityType, entity_id: entityId, action, before_state: beforeState || null, after_state: afterState || null, changed_by: current.user.id } });
  }
  async function requiredItemReady(current, implementationId, row, nextStatus) {
    if (!['approved', 'completed'].includes(nextStatus)) return;
    if (row.response_type === 'date' && !row.due_date) throw Object.assign(new Error('Defina a data prevista antes de concluir este item.'), { status: 400 });
    const responses = await supabase.table(`implementation_item_responses?implementation_id=eq.${q(implementationId)}&item_id=eq.${q(row.id)}&organization_id=eq.${q(current.organization.id)}&select=response,status`, { token: current.token });
    const response = responses[0];
    const hasResponse = response && response.response && Object.values(response.response).some((value) => String(value ?? '').trim().length > 0);
    if (row.is_required && ['text_short', 'text_long', 'date', 'number', 'select', 'approval'].includes(row.response_type) && !hasResponse) throw Object.assign(new Error('Preencha a resposta obrigatória antes de concluir este item.'), { status: 400 });
    if (row.response_type === 'checklist') {
      const tasks = await supabase.table(`implementation_tasks?implementation_id=eq.${q(implementationId)}&item_id=eq.${q(row.id)}&organization_id=eq.${q(current.organization.id)}&status=neq.cancelled&select=status,is_required`, { token: current.token });
      if (tasks.some((task) => task.is_required && task.status !== 'done')) throw Object.assign(new Error('Conclua os itens obrigatórios do checklist antes de finalizar.'), { status: 400 });
    }
    if (row.response_type === 'upload' || row.evidence_required) {
      const evidence = await supabase.table(`implementation_evidence?implementation_id=eq.${q(implementationId)}&item_id=eq.${q(row.id)}&organization_id=eq.${q(current.organization.id)}&status=eq.approved&select=id`, { token: current.token });
      if (!evidence.length) throw Object.assign(new Error('Envie e aguarde a aprovação do arquivo obrigatório antes de concluir este item.'), { status: 400 });
    }
  }
  return {
    ...Object.fromEntries(['GET','POST'].map(method=>[method+' /api/implementations/:implementationId/governance',async(req,res,params)=>{
      const id=params.implementationId;
      if(!/^[a-f0-9-]{36}$/i.test(id))return error(res,400,'Identificador inválido.',requestId());
      try {
        const current=await requirePermission(req,res,req.method==='POST'?'implementations.manage':'implementations.read');
        if(!current||!await requireOrganization(current,res))return;
        const [imp]=await supabase.table('implementations?id=eq.'+q(id)+'&organization_id=eq.'+q(current.organization.id)+'&select=*',{token:current.token});
        if(!await canAccessImplementation(current,imp))return error(res,404,'Implantação não encontrada.',requestId());
        const data=method==='POST'?await readBody(req):null;
        if(method==='POST'&&(!data?.kind||!text(data.comment,3000)||!/^[a-f0-9-]{36}$/i.test(data.request)))
          return error(res,422,'Informe a ação e um comentário.',requestId());
        const center=summarize(await supabase.rpc('sgq_center',{p_id:id,p:data},current.token));
        return json(res,200,{center});
      }catch(cause){return failure(res,cause)}
    }])),
    ...Object.fromEntries(['GET','POST'].map(method=>[method+' /api/implementations/:implementationId/journey',async(req,res,params)=>{
      const id=params.implementationId;
      if(!/^[a-f0-9-]{36}$/i.test(id))return error(res,400,'Identificador inválido.',requestId());
      try {
        const current=await requirePermission(req,res,req.method==='POST'?'implementations.manage':'implementations.read');
        if(!current||!await requireOrganization(current,res))return;
        const [imp]=await supabase.table('implementations?id=eq.'+q(id)+'&organization_id=eq.'+q(current.organization.id)+'&select=*',{token:current.token});
        if(!await canAccessImplementation(current,imp))return error(res,404,'Implantação não encontrada.',requestId());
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
    'GET /api/implementations/:implementationId/pre-audit-kit': async (req, res, params) => {
      const current = await requirePermission(req, res, 'implementations.read'); if (!current) return;
      const organization = await requireOrganization(current, res); if (!organization) return;
      const url = new URL(req.url, 'http://localhost');
      try { const kit = await preAuditKit(current, params.implementationId, { phaseId: url.searchParams.get('phaseId'), clauseId: url.searchParams.get('clauseId'), status: url.searchParams.get('status'), responsibleUserId: url.searchParams.get('responsibleUserId') }); if (!kit) return error(res, 404, 'Implantação não encontrada.', requestId()); return json(res, 200, { kit }); } catch (cause) { return failure(res, cause); }
    },
    'POST /api/implementations/:implementationId/pre-audit-kit/ready': async (req, res, params) => {
      const current = await requirePermission(req, res, 'implementations.manage'); if (!current) return;
      const organization = await requireOrganization(current, res); if (!organization) return;
      try { const result = await supabase.rpc('mark_implementation_pre_audit_ready', { p_implementation_id: params.implementationId }, current.token); const updated = Array.isArray(result) ? result[0] : result; await history(current, params.implementationId, 'implementation', params.implementationId, null, updated, 'pre_audit_ready'); return json(res, 200, { implementation: updated, readyForAudit: true }); } catch (cause) { return failure(res, cause); }
    },
    ...Object.fromEntries(['GET','POST'].map(method=>[method+' /api/implementations/:id/audits',async(req,res,params)=>{
      const current=await requirePermission(req,res,method==='GET'?'implementations.read':'implementations.manage');
      if(!current||!await requireOrganization(current,res))return;
      try{
        if(!await getImplementation(current,params.id))return error(res,404,'Implantação indisponível.',requestId());
        const query=new URL(req.url,'http://localhost').searchParams;
        const body=method==='POST'?await readBody(req):{audit:query.get('audit')};
        const action=method==='POST'?body.action:body.audit?'read':'list';
        if(method==='POST'&&!['create','plan','finding','pac','implement','verify'].includes(action))
          return error(res,400,'Ação de auditoria inválida.',requestId());
        const result=await supabase.rpc('iso_audit_operation',{p_implementation:params.id,p_action:action,p_data:body},current.token);
        if(method==='GET'&&action==='read'&&query.get('format')==='pdf'){
          if(!result.plan)return error(res,404,'Plano de auditoria não cadastrado.',requestId());
          const document=await auditPlanPdf(result.audit,result.plan);
          res.writeHead(200,{'Content-Type':'application/pdf','Content-Disposition':'attachment; filename="plano-de-auditoria.pdf"','Cache-Control':'private, no-store'});
          return res.end(document);
        }
        return json(res,200,{result});
      }catch(cause){
        if(['42501','P0002'].includes(cause.details?.code))return error(res,404,'Auditoria indisponível neste contexto.',requestId());
        return failure(res,cause);
      }
    }])),
    'GET /api/implementations/:id/operational': async (req, res, params) => {
      const current = await requirePermission(req, res, 'implementations.read'); if (!current) return;
      const organization = await requireOrganization(current, res); if (!organization) return;
      try {
        const implementation = await getImplementation(current, params.id); if (!implementation) return error(res, 404, 'Implantação não encontrada.', requestId());
        const [phases, clauses, requirements, items, tasks, documents, responses, evidence, historyRows, questions, nonconformities, actionPlans, approvals, customerRows, standardRows, contractRows, profileRows] = await Promise.all([
          supabase.table(`implementation_phases?implementation_id=eq.${q(params.id)}&organization_id=eq.${q(organization.id)}&status=neq.archived&select=*&order=sort_order.asc`, { token: current.token }),
          supabase.table(`implementation_clauses?implementation_id=eq.${q(params.id)}&organization_id=eq.${q(organization.id)}&status=neq.archived&select=id,phase_id`, { token: current.token }),
          supabase.table(`implementation_requirements?implementation_id=eq.${q(params.id)}&organization_id=eq.${q(organization.id)}&status=neq.archived&select=id,clause_id`, { token: current.token }),
          supabase.table(`implementation_items?implementation_id=eq.${q(params.id)}&organization_id=eq.${q(organization.id)}&execution_status=neq.archived&select=*`, { token: current.token }),
          supabase.table(`implementation_tasks?implementation_id=eq.${q(params.id)}&organization_id=eq.${q(organization.id)}&status=neq.cancelled&select=*`, { token: current.token }),
          supabase.table(`implementation_documents?implementation_id=eq.${q(params.id)}&organization_id=eq.${q(organization.id)}&status=neq.cancelled&select=*`, { token: current.token }),
          supabase.table(`implementation_item_responses?implementation_id=eq.${q(params.id)}&organization_id=eq.${q(organization.id)}&select=*`, { token: current.token }),
          supabase.table(`implementation_evidence?implementation_id=eq.${q(params.id)}&organization_id=eq.${q(organization.id)}&status=neq.archived&select=id,item_id,file_name,file_size,mime_type,version,status,uploaded_at,review_comment`, { token: current.token }),
          supabase.table(`implementation_history?implementation_id=eq.${q(params.id)}&organization_id=eq.${q(organization.id)}&select=action,entity_type,entity_id,changed_at&order=changed_at.desc`, { token: current.token }),
          supabase.table(`implementation_questions?implementation_id=eq.${q(params.id)}&organization_id=eq.${q(organization.id)}&select=*&order=created_at.asc`, { token: current.token }),
          supabase.table(`implementation_nonconformities?implementation_id=eq.${q(params.id)}&organization_id=eq.${q(organization.id)}&select=*&order=created_at.desc`, { token: current.token }),
          supabase.table(`implementation_action_plans?implementation_id=eq.${q(params.id)}&organization_id=eq.${q(organization.id)}&select=*&order=due_date.asc.nullslast,created_at.asc`, { token: current.token }),
          supabase.table(`implementation_approvals?implementation_id=eq.${q(params.id)}&organization_id=eq.${q(organization.id)}&select=*&order=created_at.desc`, { token: current.token }),
          supabase.table(`customers?id=eq.${q(implementation.customer_id)}&organization_id=eq.${q(organization.id)}&select=id,legal_name,trade_name`, { token: current.token }),
          supabase.table(`standards?id=eq.${q(implementation.source_standard_id)}&organization_id=eq.${q(organization.id)}&select=id,name,code,version`, { token: current.token }),
          implementation.contract_id ? supabase.table(`contracts?id=eq.${q(implementation.contract_id)}&organization_id=eq.${q(organization.id)}&select=id,contract_number`, { token: current.token }) : [],
          implementation.responsible_user_id ? supabase.table(`user_profiles?user_id=eq.${q(implementation.responsible_user_id)}&select=user_id,display_name`, { token: current.token }) : []
        ]);
        const clausePhase = new Map(clauses.map(row => [row.id, row.phase_id]));
        const requirementPhase = new Map(requirements.map(row => [row.id, clausePhase.get(row.clause_id)]));
        const phaseName = new Map(phases.map(row => [row.id, row.name]));
        const mappedItems = items.map(row => ({ ...row, phase_id: requirementPhase.get(row.requirement_id) || null, phase_name: phaseName.get(requirementPhase.get(row.requirement_id)) || 'Sem fase' }));
        const context = { customer: customerRows[0] || null, standard: standardRows[0] || null, contract: contractRows[0] || null, responsible: profileRows[0] || null };
        const currentPhase = phases.find(phase => mappedItems.some(item => item.phase_id === phase.id && !['approved', 'completed', 'archived'].includes(item.execution_status))) || phases[phases.length - 1] || null;
        const nextItem = mappedItems.find(item => item.execution_status === 'needs_correction') || mappedItems.find(item => ['awaiting_customer', 'awaiting_consultant'].includes(item.execution_status)) || mappedItems.find(item => !['approved', 'completed', 'archived'].includes(item.execution_status)) || null;
        return json(res, 200, { implementation: (await addProgress(current, [implementation]))[0], context, phases, items: mappedItems, clauses, requirements, currentPhaseId: currentPhase?.id || null, nextItemId: nextItem?.id || null, tasks, documents, responses, evidence, questions, nonconformities, actionPlans, approvals, history: historyRows });
      } catch (cause) { return failure(res, cause); }
    },
    'GET /api/implementations/:implementationId/events': async (req, res, params) => {
      const current = await requirePermission(req, res, 'implementations.read'); if (!current) return; const organization = await requireOrganization(current, res); if (!organization) return;
      try { const implementation = await getImplementation(current, params.implementationId); if (!implementation) return error(res, 404, 'Implantação não encontrada.', requestId()); const [events, participants, minutes, attachments, historyRows] = await Promise.all([supabase.table(`implementation_events?implementation_id=eq.${q(params.implementationId)}&organization_id=eq.${q(organization.id)}&select=*&order=starts_at.asc`, { token: current.token }), supabase.table(`implementation_event_participants?implementation_id=eq.${q(params.implementationId)}&organization_id=eq.${q(organization.id)}&select=*`, { token: current.token }), supabase.table(`implementation_event_minutes?implementation_id=eq.${q(params.implementationId)}&organization_id=eq.${q(organization.id)}&select=*&order=version.desc`, { token: current.token }), supabase.table(`implementation_event_attachments?implementation_id=eq.${q(params.implementationId)}&organization_id=eq.${q(organization.id)}&select=id,event_id,file_name,content_type,file_size,uploaded_by,uploaded_at`, { token: current.token }), supabase.table(`implementation_event_history?implementation_id=eq.${q(params.implementationId)}&organization_id=eq.${q(organization.id)}&select=*&order=changed_at.desc`, { token: current.token })]); return json(res, 200, { events, participants, minutes, attachments, history: historyRows }); } catch (cause) { return failure(res, cause); }
    },
    'POST /api/implementations/:implementationId/events': async (req, res, params) => {
      const current = await requirePermission(req, res, 'implementations.manage'); if (!current) return; const organization = await requireOrganization(current, res); if (!organization) return; const body = await readBody(req);
      if (!text(body.title) || !riteTypes.has(body.eventType) || !body.startsAt || !body.responsibleUserId) return error(res, 400, 'Tipo, título, data e responsável são obrigatórios.', requestId());
      try {
        const implementation = await getImplementation(current, params.implementationId); if (!implementation) return error(res, 404, 'Implantação não encontrada.', requestId());
        if (!await member(current, body.responsibleUserId)) return error(res, 400, 'Responsável inválido para a organização.', requestId());
        if (body.phaseId) { const phase = await supabase.table(`implementation_phases?id=eq.${q(body.phaseId)}&implementation_id=eq.${q(params.implementationId)}&organization_id=eq.${q(organization.id)}&status=neq.archived&select=id`, { token: current.token }); if (!phase[0]) return error(res, 400, 'Fase inválida para a implantação.', requestId()); }
        const starts = new Date(body.startsAt); const ends = body.endsAt ? new Date(body.endsAt) : new Date(starts.getTime() + 60 * 60 * 1000); if (!Number.isFinite(starts.getTime()) || !Number.isFinite(ends.getTime()) || ends <= starts) return error(res, 400, 'Período do rito inválido.', requestId());
        const calendar = (await supabase.table('calendar_events', { method: 'POST', token: current.token, prefer: 'return=representation', body: { organization_id: organization.id, title: body.title.trim(), description: body.objective || body.description || null, event_type: 'ritual', starts_at: starts.toISOString(), ends_at: ends.toISOString(), timezone: body.timezone || 'America/Sao_Paulo', status: 'scheduled', visibility_scope: 'consulting', client_id: implementation.customer_id, contract_id: implementation.contract_id || null, service_id: implementation.service_id || null, implementation_id: implementation.id, phase_id: body.phaseId || null, responsible_user_id: body.responsibleUserId, rite_type: body.eventType, rite_status: 'planned', origin: 'implementation_rite', created_by: current.user.id, updated_by: current.user.id } }))[0];
        const event = (await supabase.table('implementation_events', { method: 'POST', token: current.token, prefer: 'return=representation', body: { implementation_id: implementation.id, organization_id: organization.id, customer_id: implementation.customer_id, phase_id: body.phaseId || null, agenda_event_id: calendar?.id || null, event_type: body.eventType, title: body.title.trim(), description: body.description || null, agenda: body.agenda || null, objective: body.objective || null, decisions: body.decisions || null, risks: body.risks || null, opportunities: body.opportunities || null, actions: body.actions || null, responsible_user_id: body.responsibleUserId, starts_at: starts.toISOString(), ends_at: ends.toISOString(), recurrence: body.recurrence || {}, status: 'planned', created_by: current.user.id, updated_by: current.user.id } }))[0];
        for (const participant of Array.isArray(body.participants) ? body.participants : []) { if (participant.userId && !await member(current, participant.userId)) return error(res, 400, 'Participante inválido para a organização.', requestId()); if (!participant.userId && !text(participant.name, 160)) return error(res, 400, 'Participante externo inválido.', requestId()); await supabase.table('implementation_event_participants', { method: 'POST', token: current.token, prefer: 'return=minimal', body: { event_id: event.id, implementation_id: implementation.id, organization_id: organization.id, user_id: participant.userId || null, external_name: participant.userId ? null : participant.name.trim(), external_email: participant.email || null, role_name: participant.roleName || null, created_by: current.user.id } }); }
        await eventHistory(current, event, 'created', null, event); await history(current, implementation.id, 'event', event.id, null, event, 'event_created'); return json(res, 201, { event, calendarEvent: calendar || null });
      } catch (cause) { return failure(res, cause); }
    },
    'PATCH /api/implementations/:implementationId/events/:eventId': async (req, res, params) => {
      const current = await requirePermission(req, res, 'implementations.manage'); if (!current) return; const organization = await requireOrganization(current, res); if (!organization) return; const body = await readBody(req);
      try { const event = await implementationEvent(current, params.implementationId, params.eventId); if (!event) return error(res, 404, 'Rito não encontrado.', requestId()); if (body.status && !['planned','completed','cancelled'].includes(body.status)) return error(res, 400, 'Status de rito inválido.', requestId()); const before = { ...event }; const updated = (await supabase.table(`implementation_events?id=eq.${q(event.id)}&implementation_id=eq.${q(event.implementation_id)}&organization_id=eq.${q(organization.id)}`, { method: 'PATCH', token: current.token, prefer: 'return=representation', body: { ...(body.title === undefined ? {} : { title: String(body.title).trim() }), ...(body.description === undefined ? {} : { description: body.description || null }), ...(body.agenda === undefined ? {} : { agenda: body.agenda || null }), ...(body.objective === undefined ? {} : { objective: body.objective || null }), ...(body.decisions === undefined ? {} : { decisions: body.decisions || null }), ...(body.risks === undefined ? {} : { risks: body.risks || null }), ...(body.opportunities === undefined ? {} : { opportunities: body.opportunities || null }), ...(body.actions === undefined ? {} : { actions: body.actions || null }), ...(body.status === undefined ? {} : { status: body.status, completed_at: body.status === 'completed' ? now() : null, completed_by: body.status === 'completed' ? current.user.id : null }), updated_by: current.user.id, updated_at: now() } }))[0]; if (event.agenda_event_id) await supabase.table(`calendar_events?id=eq.${q(event.agenda_event_id)}&organization_id=eq.${q(organization.id)}`, { method: 'PATCH', token: current.token, prefer: 'return=minimal', body: { ...(body.status === 'completed' ? { status: 'completed', rite_status: 'completed' } : {}), ...(body.status === 'cancelled' ? { status: 'cancelled', rite_status: 'cancelled' } : {}), updated_by: current.user.id, updated_at: now() } }); await eventHistory(current, event, 'updated', before, updated); await history(current, event.implementation_id, 'event', event.id, before, updated, 'event_updated'); return json(res, 200, { event: updated }); } catch (cause) { return failure(res, cause); }
    },
    'POST /api/implementations/:implementationId/events/:eventId/minutes': async (req, res, params) => {
      const current = await requirePermission(req, res, 'implementations.manage'); if (!current) return; const organization = await requireOrganization(current, res); if (!organization) return; const body = await readBody(req); const status = body.status || 'draft'; if (!['draft','submitted'].includes(status)) return error(res, 400, 'A ata deve ser salva como rascunho ou enviada para aprovação.', requestId());
      try { const event = await implementationEvent(current, params.implementationId, params.eventId); if (!event) return error(res, 404, 'Rito não encontrado.', requestId()); const previous = await supabase.table(`implementation_event_minutes?event_id=eq.${q(event.id)}&organization_id=eq.${q(organization.id)}&select=version&order=version.desc&limit=1`, { token: current.token }); const version = Number(previous[0]?.version || 0) + 1; const minute = (await supabase.table('implementation_event_minutes', { method: 'POST', token: current.token, prefer: 'return=representation', body: { event_id: event.id, implementation_id: event.implementation_id, organization_id: organization.id, version, status, content: body.content || '', decisions: body.decisions || null, risks: body.risks || null, opportunities: body.opportunities || null, actions: body.actions || null, comment: body.comment || null, created_by: current.user.id } }))[0]; const updated = (await supabase.table(`implementation_events?id=eq.${q(event.id)}&organization_id=eq.${q(organization.id)}`, { method: 'PATCH', token: current.token, prefer: 'return=representation', body: { minutes_status: status, minutes_version: version, decisions: body.decisions || event.decisions || null, risks: body.risks || event.risks || null, opportunities: body.opportunities || event.opportunities || null, actions: body.actions || event.actions || null, updated_by: current.user.id, updated_at: now() } }))[0]; await eventHistory(current, event, 'minutes_saved', event, updated); return json(res, 201, { minute, event: updated }); } catch (cause) { return failure(res, cause); }
    },
    'POST /api/implementations/:implementationId/events/:eventId/minutes/decision': async (req, res, params) => {
      const current = await requirePermission(req, res, 'implementations.manage'); if (!current) return; const organization = await requireOrganization(current, res); if (!organization) return; const body = await readBody(req); if (!['approved','needs_correction'].includes(body.status) || (body.status === 'needs_correction' && !text(body.comment, 2000))) return error(res, 400, 'Decisão inválida ou comentário obrigatório.', requestId());
      try { const event = await implementationEvent(current, params.implementationId, params.eventId); if (!event) return error(res, 404, 'Rito não encontrado.', requestId()); const minute = (await supabase.table(`implementation_event_minutes?event_id=eq.${q(event.id)}&organization_id=eq.${q(organization.id)}&version=eq.${q(event.minutes_version)}&select=*`, { token: current.token }))[0]; if (!minute) return error(res, 409, 'Não existe ata enviada para análise.', requestId()); const reviewed = (await supabase.table(`implementation_event_minutes?id=eq.${q(minute.id)}&organization_id=eq.${q(organization.id)}`, { method: 'PATCH', token: current.token, prefer: 'return=representation', body: { status: body.status, comment: body.comment || null, approved_by: current.user.id, approved_at: body.status === 'approved' ? now() : null } }))[0]; const updated = (await supabase.table(`implementation_events?id=eq.${q(event.id)}&organization_id=eq.${q(organization.id)}`, { method: 'PATCH', token: current.token, prefer: 'return=representation', body: { minutes_status: body.status, updated_by: current.user.id, updated_at: now() } }))[0]; await supabase.table('implementation_approvals', { method: 'POST', token: current.token, prefer: 'return=minimal', body: { implementation_id: event.implementation_id, organization_id: organization.id, entity_type: 'document', entity_id: minute.id, status: body.status === 'approved' ? 'approved' : 'rejected', comment: body.comment || null, decided_by: current.user.id, decided_at: now(), created_by: current.user.id } }); await eventHistory(current, event, `minutes_${body.status}`, event, updated); return json(res, 200, { minute: reviewed, event: updated }); } catch (cause) { return failure(res, cause); }
    },
    'GET /api/implementations/:implementationId/events/:eventId/history': async (req, res, params) => { const current = await requirePermission(req, res, 'implementations.read'); if (!current) return; const organization = await requireOrganization(current, res); if (!organization) return; try { const event = await implementationEvent(current, params.implementationId, params.eventId); if (!event) return error(res, 404, 'Rito não encontrado.', requestId()); return json(res, 200, { history: await supabase.table(`implementation_event_history?event_id=eq.${q(event.id)}&organization_id=eq.${q(organization.id)}&select=*&order=changed_at.desc`, { token: current.token }) }); } catch (cause) { return failure(res, cause); } },
    'POST /api/implementations/:implementationId/events/:eventId/attachments': async (req, res, params) => { const current = await requirePermission(req, res, 'documents.manage'); if (!current) return; const organization = await requireOrganization(current, res); if (!organization) return; const body = await readBody(req); const file = filePayload(body); if (!file) return error(res, 400, 'Anexo real é obrigatório.', requestId()); try { const event = await implementationEvent(current, params.implementationId, params.eventId); if (!event) return error(res, 404, 'Rito não encontrado.', requestId()); const path = `${organization.id}/implementations/${event.implementation_id}/events/${event.id}/${Date.now()}-${file.fileName}`; await supabase.storageUpload(EVIDENCE_BUCKET, path, file.content, file.contentType, current.token); const attachment = (await supabase.table('implementation_event_attachments', { method: 'POST', token: current.token, prefer: 'return=representation', body: { event_id: event.id, implementation_id: event.implementation_id, organization_id: organization.id, file_name: file.fileName, content_type: file.contentType, file_size: file.size, storage_path: path, uploaded_by: current.user.id } }))[0]; await eventHistory(current, event, 'attachment_uploaded', null, attachment); return json(res, 201, { attachment }); } catch (cause) { return failure(res, cause); } },
    'GET /api/implementations/:implementationId/events/:eventId/attachments/:attachmentId/download': async (req, res, params) => { const current = await requirePermission(req, res, 'documents.read'); if (!current) return; const organization = await requireOrganization(current, res); if (!organization) return; try { const event = await implementationEvent(current, params.implementationId, params.eventId); if (!event) return error(res, 404, 'Rito não encontrado.', requestId()); const attachment = (await supabase.table(`implementation_event_attachments?id=eq.${q(params.attachmentId)}&event_id=eq.${q(event.id)}&organization_id=eq.${q(organization.id)}&select=*`, { token: current.token }))[0]; if (!attachment) return error(res, 404, 'Anexo não encontrado.', requestId()); const signed = await supabase.storageSignedUrl(EVIDENCE_BUCKET, attachment.storage_path, 300, current.token); return json(res, 200, { url: absoluteSignedUrl(signed.signedURL || signed.signedUrl), expiresIn: 300, fileName: attachment.file_name }); } catch (cause) { return failure(res, cause); } },
    'PATCH /api/implementations/:implementationId/items/:itemId': async (req, res, params) => {
      const current = await requirePermission(req, res, 'implementations.manage'); if (!current) return;
      const organization = await requireOrganization(current, res); if (!organization) return;
      const body = await readBody(req); if (body.executionStatus !== undefined && !itemStatuses.has(body.executionStatus)) return error(res, 400, 'Status do item inválido.', requestId());
      try {
        const existing = await item(current, params.implementationId, params.itemId); if (!existing) return error(res, 404, 'Item da implantação não encontrado.', requestId());
        if (body.responsibleUserId && !await member(current, body.responsibleUserId)) return error(res, 400, 'Responsável inválido para a organização ativa.', requestId());
        const nextStatus = body.executionStatus || existing.execution_status;
        await requiredItemReady(current, params.implementationId, { ...existing, due_date: body.dueDate === undefined ? existing.due_date : body.dueDate }, nextStatus);
        const updated = (await supabase.table(`implementation_items?id=eq.${q(params.itemId)}&implementation_id=eq.${q(params.implementationId)}&organization_id=eq.${q(organization.id)}`, { method: 'PATCH', token: current.token, prefer: 'return=representation', body: { ...(body.executionStatus === undefined ? {} : { execution_status: nextStatus }), ...(body.responsibleUserId === undefined ? {} : { responsible_user_id: body.responsibleUserId || null }), ...(body.dueDate === undefined ? {} : { due_date: body.dueDate || null }), ...(body.instructions === undefined ? {} : { instructions: body.instructions || null }), updated_by: current.user.id, updated_at: now() } }))[0];
        await history(current, params.implementationId, 'item', params.itemId, existing, updated, 'item_updated');
        return json(res, 200, { item: updated, implementation: await recalculate(current, params.implementationId) });
      } catch (cause) { return failure(res, cause); }
    },
    ...Object.fromEntries(['GET','POST'].map(method=>[method+' /api/implementations/:implementationId/items/:itemId/workflow',async(req,res,params)=>{
      const current=await requirePermission(req,res,method==='GET'?'implementations.read':'implementations.manage');
      if(!current)return;
      try{
        const body=method==='POST'?await readBody(req):{};
        if(method==='POST'&&!['submit','approve','return','not_applicable'].includes(body.action))
          return error(res,400,'Ação inválida.',requestId());
        const workflow=await supabase.rpc('iso_requirement_workflow',{p_impl:params.implementationId,p_item:params.itemId,
          p_action:method==='GET'?'read':body.action,p_data:body},current.token);
        return json(res,200,{workflow});
      }catch(cause){
        if(['42501','P0002'].includes(cause.details?.code))return error(res,404,'Requisito indisponível no seu contexto.',requestId());
        return failure(res,cause);
      }
    }])),
    ...Object.fromEntries(['GET','POST'].map(method=>[method+' /api/implementations/:implementationId/items/:itemId/evidence-references',async(req,res,params)=>{
      const current=await requirePermission(req,res,'implementations.manage');
      if(!current)return;
      const body=method==='POST'?await readBody(req):{};
      const operation=method==='GET'?'list':body.operation;
      if(!['list','link','approve','reject'].includes(operation))return error(res,400,'Operação inválida.',requestId());
      try{
        const references=await supabase.rpc('iso_evidence_reference',{p_impl:params.implementationId,p_item:params.itemId,
          p_operation:operation,p_evidence:body.evidenceId||null,p_comment:body.comment||null},current.token);
        return json(res,200,{references});
      }catch(cause){
        if(['42501','P0002'].includes(cause.details?.code))return error(res,404,'Vínculo indisponível neste contexto.',requestId());
        return failure(res,cause);
      }
    }])),
    'POST /api/implementations/:implementationId/items/:itemId/response': async (req, res, params) => {
      const current = await requirePermission(req, res, 'implementations.manage'); if (!current) return;
      const organization = await requireOrganization(current, res); if (!organization) return;
      const body = await readBody(req); const responseStatus = body.status || 'submitted';
      if (!responseStatuses.has(responseStatus) || !body.response || typeof body.response !== 'object' || Array.isArray(body.response)) return error(res, 400, 'Resposta e status válidos são obrigatórios.', requestId());
      if (responseStatus === 'rejected' && !text(body.reviewComment || body.rejectionReason, 1000)) return error(res, 400, 'A justificativa da correção é obrigatória.', requestId());
      try {
        const existingItem = await item(current, params.implementationId, params.itemId); if (!existingItem) return error(res, 404, 'Item da implantação não encontrado.', requestId());
        if (!responseTypes.has(existingItem.response_type)) return error(res, 400, 'Tipo de resposta não suportado.', requestId());
        const hasValue = Object.values(body.response).some((value) => String(value ?? '').trim().length > 0);
        if (existingItem.is_required && responseStatus !== 'draft' && !hasValue) return error(res, 400, 'A resposta obrigatória não pode ficar vazia.', requestId());
        const before = (await supabase.table(`implementation_item_responses?implementation_id=eq.${q(params.implementationId)}&item_id=eq.${q(params.itemId)}&organization_id=eq.${q(organization.id)}&select=*`, { token: current.token }))[0] || null;
        const rows = await supabase.table(`implementation_item_responses?on_conflict=implementation_id,item_id`, { method: 'POST', token: current.token, prefer: 'resolution=merge-duplicates,return=representation', body: { implementation_id: params.implementationId, organization_id: organization.id, item_id: params.itemId, response: body.response, status: responseStatus, answered_by: current.user.id, answered_at: responseStatus === 'draft' ? null : now(), updated_by: current.user.id, updated_at: now(), review_comment: body.reviewComment || null, rejection_reason: responseStatus === 'rejected' ? String(body.reviewComment || body.rejectionReason).trim() : null } });
        const updated = rows[0];
        const nextItemStatus = responseStatus === 'completed' ? 'completed' : responseStatus === 'submitted' ? 'submitted' : responseStatus === 'rejected' ? 'needs_correction' : 'in_progress';
        await supabase.table(`implementation_items?id=eq.${q(params.itemId)}&implementation_id=eq.${q(params.implementationId)}&organization_id=eq.${q(organization.id)}`, { method: 'PATCH', token: current.token, prefer: 'return=minimal', body: { execution_status: nextItemStatus, updated_by: current.user.id, updated_at: now() } });
        await history(current, params.implementationId, 'response', params.itemId, before, updated, 'response_saved');
        return json(res, 200, { response: updated, implementation: await recalculate(current, params.implementationId) });
      } catch (cause) { return failure(res, cause); }
    },
    'POST /api/implementations/:implementationId/items/:itemId/response/review': async (req, res, params) => {
      const current = await requirePermission(req, res, 'implementations.manage'); if (!current) return;
      const organization = await requireOrganization(current, res); if (!organization) return;
      const body = await readBody(req); const decision = body.status;
      if (!['approved', 'rejected'].includes(decision) || (decision === 'rejected' && !text(body.reason, 1000))) return error(res, 400, 'A decisão válida e justificativa de rejeição são obrigatórias.', requestId());
      try {
        const existingItem = await item(current, params.implementationId, params.itemId); if (!existingItem) return error(res, 404, 'Item da implantação não encontrado.', requestId());
        const response = (await supabase.table(`implementation_item_responses?implementation_id=eq.${q(params.implementationId)}&item_id=eq.${q(params.itemId)}&organization_id=eq.${q(organization.id)}&select=*`, { token: current.token }))[0];
        if (!response) return error(res, 404, 'Resposta do requisito não encontrada.', requestId());
        const updated = (await supabase.table(`implementation_item_responses?id=eq.${q(response.id)}&implementation_id=eq.${q(params.implementationId)}&item_id=eq.${q(params.itemId)}&organization_id=eq.${q(organization.id)}`, { method: 'PATCH', token: current.token, prefer: 'return=representation', body: { status: decision==='under_review'?'in_review':decision, reviewed_by: current.user.id, reviewed_at: now(), review_comment: decision === 'rejected' ? body.reason.trim() : body.comment || null, rejection_reason: decision === 'rejected' ? body.reason.trim() : null, updated_by: current.user.id, updated_at: now() } }))[0];
        const itemStatus = decision === 'approved' ? 'approved' : 'needs_correction';
        await supabase.table(`implementation_items?id=eq.${q(params.itemId)}&implementation_id=eq.${q(params.implementationId)}&organization_id=eq.${q(organization.id)}`, { method: 'PATCH', token: current.token, prefer: 'return=minimal', body: { execution_status: itemStatus, updated_by: current.user.id, updated_at: now() } });
        await history(current, params.implementationId, 'response', params.itemId, response, updated, `response_${decision}`);
        await supabase.table('implementation_approvals', { method: 'POST', token: current.token, prefer: 'return=minimal', body: { implementation_id: params.implementationId, organization_id: organization.id, entity_type: 'response', entity_id: response.id, status: decision === 'approved' ? 'approved' : 'rejected', comment: decision === 'rejected' ? body.reason.trim() : body.comment || null, decided_by: current.user.id, decided_at: now(), created_by: current.user.id } });
        return json(res, 200, { response: updated, implementation: await recalculate(current, params.implementationId) });
      } catch (cause) { return failure(res, cause); }
    },
    'GET /api/implementations/:implementationId/documents/:documentId/history': async (req, res, params) => {
      const current = await requirePermission(req, res, 'documents.read'); if (!current) return;
      const organization = await requireOrganization(current, res); if (!organization) return;
      try { const document = await implementationDocument(current, params.implementationId, params.documentId); if (!document) return error(res, 404, 'Documento ISO não encontrado.', requestId()); const historyRows = await supabase.table(`implementation_document_history?implementation_document_id=eq.${q(document.id)}&implementation_id=eq.${q(params.implementationId)}&organization_id=eq.${q(organization.id)}&select=*&order=changed_at.desc`, { token: current.token }); return json(res, 200, { history: historyRows }); } catch (cause) { return failure(res, cause); }
    },
    'POST /api/implementations/:implementationId/documents/:documentId/versions': async (req, res, params) => {
      const current = await requirePermission(req, res, 'documents.manage'); if (!current) return;
      const organization = await requireOrganization(current, res); if (!organization) return;
      const body = await readBody(req); const file = filePayload(body); if (!file) return error(res, 400, 'Envie um arquivo real para o documento ISO.', requestId());
      try {
        const implementation = await getImplementation(current, params.implementationId); const document = await implementationDocument(current, params.implementationId, params.documentId);
        if (!implementation || !document) return error(res, 404, 'Documento ISO não encontrado.', requestId());
        const previous = await supabase.table(`implementation_document_versions?implementation_document_id=eq.${q(document.id)}&organization_id=eq.${q(organization.id)}&select=version&order=version.desc&limit=1`, { token: current.token });
        const version = Number(previous[0]?.version || document.version || 0) + 1;
        const path = `${organization.id}/implementations/${implementation.id}/documents/${document.id}/v${version}-${file.fileName}`;
        await supabase.storageUpload(EVIDENCE_BUCKET, path, file.content, file.contentType, current.token);
        const uploaded = (await supabase.table('implementation_document_versions', { method: 'POST', token: current.token, prefer: 'return=representation', body: { implementation_document_id: document.id, implementation_id: implementation.id, organization_id: organization.id, version, file_name: file.fileName, content_type: file.contentType, file_size: file.size, storage_path: path, status: 'sent', comment: body.comment || null, uploaded_by: current.user.id, uploaded_at: now() } }))[0];
        const updated = (await supabase.table(`implementation_documents?id=eq.${q(document.id)}&implementation_id=eq.${q(implementation.id)}&organization_id=eq.${q(organization.id)}`, { method: 'PATCH', token: current.token, prefer: 'return=representation', body: { version, status: 'received', review_state:'sent', storage_path: path, file_name: file.fileName, file_size: file.size, mime_type: file.contentType, uploaded_by: current.user.id, uploaded_at: now(), author_user_id: document.author_user_id || current.user.id, updated_at: now() } }))[0];
        await documentHistory(current, document, 'version_uploaded', document, updated, version); const reviewEvent = await scheduleDocumentReview(current, implementation, updated); return json(res, 201, { document: updated, version: uploaded, reviewEvent });
      } catch (cause) { return failure(res, cause); }
    },
    'POST /api/implementations/:implementationId/documents/:documentId/review': async (req, res, params) => {
      const current = await requirePermission(req, res, 'documents.approve'); if (!current) return;
      const organization = await requireOrganization(current, res); if (!organization) return;
      const body = await readBody(req); const decision = body.status; if (!['approved', 'needs_correction', 'obsolete', 'under_review'].includes(decision) || (decision === 'needs_correction' && !text(body.comment, 1000))) return error(res, 400, 'Decisão inválida ou justificativa obrigatória ausente.', requestId());
      try {
        const document = await implementationDocument(current, params.implementationId, params.documentId); if (!document) return error(res, 404, 'Documento ISO não encontrado.', requestId());
        const before = { ...document }; const versionRows = await supabase.table(`implementation_document_versions?implementation_document_id=eq.${q(document.id)}&organization_id=eq.${q(organization.id)}&version=eq.${q(document.version)}&select=*`, { token: current.token }); const version = versionRows[0];
        if (!version) return error(res, 409, 'A versão atual do documento não foi encontrada.', requestId());
        const updatedVersion = (await supabase.table(`implementation_document_versions?id=eq.${q(version.id)}&implementation_document_id=eq.${q(document.id)}&organization_id=eq.${q(organization.id)}`, { method: 'PATCH', token: current.token, prefer: 'return=representation', body: { status: decision, reviewed_by: current.user.id, reviewed_at: now(), review_comment: body.comment || null } }))[0];
        const updated = (await supabase.table(`implementation_documents?id=eq.${q(document.id)}&implementation_id=eq.${q(params.implementationId)}&organization_id=eq.${q(organization.id)}`, { method: 'PATCH', token: current.token, prefer: 'return=representation', body: { status: decision==='approved'?'approved':decision==='under_review'?'received':'rejected', review_state:decision, approver_user_id: current.user.id, approved_at: decision === 'approved' ? now() : null, review_comment: body.comment || null, updated_at: now() } }))[0];
        await documentHistory(current, document, `document_${decision}`, before, updated, document.version); await supabase.table('implementation_approvals', { method: 'POST', token: current.token, prefer: 'return=minimal', body: { implementation_id: params.implementationId, organization_id: organization.id, entity_type: 'document', entity_id: document.id, status: decision === 'approved' ? 'approved' : decision === 'needs_correction' ? 'rejected' : 'pending', comment: body.comment || null, decided_by: current.user.id, decided_at: now(), created_by: current.user.id } }); return json(res, 200, { document: updated, version: updatedVersion });
      } catch (cause) { return failure(res, cause); }
    },
    'GET /api/implementations/:implementationId/documents/:documentId/download': async (req, res, params) => {
      const current = await requirePermission(req, res, 'documents.read'); if (!current) return;
      const organization = await requireOrganization(current, res); if (!organization) return;
      try { const document = await implementationDocument(current, params.implementationId, params.documentId); if (!document) return error(res, 404, 'Documento ISO não encontrado.', requestId()); const url = new URL(req.url, 'http://localhost'); const requestedVersion = url.searchParams.get('version'); const rows = await supabase.table(`implementation_document_versions?implementation_document_id=eq.${q(document.id)}&organization_id=eq.${q(organization.id)}${requestedVersion ? `&version=eq.${q(requestedVersion)}` : ''}&select=*&order=version.desc&limit=1`, { token: current.token }); const version = rows[0]; if (!version) return error(res, 404, 'Versão do documento não encontrada.', requestId()); const signed = await supabase.storageSignedUrl(EVIDENCE_BUCKET, version.storage_path, 300, current.token); await documentHistory(current, document, 'download_requested', null, version, version.version); return json(res, 200, { url: absoluteSignedUrl(signed.signedURL || signed.signedUrl), expiresIn: 300, fileName: version.file_name, version: version.version, status: version.status }); } catch (cause) { return failure(res, cause); }
    },
    'PATCH /api/implementations/:implementationId/documents/:documentId': async (req, res, params) => {
      const current = await requirePermission(req, res, 'documents.manage'); if (!current) return;
      const organization = await requireOrganization(current, res); if (!organization) return; const body = await readBody(req);
      if (body.reviewPeriodicity !== undefined && !['none','monthly','quarterly','semiannual','annual','custom'].includes(body.reviewPeriodicity)) return error(res, 400, 'Periodicidade de revisão inválida.', requestId());
      try { const document = await implementationDocument(current, params.implementationId, params.documentId); if (!document) return error(res, 404, 'Documento ISO não encontrado.', requestId()); const updated = (await supabase.table(`implementation_documents?id=eq.${q(document.id)}&implementation_id=eq.${q(params.implementationId)}&organization_id=eq.${q(organization.id)}`, { method: 'PATCH', token: current.token, prefer: 'return=representation', body: { ...(body.documentType === undefined ? {} : { document_type: body.documentType || null }), ...(body.reviewPeriodicity === undefined ? {} : { review_periodicity: body.reviewPeriodicity }), ...(body.nextReviewDate === undefined ? {} : { next_review_date: body.nextReviewDate || null }), ...(body.comment === undefined ? {} : { review_comment: body.comment || null }), updated_at: now() } }))[0]; const implementation = await getImplementation(current, params.implementationId); const reviewEvent = await scheduleDocumentReview(current, implementation, updated); await documentHistory(current, document, 'metadata_updated', document, updated, updated.version); return json(res, 200, { document: updated, reviewEvent }); } catch (cause) { return failure(res, cause); }
    },
    'POST /api/implementations/:implementationId/items/:itemId/evidence': async (req, res, params) => {
      const current = await requirePermission(req, res, 'implementations.manage'); if (!current) return;
      const organization = await requireOrganization(current, res); if (!organization) return;
      const body = await readBody(req); const file = filePayload(body); if (!file) return error(res, 400, 'Envie um arquivo real para registrar a evidência.', requestId());
      try {
        const existingItem = await item(current, params.implementationId, params.itemId); if (!existingItem) return error(res, 404, 'Item da implantação não encontrado.', requestId());
        if (existingItem.accepted_extensions?.length && !existingItem.accepted_extensions.some((extension) => file.fileName.toLowerCase().endsWith(String(extension).toLowerCase().replace(/^\./, '')))) return error(res, 400, 'A extensão do arquivo não é aceita para este item.', requestId());
        const path = `${organization.id}/implementations/${params.implementationId}/${params.itemId}/v${Date.now()}-${file.fileName}`;
        await supabase.storageUpload('integralone-documents', path, file.content, file.contentType, current.token);
        const previous = await supabase.table(`implementation_evidence?implementation_id=eq.${q(params.implementationId)}&item_id=eq.${q(params.itemId)}&organization_id=eq.${q(organization.id)}&status=neq.archived&select=version&order=version.desc&limit=1`, { token: current.token });
        const version = Number(previous[0]?.version || 0) + 1;
        const row = (await supabase.table('implementation_evidence', { method: 'POST', token: current.token, prefer: 'return=representation', body: { implementation_id: params.implementationId, organization_id: organization.id, item_id: params.itemId, question_id: body.questionId || null, description: body.description || null, storage_path: path, file_name: file.fileName, file_size: file.size, mime_type: file.contentType, version, status: 'submitted', uploaded_by: current.user.id, uploaded_at: now() } }))[0];
        const expectedDocument = (await supabase.table(`implementation_documents?implementation_id=eq.${q(params.implementationId)}&item_id=eq.${q(params.itemId)}&organization_id=eq.${q(organization.id)}&status=neq.cancelled&select=id&order=created_at.asc&limit=1`, { token: current.token }))[0];
        if (expectedDocument) { await supabase.table('implementation_document_versions', { method: 'POST', token: current.token, prefer: 'return=minimal', body: { implementation_document_id: expectedDocument.id, implementation_id: params.implementationId, organization_id: organization.id, version, file_name: file.fileName, content_type: file.contentType, file_size: file.size, storage_path: path, status: 'sent', uploaded_by: current.user.id, uploaded_at: now() } }); await supabase.table(`implementation_documents?id=eq.${q(expectedDocument.id)}&implementation_id=eq.${q(params.implementationId)}&organization_id=eq.${q(organization.id)}`, { method: 'PATCH', token: current.token, prefer: 'return=minimal', body: { status: 'sent', version, storage_path: path, file_name: file.fileName, file_size: file.size, mime_type: file.contentType, uploaded_by: current.user.id, uploaded_at: now(), updated_at: now() } }); }
        await supabase.table(`implementation_items?id=eq.${q(params.itemId)}&implementation_id=eq.${q(params.implementationId)}&organization_id=eq.${q(organization.id)}`, { method: 'PATCH', token: current.token, prefer: 'return=minimal', body: { execution_status: 'submitted', updated_by: current.user.id, updated_at: now() } });
        await history(current, params.implementationId, 'evidence', params.itemId, null, row, 'evidence_submitted');
        return json(res, 201, { evidence: row, implementation: await recalculate(current, params.implementationId) });
      } catch (cause) { return failure(res, cause); }
    },
    'GET /api/implementations/:implementationId/evidence/:evidenceId/download': async (req, res, params) => {
      const current = await requirePermission(req, res, 'implementations.read'); if (!current) return;
      const organization = await requireOrganization(current, res); if (!organization) return;
      try {
        const implementation = await getImplementation(current, params.implementationId); if (!implementation) return error(res, 404, 'Implantação não encontrada.', requestId());
        const evidence = (await supabase.table(`implementation_evidence?id=eq.${q(params.evidenceId)}&implementation_id=eq.${q(params.implementationId)}&organization_id=eq.${q(organization.id)}&status=neq.archived&select=id,storage_path,file_name,version,status`, { token: current.token }))[0];
        if (!evidence || !evidence.storage_path) return error(res, 404, 'Evidência não encontrada.', requestId());
        const signed = await supabase.storageSignedUrl(EVIDENCE_BUCKET, evidence.storage_path, 300, current.token);
        await history(current, params.implementationId, 'evidence', evidence.id, null, evidence, 'evidence_download_requested');
        return json(res, 200, { url: absoluteSignedUrl(signed.signedURL || signed.signedUrl), expiresIn: 300, fileName: evidence.file_name, version: evidence.version, status: evidence.status });
      } catch (cause) { return failure(res, cause); }
    },
    'POST /api/implementations/:implementationId/evidence/:evidenceId/review': async (req, res, params) => {
      const current = await requirePermission(req, res, 'implementations.manage'); if (!current) return;
      const organization = await requireOrganization(current, res); if (!organization) return;
      const body = await readBody(req); if (!['approved', 'rejected'].includes(body.status) || (body.status === 'rejected' && !text(body.reason, 1000))) return error(res, 400, 'A decisão válida e justificativa de rejeição são obrigatórias.', requestId());
      try {
        const evidence = (await supabase.table(`implementation_evidence?id=eq.${q(params.evidenceId)}&implementation_id=eq.${q(params.implementationId)}&organization_id=eq.${q(organization.id)}&select=*`, { token: current.token }))[0]; if (!evidence) return error(res, 404, 'Evidência não encontrada.', requestId());
        const updated = (await supabase.table(`implementation_evidence?id=eq.${q(params.evidenceId)}&implementation_id=eq.${q(params.implementationId)}&organization_id=eq.${q(organization.id)}`, { method: 'PATCH', token: current.token, prefer: 'return=representation', body: { status: body.status, reviewed_by: current.user.id, reviewed_at: now(), review_comment: body.status === 'rejected' ? body.reason.trim() : body.comment || null } }))[0];
        const expectedDocument = (await supabase.table(`implementation_documents?implementation_id=eq.${q(params.implementationId)}&item_id=eq.${q(evidence.item_id)}&organization_id=eq.${q(organization.id)}&status=neq.cancelled&select=id,version&order=created_at.asc&limit=1`, { token: current.token }))[0];
        if (expectedDocument) { const documentStatus = body.status === 'approved' ? 'approved' : 'needs_correction'; const currentVersion = (await supabase.table(`implementation_document_versions?implementation_document_id=eq.${q(expectedDocument.id)}&organization_id=eq.${q(organization.id)}&version=eq.${q(expectedDocument.version || evidence.version)}&select=id`, { token: current.token }))[0]; if (currentVersion) await supabase.table(`implementation_document_versions?id=eq.${q(currentVersion.id)}&organization_id=eq.${q(organization.id)}`, { method: 'PATCH', token: current.token, prefer: 'return=minimal', body: { status: documentStatus, reviewed_by: current.user.id, reviewed_at: now(), review_comment: body.status === 'rejected' ? body.reason.trim() : body.comment || null } }); await supabase.table(`implementation_documents?id=eq.${q(expectedDocument.id)}&implementation_id=eq.${q(params.implementationId)}&organization_id=eq.${q(organization.id)}`, { method: 'PATCH', token: current.token, prefer: 'return=minimal', body: { status: documentStatus, review_comment: body.status === 'rejected' ? body.reason.trim() : body.comment || null, approver_user_id: current.user.id, approved_at: body.status === 'approved' ? now() : null, updated_at: now() } }); }
        await supabase.table(`implementation_items?id=eq.${q(evidence.item_id)}&implementation_id=eq.${q(params.implementationId)}&organization_id=eq.${q(organization.id)}`, { method: 'PATCH', token: current.token, prefer: 'return=minimal', body: { execution_status: body.status === 'approved' ? 'approved' : 'needs_correction', updated_by: current.user.id, updated_at: now() } });
        await history(current, params.implementationId, 'evidence', evidence.item_id, evidence, updated, `evidence_${body.status}`);
        await supabase.table('implementation_approvals', { method: 'POST', token: current.token, prefer: 'return=minimal', body: { implementation_id: params.implementationId, organization_id: organization.id, entity_type: 'evidence', entity_id: evidence.id, status: body.status === 'approved' ? 'approved' : 'rejected', comment: body.status === 'rejected' ? body.reason.trim() : body.comment || null, decided_by: current.user.id, decided_at: now(), created_by: current.user.id } });
        return json(res, 200, { evidence: updated, implementation: await recalculate(current, params.implementationId) });
      } catch (cause) { return failure(res, cause); }
    },
    'POST /api/implementations/:implementationId/items/:itemId/questions': async (req, res, params) => {
      const current = await requirePermission(req, res, 'implementations.manage'); if (!current) return;
      const organization = await requireOrganization(current, res); if (!organization) return;
      const body = await readBody(req); if (!text(body.question, 1000)) return error(res, 400, 'A pergunta é obrigatória.', requestId());
      try {
        const existingItem = await item(current, params.implementationId, params.itemId); if (!existingItem) return error(res, 404, 'Requisito não encontrado.', requestId());
        const row = (await supabase.table('implementation_questions', { method: 'POST', token: current.token, prefer: 'return=representation', body: { implementation_id: params.implementationId, organization_id: organization.id, item_id: params.itemId, question: body.question.trim(), guidance: body.guidance || null, responsible_user_id: body.responsibleUserId || null, status: body.status || 'not_started', created_by: current.user.id, updated_by: current.user.id } }))[0];
        await history(current, params.implementationId, 'question', row.id, null, row, 'question_created'); return json(res, 201, { question: row });
      } catch (cause) { return failure(res, cause); }
    },
    'PATCH /api/implementations/:implementationId/questions/:questionId': async (req, res, params) => {
      const current = await requirePermission(req, res, 'implementations.manage'); if (!current) return;
      const organization = await requireOrganization(current, res); if (!organization) return;
      const body = await readBody(req); if (body.status !== undefined && !questionStatuses.has(body.status)) return error(res, 400, 'Status da pergunta inválido.', requestId());
      try {
        const existing = (await supabase.table(`implementation_questions?id=eq.${q(params.questionId)}&implementation_id=eq.${q(params.implementationId)}&organization_id=eq.${q(organization.id)}&select=*`, { token: current.token }))[0]; if (!existing) return error(res, 404, 'Pergunta não encontrada.', requestId());
        if (body.responsibleUserId && !await member(current, body.responsibleUserId)) return error(res, 400, 'Responsável inválido para a organização ativa.', requestId());
        const answered = body.answer !== undefined ? String(body.answer || '').trim() : existing.answer;
        const updated = (await supabase.table(`implementation_questions?id=eq.${q(params.questionId)}&implementation_id=eq.${q(params.implementationId)}&organization_id=eq.${q(organization.id)}`, { method: 'PATCH', token: current.token, prefer: 'return=representation', body: { ...(body.question === undefined ? {} : { question: body.question.trim() }), ...(body.guidance === undefined ? {} : { guidance: body.guidance || null }), ...(body.answer === undefined ? {} : { answer: answered, answered_by: current.user.id, answered_at: answered ? now() : null }), ...(body.responsibleUserId === undefined ? {} : { responsible_user_id: body.responsibleUserId || null }), ...(body.status === undefined ? {} : { status: body.status }), updated_by: current.user.id, updated_at: now() } }))[0];
        await history(current, params.implementationId, 'question', params.questionId, existing, updated, 'question_updated'); return json(res, 200, { question: updated });
      } catch (cause) { return failure(res, cause); }
    },
    'POST /api/implementations/:implementationId/nonconformities': async (req, res, params) => {
      const current = await requirePermission(req, res, 'implementations.manage'); if (!current) return;
      const organization = await requireOrganization(current, res); if (!organization) return;
      const body = await readBody(req); if (!text(body.title, 240) || !text(body.description, 4000)) return error(res, 400, 'Título e descrição da não conformidade são obrigatórios.', requestId());
      try {
        const implementation = await getImplementation(current, params.implementationId); if (!implementation) return error(res, 404, 'Implantação não encontrada.', requestId());
        if (body.responsibleUserId && !await member(current, body.responsibleUserId)) return error(res, 400, 'Responsável inválido para a organização ativa.', requestId());
        const row = (await supabase.table('implementation_nonconformities', { method: 'POST', token: current.token, prefer: 'return=representation', body: { implementation_id: params.implementationId, organization_id: organization.id, phase_id: body.phaseId || null, item_id: body.itemId || null, task_id: body.taskId || null, evidence_id: body.evidenceId || null, title: body.title.trim(), description: body.description.trim(), severity: body.severity || 'minor', responsible_user_id: body.responsibleUserId || null, due_date: body.dueDate || null, root_cause: body.rootCause || null, corrective_action: body.correctiveAction || null, created_by: current.user.id, updated_by: current.user.id } }))[0];
        await history(current, params.implementationId, 'nonconformity', row.id, null, row, 'nonconformity_created'); return json(res, 201, { nonconformity: row });
      } catch (cause) { return failure(res, cause); }
    },
    'POST /api/implementations/:implementationId/nonconformities/:nonconformityId/action-plans': async (req, res, params) => {
      const current = await requirePermission(req, res, 'implementations.manage'); if (!current) return;
      const organization = await requireOrganization(current, res); if (!organization) return;
      const body = await readBody(req); if (!text(body.title, 240) || !text(body.action, 4000)) return error(res, 400, 'Título e ação do plano são obrigatórios.', requestId());
      if (body.priority && !priorities.has(body.priority)) return error(res, 400, 'Prioridade do plano inválida.', requestId());
      try {
        const nc = (await supabase.table(`implementation_nonconformities?id=eq.${q(params.nonconformityId)}&implementation_id=eq.${q(params.implementationId)}&organization_id=eq.${q(organization.id)}&select=id`, { token: current.token }))[0]; if (!nc) return error(res, 404, 'Não conformidade não encontrada.', requestId());
        if (body.responsibleUserId && !await member(current, body.responsibleUserId)) return error(res, 400, 'Responsável inválido para a organização ativa.', requestId());
        const row = (await supabase.table('implementation_action_plans', { method: 'POST', token: current.token, prefer: 'return=representation', body: { implementation_id: params.implementationId, organization_id: organization.id, nonconformity_id: params.nonconformityId, title: body.title.trim(), action: body.action.trim(), responsible_user_id: body.responsibleUserId || null, due_date: body.dueDate || null, priority: body.priority || 'normal', expected_evidence: body.expectedEvidence || null, created_by: current.user.id, updated_by: current.user.id } }))[0];
        await history(current, params.implementationId, 'action_plan', row.id, null, row, 'action_plan_created'); return json(res, 201, { actionPlan: row });
      } catch (cause) { return failure(res, cause); }
    },
    'GET /api/implementations/:implementationId/context-team/candidates': async(req,res,params)=>{
      const current=await requirePermission(req,res,'implementations.manage');
      if(!current||!await requireOrganization(current,res))return;
      try{
        const candidates=await supabase.rpc('iso_context_team_candidates',{p_impl:params.implementationId},current.token);
        return json(res,200,{candidates});
      }catch(cause){
        if(['42501','P0002'].includes(cause.details?.code))return error(res,404,'Equipe indisponível neste contexto.',requestId());
        return failure(res,cause);
      }
    },
    ...Object.fromEntries(['GET','POST'].map(method=>[method+' /api/implementations/:implementationId/context-team',async(req,res,params)=>{
      const current=await requirePermission(req,res,method==='GET'?'implementations.read':'implementations.manage');
      if(!current||!await requireOrganization(current,res))return;
      const body=method==='POST'?await readBody(req):{};
      try {
        const result=method==='GET'
          ?await supabase.rpc('iso_context_team',{p_impl:params.implementationId},current.token)
          :await supabase.rpc('iso_assign_context',{p_impl:params.implementationId,p_kind:body.kind,p_context:body.contextId,
            p_role:body.responsibility,p_assignee:body.assigneeId},current.token);
        return json(res,200,method==='GET'?{assignments:result}:{id:result});
      }catch(cause){
        if(['42501','P0002'].includes(cause.details?.code))return error(res,404,'Equipe indisponível neste contexto.',requestId());
        return failure(res,cause);
      }
    }])),
    'GET /api/implementations/:implementationId/assignments': async (req, res, params) => {
      const current = await requirePermission(req, res, 'implementations.read'); if (!current) return;
      const organization = await requireOrganization(current, res); if (!organization) return;
      try {
        const implementation = await getImplementation(current, params.implementationId); if (!implementation) return error(res, 404, 'Implantação não encontrada.', requestId());
        const rows = await supabase.table(`implementation_assignments?implementation_id=eq.${q(params.implementationId)}&organization_id=eq.${q(organization.id)}&status=neq.archived&select=*&order=created_at.asc`, { token: current.token });
        const roleIds = [...new Set(rows.map(row => row.role_id).filter(Boolean))]; const userIds = [...new Set(rows.map(row => row.user_id).filter(Boolean))];
        const [roles, profiles] = await Promise.all([
          roleIds.length ? supabase.table(`standard_roles?id=in.(${roleIds.map(q).join(',')})&organization_id=eq.${q(organization.id)}&select=id,code,name`, { token: current.token }) : [],
          userIds.length ? supabase.table(`user_profiles?user_id=in.(${userIds.map(q).join(',')})&select=user_id,display_name,status`, { token: current.token }) : []
        ]);
        return json(res, 200, { assignments: rows.map(row => ({ ...row, role: roles.find(role => role.id === row.role_id) || null, person: profiles.find(profile => profile.user_id === row.user_id) || null })) });
      } catch (cause) { return failure(res, cause); }
    },
    'GET /api/iso/assignment-options': async (req, res) => {
      const current = await requirePermission(req, res, 'implementations.read'); if (!current) return;
      const organization = await requireOrganization(current, res); if (!organization) return;
      try {
        const members = await supabase.table(`organization_members?organization_id=eq.${q(organization.id)}&status=eq.active&select=user_id,profile_key,role_key`, { token: current.token });
        const ids = members.map(row => row.user_id); const [profiles, roles] = await Promise.all([
          ids.length ? supabase.table(`user_profiles?user_id=in.(${ids.map(q).join(',')})&select=user_id,display_name,status`, { token: current.token }) : [],
          supabase.table(`standard_roles?organization_id=eq.${q(organization.id)}&status=eq.active&select=id,code,name&order=name.asc`, { token: current.token })
        ]);
        return json(res, 200, { members: members.map(row => ({ ...row, name: profiles.find(profile => profile.user_id === row.user_id)?.display_name || row.user_id })).filter(row => profiles.length ? profiles.some(profile => profile.user_id === row.user_id && profile.status !== 'inactive') : true), roles });
      } catch (cause) { return failure(res, cause); }
    },
    'POST /api/implementations/:implementationId/assignments': async (req, res, params) => {
      const current = await requirePermission(req, res, 'implementations.manage'); if (!current) return;
      if (!['admin', 'manager', 'project_manager', 'operational'].includes(current.role)) return error(res, 403, 'Somente gestores autorizados podem atribuir papéis da implantação.', requestId());
      const organization = await requireOrganization(current, res); if (!organization) return;
      const body = await readBody(req); const status = body.status || 'active';
      if (!body.userId || !body.roleId || !['active', 'inactive', 'archived'].includes(status)) return error(res, 400, 'Pessoa, papel e status válidos são obrigatórios.', requestId());
      if (body.startsAt && body.endsAt && body.endsAt < body.startsAt) return error(res, 400, 'O fim da atribuição não pode ser anterior ao início.', requestId());
      try {
        const implementation = await getImplementation(current, params.implementationId); if (!implementation) return error(res, 404, 'Implantação não encontrada.', requestId());
        if (!await member(current, body.userId)) return error(res, 400, 'A pessoa precisa estar ativa e associada ao tenant.', requestId());
        const role = (await supabase.table(`standard_roles?id=eq.${q(body.roleId)}&organization_id=eq.${q(organization.id)}&status=eq.active&select=id,code,name`, { token: current.token }))[0]; if (!role) return error(res, 400, 'Papel ISO inválido para o tenant.', requestId());
        const duplicate = (await supabase.table(`implementation_assignments?implementation_id=eq.${q(params.implementationId)}&organization_id=eq.${q(organization.id)}&role_id=eq.${q(body.roleId)}&user_id=eq.${q(body.userId)}&status=eq.active&select=id`, { token: current.token }))[0]; if (duplicate && status === 'active') return error(res, 409, 'Esta pessoa já está atribuída a este papel.', requestId());
        const row = (await supabase.table('implementation_assignments', { method: 'POST', token: current.token, prefer: 'return=representation', body: { implementation_id: params.implementationId, organization_id: organization.id, role_id: body.roleId, user_id: body.userId, scope: body.scope || null, starts_at: body.startsAt || null, ends_at: body.endsAt || null, status, created_by: current.user.id, updated_by: current.user.id } }))[0];
        if (status === 'active') await supabase.table(`implementation_tasks?implementation_id=eq.${q(params.implementationId)}&organization_id=eq.${q(organization.id)}&responsible_role_id=eq.${q(body.roleId)}&responsible_user_id=is.null&status=not.in.(done,cancelled,archived)`, { method: 'PATCH', token: current.token, prefer: 'return=minimal', body: { responsible_user_id: body.userId, updated_by: current.user.id, updated_at: now() } });
        await history(current, params.implementationId, 'assignment', row.id, null, row, 'assignment_created');
        return json(res, 201, { assignment: row, role });
      } catch (cause) { return failure(res, cause); }
    },
    'PATCH /api/implementations/:implementationId/assignments/:assignmentId': async (req, res, params) => {
      const current = await requirePermission(req, res, 'implementations.manage'); if (!current) return;
      if (!['admin', 'manager', 'project_manager', 'operational'].includes(current.role)) return error(res, 403, 'Somente gestores autorizados podem alterar papéis da implantação.', requestId());
      const organization = await requireOrganization(current, res); if (!organization) return;
      const body = await readBody(req); if (body.status !== undefined && !['active', 'inactive', 'archived'].includes(body.status)) return error(res, 400, 'Status da atribuição inválido.', requestId());
      if (body.startsAt && body.endsAt && body.endsAt < body.startsAt) return error(res, 400, 'O fim da atribuição não pode ser anterior ao início.', requestId());
      try {
        const existing = (await supabase.table(`implementation_assignments?id=eq.${q(params.assignmentId)}&implementation_id=eq.${q(params.implementationId)}&organization_id=eq.${q(organization.id)}&select=*`, { token: current.token }))[0]; if (!existing) return error(res, 404, 'Atribuição não encontrada.', requestId());
        if (body.userId && !await member(current, body.userId)) return error(res, 400, 'A pessoa precisa estar ativa e associada ao tenant.', requestId());
        if (body.roleId) { const role = (await supabase.table(`standard_roles?id=eq.${q(body.roleId)}&organization_id=eq.${q(organization.id)}&status=eq.active&select=id`, { token: current.token }))[0]; if (!role) return error(res, 400, 'Papel ISO inválido para o tenant.', requestId()); }
        const updated = (await supabase.table(`implementation_assignments?id=eq.${q(params.assignmentId)}&implementation_id=eq.${q(params.implementationId)}&organization_id=eq.${q(organization.id)}`, { method: 'PATCH', token: current.token, prefer: 'return=representation', body: { ...(body.userId === undefined ? {} : { user_id: body.userId }), ...(body.roleId === undefined ? {} : { role_id: body.roleId }), ...(body.scope === undefined ? {} : { scope: body.scope || null }), ...(body.startsAt === undefined ? {} : { starts_at: body.startsAt || null }), ...(body.endsAt === undefined ? {} : { ends_at: body.endsAt || null }), ...(body.status === undefined ? {} : { status: body.status, archived_at: body.status === 'archived' ? now() : null }), updated_by: current.user.id, updated_at: now() } }))[0];
        await history(current, params.implementationId, 'assignment', params.assignmentId, existing, updated, 'assignment_updated');
        return json(res, 200, { assignment: updated });
      } catch (cause) { return failure(res, cause); }
    },
    'GET /api/implementations/portfolio': async(req,res)=>{
      const current=await requirePermission(req,res,'implementations.read');
      if(!current||!await requireOrganization(current,res))return;
      if(!['consultant','project_manager'].includes(current.role))return error(res,403,'Painel da consultoria.',requestId());
      try{
        const candidates=await supabase.table('implementations?organization_id=eq.'+q(current.organization.id)+'&archived_at=is.null&status=not.in.(cancelled,completed)&select=id,name,organization_id,customer_id,project_id,responsible_user_id,due_date,status',{token:current.token});
        const authorized=[];
        for(const candidate of candidates)if(await canAccessImplementation(current,candidate))authorized.push(candidate);
        return json(res,200,{metrics:await consultantOverview(supabase,current,authorized)});
      }catch(cause){return failure(res,cause);}
    },
    'GET /api/implementations': async (req, res) => { const current = await requirePermission(req, res, 'implementations.read'); if (!current) return; const organization = await requireOrganization(current, res); if (!organization) return; const url = new URL(req.url, 'http://localhost'); const requestedStatus = url.searchParams.get('status'); const params = [`organization_id=eq.${q(organization.id)}`, requestedStatus ? `status=eq.${q(requestedStatus)}` : 'status=neq.cancelled', 'select=*', 'order=updated_at.desc']; if (url.searchParams.get('search')) params.push(`name=ilike.*${q(url.searchParams.get('search'))}*`); try { const rows = await supabase.table(`implementations?${params.join('&')}`, { token: current.token }); const visible = []; for (const row of rows) if (await canAccessImplementation(current, row)) visible.push(row); return json(res, 200, { implementations: await addProgress(current, visible) }); } catch (cause) { return failure(res, cause); } },
    'POST /api/implementations/:id/apply-edition-wording': async(req,res,params)=>{
      const current=await requirePermission(req,res,'implementations.manage');
      if(!current||!await requireOrganization(current,res))return;
      const {editionId,nodeIds}=await readBody(req);
      const uuid=value=>typeof value==='string'&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(value);
      if(!uuid(editionId)||!Array.isArray(nodeIds)||!nodeIds.length||nodeIds.length>100||!nodeIds.every(uuid))
        return error(res,400,'Selecione os requisitos a atualizar.',requestId());
      try{
        const count=await supabase.rpc('apply_iso_editorial_wording',{p_impl:params.id,p_edition:editionId,p_nodes:nodeIds},current.token);
        return json(res,200,{count});
      }catch(cause){
        if(cause.details?.code==='23514')return error(res,409,cause.message,requestId());
        if(['42501','P0002'].includes(cause.details?.code))return error(res,404,'Atualização indisponível neste contexto.',requestId());
        return failure(res,cause);
      }
    },
    'POST /api/implementations/:id/edition-preview': async (req,res,params) => {
      const current=await requirePermission(req,res,'implementations.manage');
      if(!current||!await requireOrganization(current,res))return;
      const {editionId}=await readBody(req);
      if(editionId!=null&&(typeof editionId!=='string'||!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(editionId))) {
        return error(res,400,'Informe o identificador da edição publicada.',requestId());
      }
      try {
        const preview=await supabase.rpc('preview_iso_edition_update',{p_implementation:params.id,p_edition:editionId??null},current.token);
        return json(res,200,{preview});
      }catch(cause){
        if(cause?.details?.code==='P0002')return error(res,404,'Implantação ou edição publicada não encontrada.',requestId());
        if(cause?.details?.code==='23514')return error(res,409,cause.message,requestId());
        return failure(res,cause);
      }
    },
    'POST /api/implementations': async (req, res) => { const current = await requirePermission(req, res, 'implementations.manage'); if (!current) return; const organization = await requireOrganization(current, res); if (!organization) return; const body = await readBody(req); if (!text(body.name) || !body.customerId || !body.standardId || !body.responsibleUserId) return error(res, 400, 'Cliente, norma, nome e responsável são obrigatórios.', requestId()); if ((body.contractItemId && !body.contractId) || (body.startDate && body.dueDate && body.dueDate < body.startDate)) return error(res, 400, body.contractItemId && !body.contractId ? 'O serviço contratado exige um contrato.' : 'O prazo final não pode ser anterior ao início.', requestId()); try { const functionName = body.contractId ? 'create_implementation_from_standard_with_contract' : 'create_implementation_from_standard'; const payload = { p_customer_id: body.customerId, p_project_id: body.projectId || null, p_standard_id: body.standardId, p_name: body.name.trim(), p_responsible_user_id: body.responsibleUserId, p_start_date: body.startDate || null, p_due_date: body.dueDate || null, ...(body.contractId ? { p_contract_id: body.contractId, p_contract_item_id: body.contractItemId || null } : {}) }; const result = await supabase.rpc(functionName, payload, current.token); const created = Array.isArray(result) ? result[0] : result; const progress = await recalculate(current, created.id); return json(res, 201, { implementation: { ...created, ...progress, task_count: 0, completed_task_count: 0 } }); } catch (cause) { return failure(res, cause); } },
    'GET /api/implementations/:id': async (req, res, params) => { const current = await requirePermission(req, res, 'implementations.read'); if (!current) return; const organization = await requireOrganization(current, res); if (!organization) return; try { const implementation = await getImplementation(current, params.id); if (!implementation) return error(res, 404, 'Implantação não encontrada.', requestId()); const [phases, items, tasks, documents, responses, evidence] = await Promise.all([supabase.table(`implementation_phases?implementation_id=eq.${q(params.id)}&organization_id=eq.${q(organization.id)}&status=neq.archived&select=*&order=sort_order.asc`, { token: current.token }), supabase.table(`implementation_items?implementation_id=eq.${q(params.id)}&organization_id=eq.${q(organization.id)}&status=neq.archived&select=*&order=sort_order.asc`, { token: current.token }), supabase.table(`implementation_tasks?implementation_id=eq.${q(params.id)}&organization_id=eq.${q(organization.id)}&select=*&order=due_date.asc.nullslast,created_at.asc`, { token: current.token }), supabase.table(`implementation_documents?implementation_id=eq.${q(params.id)}&organization_id=eq.${q(organization.id)}&select=*&order=due_date.asc.nullslast,created_at.asc`, { token: current.token }), supabase.table(`implementation_item_responses?implementation_id=eq.${q(params.id)}&organization_id=eq.${q(organization.id)}&select=*`, { token: current.token }), supabase.table(`implementation_evidence?implementation_id=eq.${q(params.id)}&organization_id=eq.${q(organization.id)}&status=neq.archived&select=id,item_id,file_name,file_size,mime_type,version,status,uploaded_at,review_comment`, { token: current.token })]); return json(res, 200, { implementation: (await addProgress(current, [implementation]))[0], phases, items, tasks, documents, responses, evidence }); } catch (cause) { return failure(res, cause); } },
    'PATCH /api/implementations/:id': async (req, res, params) => { const current = await requirePermission(req, res, 'implementations.manage'); if (!current) return; const organization = await requireOrganization(current, res); if (!organization) return; const body = await readBody(req); if (body.status !== undefined && !statuses.has(body.status)) return error(res, 400, 'Status de implantação inválido.', requestId()); if (body.startDate && body.dueDate && body.dueDate < body.startDate) return error(res, 400, 'O prazo final não pode ser anterior ao início.', requestId()); try { const existing = await getImplementation(current, params.id); if (!existing) return error(res, 404, 'Implantação não encontrada.', requestId()); if (body.responsibleUserId && !await member(current, body.responsibleUserId)) return error(res, 400, 'Responsável inválido para a organização ativa.', requestId()); const updated = (await supabase.table(`implementations?id=eq.${q(params.id)}&organization_id=eq.${q(organization.id)}`, { method: 'PATCH', token: current.token, prefer: 'return=representation', body: { ...(body.name === undefined ? {} : { name: body.name.trim() }), ...(body.status === undefined ? {} : { status: body.status }), ...(body.responsibleUserId === undefined ? {} : { responsible_user_id: body.responsibleUserId }), ...(body.startDate === undefined ? {} : { start_date: body.startDate || null }), ...(body.dueDate === undefined ? {} : { due_date: body.dueDate || null }), updated_by: current.user.id, updated_at: now() } }))[0]; return json(res, 200, { implementation: (await addProgress(current, [updated]))[0] }); } catch (cause) { return failure(res, cause); } },
    'PATCH /api/implementations/:implementationId/tasks/:taskId': async (req, res, params) => {
      const current = await requirePermission(req, res, 'implementations.manage'); if (!current) return;
      const organization = await requireOrganization(current, res); if (!organization) return;
      const body = await readBody(req);
      if (body.status !== undefined && !taskStatuses.has(body.status)) return error(res, 400, 'Status de tarefa inválido.', requestId());
      if (body.status === 'blocked' && !text(body.blockedReason, 1000)) return error(res, 400, 'Informe o motivo do bloqueio antes de bloquear a tarefa.', requestId());
      if (body.priority !== undefined && !['low', 'normal', 'high', 'urgent'].includes(body.priority)) return error(res, 400, 'Prioridade de tarefa inválida.', requestId());
      if (body.dueDate !== undefined && body.dueDate && !/^\d{4}-\d{2}-\d{2}$/.test(body.dueDate)) return error(res, 400, 'O prazo da tarefa é inválido.', requestId());
      try {
        const existing = (await supabase.table(`implementation_tasks?id=eq.${q(params.taskId)}&implementation_id=eq.${q(params.implementationId)}&organization_id=eq.${q(organization.id)}&select=*`, { token: current.token }))[0];
        if (!existing) return error(res, 404, 'Tarefa da implantação não encontrada.', requestId());
        if (body.responsibleUserId && !await member(current, body.responsibleUserId)) return error(res, 400, 'Responsável inválido para a organização ativa.', requestId());
        const status = body.status || existing.status;
        const taskBody = {
          ...(body.status === undefined ? {} : { status:status==='archived'?'cancelled':status, archived_at:status==='archived'?now():null, completed_at: status === 'done' ? (existing.completed_at || now()) : null, completed_by: status === 'done' ? current.user.id : null }),
          ...(body.responsibleUserId === undefined ? {} : { responsible_user_id: body.responsibleUserId || null }),
          ...(body.dueDate === undefined ? {} : { due_date: body.dueDate || null }),
          ...(body.priority === undefined ? {} : { priority: body.priority }),
          ...(body.comment === undefined ? {} : { comment: body.comment || null }),
          ...(body.blockedReason === undefined ? {} : { blocked_reason: body.blockedReason || null }),
          ...(body.sortOrder === undefined ? {} : { sort_order: Number(body.sortOrder) }),
          updated_at: now()
        };
        const updated = (await supabase.table(`implementation_tasks?id=eq.${q(params.taskId)}&implementation_id=eq.${q(params.implementationId)}&organization_id=eq.${q(organization.id)}`, { method: 'PATCH', token: current.token, prefer: 'return=representation', body: taskBody }))[0];
        if (!updated) throw Object.assign(new Error('A tarefa não foi persistida. Aplique as migrations de rastreabilidade da implantação.'), { status: 503 });
        await history(current, params.implementationId, 'task', params.taskId, existing, updated, 'task_updated');
        return json(res, 200, { task: updated, implementation: await recalculate(current, params.implementationId) });
      } catch (cause) { return failure(res, cause); }
    }
  };
}
function json(res, status, body) { res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(body)); }
export { createImplementationRoutes };
