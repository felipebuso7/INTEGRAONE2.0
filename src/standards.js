import { previewCatalogImport } from './catalog-import.js';
const NODE_TYPES = {
  phases: { table: 'standard_phases', parent: null, parentField: null, label: 'fase' },
  clauses: { table: 'standard_clauses', parent: 'standard_phases', parentField: 'phase_id', label: 'cláusula' },
  requirements: { table: 'standard_requirements', parent: 'standard_clauses', parentField: 'clause_id', label: 'requisito' },
  items: { table: 'standard_items', parent: 'standard_requirements', parentField: 'requirement_id', label: 'item' },
  tasks: { table: 'standard_template_tasks', parent: 'standard_items', parentField: 'item_id', label: 'tarefa padrão' },
  documents: { table: 'standard_expected_documents', parent: 'standard_items', parentField: 'item_id', label: 'documento esperado' }
};

const text = (value, max = 180) => typeof value === 'string' && value.trim().length >= 2 && value.trim().length <= max;
const positiveInt = (value, fallback = 1) => Number.isInteger(Number(value)) && Number(value) > 0 && Number(value) <= 100000 ? Number(value) : fallback;
const optionalDays = (value) => value === undefined || value === null || value === '' || (Number.isInteger(Number(value)) && Number(value) >= 0 && Number(value) <= 3650);
const statusOk = (value) => ['active', 'inactive', 'archived'].includes(value);
const responseTypes = new Set(['text_short', 'text_long', 'date', 'number', 'select', 'checklist', 'upload', 'approval', 'external_link', 'confirmation', 'task', 'event']);
const storedResponseType = type => ({external_link:'text_long',task:'text_long',event:'text_long',confirmation:'approval'}[type] || type);
const responseKinds = new Set(['text', 'upload', 'external_link', 'checklist', 'date', 'selection', 'number', 'confirmation', 'task', 'event']);
const qp = (value) => encodeURIComponent(String(value));
const DEFAULT_PHASES = [
  ['KICKOFF', 'Kickoff', 'Início e alinhamento da implantação.', 1],
  ['PLANEJAMENTO', 'Planejamento', 'Escopo, cronograma e responsáveis.', 2],
  ['IMPLANTACAO', 'Implantação', 'Execução dos requisitos e evidências.', 3],
  ['KIT_AUDITORIA', 'Kit Auditoria', 'Organização da documentação para auditoria.', 4],
  ['AUDITORIA', 'Auditoria', 'Preparação, realização e registros da auditoria.', 5]
];

function createStandardsRoutes({ supabase, requirePermission, requireOrganization, readBody, error, failure, requestId, now }) {
  async function getStandard(current, id) {
    const rows = await supabase.table(`standards?id=eq.${qp(id)}&or=(scope.eq.global,organization_id.eq.${qp(current.organization.id)})&select=*`, { token: current.token });
    return rows[0] || null;
  }
  async function history(current, standardId, entityType, entityId, action, version, snapshot) {
    await supabase.rpc('record_standard_change', { p_standard_id: standardId, p_organization_id: current.organization.id, p_entity_type: entityType, p_entity_id: entityId, p_action: action, p_version: version, p_snapshot: snapshot }, current.token);
  }
  async function ensureDefaultPhases(current, standard) {
    // The migration trigger normally creates these rows. This read/repair path
    // keeps the API safe during a staged migration rollout and is idempotent.
    const existing = await supabase.table(`standard_phases?standard_id=eq.${qp(standard.id)}&standard_scope=eq.tenant&organization_id=eq.${qp(current.organization.id)}&status=neq.archived&select=id,code,name,sort_order`, { token: current.token });
    const byOrder = new Map(existing.map((phase) => [Number(phase.sort_order), phase]));
    for (const [code, name, description, sortOrder] of DEFAULT_PHASES) {
      if (byOrder.has(sortOrder)) continue;
      try {
        await supabase.table('standard_phases', { method: 'POST', token: current.token, prefer: 'return=minimal', body: { standard_id: standard.id, standard_scope: 'tenant', organization_id: current.organization.id, code, name, description, sort_order: sortOrder, status: 'active', created_by: current.user.id, updated_by: current.user.id } });
      } catch (cause) {
        // A concurrent trigger/request may have inserted the phase. Confirm
        // that before surfacing an actual persistence error.
        const confirmed = await supabase.table(`standard_phases?standard_id=eq.${qp(standard.id)}&standard_scope=eq.tenant&organization_id=eq.${qp(current.organization.id)}&sort_order=eq.${sortOrder}&status=neq.archived&select=id`, { token: current.token });
        if (!confirmed[0]) throw cause;
      }
    }
  }
  async function hierarchy(current, standard) {
    const scopeFilter = standard.scope === 'global' ? 'organization_id=is.null' : `organization_id=eq.${qp(current.organization.id)}`;
    const common = `standard_id=eq.${qp(standard.id)}&standard_scope=eq.${qp(standard.scope)}&${scopeFilter}&status=neq.archived&order=sort_order.asc`;
    const [phases, clauses, requirements, items, tasks, documents] = await Promise.all([
      supabase.table(`standard_phases?${common}&select=*`, { token: current.token }),
      supabase.table(`standard_clauses?${common}&select=*`, { token: current.token }),
      supabase.table(`standard_requirements?${common}&select=*`, { token: current.token }),
      supabase.table(`standard_items?${common}&select=*`, { token: current.token }),
      supabase.table(`standard_template_tasks?${common}&select=*`, { token: current.token }),
      supabase.table(`standard_expected_documents?${common}&select=*`, { token: current.token })
    ]);
    return { ...standard, phases: phases.map((phase) => ({ ...phase, clauses: clauses.filter((x) => x.phase_id === phase.id).map((clause) => ({ ...clause, requirements: requirements.filter((x) => x.clause_id === clause.id).map((requirement) => ({ ...requirement, items: items.filter((x) => x.requirement_id === requirement.id).map((item) => ({ ...item, tasks: tasks.filter((x) => x.item_id === item.id), documents: documents.filter((x) => x.item_id === item.id) })) })) })) })) };
  }
  function readiness(model) {
    const requiredPhases = ['Kickoff', 'Planejamento', 'Implantação', 'Kit Auditoria ou Kit Pré-Auditoria', 'Auditoria'];
    const phaseNames = (model.phases || []).map((phase) => String(phase.name || '').trim());
    const missingPhases = requiredPhases.filter((name) => name.startsWith('Kit ') ? !phaseNames.some((phaseName) => ['Kit Auditoria', 'Kit Pré-Auditoria', 'Kit de auditoria'].includes(phaseName)) : !phaseNames.includes(name));
    const duplicateTitles = []; let itemCount = 0; let documentCount = 0; let taskCount = 0;
    for (const phase of model.phases || []) { const seen = new Map(); for (const clause of phase.clauses || []) for (const requirement of clause.requirements || []) for (const item of requirement.items || []) { itemCount += 1; documentCount += (item.documents || []).filter((document) => document.status !== 'archived').length; taskCount += (item.tasks || []).filter((task) => task.status !== 'archived').length; const key = String(item.title || '').trim().toLocaleLowerCase('pt-BR'); if (key) { const previous = seen.get(key); if (previous) duplicateTitles.push({ phase: phase.name, title: item.title, itemIds: [previous, item.id] }); else seen.set(key, item.id); } } }
    const invalidItems = []; for (const phase of model.phases || []) for (const clause of phase.clauses || []) for (const requirement of clause.requirements || []) for (const item of requirement.items || []) { const kind = item.response_kind || ({ text_short: 'text', text_long: 'text', select: 'selection', approval: 'confirmation' }[item.response_type] || item.response_type); if (!responseKinds.has(kind)) invalidItems.push({ id: item.id, title: item.title, reason: 'Tipo de resposta inválido' }); }
    const warnings = []; if (model.status !== 'active') warnings.push('Ative o modelo antes de vinculá-lo a um serviço.'); if (missingPhases.length) warnings.push(`Fases obrigatórias ausentes: ${missingPhases.join(', ')}.`); if (!itemCount) warnings.push('Cadastre ao menos um requisito ou item operacional.'); if (duplicateTitles.length) warnings.push('Existem títulos duplicados na mesma fase.'); if (invalidItems.length) warnings.push('Existem requisitos com tipo de resposta inválido.');
    return { ready: warnings.length === 0, status: model.status, version: model.version, requiredPhases, missingPhases, duplicateTitles, invalidItems, counts: { phases: phaseNames.length, items: itemCount, tasks: taskCount, documents: documentCount }, warnings };
  }
  async function canManage(req, res) { return requirePermission(req, res, 'standards.manage'); }
  async function validateNodeMetadata(current, body) {
    if (Object.hasOwn(body, 'default_responsible_user_id')) {
      if (Object.hasOwn(body, 'defaultResponsibleUserId') && body.defaultResponsibleUserId !== body.default_responsible_user_id)
        throw Object.assign(new Error('Informe apenas um responsável padrão.'), { status: 400 });
      body.defaultResponsibleUserId = body.default_responsible_user_id;
    }
    if (body.defaultResponsibleUserId) {
      const members = await supabase.table(`organization_members?organization_id=eq.${qp(current.organization.id)}&user_id=eq.${qp(body.defaultResponsibleUserId)}&status=eq.active&select=user_id`, { token: current.token });
      if (!members[0]) throw Object.assign(new Error('O responsável padrão deve ser um usuário ativo da organização.'), { status: 400 });
    }
    if (body.maxFiles !== undefined && body.maxFiles !== '' && (!Number.isInteger(Number(body.maxFiles)) || Number(body.maxFiles) < 1 || Number(body.maxFiles) > 50)) throw Object.assign(new Error('A quantidade máxima de arquivos deve estar entre 1 e 50.'), { status: 400 });
    if (body.acceptedExtensions !== undefined && body.acceptedExtensions !== null && (!Array.isArray(body.acceptedExtensions) || body.acceptedExtensions.some((item) => !/^[a-z0-9]{1,12}$/i.test(String(item).replace(/^\./, ''))))) throw Object.assign(new Error('Extensões aceitas inválidas.'), { status: 400 });
    for (const roleId of [body.defaultResponsibleRoleId, body.validatorRoleId].filter(Boolean)) {
      const roles = await supabase.table(`standard_roles?id=eq.${qp(roleId)}&organization_id=eq.${qp(current.organization.id)}&status=eq.active&select=id`, { token: current.token });
      if (!roles[0]) throw Object.assign(new Error('O perfil responsável deve estar ativo na organização.'), { status: 400 });
    }
    if (body.reviewPeriodicity !== undefined && !['none', 'monthly', 'quarterly', 'semiannual', 'annual', 'custom'].includes(body.reviewPeriodicity)) throw Object.assign(new Error('Periodicidade de revisão inválida.'), { status: 400 });
  }
  async function parentExists(current, type, standard, parentId) {
    const node = NODE_TYPES[type];
    if (!node.parent) return true;
    const rows = await supabase.table(`${node.parent}?id=eq.${qp(parentId)}&standard_id=eq.${qp(standard.id)}&standard_scope=eq.tenant&organization_id=eq.${qp(current.organization.id)}&status=neq.archived&select=id`, { token: current.token });
    return Boolean(rows[0]);
  }
  async function createNode(current, type, standard, parentId, body) {
    const node = NODE_TYPES[type];
    const name = body.title || body.name;
    if (!text(name)) throw Object.assign(new Error('Título é obrigatório.'), { status: 400 });
    if (!optionalDays(body.defaultDeadlineDays)) throw Object.assign(new Error('Prazo padrão inválido.'), { status: 400 });
    await validateNodeMetadata(current, body);
    if (!await parentExists(current, type, standard, parentId)) throw Object.assign(new Error('Pai da hierarquia não encontrado.'), { status: 404 });
    const payload = { standard_id: standard.id, standard_scope: 'tenant', organization_id: current.organization.id, code: text(body.code, 60) ? body.code.trim().toUpperCase() : null, [type === 'phases' ? 'name' : 'title']: name.trim(), description: body.description?.trim() || null, sort_order: positiveInt(body.sortOrder), status: 'active', default_deadline_days: body.defaultDeadlineDays === '' || body.defaultDeadlineDays === undefined ? null : Number(body.defaultDeadlineDays), default_responsible_user_id: body.defaultResponsibleUserId || null, created_by: current.user.id, updated_by: current.user.id };
    if (type === 'items') { const legacyType = body.responseType || 'text_long'; const responseKind = body.responseKind || ({ text_short: 'text', text_long: 'text', select: 'selection', approval: 'confirmation' }[legacyType] || legacyType); if (!responseTypes.has(legacyType) || !responseKinds.has(responseKind)) throw Object.assign(new Error('Tipo de resposta inválido.'), { status: 400 }); if (body.dependsOnItemId) { const dependency = await supabase.table(`standard_items?id=eq.${qp(body.dependsOnItemId)}&standard_id=eq.${qp(standard.id)}&standard_scope=eq.tenant&organization_id=eq.${qp(current.organization.id)}&status=neq.archived&select=id`, { token: current.token }); if (!dependency[0]) throw Object.assign(new Error('A dependência precisa pertencer ao mesmo modelo e organização.'), { status: 400 }); } Object.assign(payload, { response_type: storedResponseType(legacyType), response_kind: responseKind, is_required: body.isRequired === true || body.isRequired === 'true', instructions: body.instructions?.trim() || null, interpretation_internal: body.interpretationInternal?.trim() || null, acceptance_criteria: body.acceptanceCriteria?.trim() || null, evidence_example: body.evidenceExample?.trim() || null, review_periodicity: body.reviewPeriodicity || 'none', validation_required: body.validationRequired === true || body.validationRequired === 'true', default_responsible_role_id: body.defaultResponsibleRoleId || null, validator_role_id: body.validatorRoleId || null, default_weight: body.weight === undefined || body.weight === '' ? 1 : Number(body.weight), allows_external_link: body.allowsExternalLink === true || body.allowsExternalLink === 'true' || responseKind === 'external_link', checklist_schema: Array.isArray(body.checklist) ? body.checklist : [], approval_required: body.approvalRequired === true || body.approvalRequired === 'true' || responseKind === 'confirmation', evidence_required: body.evidenceRequired === true || body.evidenceRequired === 'true', expected_document: body.expectedDocument?.trim() || null, max_files: body.maxFiles ? Number(body.maxFiles) : null, accepted_extensions: Array.isArray(body.acceptedExtensions) ? body.acceptedExtensions : null }); if (!Number.isFinite(payload.default_weight) || payload.default_weight < 0) throw Object.assign(new Error('Peso inválido.'), { status: 400 }); if (body.dependsOnItemId) payload.depends_on_item_id = body.dependsOnItemId; }
    if (type === 'tasks') Object.assign(payload, { is_required: body.isRequired === true || body.isRequired === 'true', instructions: body.instructions?.trim() || null, evidence_required: body.evidenceRequired === true || body.evidenceRequired === 'true' });
    if (type === 'documents') Object.assign(payload, { is_required: body.isRequired === undefined ? true : (body.isRequired === true || body.isRequired === 'true'), instructions: body.instructions?.trim() || null, max_files: body.maxFiles ? Number(body.maxFiles) : null, accepted_extensions: Array.isArray(body.acceptedExtensions) ? body.acceptedExtensions : null });
    if (node.parentField) payload[node.parentField] = parentId;
    return (await supabase.table(node.table, { method: 'POST', token: current.token, prefer: 'return=representation', body: payload }))[0];
  }
  async function updateNode(current, type, id, body) {
    const node = NODE_TYPES[type];
    const existing = (await supabase.table(`${node.table}?id=eq.${qp(id)}&organization_id=eq.${qp(current.organization.id)}&standard_scope=eq.tenant&select=*`, { token: current.token }))[0];
    if (!existing) throw Object.assign(new Error('Elemento da norma não encontrado.'), { status: 404 });
    const name = body.title ?? body.name ?? existing.title ?? existing.name;
    if (!text(name)) throw Object.assign(new Error('Título é obrigatório.'), { status: 400 });
    if (body.status !== undefined && !statusOk(body.status)) throw Object.assign(new Error('Status inválido.'), { status: 400 });
    if (!optionalDays(body.defaultDeadlineDays)) throw Object.assign(new Error('Prazo padrão inválido.'), { status: 400 });
    await validateNodeMetadata(current, body);
    const requestedOrder = body.sortOrder === undefined ? null : positiveInt(body.sortOrder);
    const patch = { [type === 'phases' ? 'name' : 'title']: name.trim(), updated_by: current.user.id, updated_at: now() };
    for (const key of ['description', 'code']) if (body[key] !== undefined) patch[key] = body[key] || null;
    if(body.defaultResponsibleUserId!==undefined)patch.default_responsible_user_id=body.defaultResponsibleUserId||null;
    if (requestedOrder !== null && requestedOrder !== Number(existing.sort_order)) {
      const parent = NODE_TYPES[type].parentField;
      const parentFilter = parent ? `&${parent}=eq.${qp(existing[parent])}` : '';
      const siblings = await supabase.table(`${node.table}?standard_id=eq.${qp(existing.standard_id)}&organization_id=eq.${qp(current.organization.id)}&standard_scope=eq.tenant&status=neq.archived${parentFilter}&select=id,sort_order&order=sort_order.asc`, { token: current.token });
      const oldOrder = Number(existing.sort_order);
      const maxOrder = Math.max(oldOrder, ...siblings.map((sibling) => Number(sibling.sort_order) || 0));
      const temporaryOrder = maxOrder + 1;
      await supabase.table(`${node.table}?id=eq.${qp(id)}&organization_id=eq.${qp(current.organization.id)}&standard_scope=eq.tenant`, { method: 'PATCH', token: current.token, prefer: 'return=minimal', body: { sort_order: temporaryOrder } });
      const affected = requestedOrder > oldOrder
        ? siblings.filter((sibling) => sibling.id !== id && Number(sibling.sort_order) > oldOrder && Number(sibling.sort_order) <= requestedOrder)
        : siblings.filter((sibling) => sibling.id !== id && Number(sibling.sort_order) >= requestedOrder && Number(sibling.sort_order) < oldOrder);
      for (const sibling of affected) {
        await supabase.table(`${node.table}?id=eq.${qp(sibling.id)}&organization_id=eq.${qp(current.organization.id)}&standard_scope=eq.tenant`, { method: 'PATCH', token: current.token, prefer: 'return=minimal', body: { sort_order: Number(sibling.sort_order) + (requestedOrder > oldOrder ? -1 : 1), updated_by: current.user.id, updated_at: now() } });
      }
      patch.sort_order = requestedOrder;
    }
    if (body.defaultDeadlineDays !== undefined) patch.default_deadline_days = body.defaultDeadlineDays === '' ? null : Number(body.defaultDeadlineDays);
    if (body.status !== undefined) { patch.status = body.status; if (body.status === 'archived') patch.archived_at = now(); }
    if (type === 'items') { const legacyType = body.responseType; const responseKind = body.responseKind || (legacyType ? ({ text_short: 'text', text_long: 'text', select: 'selection', approval: 'confirmation' }[legacyType] || legacyType) : undefined); if ((legacyType !== undefined && !responseTypes.has(legacyType)) || (responseKind !== undefined && !responseKinds.has(responseKind))) throw Object.assign(new Error('Tipo de resposta inválido.'), { status: 400 }); if (body.dependsOnItemId !== undefined && body.dependsOnItemId && body.dependsOnItemId !== id) { const dependency = await supabase.table(`standard_items?id=eq.${qp(body.dependsOnItemId)}&standard_id=eq.${qp(existing.standard_id)}&standard_scope=eq.tenant&organization_id=eq.${qp(current.organization.id)}&status=neq.archived&select=id`, { token: current.token }); if (!dependency[0]) throw Object.assign(new Error('A dependência precisa pertencer ao mesmo modelo e organização.'), { status: 400 }); } for (const [from, to] of [['responseType', 'response_type'], ['responseKind', 'response_kind'], ['isRequired', 'is_required'], ['instructions', 'instructions'], ['interpretationInternal', 'interpretation_internal'], ['acceptanceCriteria', 'acceptance_criteria'], ['evidenceExample', 'evidence_example'], ['reviewPeriodicity', 'review_periodicity'], ['validationRequired', 'validation_required'], ['defaultResponsibleRoleId', 'default_responsible_role_id'], ['validatorRoleId', 'validator_role_id'], ['weight', 'default_weight'], ['allowsExternalLink', 'allows_external_link'], ['checklist', 'checklist_schema'], ['approvalRequired', 'approval_required'], ['evidenceRequired', 'evidence_required'], ['expectedDocument', 'expected_document'], ['maxFiles', 'max_files'], ['acceptedExtensions', 'accepted_extensions'], ['dependsOnItemId', 'depends_on_item_id']]) if (body[from] !== undefined) patch[to] = from === 'maxFiles' ? (body[from] === '' ? null : Number(body[from])) : body[from]; }
    if (type === 'items') {
      if(body.dependsOnItemId===id)throw Object.assign(new Error('Um item não pode depender de si mesmo.'),{status:400});
      if(body.responseType){
        patch.response_type=storedResponseType(body.responseType);
        patch.response_kind=body.responseKind||({text_long:'text',text_short:'text',select:'selection',approval:'confirmation'}[body.responseType]||body.responseType);
      }
      for(const key of ['depends_on_item_id','default_responsible_role_id','validator_role_id'])if(patch[key]==='')patch[key]=null;
    }
    if (type === 'tasks') for (const [from, to] of [['isRequired', 'is_required'], ['instructions', 'instructions'], ['evidenceRequired', 'evidence_required']]) if (body[from] !== undefined) patch[to] = body[from];
    if (type === 'documents') for (const [from, to] of [['isRequired', 'is_required'], ['instructions', 'instructions'], ['maxFiles', 'max_files'], ['acceptedExtensions', 'accepted_extensions']]) if (body[from] !== undefined) patch[to] = from === 'maxFiles' ? (body[from] === '' ? null : Number(body[from])) : body[from];
    const updated = (await supabase.table(`${node.table}?id=eq.${qp(id)}&organization_id=eq.${qp(current.organization.id)}&standard_scope=eq.tenant`, { method: 'PATCH', token: current.token, prefer: 'return=representation', body: patch }))[0];
    if (!updated) throw Object.assign(new Error('Elemento da norma não encontrado.'), { status: 404 });
    return { existing, updated };
  }
  async function deleteNodeSafely(current, type, id) {
    const node = NODE_TYPES[type];
    const existing = (await supabase.table(`${node.table}?id=eq.${qp(id)}&organization_id=eq.${qp(current.organization.id)}&standard_scope=eq.tenant&select=*`, { token: current.token }))[0];
    if (!existing) throw Object.assign(new Error('Elemento da norma não encontrado.'), { status: 404 });
    const relations = {
      phases: [['standard_clauses', 'phase_id'], ['implementation_phases', 'source_phase_id']],
      clauses: [['standard_requirements', 'clause_id'], ['implementation_clauses', 'source_clause_id']],
      requirements: [['standard_items', 'requirement_id'], ['implementation_requirements', 'source_requirement_id']],
      items: [['standard_template_tasks', 'item_id'], ['standard_expected_documents', 'item_id'], ['standard_acceptance_criteria', 'item_id'], ['standard_item_dependencies', 'item_id'], ['standard_item_dependencies', 'depends_on_item_id'], ['implementation_items', 'source_item_id']],
      tasks: [['implementation_tasks', 'source_task_id']],
      documents: [['implementation_documents', 'source_document_id']]
    }[type] || [];
    const dependencies = [];
    for (const [table, field] of relations) {
      const rows = await supabase.table(`${table}?${field}=eq.${qp(id)}&organization_id=eq.${qp(current.organization.id)}&select=id&limit=1`, { token: current.token });
      if (rows[0]) dependencies.push(table);
    }
    if (dependencies.length) {
      const message = type === 'requirements' || type === 'items'
        ? 'Este requisito já possui dependências ou foi usado em uma implantação. Inative-o para preservar o histórico.'
        : 'Este elemento possui dependências. Inative-o para preservar o histórico.';
      throw Object.assign(new Error(`${message} Dependências: ${[...new Set(dependencies)].join(', ')}.`), { status: 409, code: 'STANDARD_NODE_HAS_DEPENDENCIES' });
    }
    const deleted = (await supabase.table(`${node.table}?id=eq.${qp(id)}&organization_id=eq.${qp(current.organization.id)}&standard_scope=eq.tenant`, { method: 'DELETE', token: current.token, prefer: 'return=representation' }))[0];
    if (!deleted) throw Object.assign(new Error('O elemento não pôde ser excluído.'), { status: 409 });
    return { existing, deleted };
  }

  return {
    'POST /api/global-catalog': async (req,res) => {
      const current=await canManage(req,res);
      if(!current || !await requireOrganization(current,res)) return;
      if(current.role!=='admin') return error(res,403,'Acesso administrativo necessário.',requestId());
      try {
        const {action,data}=await readBody(req);
        if (!data || typeof data!=='object' || Array.isArray(data) ||
            !['access','list','get','create','save','new','duplicate','copy','node','asset','audit_resource','journey_defaults','audit_stages','preview_import','import_file','withdraw','publish','deactivate','archive','remove','adopt'].includes(action))
          return error(res,400,'Operação inválida.',requestId());
        if(action==='access') return json(res,200,{editor:await supabase.rpc('gi_editor',{},current.token)});
        if(['preview_import','import_file'].includes(action)){
          if(!await supabase.rpc('gi_editor',{},current.token))return error(res,403,'Acesso editorial necessário.',requestId());
          let preview;
          try{preview=await previewCatalogImport(data.name,data.content);}
          catch{return error(res,422,'Arquivo inválido. Use CSV ou XLSX com até 500 linhas e 500 KB.',requestId());}
          if(action==='preview_import')return json(res,200,{result:preview});
          if(preview.errors.length||preview.digest!==data.digest)return error(res,422,'Confira a prévia e corrija os erros antes de importar.',requestId());
          const result=await supabase.rpc('gi_import_catalog',{p_model:data.model,p_edition:data.edition,p_lock:data.lock,p_digest:preview.digest,p_rows:preview.rows},current.token);
          return json(res,200,{result});
        }
        const result=action==='adopt'
          ? await supabase.rpc('gi_adopt',{p_model:data.model,p_revision:data.revision},current.token)
          : action==='audit_resource'
            ? await supabase.rpc('gi_save_audit_resource',{p_data:data},current.token)
            : await supabase.rpc('gi_catalog',{p_action:action,p_data:data},current.token);
        return json(res,200,{result});
      } catch(cause) {
        const issue={
          '42501':[403,'Seu perfil não pode alterar este catálogo.'],
          '40001':[409,'Outra alteração foi salva. Reabra a versão antes de continuar.'],
          '23505':[409,'Código, título, ordem ou rascunho já existente. Confira a estrutura.'],
          '23503':[409,'Há dependências. Preserve a estrutura e use Inativar.'],
          '23514':[422,'Confira fonte, descrição, edital, prazos e requisitos ativos. Toda fase e cláusula precisa ter conteúdo válido.'],
          '23502':[422,'Preencha os campos obrigatórios.'],
          '22P02':[400,'Identificador ou valor inválido.'],
          P0002:[404,'Modelo ou versão indisponível neste ambiente.'],
          PGRST202:[503,'O banco ainda não recebeu a atualização do catálogo global.']
        }[cause.details?.code];
        return issue ? error(res,issue[0],issue[1],requestId()) : failure(res,cause);
      }
    },
    'POST /api/standards/import/iso-20000-1': async (req,res) => {
      const current=await canManage(req,res); if(!current)return;
      const org=await requireOrganization(current,res);if(!org)return;
      try {
        const id=await supabase.rpc('seed_iso_20000_1_model',{p_organization_id:org.id,p_created_by:current.user.id},current.token);
        const standard=id && await getStandard(current,id);
        if(!standard || standard.organization_id!==org.id || standard.status==='archived')return error(res,409,'Confira o modelo ISO existente e seu estado.',requestId());
        const model=await hierarchy(current,standard);
        const expected=['KICKOFF','PLANEJAMENTO','IMPLANTACAO','KIT_PRE_AUDITORIA','KIT_AUDITORIA','AUDITORIA'];
        if(!expected.every(code=>model.phases.some(p=>p.code===code&&p.clauses.some(c=>c.requirements.some(r=>r.items.length)))))return error(res,409,'O modelo existente está incompleto. Revise as fases antes de publicar.',requestId());
        return json(res,200,{standard});
      } catch(cause){return failure(res,cause)}
    },
    'DELETE /api/standards/:id': async(req,res,params)=>{
      const current=await canManage(req,res);if(!current)return;
      if(!await requireOrganization(current,res))return;
      try{
        const removed=await supabase.rpc('remove_unused_standard',{p_standard:params.id},current.token);
        if(removed!==params.id)return error(res,409,'Exclusão não confirmada.',requestId());
        return json(res,200,{removed});
      }catch(cause){
        if(cause.details?.code==='23503')return error(res,409,'Esta norma possui vínculos. Use Arquivar para preservar o histórico.',requestId());
        if(cause.details?.code==='P0002')return error(res,404,'Norma não encontrada.',requestId());
        return failure(res,cause);
      }
    },
    'GET /api/standard-roles': async (req, res) => {
      const current = await requirePermission(req, res, 'standards.read'); if (!current) return;
      const organization = await requireOrganization(current, res); if (!organization) return;
      try { const roles = await supabase.table(`standard_roles?organization_id=eq.${qp(organization.id)}&status=eq.active&select=id,code,name&order=name.asc`, { token: current.token }); return json(res, 200, { roles }); } catch (cause) { return failure(res, cause); }
    },
    'GET /api/standards': async (req, res) => {
      const current = await requirePermission(req, res, 'standards.read'); if (!current) return;
      const organization = await requireOrganization(current, res); if (!organization) return;
      const url = new URL(req.url, 'http://localhost'); const filters = ['status=neq.archived', `or=(scope.eq.global,organization_id.eq.${qp(organization.id)})`, 'select=id,organization_id,scope,code,name,description,version,status,created_at,updated_at', 'order=name.asc'];
      if (url.searchParams.get('search')) filters.push(`or=(name.ilike.*${qp(url.searchParams.get('search'))}*,code.ilike.*${qp(url.searchParams.get('search'))}*)`);
      try { return json(res, 200, { canManage:current.role==='admin', standards: await supabase.table(`standards?${filters.join('&')}`, { token: current.token }) }); } catch (cause) { return failure(res, cause); }
    },
    'POST /api/standards': async (req, res) => {
      const current = await canManage(req, res); if (!current) return; const organization = await requireOrganization(current, res); if (!organization) return; const body = await readBody(req);
      if (!text(body.code, 60) || !text(body.name, 180)) return error(res, 400, 'Código e nome da norma são obrigatórios.', requestId());
      try { const version = body.version === undefined || body.version === '' ? 1 : Number(body.version); if (!Number.isInteger(version) || version < 1) return error(res, 400, 'Versão inválida.', requestId()); if (body.status !== undefined && !statusOk(body.status)) return error(res, 400, 'Status inválido.', requestId()); const standard = (await supabase.table('standards', { method: 'POST', token: current.token, prefer: 'return=representation', body: { organization_id: organization.id, scope: 'tenant', code: body.code.trim().toUpperCase(), name: body.name.trim(), description: body.description?.trim() || null, version, status: body.status || 'active', ...(body.validFrom ? { valid_from: body.validFrom } : {}), created_by: current.user.id, updated_by: current.user.id } }))[0]; if (!standard?.id) throw new Error('A norma não foi persistida.'); await ensureDefaultPhases(current, standard); await history(current, standard.id, 'standard', standard.id, 'created', standard.version, standard); return json(res, 201, { standard }); } catch (cause) { return failure(res, cause); }
    },
    'GET /api/standards/:id': async (req, res, params) => {
      const current = await requirePermission(req, res, 'standards.read'); if (!current) return; const organization = await requireOrganization(current, res); if (!organization) return;
      try {
        const standard = await getStandard(current, params.id);
        if (!standard || standard.status === 'archived') return error(res, 404, 'Norma não encontrada.', requestId());
        if (standard.scope==='global') {
          const nodes=await supabase.rpc('gi_published_tree',{p_model:standard.id},current.token);
          function children(parent) {
            return nodes.filter(n=>n.parent===parent).map(n=>{
              const level={phase:'clauses',clause:'requirements',criterion:'requirements',requirement:'items'}[n.kind];
              return {...n,name:n.title,...(level?{[level]:children(n.id)}:{})};
            });
          }
          return json(res,200,{standard:{...standard,phases:children(null)},protected:true});
        }
        const copies=await supabase.table(`gi_adoptions?organization_id=eq.${qp(organization.id)}&standard_id=eq.${qp(standard.id)}&select=standard_id`,{token:current.token});
        return json(res,200,{standard:await hierarchy(current,standard),protected:copies.length>0||current.role!=='admin'});
      } catch(cause) {return failure(res,cause);}
    },
    'GET /api/standards/:id/readiness': async (req, res, params) => {
      const current = await requirePermission(req, res, 'standards.read'); if (!current) return; const organization = await requireOrganization(current, res); if (!organization) return;
      try { const standard = await getStandard(current, params.id); if (!standard || standard.status === 'archived') return error(res, 404, 'Norma não encontrada.', requestId()); return json(res, 200, { readiness: readiness(await hierarchy(current, standard)) }); } catch (cause) { return failure(res, cause); }
    },
    'GET /api/standards/:id/history': async (req, res, params) => {
      const current = await requirePermission(req, res, 'standards.read'); if (!current) return; const organization = await requireOrganization(current, res); if (!organization) return;
      try {
        const standard = await getStandard(current, params.id);
        if (!standard || standard.scope !== 'tenant' || standard.organization_id !== organization.id) return error(res, 404, 'Norma não encontrada.', requestId());
        const historyRows = await supabase.table(`standard_change_history?standard_id=eq.${qp(params.id)}&organization_id=eq.${qp(organization.id)}&select=id,entity_type,entity_id,action,version,changed_by,changed_at,snapshot&order=changed_at.desc&limit=100`, { token: current.token });
        return json(res, 200, { history: historyRows });
      } catch (cause) { return failure(res, cause); }
    },
    'POST /api/standards/:id/versions': async (req, res, params) => {
      const current = await canManage(req, res); if (!current) return; const organization = await requireOrganization(current, res); if (!organization) return;
      const body = await readBody(req);
      try {
        const standard = await getStandard(current, params.id);
        if (!standard || standard.scope !== 'tenant' || standard.organization_id !== organization.id || standard.status === 'archived') return error(res, 404, 'Norma não encontrada.', requestId());
        const requestedVersion = body.version === undefined || body.version === '' ? Number(standard.version || 1) + 1 : Number(body.version);
        if (!Number.isInteger(requestedVersion) || requestedVersion < 1) return error(res, 400, 'Versão inválida.', requestId());
        const snapshot = await hierarchy(current, standard);
        const existing = await supabase.table(`standard_versions?standard_id=eq.${qp(standard.id)}&standard_scope=eq.tenant&organization_id=eq.${qp(organization.id)}&version=eq.${requestedVersion}&select=id`, { token: current.token });
        if (existing[0]) return error(res, 409, 'Essa versão da norma já existe.', requestId());
        const version = (await supabase.table('standard_versions', { method: 'POST', token: current.token, prefer: 'return=representation', body: { standard_id: standard.id, standard_scope: 'tenant', organization_id: organization.id, version: requestedVersion, status: 'draft', valid_from: body.validFrom || standard.valid_from || null, snapshot, created_by: current.user.id } }))[0];
        await supabase.table(`standards?id=eq.${qp(standard.id)}&organization_id=eq.${qp(organization.id)}&scope=eq.tenant`, { method: 'PATCH', token: current.token, prefer: 'return=minimal', body: { version: requestedVersion, valid_from: body.validFrom || standard.valid_from || null, updated_by: current.user.id, updated_at: now() } });
        await history(current, standard.id, 'standard_version', version.id, 'created', requestedVersion, version);
        return json(res, 201, { version });
      } catch (cause) { return failure(res, cause); }
    },
    'GET /api/standards/:id/versions': async (req, res, params) => {
      const current = await requirePermission(req, res, 'standards.read'); if (!current) return; const organization = await requireOrganization(current, res); if (!organization) return;
      try { const standard = await getStandard(current, params.id); if (!standard || standard.scope !== 'tenant' || standard.organization_id !== organization.id) return error(res, 404, 'Norma não encontrada.', requestId()); const versions = await supabase.table(`standard_versions?standard_id=eq.${qp(params.id)}&organization_id=eq.${qp(organization.id)}&standard_scope=eq.tenant&select=id,version,status,valid_from,created_by,created_at&order=version.desc`, { token: current.token }); return json(res, 200, { versions }); } catch (cause) { return failure(res, cause); }
    },
    'POST /api/standards/:id/versions/:versionId/publish': async (req, res, params) => {
      const current = await canManage(req, res); if (!current) return; const organization = await requireOrganization(current, res); if (!organization) return;
      try { const version = (await supabase.table(`standard_versions?id=eq.${qp(params.versionId)}&standard_id=eq.${qp(params.id)}&organization_id=eq.${qp(organization.id)}&standard_scope=eq.tenant&select=*`, { token: current.token }))[0]; if (!version) return error(res, 404, 'Versão não encontrada.', requestId()); const model = await getStandard(current, params.id); if(!model||model.status!=='active'||version.status!=='draft')return error(res,409,'Selecione um rascunho de uma norma ativa.',requestId()); const snapshot=await hierarchy(current,model);const check = readiness(snapshot); if (!check.ready) return error(res, 409, `Não é possível publicar: ${check.warnings.join(' ')}`, requestId());
        const published=await supabase.rpc('publish_standard_model',{p_model:model.id,p_version:version.id},current.token);
        if(published?.id!==version.id||published.status!=='active'||!published.snapshot?.phases?.length)
          return error(res,502,'A publicação não foi confirmada.',requestId());
        return json(res,200,{version:published});
      } catch (cause) { return failure(res, cause); }
    },
    'POST /api/standards/:id/versions/:versionId/archive': async (req, res, params) => {
      const current = await canManage(req, res); if (!current) return; const organization = await requireOrganization(current, res); if (!organization) return;
      try { const version = (await supabase.table(`standard_versions?id=eq.${qp(params.versionId)}&standard_id=eq.${qp(params.id)}&organization_id=eq.${qp(organization.id)}&standard_scope=eq.tenant&select=*`, { token: current.token }))[0]; if (!version) return error(res, 404, 'Versão não encontrada.', requestId()); if (version.status === 'active') return error(res, 409, 'Publique outra versão antes de arquivar a versão ativa.', requestId()); const archived = (await supabase.table(`standard_versions?id=eq.${qp(params.versionId)}&organization_id=eq.${qp(organization.id)}&standard_scope=eq.tenant`, { method: 'PATCH', token: current.token, prefer: 'return=representation', body: { status: 'archived' } }))[0]; await history(current, params.id, 'standard_version', archived.id, 'archived', archived.version, archived); return json(res, 200, { version: archived }); } catch (cause) { return failure(res, cause); }
    },
    'PATCH /api/standards/:id': async (req, res, params) => {
      const current = await canManage(req, res); if (!current) return; const organization = await requireOrganization(current, res); if (!organization) return; const body = await readBody(req);
      try { const standard = await getStandard(current, params.id); if (!standard || standard.scope !== 'tenant' || standard.organization_id !== organization.id || standard.status === 'archived') return error(res, 404, 'Norma não encontrada.', requestId()); if (body.name !== undefined && !text(body.name, 180)) return error(res, 400, 'Nome inválido.', requestId()); if (body.code !== undefined && !text(body.code, 60)) return error(res, 400, 'Código inválido.', requestId()); if (body.status !== undefined && !statusOk(body.status)) return error(res, 400, 'Status inválido.', requestId()); if (body.version !== undefined && (!Number.isInteger(Number(body.version)) || Number(body.version) < 1)) return error(res, 400, 'Versão inválida.', requestId()); const patch = { updated_by: current.user.id, updated_at: now(), version: body.version === undefined ? Number(standard.version || 1) + 1 : Number(body.version) }; for (const key of ['name', 'code', 'description', 'status']) if (body[key] !== undefined) patch[key] = key === 'code' ? body[key].trim().toUpperCase() : body[key] || null; if (body.validFrom !== undefined) patch.valid_from = body.validFrom || null; if (patch.status === 'archived') patch.archived_at = now(); const updated = (await supabase.table(`standards?id=eq.${qp(params.id)}&organization_id=eq.${qp(organization.id)}&scope=eq.tenant`, { method: 'PATCH', token: current.token, prefer: 'return=representation', body: patch }))[0]; await history(current, updated.id, 'standard', updated.id, patch.status === 'archived' ? 'archived' : 'updated', updated.version, updated); return json(res, 200, { standard: updated }); } catch (cause) { return failure(res, cause); }
    },
    'POST /api/standards/:id/archive': async (req, res, params) => {
      const current = await canManage(req, res); if (!current) return; const organization = await requireOrganization(current, res); if (!organization) return;
      try { const standard = await getStandard(current, params.id); if (!standard || standard.scope !== 'tenant' || standard.organization_id !== organization.id) return error(res, 404, 'Norma não encontrada.', requestId()); const updated = (await supabase.table(`standards?id=eq.${qp(params.id)}&organization_id=eq.${qp(organization.id)}&scope=eq.tenant`, { method: 'PATCH', token: current.token, prefer: 'return=representation', body: { status: 'archived', archived_at: now(), updated_by: current.user.id, updated_at: now(), version: Number(standard.version || 1) + 1 } }))[0]; await history(current, updated.id, 'standard', updated.id, 'archived', updated.version, updated); return json(res, 200, { standard: updated }); } catch (cause) { return failure(res, cause); }
    },
    'POST /api/standards/:standardId/:type/:parentId': async (req, res, params) => {
      const current = await canManage(req, res); if (!current) return; const organization = await requireOrganization(current, res); if (!organization) return; const node = NODE_TYPES[params.type]; if (!node || params.type === 'phases') return error(res, 404, 'Tipo de elemento inválido.', requestId());
      try { const standard = await getStandard(current, params.standardId); if (!standard || standard.scope !== 'tenant' || standard.organization_id !== organization.id || standard.status === 'archived') return error(res, 404, 'Norma não encontrada.', requestId()); const created = await createNode(current, params.type, standard, params.parentId, await readBody(req)); await history(current, standard.id, params.type, created.id, 'created', standard.version, created); return json(res, 201, { node: created }); } catch (cause) { return failure(res, cause); }
    },
    'POST /api/standards/:standardId/phases': async (req, res, params) => {
      const current = await canManage(req, res); if (!current) return; const organization = await requireOrganization(current, res); if (!organization) return; try { const standard = await getStandard(current, params.standardId); if (!standard || standard.scope !== 'tenant' || standard.organization_id !== organization.id || standard.status === 'archived') return error(res, 404, 'Norma não encontrada.', requestId()); const created = await createNode(current, 'phases', standard, null, await readBody(req)); await history(current, standard.id, 'phase', created.id, 'created', standard.version, created); return json(res, 201, { node: created }); } catch (cause) { return failure(res, cause); }
    },
    'GET /api/standards/nodes/items/:id/criteria': async (req, res, params) => {
      const current = await requirePermission(req, res, 'standards.read'); if (!current) return; const organization = await requireOrganization(current, res); if (!organization) return;
      try { const item = (await supabase.table(`standard_items?id=eq.${qp(params.id)}&organization_id=eq.${qp(organization.id)}&standard_scope=eq.tenant&status=neq.archived&select=id,standard_id`, { token: current.token }))[0]; if (!item) return error(res, 404, 'Requisito não encontrado.', requestId()); const criteria = await supabase.table(`standard_acceptance_criteria?item_id=eq.${qp(params.id)}&organization_id=eq.${qp(organization.id)}&status=neq.archived&order=sort_order.asc`, { token: current.token }); return json(res, 200, { criteria }); } catch (cause) { return failure(res, cause); }
    },
    'POST /api/standards/nodes/items/:id/criteria': async (req, res, params) => {
      const current = await canManage(req, res); if (!current) return; const organization = await requireOrganization(current, res); if (!organization) return; const body = await readBody(req);
      if (!text(body.statement, 1000)) return error(res, 400, 'O critério de aprovação é obrigatório.', requestId());
      try { const item = (await supabase.table(`standard_items?id=eq.${qp(params.id)}&organization_id=eq.${qp(organization.id)}&standard_scope=eq.tenant&status=neq.archived&select=id,standard_id,requirement_id`, { token: current.token }))[0]; if (!item) return error(res, 404, 'Requisito não encontrado.', requestId()); const weight = body.weight === undefined || body.weight === '' ? 1 : Number(body.weight); if (!Number.isFinite(weight) || weight < 0) return error(res, 400, 'Peso inválido.', requestId()); const criteria = (await supabase.table('standard_acceptance_criteria', { method: 'POST', token: current.token, prefer: 'return=representation', body: { standard_id: item.standard_id, standard_scope: 'tenant', organization_id: organization.id, requirement_id: item.requirement_id, item_id: item.id, code: text(body.code, 60) ? body.code.trim().toUpperCase() : null, statement: body.statement.trim(), sort_order: positiveInt(body.sortOrder), is_required: body.isRequired !== false, weight, status: 'active', created_by: current.user.id, updated_by: current.user.id } }))[0]; await history(current, item.standard_id, 'acceptance_criteria', criteria.id, 'created', 1, criteria); return json(res, 201, { criterion: criteria }); } catch (cause) { return failure(res, cause); }
    },
    'PATCH /api/standards/nodes/items/:itemId/criteria/:criterionId': async (req, res, params) => {
      const current = await canManage(req, res); if (!current) return; const organization = await requireOrganization(current, res); if (!organization) return; const body = await readBody(req);
      try { const existing = (await supabase.table(`standard_acceptance_criteria?id=eq.${qp(params.criterionId)}&item_id=eq.${qp(params.itemId)}&organization_id=eq.${qp(organization.id)}&standard_scope=eq.tenant&select=*`, { token: current.token }))[0]; if (!existing) return error(res, 404, 'Critério não encontrado.', requestId()); const weight = body.weight === undefined || body.weight === '' ? existing.weight : Number(body.weight); if (!Number.isFinite(weight) || weight < 0) return error(res, 400, 'Peso inválido.', requestId()); const updated = (await supabase.table(`standard_acceptance_criteria?id=eq.${qp(params.criterionId)}&item_id=eq.${qp(params.itemId)}&organization_id=eq.${qp(organization.id)}&standard_scope=eq.tenant`, { method: 'PATCH', token: current.token, prefer: 'return=representation', body: { ...(body.statement === undefined ? {} : { statement: text(body.statement, 1000) ? body.statement.trim() : existing.statement }), ...(body.code === undefined ? {} : { code: body.code ? body.code.trim().toUpperCase() : null }), ...(body.sortOrder === undefined ? {} : { sort_order: positiveInt(body.sortOrder) }), ...(body.isRequired === undefined ? {} : { is_required: body.isRequired !== false }), ...(body.weight === undefined ? {} : { weight }), ...(body.status === undefined ? {} : { status: body.status, archived_at: body.status === 'archived' ? now() : null }), updated_by: current.user.id, updated_at: now() } }))[0]; await history(current, existing.standard_id, 'acceptance_criteria', existing.id, updated.status === 'archived' ? 'archived' : 'updated', 1, updated); return json(res, 200, { criterion: updated }); } catch (cause) { return failure(res, cause); }
    },
    'PATCH /api/standards/nodes/:type/:id': async (req, res, params) => {
      const current = await canManage(req, res); if (!current) return; const organization = await requireOrganization(current, res); if (!organization) return; if (!NODE_TYPES[params.type]) return error(res, 404, 'Tipo de elemento inválido.', requestId());
      try { const result = await updateNode(current, params.type, params.id, await readBody(req)); const standard = await getStandard(current, result.existing.standard_id); const nextVersion = Number(standard?.version || 1) + 1; await supabase.table(`standards?id=eq.${qp(result.existing.standard_id)}&organization_id=eq.${qp(organization.id)}&scope=eq.tenant`, { method: 'PATCH', token: current.token, prefer: 'return=minimal', body: { version: nextVersion, updated_by: current.user.id, updated_at: now() } }); await history(current, result.existing.standard_id, params.type, params.id, result.updated.status === 'archived' ? 'archived' : result.updated.sort_order !== result.existing.sort_order ? 'reordered' : 'updated', nextVersion, result.updated); return json(res, 200, { node: result.updated, standardVersion: nextVersion }); } catch (cause) { return failure(res, cause); }
    },
    'DELETE /api/standards/nodes/:type/:id': async (req, res, params) => {
      const current = await canManage(req, res); if (!current) return; const organization = await requireOrganization(current, res); if (!organization) return; if (!NODE_TYPES[params.type]) return error(res, 404, 'Tipo de elemento inválido.', requestId());
      try { const result = await deleteNodeSafely(current, params.type, params.id); const standard = await getStandard(current, result.existing.standard_id); const nextVersion = Number(standard?.version || 1) + 1; await supabase.table(`standards?id=eq.${qp(result.existing.standard_id)}&organization_id=eq.${qp(organization.id)}&scope=eq.tenant`, { method: 'PATCH', token: current.token, prefer: 'return=minimal', body: { version: nextVersion, updated_by: current.user.id, updated_at: now() } }); await history(current, result.existing.standard_id, params.type, params.id, 'archived', nextVersion, { ...result.existing, deletion: 'physical', deleted_at: now() }); return json(res, 200, { deleted: true, standardVersion: nextVersion }); } catch (cause) { return failure(res, cause); }
    },
    'POST /api/standards/nodes/:type/:id/archive': async (req, res, params) => {
      const current = await canManage(req, res); if (!current) return; const organization = await requireOrganization(current, res); if (!organization) return; if (!NODE_TYPES[params.type]) return error(res, 404, 'Tipo de elemento inválido.', requestId());
      try { const result = await updateNode(current, params.type, params.id, { status: 'archived' }); const standard = await getStandard(current, result.existing.standard_id); const nextVersion = Number(standard?.version || 1) + 1; await supabase.table(`standards?id=eq.${qp(result.existing.standard_id)}&organization_id=eq.${qp(organization.id)}&scope=eq.tenant`, { method: 'PATCH', token: current.token, prefer: 'return=minimal', body: { version: nextVersion, updated_by: current.user.id, updated_at: now() } }); await history(current, result.existing.standard_id, params.type, params.id, 'archived', nextVersion, result.updated); return json(res, 200, { node: result.updated, standardVersion: nextVersion }); } catch (cause) { return failure(res, cause); }
    },
    'POST /api/standards/nodes/:type/:id/duplicate': async (req, res, params) => {
      const current = await canManage(req, res); if (!current) return; const organization = await requireOrganization(current, res); if (!organization) return;
      if (params.type !== 'items') return error(res, 400, 'Somente itens podem ser duplicados nesta tela.', requestId());
      try { const source = (await supabase.table(`standard_items?id=eq.${qp(params.id)}&organization_id=eq.${qp(organization.id)}&standard_scope=eq.tenant&status=neq.archived&select=*`, { token: current.token }))[0]; if (!source) return error(res, 404, 'Item não encontrado.', requestId()); const copyPayload = { standard_id: source.standard_id, standard_scope: source.standard_scope, organization_id: organization.id, requirement_id: source.requirement_id, code: null, title: `${source.title} (cópia)`, description: source.description, sort_order: Number(source.sort_order || 1) + 1, status: 'active', default_deadline_days: source.default_deadline_days, default_responsible_user_id: source.default_responsible_user_id, response_type: source.response_type, response_kind: source.response_kind, is_required: source.is_required, instructions: source.instructions, interpretation_internal: source.interpretation_internal, acceptance_criteria: source.acceptance_criteria, evidence_example: source.evidence_example, review_periodicity: source.review_periodicity, validation_required: source.validation_required, default_responsible_role_id: source.default_responsible_role_id, validator_role_id: source.validator_role_id, default_weight: source.default_weight, allows_external_link: source.allows_external_link, checklist_schema: source.checklist_schema, approval_required: source.approval_required, evidence_required: source.evidence_required, expected_document: source.expected_document, max_files: source.max_files, accepted_extensions: source.accepted_extensions, created_by: current.user.id, updated_by: current.user.id }; if (source.depends_on_item_id) copyPayload.depends_on_item_id = source.depends_on_item_id; const copy = (await supabase.table('standard_items', { method: 'POST', token: current.token, prefer: 'return=representation', body: copyPayload }))[0]; const tasks = await supabase.table(`standard_template_tasks?item_id=eq.${qp(source.id)}&organization_id=eq.${qp(organization.id)}&status=neq.archived&select=*`, { token: current.token }); for (const task of tasks) await supabase.table('standard_template_tasks', { method: 'POST', token: current.token, prefer: 'return=minimal', body: { standard_id: source.standard_id, standard_scope: 'tenant', organization_id: organization.id, item_id: copy.id, code: null, title: `${task.title} (cópia)`, description: task.description, sort_order: task.sort_order, status: 'active', default_deadline_days: task.default_deadline_days, default_responsible_user_id: task.default_responsible_user_id, is_required: task.is_required, instructions: task.instructions, evidence_required: task.evidence_required, created_by: current.user.id, updated_by: current.user.id } }); const documents = await supabase.table(`standard_expected_documents?item_id=eq.${qp(source.id)}&organization_id=eq.${qp(organization.id)}&status=neq.archived&select=*`, { token: current.token }); for (const document of documents) await supabase.table('standard_expected_documents', { method: 'POST', token: current.token, prefer: 'return=minimal', body: { standard_id: source.standard_id, standard_scope: 'tenant', organization_id: organization.id, item_id: copy.id, code: null, title: `${document.title} (cópia)`, description: document.description, sort_order: document.sort_order, status: 'active', default_deadline_days: document.default_deadline_days, default_responsible_user_id: document.default_responsible_user_id, is_required: document.is_required, instructions: document.instructions, max_files: document.max_files, accepted_extensions: document.accepted_extensions, created_by: current.user.id, updated_by: current.user.id } }); const standard = await getStandard(current, source.standard_id); const nextVersion = Number(standard?.version || 1) + 1; await supabase.table(`standards?id=eq.${qp(source.standard_id)}&organization_id=eq.${qp(organization.id)}&scope=eq.tenant`, { method: 'PATCH', token: current.token, prefer: 'return=minimal', body: { version: nextVersion, updated_by: current.user.id, updated_at: now() } }); await history(current, source.standard_id, 'items', copy.id, 'created', nextVersion, copy); return json(res, 201, { node: copy, standardVersion: nextVersion }); } catch (cause) { return failure(res, cause); }
    }
  };
}

function json(res, status, body) { res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(body)); }

export { createStandardsRoutes };
