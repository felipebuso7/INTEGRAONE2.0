const q = (value) => encodeURIComponent(String(value));
const statuses = new Set(['planned', 'in_progress', 'blocked', 'completed', 'cancelled', 'archived']);
const itemStatuses = new Set(['not_started', 'in_progress', 'awaiting_customer', 'awaiting_consultant', 'submitted', 'needs_correction', 'approved', 'completed', 'blocked', 'archived']);

function createServiceExecutionInstanceRoutes({ supabase, requirePermission, requireOrganization, readBody, error, failure, requestId, now }) {
  const current = async (req, res, permission) => requirePermission(req, res, permission);
  const instance = async (ctx, id) => (await supabase.table(`service_execution_instances?id=eq.${q(id)}&organization_id=eq.${q(ctx.organization.id)}&select=*`, { token: ctx.token }))[0] || null;
  const member = async (ctx, userId) => Boolean((await supabase.table(`organization_members?organization_id=eq.${q(ctx.organization.id)}&user_id=eq.${q(userId)}&status=eq.active&select=user_id`, { token: ctx.token }))[0]);
  async function detail(ctx, row) {
    const [items, history] = await Promise.all([
      supabase.table(`service_execution_instance_items?instance_id=eq.${q(row.id)}&organization_id=eq.${q(ctx.organization.id)}&status=neq.archived&select=*&order=sort_order.asc`, { token: ctx.token }),
      supabase.table(`service_execution_instance_history?instance_id=eq.${q(row.id)}&organization_id=eq.${q(ctx.organization.id)}&select=*&order=changed_at.desc`, { token: ctx.token })
    ]);
    return withProgress(row, items, history);
  }
  function withProgress(row, items, history) {
    const active = items.filter((item) => item.status !== 'archived');
    const done = active.filter((item) => ['approved', 'completed'].includes(item.status)).length;
    return { ...row, items, history, progress: active.length ? Math.round(done / active.length * 100) : 0 };
  }
  return {
    'GET /api/service-executions': async (req, res) => {
      const ctx = await current(req, res, 'service_operations.read'); if (!ctx) return;
      const organization = await requireOrganization(ctx, res); if (!organization) return;
      const url = new URL(req.url, 'http://localhost'); const params = [`organization_id=eq.${q(organization.id)}`, url.searchParams.get('view') === 'summary'
        ? 'select=id,execution_model_code,model_version,status,items:service_execution_instance_items(status)'
        : 'select=*,items:service_execution_instance_items(*),history:service_execution_instance_history(*)',
        'items.status=neq.archived', 'items.order=sort_order.asc', 'order=created_at.desc'];
      if (url.searchParams.get('view') !== 'summary') params.push('history.order=changed_at.desc');
      for (const [key, column] of [['customerId','customer_id'], ['contractId','contract_id'], ['modelCode','execution_model_code'], ['status','status']]) if (url.searchParams.get(key)) params.push(`${column}=eq.${q(url.searchParams.get(key))}`);
      try {
        const rows = await supabase.table(`service_execution_instances?${params.join('&')}`, { token: ctx.token });
        const executions = rows.map(({ items, history, ...row }) => {
          const result = withProgress(row, items, history);
          return history === undefined ? { ...row, progress: result.progress } : result;
        });
        return json(res, 200, { executions });
      } catch (cause) { return failure(res, cause); }
    },
    'GET /api/service-executions/:id': async (req, res, params) => {
      const ctx = await current(req, res, 'service_operations.read'); if (!ctx) return; await requireOrganization(ctx, res);
      try { const row = await instance(ctx, params.id); if (!row) return error(res, 404, 'Jornada operacional não encontrada.', requestId()); return json(res, 200, { execution: await detail(ctx, row) }); } catch (cause) { return failure(res, cause); }
    },
    'PATCH /api/service-executions/:id': async (req, res, params) => {
      const ctx = await current(req, res, 'service_operations.manage'); if (!ctx) return; const organization = await requireOrganization(ctx, res); if (!organization) return; const body = await readBody(req);
      if (body.status !== undefined && !statuses.has(body.status)) return error(res, 400, 'Status da jornada inválido.', requestId());
      try {
        const existing = await instance(ctx, params.id); if (!existing) return error(res, 404, 'Jornada operacional não encontrada.', requestId());
        if (body.responsibleUserId && !await member(ctx, body.responsibleUserId)) return error(res, 400, 'Responsável inválido para a organização.', requestId());
        const updated = (await supabase.table(`service_execution_instances?id=eq.${q(params.id)}&organization_id=eq.${q(organization.id)}`, { method: 'PATCH', token: ctx.token, prefer: 'return=representation', body: { ...(body.status === undefined ? {} : { status: body.status }), ...(body.responsibleUserId === undefined ? {} : { responsible_user_id: body.responsibleUserId || null }), ...(body.projectId === undefined ? {} : { project_id: body.projectId || null }), ...(body.departmentName === undefined ? {} : { department_name: body.departmentName || null }), ...(body.startsAt === undefined ? {} : { starts_at: body.startsAt || null }), ...(body.endsAt === undefined ? {} : { ends_at: body.endsAt || null }), updated_by: ctx.user.id, updated_at: now() } }))[0];
        if (!updated) return error(res, 404, 'Jornada operacional não encontrada.', requestId());
        await supabase.table('service_execution_instance_history', { method: 'POST', token: ctx.token, prefer: 'return=minimal', body: { organization_id: organization.id, instance_id: params.id, action: 'updated', changed_by: ctx.user.id, snapshot: updated } });
        return json(res, 200, { execution: await detail(ctx, updated) });
      } catch (cause) { return failure(res, cause); }
    },
    'PATCH /api/service-executions/:id/items/:itemId': async (req, res, params) => {
      const ctx = await current(req, res, 'service_operations.manage'); if (!ctx) return; const organization = await requireOrganization(ctx, res); if (!organization) return; const body = await readBody(req);
      if (body.status !== undefined && !itemStatuses.has(body.status)) return error(res, 400, 'Status do item inválido.', requestId());
      try {
        const parent = await instance(ctx, params.id); if (!parent) return error(res, 404, 'Jornada operacional não encontrada.', requestId());
        const existing = (await supabase.table(`service_execution_instance_items?id=eq.${q(params.itemId)}&instance_id=eq.${q(params.id)}&organization_id=eq.${q(organization.id)}&select=*`, { token: ctx.token }))[0]; if (!existing) return error(res, 404, 'Item da jornada não encontrado.', requestId());
        if (body.assignedUserId && !await member(ctx, body.assignedUserId)) return error(res, 400, 'Responsável inválido para a organização.', requestId());
        const updated = (await supabase.table(`service_execution_instance_items?id=eq.${q(params.itemId)}&instance_id=eq.${q(params.id)}&organization_id=eq.${q(organization.id)}`, { method: 'PATCH', token: ctx.token, prefer: 'return=representation', body: { ...(body.status === undefined ? {} : { status: body.status }), ...(body.assignedUserId === undefined ? {} : { assigned_user_id: body.assignedUserId || null }), ...(body.dueAt === undefined ? {} : { due_at: body.dueAt || null }), ...(body.value === undefined ? {} : { value: body.value }), updated_by: ctx.user.id, updated_at: now() } }))[0];
        await supabase.table('service_execution_instance_history', { method: 'POST', token: ctx.token, prefer: 'return=minimal', body: { organization_id: organization.id, instance_id: params.id, action: 'item_updated', changed_by: ctx.user.id, snapshot: { before: existing, after: updated } } });
        return json(res, 200, { execution: await detail(ctx, parent) });
      } catch (cause) { return failure(res, cause); }
    }
  };
}

function json(res, status, body) { res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(body)); }

export { createServiceExecutionInstanceRoutes };
