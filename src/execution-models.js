const CODES = new Set(['IMPLANTACAO_ISO', 'TREINAMENTO', 'ALOCACAO_PROFISSIONAL', 'OPERACAO_RECORRENTE', 'SERVICO_AVULSO']);
const q = (value) => encodeURIComponent(String(value));
const text = (value, max = 180) => typeof value === 'string' && value.trim().length >= 2 && value.trim().length <= max;
const definition = (value) => value === undefined || (value && typeof value === 'object' && !Array.isArray(value) && Array.isArray(value.stages));

function createExecutionModelRoutes({ supabase, requirePermission, requireOrganization, readBody, error, failure, requestId, now }) {
  const current = async (req, res, permission) => requirePermission(req, res, permission);
  const ensure = (ctx) => supabase.rpc('ensure_default_execution_models', {}, ctx.token);
  return {
    'GET /api/execution-models': async (req, res) => {
      const ctx = await current(req, res, 'catalog.execution_models.read'); if (!ctx) return;
      const organization = await requireOrganization(ctx, res); if (!organization) return;
      try { await ensure(ctx); const models = await supabase.table(`service_execution_models?organization_id=eq.${q(organization.id)}&status=neq.archived&select=*&order=code.asc`, { token: ctx.token }); return json(res, 200, { models }); } catch (cause) { return failure(res, cause); }
    },
    'POST /api/execution-models': async (req, res) => {
      const ctx = await current(req, res, 'catalog.execution_models.manage'); if (!ctx) return;
      const organization = await requireOrganization(ctx, res); if (!organization) return;
      const body = await readBody(req); if (!CODES.has(body.code) || !text(body.name) || !definition(body.definition)) return error(res, 400, 'Código, nome e definição válida do modelo são obrigatórios.', requestId());
      try { await ensure(ctx); const model = (await supabase.table('service_execution_models', { method: 'POST', token: ctx.token, prefer: 'return=representation', body: { organization_id: organization.id, code: body.code, name: body.name.trim(), description: body.description || null, ...(body.definition === undefined ? {} : { definition: body.definition }), created_by: ctx.user.id, updated_by: ctx.user.id } }))[0]; return json(res, 201, { model }); } catch (cause) { return failure(res, cause); }
    },
    'GET /api/execution-models/:id/history': async (req, res, params) => {
      const ctx = await current(req, res, 'catalog.execution_models.read'); if (!ctx) return;
      const organization = await requireOrganization(ctx, res); if (!organization) return;
      try { const history = await supabase.table(`service_execution_model_history?execution_model_id=eq.${q(params.id)}&organization_id=eq.${q(organization.id)}&select=*&order=changed_at.desc`, { token: ctx.token }); return json(res, 200, { history }); } catch (cause) { return failure(res, cause); }
    },
    'PATCH /api/execution-models/:id': async (req, res, params) => {
      const ctx = await current(req, res, 'catalog.execution_models.manage'); if (!ctx) return;
      const organization = await requireOrganization(ctx, res); if (!organization) return;
      const body = await readBody(req); if (body.status !== undefined && !['active', 'inactive', 'archived'].includes(body.status)) return error(res, 400, 'Status do modelo inválido.', requestId()); if (body.name !== undefined && !text(body.name)) return error(res, 400, 'Nome do modelo inválido.', requestId()); if (!definition(body.definition)) return error(res, 400, 'Definição do modelo inválida.', requestId());
      try { const existing = (await supabase.table(`service_execution_models?id=eq.${q(params.id)}&organization_id=eq.${q(organization.id)}&select=*`, { token: ctx.token }))[0]; if (!existing) return error(res, 404, 'Modelo não encontrado.', requestId()); const updated = (await supabase.table(`service_execution_models?id=eq.${q(params.id)}&organization_id=eq.${q(organization.id)}`, { method: 'PATCH', token: ctx.token, prefer: 'return=representation', body: { ...(body.name === undefined ? {} : { name: body.name.trim() }), ...(body.description === undefined ? {} : { description: body.description }), ...(body.definition === undefined ? {} : { definition: body.definition }), ...(body.status === undefined ? {} : { status: body.status }), version: Number(existing.version || 1) + 1, updated_by: ctx.user.id, updated_at: now() } }))[0]; return json(res, 200, { model: updated }); } catch (cause) { return failure(res, cause); }
    },
    'PATCH /api/catalog/services/:id/execution-model': async (req, res, params) => {
      const ctx = await current(req, res, 'catalog.services.update'); if (!ctx) return;
      const organization = await requireOrganization(ctx, res); if (!organization) return;
      const body = await readBody(req); if (!CODES.has(body.executionModelCode)) return error(res, 400, 'Modelo de execução inválido.', requestId());
      try { await ensure(ctx); const model = (await supabase.table(`service_execution_models?organization_id=eq.${q(organization.id)}&code=eq.${q(body.executionModelCode)}&status=eq.active&select=code`, { token: ctx.token }))[0]; if (!model) return error(res, 400, 'Modelo de execução indisponível.', requestId()); const updated = (await supabase.table(`services?id=eq.${q(params.id)}&organization_id=eq.${q(organization.id)}&status=neq.archived`, { method: 'PATCH', token: ctx.token, prefer: 'return=representation', body: { execution_model_code: body.executionModelCode, updated_by: ctx.user.id, updated_at: now() } }))[0]; if (!updated) return error(res, 404, 'Serviço não encontrado.', requestId()); const history = await supabase.table(`service_execution_assignment_history?service_id=eq.${q(params.id)}&organization_id=eq.${q(organization.id)}&select=*&order=changed_at.desc`, { token: ctx.token }); return json(res, 200, { service: updated, history }); } catch (cause) { return failure(res, cause); }
    },
    'GET /api/catalog/services/:id/execution-model-history': async (req, res, params) => {
      const ctx = await current(req, res, 'catalog.services.read'); if (!ctx) return;
      const organization = await requireOrganization(ctx, res); if (!organization) return;
      try { const history = await supabase.table(`service_execution_assignment_history?service_id=eq.${q(params.id)}&organization_id=eq.${q(organization.id)}&select=*&order=changed_at.desc`, { token: ctx.token }); return json(res, 200, { history }); } catch (cause) { return failure(res, cause); }
    }
  };
}

function json(res, status, body) { res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(body)); }

export { createExecutionModelRoutes };
