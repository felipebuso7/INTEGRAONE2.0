const q = (value) => encodeURIComponent(String(value));

function createTrainingMeasurementRoutes({ supabase, requirePermission, requireOrganization, readBody, error, failure, requestId }) {
  return {
    'POST /api/trainings/:id/measurement/prepare': async (req, res, params) => {
      const ctx = await requirePermission(req, res, 'measurements.manage'); if (!ctx) return;
      const organization = await requireOrganization(ctx, res); if (!organization) return;
      const body = await readBody(req);
      if (!body.projectId || !body.competenceMonth) return error(res, 400, 'Projeto e competência são obrigatórios para preparar a medição.', requestId());
      if (!/^\d{4}-\d{2}-01$/.test(body.competenceMonth)) return error(res, 400, 'A competência deve ser o primeiro dia do mês.', requestId());
      try {
        const result = await supabase.rpc('prepare_training_measurement', { p_training_id: params.id, p_project_id: body.projectId, p_competence_month: body.competenceMonth }, ctx.token);
        return json(res, 201, result);
      } catch (cause) { return failure(res, cause); }
    },
    'GET /api/trainings/:id/measurement': async (req, res, params) => {
      const ctx = await requirePermission(req, res, 'measurements.read'); if (!ctx) return; const organization = await requireOrganization(ctx, res); if (!organization) return;
      try { const rows = await supabase.table(`measurement_competencies?training_id=eq.${q(params.id)}&organization_id=eq.${q(organization.id)}&select=*&order=competence_month.desc`, { token: ctx.token }); return json(res, 200, { measurements: rows }); } catch (cause) { return failure(res, cause); }
    }
  };
}

function json(res, status, body) { res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(body)); }
export { createTrainingMeasurementRoutes };
