const q = (value) => encodeURIComponent(String(value));
const text = (value, max = 180) => typeof value === 'string' && value.trim().length >= 2 && value.trim().length <= max;
const eventTypes = new Set(['appointment', 'meeting', 'kickoff', 'audit', 'visit', 'training', 'ritual', 'follow_up', 'task']);
const statuses = new Set(['scheduled', 'confirmed', 'in_progress', 'completed', 'cancelled', 'archived']);
const priorities = new Set(['low', 'normal', 'high', 'urgent']);
const agendaColors = new Set(['tomate', 'flamingo', 'tangerina', 'banana', 'salvia', 'manjericao', 'pavao', 'mirtilo', 'lavanda', 'uva', 'grafite']);
const ritePeriodicities = new Set(['none', 'daily', 'weekly', 'biweekly', 'monthly', 'quarterly', 'semiannual', 'annual', 'custom']);
const periodicityRule = { daily: 'FREQ=DAILY;INTERVAL=1', weekly: 'FREQ=WEEKLY;INTERVAL=1', biweekly: 'FREQ=WEEKLY;INTERVAL=2', monthly: 'FREQ=MONTHLY;INTERVAL=1', quarterly: 'FREQ=MONTHLY;INTERVAL=3', semiannual: 'FREQ=MONTHLY;INTERVAL=6', annual: 'FREQ=YEARLY;INTERVAL=1' };

// Short cycles use the existing custom RRULE representation. Preserve the UI choice on reload.
const shortCycles = new Set(['daily','weekly','biweekly']);
export function storedCycle(periodicity, config) {
  const { preset: ignored, ...rest } = config || {};
  return shortCycles.has(periodicity)
    ? {periodicity:'custom',recurrence_config:{...rest,preset:periodicity}}
    : {periodicity,recurrence_config:rest};
}
export function displayedCycle(row) {
  const preset=row.recurrence_config?.preset;
  return row.periodicity==='custom' && shortCycles.has(preset) && periodicityRule[preset]===row.recurrence_rule
    ? {...row, periodicity:preset} : row;
}

function createAgendaRoutes({ supabase, requirePermission, requireOrganization, readBody, error, failure, requestId, now }) {
  // The server resolves the active organization from the authenticated session
  // (the same active_org context used by the RLS policies), never from payload data.
  async function member(current, userId) { return Boolean((await supabase.table(`organization_members?organization_id=eq.${q(current.organization.id)}&user_id=eq.${q(userId)}&status=eq.active&select=user_id`, { token: current.token }))[0]); }
  async function validateLink(current, table, id) { return (await supabase.table(`${table}?id=eq.${q(id)}&organization_id=eq.${q(current.organization.id)}&status=neq.archived&select=*`, { token: current.token }))[0] || null; }
  async function validateContextLinks(current, organization, body) {
    const links = {};
    for (const [field, table] of [['leadId', 'leads'], ['implementationId', 'implementations'], ['trainingId', 'trainings'], ['allocationId', 'professional_allocations']]) if (body[field]) {
      links[field] = await validateLink(current, table, body[field]);
      if (!links[field]) throw Object.assign(new Error(`Vínculo inválido: ${field}.`), { status: 400 });
    }
    if (links.implementationId?.customer_id && body.clientId && links.implementationId.customer_id !== body.clientId) throw Object.assign(new Error('Implantação e cliente precisam pertencer ao mesmo vínculo.'), { status: 400 });
    if (links.trainingId?.customer_id && body.clientId && links.trainingId.customer_id !== body.clientId) throw Object.assign(new Error('Treinamento e cliente precisam pertencer ao mesmo vínculo.'), { status: 400 });
    if (links.allocationId?.customer_id && body.clientId && links.allocationId.customer_id !== body.clientId) throw Object.assign(new Error('Alocação e cliente precisam pertencer ao mesmo vínculo.'), { status: 400 });
    return links;
  }
  async function profileScopes(current) {
    if (!current.organization) return null;
    const assignments = await supabase.table(`organization_profile_assignments?organization_id=eq.${q(current.organization.id)}&user_id=eq.${q(current.user.id)}&status=eq.active&select=id,profile_code`, { token: current.token });
    if (!assignments.length) return null;
    const ids = assignments.map((row) => row.id);
    const scopes = await supabase.table(`organization_profile_assignment_scopes?assignment_id=in.(${ids.map(q).join(',')})&organization_id=eq.${q(current.organization.id)}&select=assignment_id,customer_id,project_id`, { token: current.token });
    return { assignments, scopes };
  }
  async function visibleToCurrent(current, row) {
    const role = current.role;
    if (['admin', 'organization_admin', 'master_admin', 'manager', 'operational'].includes(role)) return true;
    if (role === 'client_viewer') {
      const membership = await supabase.table(`customer_portal_members?organization_id=eq.${q(current.organization.id)}&user_id=eq.${q(current.user.id)}&customer_id=eq.${q(row.client_id || '')}&status=eq.active&select=id`, { token: current.token });
      return Boolean(membership[0]) && ['client', 'all'].includes(row.visibility_scope || 'internal');
    }
    if (role === 'commercial') {
      if (row.responsible_user_id === current.user.id || ['commercial', 'all'].includes(row.visibility_scope || 'internal')) return true;
      if (row.lead_id) {
        const lead = await supabase.table(`leads?id=eq.${q(row.lead_id)}&organization_id=eq.${q(current.organization.id)}&assigned_to=eq.${q(current.user.id)}&select=id`, { token: current.token });
        return Boolean(lead[0]);
      }
      return false;
    }
    if (role === 'finance') return row.visibility_scope === 'finance';
    const assignment = await profileScopes(current);
    if (!assignment) return row.responsible_user_id === current.user.id;
    if (assignment.assignments.some((item) => !assignment.scopes.some((scope) => scope.assignment_id === item.id))) return true;
    return row.responsible_user_id === current.user.id || assignment.scopes.some((scope) => (scope.customer_id && scope.customer_id === row.client_id) || (scope.project_id && scope.project_id === row.project_id));
  }
  async function scopedEvent(current, id) {
    const row = (await supabase.table(`calendar_events?id=eq.${q(id)}&organization_id=eq.${q(current.organization.id)}&select=*`, { token: current.token }))[0] || null;
    return row && await visibleToCurrent(current, row) ? row : null;
  }
  async function conflicts(current, start, end, ignoreId = null) {
    const params = `organization_id=eq.${q(current.organization.id)}&status=not.in.(cancelled,archived)&starts_at=lt.${q(end)}&ends_at=gt.${q(start)}&select=id,title,starts_at,ends_at`;
    const rows = await supabase.table(`calendar_events?${params}`, { token: current.token });
    return rows.filter((row) => row.id !== ignoreId);
  }
  async function detail(current, row) {
    const [participants, occurrences, history, documents, customer, implementation, phase] = await Promise.all([
      supabase.table(`calendar_event_participants?event_id=eq.${q(row.id)}&organization_id=eq.${q(current.organization.id)}&select=*`, { token: current.token }),
      supabase.table(`calendar_event_occurrences?event_id=eq.${q(row.id)}&organization_id=eq.${q(current.organization.id)}&select=*&order=occurrence_starts_at.asc`, { token: current.token }),
      supabase.table(`calendar_event_history?event_id=eq.${q(row.id)}&organization_id=eq.${q(current.organization.id)}&select=*&order=changed_at.desc`, { token: current.token }),
      supabase.table(`calendar_event_documents?event_id=eq.${q(row.id)}&organization_id=eq.${q(current.organization.id)}&select=document_id`, { token: current.token }),
      row.client_id ? supabase.table(`customers?id=eq.${q(row.client_id)}&organization_id=eq.${q(current.organization.id)}&select=id,legal_name,trade_name`, { token: current.token }) : [],
      row.implementation_id ? supabase.table(`implementations?id=eq.${q(row.implementation_id)}&organization_id=eq.${q(current.organization.id)}&select=id,name`, { token: current.token }) : [],
      row.phase_id ? supabase.table(`implementation_phases?id=eq.${q(row.phase_id)}&organization_id=eq.${q(current.organization.id)}&select=id,name`, { token: current.token }) : []
    ]);
    return { ...displayedCycle(row), participants, occurrences, history, document_ids: documents.map((item) => item.document_id), customer: customer[0] || null, implementation: implementation[0] || null, phase: phase[0] || null };
  }
  const reminderTriggers = new Set(['before_5_days', 'before_2_days', 'day_of', 'overdue', 'cancelled', 'rescheduled']);
  const reminderChannels = new Set(['email', 'in_app', 'whatsapp']);
  function reminderDate(event, trigger) {
    const starts = new Date(event.starts_at);
    if (trigger === 'before_5_days') starts.setUTCDate(starts.getUTCDate() - 5);
    else if (trigger === 'before_2_days') starts.setUTCDate(starts.getUTCDate() - 2);
    else if (trigger === 'overdue') return new Date(event.ends_at);
    else if (trigger === 'cancelled' || trigger === 'rescheduled') return new Date();
    return starts;
  }
  function reminderMessage(event, trigger, recipient) {
    const when = new Date(event.starts_at).toLocaleString('pt-BR', { timeZone: event.timezone || 'America/Sao_Paulo' });
    const subject = trigger === 'cancelled' ? 'Rito cancelado' : trigger === 'rescheduled' ? 'Rito reagendado' : trigger === 'overdue' ? 'Rito requer atenção' : 'Lembrete de rito';
    return `${subject}: ${event.title}. Data prevista: ${when}. Destinatário: ${recipient || 'participante autorizado'}.`;
  }
  async function reminderDetails(current, event) {
    const [configs, deliveries] = await Promise.all([
      supabase.table(`calendar_event_reminder_configs?event_id=eq.${q(event.id)}&organization_id=eq.${q(current.organization.id)}&status=neq.cancelled&select=*&order=created_at.asc`, { token: current.token }),
      supabase.table(`calendar_event_reminder_deliveries?event_id=eq.${q(event.id)}&organization_id=eq.${q(current.organization.id)}&select=*&order=scheduled_for.asc`, { token: current.token })
    ]);
    return configs.map((config) => {
      const delivery = deliveries.find((item) => item.config_id === config.id);
      const recipient = config.participant_email || config.participant_name || config.participant_user_id;
      return { ...config, delivery: delivery || null, preview: reminderMessage(event, config.trigger_type, recipient) };
    });
  }
  function normalizePeriodicity(value) {
    const periodicity = value || 'none';
    if (!ritePeriodicities.has(periodicity)) throw Object.assign(new Error('Periodicidade do rito inválida.'), { status: 400 });
    return periodicity;
  }
  function resolveRecurrence(periodicity, rule, until, config = {}) {
    if (typeof config === 'string') { try { config = JSON.parse(config) || {}; } catch { config = {}; } }
    const normalized = normalizePeriodicity(periodicity);
    const count = config.count === '' || config.count === undefined || config.count === null ? null : Number(config.count);
    if (count !== null && (!Number.isInteger(count) || count < 1 || count > 366)) throw Object.assign(new Error('A quantidade deve estar entre 1 e 366 ocorrências.'), { status: 400 });
    if (normalized !== 'none' && !until && count === null) throw Object.assign(new Error('Informe a data final ou a quantidade de ocorrências.'), { status: 400 });
    if (normalized === 'custom') {
      if (!rule || !/^FREQ=(DAILY|WEEKLY|MONTHLY|YEARLY)(?:;INTERVAL=\d+)?(?:;BYDAY=(?:MO|TU|WE|TH|FR|SA|SU)(?:,(?:MO|TU|WE|TH|FR|SA|SU))*)?$/i.test(rule.trim())) throw Object.assign(new Error('Recorrência personalizada inválida.'), { status: 400 });
      return { periodicity: normalized, rule: rule.trim().toUpperCase(), config: { ...config, count } };
    }
    const hasLegacyRule = normalized === 'none' && rule;
    return { periodicity: hasLegacyRule ? 'custom' : normalized, rule: periodicityRule[normalized] || (rule ? rule.trim().toUpperCase() : null), config: { ...config, count } };
  }
  async function validatePhase(current, implementationId, phaseId) {
    if (!phaseId) return null;
    const phase = (await supabase.table(`implementation_phases?id=eq.${q(phaseId)}&implementation_id=eq.${q(implementationId)}&organization_id=eq.${q(current.organization.id)}&status=neq.archived&select=*`, { token: current.token }))[0];
    if (!phase) throw Object.assign(new Error('Fase inválida para a implantação selecionada.'), { status: 400 });
    return phase;
  }
  function recurrenceDates(start, end, rule, until, config = {}) {
    if (!rule || (!until && !config.count)) return [];
    const match = /^FREQ=(DAILY|WEEKLY|MONTHLY|YEARLY)(?:;INTERVAL=(\d+))?(?:;BYDAY=((?:MO|TU|WE|TH|FR|SA|SU)(?:,(?:MO|TU|WE|TH|FR|SA|SU))*))?$/i.exec(rule.trim());
    if (!match) return [];
    const dates = []; const interval = Math.max(1, Number(match[2] || 1)); let cursor = new Date(start); const origin = new Date(start); const limit = until ? new Date(until) : null; const max = Math.min(366, Number(config.count || 366)); const weekdays = (match[3] || (Array.isArray(config.weekdays) ? config.weekdays.join(',') : '')).toUpperCase().split(',').filter(Boolean).map(day => ['SU','MO','TU','WE','TH','FR','SA'].indexOf(day));
    for (let i = 0; dates.length < max && (!limit || cursor < limit); i += 1) {
      if (match[1].toUpperCase() === 'DAILY') cursor.setUTCDate(cursor.getUTCDate() + interval);
      else if (match[1].toUpperCase() === 'WEEKLY' && weekdays.length) cursor.setUTCDate(cursor.getUTCDate() + 1);
      else if (match[1].toUpperCase() === 'WEEKLY') cursor.setUTCDate(cursor.getUTCDate() + (7 * interval));
      else if (match[1].toUpperCase() === 'MONTHLY') cursor.setUTCMonth(cursor.getUTCMonth() + interval);
      else cursor.setUTCFullYear(cursor.getUTCFullYear() + interval);
      const weekDistance = Math.floor((cursor - origin) / 86400000 / 7);
      const selectedWeek = match[1].toUpperCase() !== 'WEEKLY' || !weekdays.length || weekDistance % interval === 0;
      if ((!limit || cursor < limit) && selectedWeek && (!weekdays.length || weekdays.includes(cursor.getUTCDay()))) dates.push({ starts: cursor.toISOString(), ends: new Date(cursor.getTime() + (new Date(end) - new Date(start))).toISOString() });
    }
    return dates;
  }
  async function writeHistory(current, id, action, before, after) {
    await supabase.table('calendar_event_history', { method: 'POST', token: current.token, prefer: 'return=minimal', body: { organization_id: current.organization.id, event_id: id, action, changed_by: current.user.id, before_snapshot: before, after_snapshot: after } });
  }
  return {
    'GET /api/agenda/calendars': async (req, res) => {
      const current = await requirePermission(req, res, 'agenda.read'); if (!current) return;
      const organization = await requireOrganization(current, res); if (!organization) return;
      try {
        const calendars = await supabase.table(`calendar_agendas?organization_id=eq.${q(organization.id)}&select=*&order=name.asc`, { token: current.token });
        return json(res, 200, { calendars });
      } catch (cause) { return failure(res, cause); }
    },
    'POST /api/agenda/calendars': async (req, res) => {
      const current = await requirePermission(req, res, 'agenda.manage'); if (!current) return;
      const organization = await requireOrganization(current, res); if (!organization) return;
      const body = await readBody(req);
      if (!text(body.name) || !agendaColors.has(body.color || 'pavao')) return error(res, 400, 'Nome e cor válidos são obrigatórios.', requestId());
      try {
        const row = (await supabase.table('calendar_agendas', { method: 'POST', token: current.token, prefer: 'return=representation', body: { organization_id: organization.id, name: body.name.trim(), color: body.color || 'pavao', owner_user_id: body.ownerUserId || current.user.id, is_visible: body.isVisible !== false, created_by: current.user.id, updated_by: current.user.id } }))[0];
        return json(res, 201, { calendar: row });
      } catch (cause) { return failure(res, cause); }
    },
    'PATCH /api/agenda/calendars/:id': async (req, res, params) => {
      const current = await requirePermission(req, res, 'agenda.manage'); if (!current) return;
      const organization = await requireOrganization(current, res); if (!organization) return;
      const body = await readBody(req);
      if (body.color !== undefined && !agendaColors.has(body.color)) return error(res, 400, 'Cor de agenda inválida.', requestId());
      try {
        const row = (await supabase.table(`calendar_agendas?id=eq.${q(params.id)}&organization_id=eq.${q(organization.id)}`, { method: 'PATCH', token: current.token, prefer: 'return=representation', body: { ...(body.name === undefined ? {} : { name: body.name.trim() }), ...(body.color === undefined ? {} : { color: body.color }), ...(body.isVisible === undefined ? {} : { is_visible: Boolean(body.isVisible) }), updated_by: current.user.id, updated_at: now() } }))[0];
        if (!row) return error(res, 404, 'Agenda não encontrada.', requestId());
        return json(res, 200, { calendar: row });
      } catch (cause) { return failure(res, cause); }
    },
    'POST /api/agenda/rites': async (req, res) => {
      const current = await requirePermission(req, res, 'agenda.manage'); if (!current) return; const organization = await requireOrganization(current, res); if (!organization) return; const body = await readBody(req);
      if (!body.implementationId || !text(body.title) || !body.startsAt || !body.endsAt || !body.responsibleUserId) return error(res, 400, 'Implantação, título, período e responsável são obrigatórios.', requestId());
      const periodicity = body.periodicity || 'none'; if (!ritePeriodicities.has(periodicity)) return error(res, 400, 'Periodicidade do rito inválida.', requestId());
      if (periodicity !== 'none' && !body.recurrenceUntil) return error(res, 400, 'Informe até quando o rito recorrente deve ser gerado.', requestId());
      if (new Date(body.endsAt) <= new Date(body.startsAt)) return error(res, 400, 'O horário final deve ser posterior ao inicial.', requestId());
      try {
        const implementation = await validateLink(current, 'implementations', body.implementationId);
        if (!implementation) return error(res, 404, 'Implantação não encontrada.', requestId());
        if (!await member(current, body.responsibleUserId)) return error(res, 400, 'Responsável inválido para a organização.', requestId());
        const project = implementation.project_id ? await validateLink(current, 'projects', implementation.project_id) : null;
        const phase = body.phaseId ? (await supabase.table(`implementation_phases?id=eq.${q(body.phaseId)}&implementation_id=eq.${q(implementation.id)}&organization_id=eq.${q(organization.id)}&status=neq.archived&select=id`, { token: current.token }))[0] : null;
        if (body.phaseId && !phase) return error(res, 400, 'Fase inválida para a implantação.', requestId());
        const recurrence = resolveRecurrence(periodicity, body.recurrenceRule, body.recurrenceUntil, body.recurrenceConfig || { count: body.recurrenceCount, weekdays: body.recurrenceWeekdays });
        const recurrenceRule = recurrence.rule;
        const row = (await supabase.table('calendar_events', { method: 'POST', token: current.token, prefer: 'return=representation', body: {
          organization_id: organization.id, title: body.title.trim(), description: body.description || null, event_type: 'ritual', starts_at: body.startsAt, ends_at: body.endsAt,
          all_day: Boolean(body.allDay), color: body.color || 'pavao', timezone: body.timezone || 'America/Sao_Paulo', location: body.location || null,
          meeting_url: body.meetingUrl || null, priority: 'normal', status: 'scheduled', client_id: implementation.customer_id, project_id: project?.id || null,
          implementation_id: implementation.id, contract_id: implementation.contract_id || null, service_id: implementation.service_id || null, phase_id: phase?.id || null,
          rite_type: body.riteType || 'acompanhamento', rite_status: 'planned', visibility_scope: body.visibilityScope || 'client', ...storedCycle(recurrence.periodicity, recurrence.config), recurrence_rule: recurrenceRule, recurrence_until: recurrence.periodicity === 'none' ? null : body.recurrenceUntil,
          responsible_user_id: body.responsibleUserId, notes: body.notes || body.description || null, created_by: current.user.id, updated_by: current.user.id
        } }))[0];
        for (const participant of Array.isArray(body.participants) ? body.participants : []) {
          if (participant.userId && !await member(current, participant.userId)) return error(res, 400, 'Participante inválido para a organização.', requestId());
          if (!participant.userId && !text(participant.name, 160)) return error(res, 400, 'Participante externo inválido.', requestId());
          await supabase.table('calendar_event_participants', { method: 'POST', token: current.token, prefer: 'return=minimal', body: { organization_id: organization.id, event_id: row.id, user_id: participant.userId || null, external_name: participant.userId ? null : participant.name.trim(), external_email: participant.email || null } });
        }
        await supabase.table('calendar_event_occurrences?on_conflict=event_id,occurrence_starts_at', { method: 'POST', token: current.token, prefer: 'resolution=merge-duplicates,return=minimal', body: { organization_id: organization.id, event_id: row.id, occurrence_starts_at: row.starts_at, occurrence_ends_at: row.ends_at, status: row.status, created_by: current.user.id, updated_by: current.user.id } });
        const dates = recurrenceDates(row.starts_at, row.ends_at, row.recurrence_rule, row.recurrence_until, row.recurrence_config); for (const date of dates) await supabase.table('calendar_event_occurrences?on_conflict=event_id,occurrence_starts_at', { method: 'POST', token: current.token, prefer: 'resolution=merge-duplicates,return=minimal', body: { organization_id: organization.id, event_id: row.id, occurrence_starts_at: date.starts, occurrence_ends_at: date.ends, status: row.status, created_by: current.user.id, updated_by: current.user.id } });
        await writeHistory(current, row.id, 'created', null, row);
        await supabase.table('implementation_history', { method: 'POST', token: current.token, prefer: 'return=minimal', body: { implementation_id: implementation.id, organization_id: organization.id, entity_type: 'rite', entity_id: row.id, action: 'rite_created', before_state: null, after_state: row, changed_by: current.user.id } });
        return json(res, 201, { event: await detail(current, row) });
      } catch (cause) { return failure(res, cause); }
    },
    'POST /api/agenda/from-task': async (req, res) => {
      const current = await requirePermission(req, res, 'agenda.manage'); if (!current) return; const body = await readBody(req); const organization = await requireOrganization(current, res); if (!organization) return;
      if (!body.taskId || !body.startsAt || !body.endsAt) return error(res, 400, 'Tarefa e período são obrigatórios.', requestId());
      try {
        if (new Date(body.endsAt) <= new Date(body.startsAt)) return error(res, 400, 'O horário final deve ser posterior ao inicial.', requestId());
        const implementationItem = (await supabase.table(`implementation_items?id=eq.${q(body.taskId)}&organization_id=eq.${q(organization.id)}&status=neq.archived&select=*`, { token: current.token }))[0];
        if (implementationItem) {
          const implementation = await validateLink(current, 'implementations', implementationItem.implementation_id); const responsible = implementationItem.responsible_user_id || implementation?.responsible_user_id;
          if (!implementation || !responsible || !await member(current, responsible)) return error(res, 404, 'Item da implantação não encontrado.', requestId());
          const existing = (await supabase.table(`calendar_events?organization_id=eq.${q(organization.id)}&implementation_task_id=eq.${q(implementationItem.id)}&status=neq.archived&select=id`, { token: current.token }))[0];
          if (existing) return json(res, 200, { event: await detail(current, existing), alreadyExists: true });
          const row = (await supabase.table('calendar_events', { method: 'POST', token: current.token, prefer: 'return=representation', body: { organization_id: organization.id, title: String(body.title || implementationItem.title).trim(), event_type: 'task', starts_at: body.startsAt, ends_at: body.endsAt, timezone: 'America/Sao_Paulo', status: 'scheduled', visibility_scope: 'consulting', client_id: implementation.customer_id, project_id: implementation.project_id || null, implementation_id: implementation.id, implementation_task_id: implementationItem.id, responsible_user_id: responsible, origin: 'implementation_item', created_by: current.user.id, updated_by: current.user.id } }))[0];
          await writeHistory(current, row.id, 'created', null, row); return json(res, 201, { event: await detail(current, row) });
        }
        const task = await validateLink(current, 'project_tasks', body.taskId); if (!task) return error(res, 404, 'Tarefa não encontrada.', requestId()); const project = await validateLink(current, 'projects', task.project_id); if (!project) return error(res, 404, 'Projeto da tarefa não encontrado.', requestId());
        const existing = (await supabase.table(`calendar_events?organization_id=eq.${q(organization.id)}&task_id=eq.${q(task.id)}&status=neq.archived&select=id`, { token: current.token }))[0];
        if (existing) return json(res, 200, { event: await detail(current, existing), alreadyExists: true });
        const row = (await supabase.table('calendar_events', { method: 'POST', token: current.token, prefer: 'return=representation', body: { organization_id: organization.id, title: String(body.title || task.title).trim(), event_type: 'task', starts_at: body.startsAt, ends_at: body.endsAt, timezone: 'America/Sao_Paulo', status: 'scheduled', visibility_scope: 'project', origin: 'project_task', client_id: project.client_id, contract_id: project.contract_id || null, project_id: project.id, task_id: task.id, responsible_user_id: task.responsible_user_id, created_by: current.user.id, updated_by: current.user.id } }))[0]; await writeHistory(current, row.id, 'created', null, row); return json(res, 201, { event: await detail(current, row) });
      } catch (cause) { return failure(res, cause); }
    },
    'POST /api/agenda/from-implementation-item': async (req, res, params) => {
      const current = await requirePermission(req, res, 'agenda.manage'); if (!current) return; const organization = await requireOrganization(current, res); if (!organization) return; const body = await readBody(req);
      if (!body.implementationId || !body.itemId || !body.startsAt || !body.endsAt) return error(res, 400, 'Implantação, item e período são obrigatórios.', requestId());
      try {
        const implementation = await validateLink(current, 'implementations', body.implementationId); const item = await validateLink(current, 'implementation_items', body.itemId);
        if (!implementation || !item || item.implementation_id !== implementation.id) return error(res, 404, 'Item da implantação não encontrado.', requestId());
        const responsible = item.responsible_user_id || implementation.responsible_user_id; if (!responsible || !await member(current, responsible)) return error(res, 400, 'O item não possui responsável válido.', requestId());
        const existing = (await supabase.table(`calendar_events?organization_id=eq.${q(organization.id)}&implementation_task_id=eq.${q(item.id)}&status=neq.archived&select=id`, { token: current.token }))[0];
        if (existing) return json(res, 200, { event: await detail(current, existing), alreadyExists: true });
        if (new Date(body.endsAt) <= new Date(body.startsAt)) return error(res, 400, 'O horário final deve ser posterior ao inicial.', requestId());
        const row = (await supabase.table('calendar_events', { method: 'POST', token: current.token, prefer: 'return=representation', body: { organization_id: organization.id, title: String(body.title || item.title).trim(), event_type: 'task', starts_at: body.startsAt, ends_at: body.endsAt, timezone: 'America/Sao_Paulo', status: 'scheduled', visibility_scope: 'consulting', client_id: implementation.customer_id, project_id: implementation.project_id || null, implementation_id: implementation.id, implementation_task_id: item.id, responsible_user_id: responsible, origin: 'implementation_item', created_by: current.user.id, updated_by: current.user.id } }))[0];
        await writeHistory(current, row.id, 'created', null, row); return json(res, 201, { event: await detail(current, row) });
      } catch (cause) { return failure(res, cause); }
    },
    'GET /api/agenda/events': async (req, res) => {
      const current = await requirePermission(req, res, 'agenda.read'); if (!current) return; const organization = await requireOrganization(current, res); if (!organization) return;
      const url = new URL(req.url, 'http://localhost'); const requestedStatus = url.searchParams.get('status'); const from = url.searchParams.get('from'); const to = url.searchParams.get('to'); const requestedAgenda = url.searchParams.get('agendaId'); const params = [`organization_id=eq.${q(organization.id)}`, requestedStatus ? `status=eq.${q(requestedStatus)}` : 'status=neq.archived', 'select=*', 'order=starts_at.asc'];
      if (requestedAgenda) params.push(`agenda_id=eq.${q(requestedAgenda)}`);
      if (from) params.push(`starts_at=lt.${q(to || '9999-12-31T23:59:59.999Z')}`); if (to) params.push(`ends_at=gt.${q(from || '1970-01-01T00:00:00.000Z')}`); if (url.searchParams.get('responsibleUserId')) params.push(`responsible_user_id=eq.${q(url.searchParams.get('responsibleUserId'))}`); if (url.searchParams.get('projectId')) params.push(`project_id=eq.${q(url.searchParams.get('projectId'))}`); if (url.searchParams.get('search')) params.push(`title=ilike.*${q(url.searchParams.get('search'))}*`);
      try { const rows = await supabase.table(`calendar_events?${params.join('&')}`, { token: current.token }); const visible = []; for (const row of rows) if (await visibleToCurrent(current, row)) visible.push(row); return json(res, 200, { events: visible.map(displayedCycle) }); } catch (cause) { return failure(res, cause); }
    },
    'POST /api/agenda/events': async (req, res) => {
      const current = await requirePermission(req, res, 'agenda.manage'); if (!current) return; const organization = await requireOrganization(current, res); if (!organization) return; const body = await readBody(req);
      if (!text(body.title) || !eventTypes.has(body.eventType) || !body.startsAt || !body.endsAt || !body.responsibleUserId) return error(res, 400, 'Título, tipo, período e responsável são obrigatórios.', requestId());
      if (!priorities.has(body.priority || 'normal') || (body.status && !statuses.has(body.status))) return error(res, 400, 'Prioridade ou status inválido.', requestId()); if (body.visibilityScope && !['internal','commercial','consulting','project','finance','audit','client','all'].includes(body.visibilityScope)) return error(res, 400, 'Visibilidade do evento inválida.', requestId()); if (new Date(body.endsAt) <= new Date(body.startsAt)) return error(res, 400, 'O horário final deve ser posterior ao inicial.', requestId());
      try {
        if (!await member(current, body.responsibleUserId)) return error(res, 400, 'Responsável inválido para a organização.', requestId());
        const recurrence = resolveRecurrence(body.periodicity, body.recurrenceRule, body.recurrenceUntil, body.customRecurrenceConfig || { count: body.recurrenceCount, weekdays: body.recurrenceWeekdays });
        const links = {}; for (const [field, table] of [['clientId', 'customers'], ['contractId', 'contracts'], ['serviceId', 'services'], ['projectId', 'projects'], ['taskId', 'project_tasks'], ['leadId', 'leads'], ['implementationId', 'implementations'], ['trainingId', 'trainings'], ['allocationId', 'professional_allocations']]) if (body[field]) { links[field] = await validateLink(current, table, body[field]); if (!links[field]) return error(res, 400, `Vínculo inválido: ${field}.`, requestId()); }
        if (body.implementationTaskId) { links.implementationTaskId = await validateLink(current, 'implementation_tasks', body.implementationTaskId); if (!links.implementationTaskId) return error(res, 400, 'Tarefa da implantação inválida para a organização ativa.', requestId()); if (!body.implementationId || links.implementationTaskId.implementation_id !== body.implementationId) return error(res, 400, 'A tarefa da implantação precisa pertencer à implantação selecionada.', requestId()); }
        if (body.eventType === 'ritual' && !body.implementationId) return error(res, 400, 'Ritos precisam estar vinculados a uma implantação ISO.', requestId());
        if (body.phaseId && !body.implementationId) return error(res, 400, 'A fase ISO exige uma implantação.', requestId());
        if (body.phaseId) await validatePhase(current, body.implementationId, body.phaseId);
        if (body.standardId) {
          const standard = (await supabase.table(`standards?id=eq.${q(body.standardId)}&select=id,organization_id,scope,status`, { token: current.token }))[0];
          if (!standard || (standard.scope !== 'global' && standard.organization_id !== organization.id) || standard.status !== 'active') return error(res, 400, 'Norma inválida para a organização ativa.', requestId());
        }
        if (links.contractId?.customer_id && links.clientId && links.contractId.customer_id !== body.clientId) return error(res, 400, 'Contrato e cliente precisam pertencer ao mesmo vínculo.', requestId());
        if (links.projectId?.client_id && links.clientId && links.projectId.client_id !== body.clientId) return error(res, 400, 'Projeto e cliente precisam pertencer ao mesmo vínculo.', requestId());
        if (links.projectId?.contract_id && links.contractId && links.projectId.contract_id !== body.contractId) return error(res, 400, 'Projeto e contrato precisam pertencer ao mesmo vínculo.', requestId());
        if (links.taskId?.project_id && links.projectId && links.taskId.project_id !== body.projectId) return error(res, 400, 'A tarefa precisa pertencer ao projeto selecionado.', requestId());
        if (links.implementationId?.customer_id && links.clientId && links.implementationId.customer_id !== body.clientId) return error(res, 400, 'Implantação e cliente precisam pertencer ao mesmo vínculo.', requestId());
        if (links.trainingId?.customer_id && links.clientId && links.trainingId.customer_id !== body.clientId) return error(res, 400, 'Treinamento e cliente precisam pertencer ao mesmo vínculo.', requestId());
        if (links.allocationId?.customer_id && links.clientId && links.allocationId.customer_id !== body.clientId) return error(res, 400, 'Alocação e cliente precisam pertencer ao mesmo vínculo.', requestId());
        if (links.leadId && links.leadId.organization_id !== organization.id) return error(res, 400, 'Lead inválido para a organização ativa.', requestId());
        if (links.serviceId && links.contractId) { const contracted = await supabase.table(`contract_items?contract_id=eq.${q(body.contractId)}&service_id=eq.${q(body.serviceId)}&organization_id=eq.${q(organization.id)}&status=eq.active&select=id`, { token: current.token }); if (!contracted[0]) return error(res, 400, 'O serviço precisa estar contratado no contrato selecionado.', requestId()); }
        for (const participant of body.participants || []) if (participant.userId && !await member(current, participant.userId)) return error(res, 400, 'Participante interno inválido.', requestId());
        const documentIds = Array.isArray(body.documentIds) ? [...new Set(body.documentIds)] : [];
        for (const documentId of documentIds) {
          const document = (await supabase.table(`documents?id=eq.${q(documentId)}&organization_id=eq.${q(organization.id)}&status=neq.archived&select=id`, { token: current.token }))[0];
          if (!document) return error(res, 400, 'Documento relacionado inválido para a organização ativa.', requestId());
        }
        if (body.agendaId) { const calendar = (await supabase.table(`calendar_agendas?id=eq.${q(body.agendaId)}&organization_id=eq.${q(organization.id)}&select=id`, { token: current.token }))[0]; if (!calendar) return error(res, 400, 'Agenda inválida para a organização ativa.', requestId()); }
        if (body.color && !agendaColors.has(body.color)) return error(res, 400, 'Cor de evento inválida.', requestId());
        const riteNotes = [body.notes, body.agendaText ? `Pauta: ${body.agendaText}` : null].filter(Boolean).join('\n\n') || null; const conflict = await conflicts(current, body.startsAt, body.endsAt); const row = (await supabase.table('calendar_events', { method: 'POST', token: current.token, prefer: 'return=representation', body: { organization_id: organization.id, title: body.title.trim(), description: body.description || riteNotes, event_type: body.eventType, starts_at: body.startsAt, ends_at: body.endsAt, all_day: Boolean(body.allDay), color: body.color || 'pavao', agenda_id: body.agendaId || null, timezone: body.timezone || 'America/Sao_Paulo', location: body.location || null, meeting_url: body.meetingUrl || null, priority: body.priority || 'normal', status: body.status || 'scheduled', reminder_minutes: body.reminderMinutes === '' ? null : body.reminderMinutes ?? null, recurrence_rule: recurrence.rule, recurrence_until: body.recurrenceUntil || null, ...storedCycle(recurrence.periodicity, recurrence.config), phase_id: body.phaseId || null, standard_id: body.standardId || null, client_id: body.clientId || null, contract_id: body.contractId || null, service_id: body.serviceId || null, project_id: body.projectId || null, task_id: body.taskId || null, lead_id: body.leadId || null, implementation_id: body.implementationId || null, training_id: body.trainingId || null, allocation_id: body.allocationId || null, workplace_name: body.workplaceName || null, department_name: body.departmentName || null, origin: body.origin || null, visibility_scope: body.visibilityScope || 'internal', rite_type: body.riteType || null, rite_status: body.riteStatus || 'planned', implementation_task_id: body.implementationTaskId || null, responsible_user_id: body.responsibleUserId, notes: body.description || riteNotes, result: body.result || null, evidence_url: body.evidenceUrl || null, created_by: current.user.id, updated_by: current.user.id } }))[0];
        await writeHistory(current, row.id, 'created', null, row);
        const base = (await supabase.table('calendar_event_occurrences', { method: 'POST', token: current.token, prefer: 'return=representation', body: { organization_id: organization.id, event_id: row.id, occurrence_starts_at: row.starts_at, occurrence_ends_at: row.ends_at, status: row.status, created_by: current.user.id, updated_by: current.user.id } }))[0];
        const dates = recurrenceDates(row.starts_at, row.ends_at, row.recurrence_rule, row.recurrence_until, row.recurrence_config); for (const date of dates) await supabase.table('calendar_event_occurrences', { method: 'POST', token: current.token, prefer: 'return=minimal', body: { organization_id: organization.id, event_id: row.id, occurrence_starts_at: date.starts, occurrence_ends_at: date.ends, status: row.status, created_by: current.user.id, updated_by: current.user.id } });
        for (const participant of body.participants || []) await supabase.table('calendar_event_participants', { method: 'POST', token: current.token, prefer: 'return=minimal', body: { organization_id: organization.id, event_id: row.id, user_id: participant.userId || null, external_name: participant.name || null, external_email: participant.email || null } });
        for (const documentId of documentIds) await supabase.table('calendar_event_documents', { method: 'POST', token: current.token, prefer: 'return=minimal', body: { organization_id: organization.id, event_id: row.id, document_id: documentId, created_by: current.user.id } });
        return json(res, 201, { event: await detail(current, row), conflict: conflict.length > 0, conflicts: conflict, occurrence: base });
      } catch (cause) { return failure(res, cause); }
    },
    'GET /api/agenda/events/:id': async (req, res, params) => { const current = await requirePermission(req, res, 'agenda.read'); if (!current) return; await requireOrganization(current, res); try { const row = await scopedEvent(current, params.id); if (!row) return error(res, 404, 'Evento não encontrado.', requestId()); return json(res, 200, { event: await detail(current, row) }); } catch (cause) { return failure(res, cause); } },
     'POST /api/agenda/events/:id/documents': async (req, res, params) => { const current = await requirePermission(req, res, 'agenda.manage'); if (!current) return; const organization = await requireOrganization(current, res); if (!organization) return; const body = await readBody(req); if (!body.documentId) return error(res, 400, 'Selecione um documento para anexar.', requestId()); try { const event = await scopedEvent(current, params.id); if (!event) return error(res, 404, 'Rito não encontrado.', requestId()); const document = (await supabase.table(`documents?id=eq.${q(body.documentId)}&organization_id=eq.${q(organization.id)}&status=neq.archived&select=id,title,status`, { token: current.token }))[0]; if (!document) return error(res, 404, 'Documento não encontrado na organização ativa.', requestId()); const existing = (await supabase.table(`calendar_event_documents?event_id=eq.${q(params.id)}&document_id=eq.${q(body.documentId)}&organization_id=eq.${q(organization.id)}&select=id`, { token: current.token }))[0]; if (existing) return error(res, 409, 'Este documento já está anexado ao rito.', requestId()); const link = (await supabase.table('calendar_event_documents', { method: 'POST', token: current.token, prefer: 'return=representation', body: { organization_id: organization.id, event_id: params.id, document_id: body.documentId, created_by: current.user.id } }))[0]; await writeHistory(current, params.id, 'updated', event, { ...event, document_id: document.id, document_title: document.title }); return json(res, 201, { document, link, event: await detail(current, event) }); } catch (cause) { return failure(res, cause); } },
     'GET /api/agenda/events/:id/reminders': async (req, res, params) => { const current = await requirePermission(req, res, 'agenda.read'); if (!current) return; await requireOrganization(current, res); try { const event = await scopedEvent(current, params.id); if (!event) return error(res, 404, 'Rito não encontrado.', requestId()); return json(res, 200, { reminders: await reminderDetails(current, event), providerConfigured: Boolean(process.env.EMAIL_PROVIDER_URL) }); } catch (cause) { return failure(res, cause); } },
     'POST /api/agenda/events/:id/reminders': async (req, res, params) => { const current = await requirePermission(req, res, 'agenda.manage'); if (!current) return; const organization = await requireOrganization(current, res); if (!organization) return; const body = await readBody(req); if (!reminderTriggers.has(body.triggerType) || !reminderChannels.has(body.channel || 'email')) return error(res, 400, 'Tipo de lembrete ou canal inválido.', requestId()); try { const event = await scopedEvent(current, params.id); if (!event) return error(res, 404, 'Rito não encontrado.', requestId()); const participantUserId = body.participantUserId || event.responsible_user_id || null; const participantEmail = body.participantEmail ? String(body.participantEmail).trim().toLowerCase() : null; if (participantUserId && !await member(current, participantUserId)) return error(res, 400, 'Participante inválido para a organização ativa.', requestId()); if (!participantUserId && !participantEmail) return error(res, 400, 'Informe um participante autorizado ou e-mail.', requestId()); const duplicateQuery = `event_id=eq.${q(event.id)}&organization_id=eq.${q(organization.id)}&trigger_type=eq.${q(body.triggerType)}&channel=eq.${q(body.channel || 'email')}&status=neq.cancelled&${participantUserId ? `participant_user_id=eq.${q(participantUserId)}` : `participant_email=eq.${q(participantEmail)}`}&select=id`; if ((await supabase.table(`calendar_event_reminder_configs?${duplicateQuery}`, { token: current.token }))[0]) return error(res, 409, 'Este lembrete já está configurado para o rito.', requestId()); const responsibleUserId = current.user.id; const config = (await supabase.table('calendar_event_reminder_configs', { method: 'POST', token: current.token, prefer: 'return=representation', body: { organization_id: organization.id, event_id: event.id, participant_user_id: participantUserId, participant_name: body.participantName || null, participant_email: participantEmail, channel: body.channel || 'email', trigger_type: body.triggerType, status: 'active', responsible_user_id: responsibleUserId, created_by: current.user.id } }))[0]; const scheduledFor = reminderDate(event, body.triggerType); const recipientKey = participantUserId ? `user:${participantUserId}` : `email:${participantEmail}`; const delivery = (await supabase.table('calendar_event_reminder_deliveries', { method: 'POST', token: current.token, prefer: 'return=representation', body: { organization_id: organization.id, config_id: config.id, event_id: event.id, recipient_key: recipientKey, channel: body.channel || 'email', scheduled_for: scheduledFor.toISOString(), status: 'pending', attempt_count: 0, responsible_user_id: responsibleUserId } }))[0]; await writeHistory(current, event.id, 'updated', event, { ...event, reminder_config_id: config.id }); return json(res, 201, { reminder: { ...config, delivery, preview: reminderMessage(event, config.trigger_type, participantEmail || participantUserId) }, providerConfigured: Boolean(process.env.EMAIL_PROVIDER_URL), sent: false }); } catch (cause) { return failure(res, cause); } },
     'POST /api/agenda/events/:id/reminders/:reminderId/retry': async (req, res, params) => { const current = await requirePermission(req, res, 'agenda.manage'); if (!current) return; const organization = await requireOrganization(current, res); if (!organization) return; try { const event = await scopedEvent(current, params.id); if (!event) return error(res, 404, 'Rito não encontrado.', requestId()); const delivery = (await supabase.table(`calendar_event_reminder_deliveries?id=eq.${q(params.reminderId)}&event_id=eq.${q(params.id)}&organization_id=eq.${q(organization.id)}&select=*`, { token: current.token }))[0]; if (!delivery) return error(res, 404, 'Notificação não encontrada.', requestId()); const updated = (await supabase.table(`calendar_event_reminder_deliveries?id=eq.${q(params.reminderId)}&event_id=eq.${q(params.id)}&organization_id=eq.${q(organization.id)}`, { method: 'PATCH', token: current.token, prefer: 'return=representation', body: { status: 'pending', last_error: null, scheduled_for: now(), updated_at: now() } }))[0]; await writeHistory(current, event.id, 'updated', event, { ...event, reminder_delivery_id: updated.id, reminder_status: 'pending' }); return json(res, 200, { delivery: updated, providerConfigured: Boolean(process.env.EMAIL_PROVIDER_URL), sent: false }); } catch (cause) { return failure(res, cause); } },
    'PATCH /api/agenda/events/:id': async (req, res, params) => { const current = await requirePermission(req, res, 'agenda.manage'); if (!current) return; const organization = await requireOrganization(current, res); if (!organization) return; const body = await readBody(req); try { const before = await scopedEvent(current, params.id); if (!before) return error(res, 404, 'Evento não encontrado.', requestId()); const startsAt = body.startsAt ?? before.starts_at; const endsAt = body.endsAt ?? before.ends_at; if (new Date(endsAt) <= new Date(startsAt)) return error(res, 400, 'O horário final deve ser posterior ao inicial.', requestId()); if (body.status !== undefined && !statuses.has(body.status)) return error(res, 400, 'Status de evento inválido.', requestId()); const conflict = await conflicts(current, startsAt, endsAt, params.id); const updated = (await supabase.table(`calendar_events?id=eq.${q(params.id)}&organization_id=eq.${q(organization.id)}`, { method: 'PATCH', token: current.token, prefer: 'return=representation', body: { ...(body.title === undefined ? {} : { title: body.title.trim() }), ...(body.status === undefined ? {} : { status: body.status }), starts_at: startsAt, ends_at: endsAt, ...(body.notes === undefined ? {} : { notes: body.notes }), ...(body.result === undefined ? {} : { result: body.result }), ...(body.location === undefined ? {} : { location: body.location }), ...(body.meetingUrl === undefined ? {} : { meeting_url: body.meetingUrl }), updated_by: current.user.id, updated_at: now() } }))[0]; if (!updated) return error(res, 404, 'Evento não encontrado.', requestId()); await writeHistory(current, params.id, 'updated', before, updated); return json(res, 200, { event: await detail(current, updated), conflict: conflict.length > 0, conflicts: conflict }); } catch (cause) { return failure(res, cause); } },
    'POST /api/agenda/events/:id/reschedule': async (req, res, params) => { const current = await requirePermission(req, res, 'agenda.manage'); if (!current) return; const organization = await requireOrganization(current, res); if (!organization) return; const body = await readBody(req); try { const before = await scopedEvent(current, params.id); if (!before) return error(res, 404, 'Evento não encontrado.', requestId()); if (!body.startsAt || !body.endsAt || new Date(body.endsAt) <= new Date(body.startsAt)) return error(res, 400, 'Novo horário inválido.', requestId()); const conflict = await conflicts(current, body.startsAt, body.endsAt, params.id); const updated = (await supabase.table(`calendar_events?id=eq.${q(params.id)}&organization_id=eq.${q(organization.id)}`, { method: 'PATCH', token: current.token, prefer: 'return=representation', body: { starts_at: body.startsAt, ends_at: body.endsAt, updated_by: current.user.id, updated_at: now() } }))[0]; await writeHistory(current, params.id, 'rescheduled', before, updated); return json(res, 200, { event: updated, conflict: conflict.length > 0, conflicts: conflict }); } catch (cause) { return failure(res, cause); } },
    'POST /api/agenda/events/:id/complete': async (req, res, params) => { const current = await requirePermission(req, res, 'agenda.manage'); if (!current) return; const organization = await requireOrganization(current, res); if (!organization) return; const body = await readBody(req); try { const before = await scopedEvent(current, params.id); if (!before) return error(res, 404, 'Evento não encontrado.', requestId()); if (before.iso_rite_schedule && before.status === 'completed') return json(res, 200, { event: before }); const updated = (await supabase.table(`calendar_events?id=eq.${q(params.id)}&organization_id=eq.${q(organization.id)}`, { method: 'PATCH', token: current.token, prefer: 'return=representation', body: { status: 'completed', rite_status: before.event_type === 'ritual' ? 'completed' : before.rite_status || 'planned', completed_at: now(), completed_by: current.user.id, completion_notes: body.notes || body.result || null, result: body.result || null, evidence_url: body.evidenceUrl || null, updated_by: current.user.id, updated_at: now() } }))[0]; await writeHistory(current, params.id, 'completed', before, updated); if (before.implementation_id) await supabase.table('implementation_history', { method: 'POST', token: current.token, prefer: 'return=minimal', body: { implementation_id: before.implementation_id, organization_id: organization.id, entity_type: 'rite', entity_id: before.id, action: 'rite_completed', before_state: before, after_state: updated, changed_by: current.user.id } }); return json(res, 200, { event: updated }); } catch (cause) { return failure(res, cause); } },
    'POST /api/agenda/events/:id/cancel': async (req, res, params) => { const current = await requirePermission(req, res, 'agenda.manage'); if (!current) return; const organization = await requireOrganization(current, res); if (!organization) return; const body = await readBody(req); try { const before = await scopedEvent(current, params.id); if (!before) return error(res, 404, 'Evento não encontrado.', requestId()); const updated = (await supabase.table(`calendar_events?id=eq.${q(params.id)}&organization_id=eq.${q(organization.id)}`, { method: 'PATCH', token: current.token, prefer: 'return=representation', body: { status: 'cancelled', result: body.reason || null, updated_by: current.user.id, updated_at: now() } }))[0]; await writeHistory(current, params.id, 'cancelled', before, updated); return json(res, 200, { event: updated }); } catch (cause) { return failure(res, cause); } },
    'DELETE /api/agenda/events/:id': async (req, res, params) => { const current = await requirePermission(req, res, 'agenda.manage'); if (!current) return; const organization = await requireOrganization(current, res); if (!organization) return; try { const before = await scopedEvent(current, params.id); if (!before) return error(res, 404, 'Evento não encontrado.', requestId()); await supabase.table(`calendar_events?id=eq.${q(params.id)}&organization_id=eq.${q(organization.id)}`, { method: 'PATCH', token: current.token, prefer: 'return=minimal', body: { status: 'archived', archived_at: now(), updated_by: current.user.id, updated_at: now() } }); await writeHistory(current, params.id, 'archived', before, { ...before, status: 'archived' }); return json(res, 200, { archived: true }); } catch (cause) { return failure(res, cause); } },
    'PATCH /api/agenda/events/:id/full': async (req, res, params) => { const current = await requirePermission(req, res, 'agenda.manage'); if (!current) return; const organization = await requireOrganization(current, res); if (!organization) return; const body = await readBody(req); try { const before = await scopedEvent(current, params.id); if (!before) return error(res, 404, 'Evento não encontrado.', requestId()); const startsAt = body.startsAt ?? before.starts_at; const endsAt = body.endsAt ?? before.ends_at; if (new Date(endsAt) <= new Date(startsAt)) return error(res, 400, 'O horário final deve ser posterior ao inicial.', requestId()); if (body.color !== undefined && !agendaColors.has(body.color)) return error(res, 400, 'Cor de evento inválida.', requestId()); if (body.status !== undefined && !statuses.has(body.status)) return error(res, 400, 'Status de evento inválido.', requestId()); const recurrence = resolveRecurrence(body.periodicity === undefined ? displayedCycle(before).periodicity || 'none' : body.periodicity, body.periodicity === 'none' ? null : body.recurrenceRule === undefined ? before.recurrence_rule : body.recurrenceRule, body.recurrenceUntil === undefined ? before.recurrence_until : body.recurrenceUntil,body.customRecurrenceConfig ?? before.recurrence_config ?? {}); if ((body.phaseId || before.phase_id) && !(body.implementationId || before.implementation_id)) return error(res, 400, 'A fase ISO exige uma implantação.', requestId()); if (body.phaseId || before.phase_id) await validatePhase(current, body.implementationId || before.implementation_id, body.phaseId || before.phase_id); const patch = { ...(body.title === undefined ? {} : { title: String(body.title).trim() }), starts_at: startsAt, ends_at: endsAt, ...(body.status === undefined ? {} : { status: body.status }), ...(body.location === undefined ? {} : { location: body.location || null }), ...(body.meetingUrl === undefined ? {} : { meeting_url: body.meetingUrl || null }), ...(body.description === undefined && body.notes === undefined ? {} : { notes: body.description ?? body.notes ?? null }), ...(body.allDay === undefined ? {} : { all_day: Boolean(body.allDay) }), ...(body.color === undefined ? {} : { color: body.color }), ...(body.agendaId === undefined ? {} : { agenda_id: body.agendaId || null }), ...(body.timezone === undefined ? {} : { timezone: body.timezone || 'America/Sao_Paulo' }), recurrence_rule: recurrence.rule, ...(body.recurrenceUntil === undefined ? {} : { recurrence_until: body.recurrenceUntil || null }), ...storedCycle(recurrence.periodicity, recurrence.config), ...(body.phaseId === undefined ? {} : { phase_id: body.phaseId || null }), ...(body.reminderMinutes === undefined ? {} : { reminder_minutes: body.reminderMinutes === '' ? null : body.reminderMinutes }), updated_by: current.user.id, updated_at: now() }; const conflict = await conflicts(current, startsAt, endsAt, params.id); const updated = (await supabase.table(`calendar_events?id=eq.${q(params.id)}&organization_id=eq.${q(organization.id)}`, { method: 'PATCH', token: current.token, prefer: 'return=representation', body: patch }))[0]; if (!updated) return error(res, 404, 'Evento não encontrado.', requestId()); await writeHistory(current, params.id, 'updated', before, updated); return json(res, 200, { event: await detail(current, updated), conflict: conflict.length > 0, conflicts: conflict }); } catch (cause) { return failure(res, cause); } },
    'POST /api/agenda/events/:id/duplicate': async (req, res, params) => { const current = await requirePermission(req, res, 'agenda.manage'); if (!current) return; const organization = await requireOrganization(current, res); if (!organization) return; const body = await readBody(req); try { const source = await scopedEvent(current, params.id); if (!source) return error(res, 404, 'Evento não encontrado.', requestId()); const copy = { organization_id: organization.id, title: String(body.title || source.title + ' (cópia)').trim(), event_type: source.event_type, starts_at: body.startsAt || source.starts_at, ends_at: body.endsAt || source.ends_at, all_day: source.all_day, color: source.color, agenda_id: source.agenda_id || null, timezone: source.timezone || 'America/Sao_Paulo', location: source.location || null, meeting_url: source.meeting_url || null, priority: source.priority || 'normal', status: 'scheduled', reminder_minutes: source.reminder_minutes ?? null, recurrence_rule: null, recurrence_until: null, client_id: source.client_id || null, contract_id: source.contract_id || null, service_id: source.service_id || null, project_id: source.project_id || null, task_id: source.task_id || null, lead_id: source.lead_id || null, implementation_id: source.implementation_id || null, training_id: source.training_id || null, allocation_id: source.allocation_id || null, visibility_scope: source.visibility_scope || 'internal', rite_type: source.rite_type || null, rite_status: 'planned', responsible_user_id: source.responsible_user_id, notes: source.notes || null, created_by: current.user.id, updated_by: current.user.id }; const row = (await supabase.table('calendar_events', { method: 'POST', token: current.token, prefer: 'return=representation', body: copy }))[0]; await writeHistory(current, row.id, 'created', null, row); return json(res, 201, { event: await detail(current, row) }); } catch (cause) { return failure(res, cause); } },
    'POST /api/agenda/events/:id/restore': async (req, res, params) => { const current = await requirePermission(req, res, 'agenda.manage'); if (!current) return; const organization = await requireOrganization(current, res); if (!organization) return; const body = await readBody(req); try { const before = await scopedEvent(current, params.id); if (!before) return error(res, 404, 'Evento não encontrado.', requestId()); const status = body.status && statuses.has(body.status) && body.status !== 'archived' ? body.status : 'scheduled'; const updated = (await supabase.table(`calendar_events?id=eq.${q(params.id)}&organization_id=eq.${q(organization.id)}`, { method: 'PATCH', token: current.token, prefer: 'return=representation', body: { status, archived_at: null, updated_by: current.user.id, updated_at: now() } }))[0]; if (!updated) return error(res, 404, 'Evento não encontrado.', requestId()); await writeHistory(current, params.id, 'restored', before, updated); return json(res, 200, { event: await detail(current, updated) }); } catch (cause) { return failure(res, cause); } },
    'GET /api/agenda/events/:id/history': async (req, res, params) => { const current = await requirePermission(req, res, 'agenda.read'); if (!current) return; await requireOrganization(current, res); try { if (!await scopedEvent(current, params.id)) return error(res, 404, 'Evento não encontrado.', requestId()); const history = await supabase.table(`calendar_event_history?event_id=eq.${q(params.id)}&organization_id=eq.${q(current.organization.id)}&select=*&order=changed_at.desc`, { token: current.token }); return json(res, 200, { history }); } catch (cause) { return failure(res, cause); } }
  };
}

function json(res, status, body) { res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(body)); }
export { createAgendaRoutes };
