const q = (value) => encodeURIComponent(String(value));
const text = (value, max = 180) => typeof value === 'string' && value.trim().length >= 1 && value.trim().length <= max;
const statuses = new Set(['draft', 'active', 'suspended', 'completed', 'cancelled', 'archived']);

function createContractRoutes({ supabase, requirePermission, requireOrganization, readBody, error, failure, requestId }) {
  function rpcError(res, cause) {
    const message = String(cause?.details?.message || cause?.message || '');
    if ((cause?.details?.code || cause?.code) === '42501') return error(res, 403, 'Você não tem permissão para concluir esta operação.', requestId());
    if ((cause?.details?.code || cause?.code) === 'P0002') return error(res, 404, 'Contrato, serviço ou configuração operacional não encontrado.', requestId());
    if (cause?.details?.code === '40001') return error(res, 409, message, requestId());
    if (['22007','22008','22P02','22023','23502'].includes(cause?.details?.code)) return error(res, 400, 'Confira as datas, os valores e os campos obrigatórios.', requestId());
    if ((cause?.details?.code || cause?.code) === '23514') return error(res, 409, message, requestId());
    if (/serviço não encontrado|cliente|vigência inválida|obrigat|ao menos um serviço|desconto|quantidade/i.test(message)) return error(res, 400, message || 'Dados do contrato inválidos.', requestId());
    if (/duplicate|já existe|unique/i.test(message)) return error(res, 409, 'Já existe um contrato com estes dados.', requestId());
    if (/permission|permissão|not authorized/i.test(message)) return error(res, 403, 'Você não tem permissão para concluir esta operação.', requestId());
    return failure(res, cause);
  }
  async function contract(current, id) {
    return (await supabase.table(`contracts?id=eq.${q(id)}&organization_id=eq.${q(current.organization.id)}&select=*`, { token: current.token }))[0] || null;
  }
  async function customer(current, id) {
    return (await supabase.table(`customers?id=eq.${q(id)}&organization_id=eq.${q(current.organization.id)}&status=eq.active&select=id,legal_name,trade_name`, { token: current.token }))[0] || null;
  }
  function normalizeItems(items) {
    if (!Array.isArray(items) || items.length < 1) return null;
    return items.map((item) => ({ service_id: item.serviceId || item.service_id, quantity: Number(item.quantity), discount_amount: Number(item.discountAmount ?? item.discount_amount ?? 0) }));
  }
  function payload(body) {
    return { customer_id: body.customerId || body.customer_id, contract_number: body.contractNumber || body.contract_number, start_date: body.startDate || body.start_date, end_date: body.endDate === '' ? null : (body.endDate || body.end_date || null), status: body.status || 'draft', notes: body.notes ?? null, installment_count: body.installmentCount ?? body.installment_count ?? 1, payment_periodicity: body.paymentPeriodicity ?? body.payment_periodicity ?? 'one_time', measurement_count: body.measurementCount ?? body.measurement_count ?? 1 };
  }
  function validate(body, items) {
    if (!body.customer_id || !text(body.contract_number, 80) || !body.start_date) return 'Cliente, número e data inicial são obrigatórios.';
    if (body.end_date && body.end_date < body.start_date) return 'A data final não pode ser anterior à inicial.';
    if (!statuses.has(body.status)) return 'Status de contrato inválido.';
    if (!Number.isInteger(Number(body.installment_count)) || Number(body.installment_count) <= 0 || !Number.isInteger(Number(body.measurement_count)) || Number(body.measurement_count) <= 0 || !['one_time','monthly','quarterly','semiannual','annual'].includes(body.payment_periodicity)) return 'Condições de pagamento inválidas.';
    if (!items || items.some((item) => !item.service_id || !Number.isFinite(item.quantity) || item.quantity <= 0 || !Number.isFinite(item.discount_amount) || item.discount_amount < 0)) return 'Inclua ao menos um serviço com quantidade e desconto válidos.';
    return null;
  }
  async function commercialTerms(req, res, params) {
    const current = await requirePermission(req, res, 'contracts.manage');
    if (!current || !await requireOrganization(current, res)) return;
    const data = req.method === 'GET' ? null : await readBody(req);
    if (req.method === 'POST' && (!data || typeof data !== 'object' || Array.isArray(data))) {
      return error(res, 400, 'Informe as condições comerciais.', requestId());
    }
    try {
      const result = await supabase.rpc('manage_contract_commercial_terms', { p_contract:params.id, p_data:data }, current.token);
      return json(res, req.method === 'GET' ? 200 : 201, req.method === 'GET' ? { revisions:result } : result);
    } catch (cause) { return rpcError(res, cause); }
  }
  return {
    'GET /api/contracts/:id/commercial-terms': commercialTerms,
    'POST /api/contracts/:id/commercial-terms': commercialTerms,
    'GET /api/contracts/:id/documents': async (req,res,params) => {
      const current = await requirePermission(req,res,'documents.read');
      if (!current || !await requirePermission(req,res,'contracts.read') || !await requireOrganization(current,res)) return;
      try {
        const agreement = await contract(current,params.id);
        if (!agreement || agreement.status === 'archived') return error(res,404,'Contrato não encontrado.',requestId());
        const documents = await supabase.table(
          `documents?organization_id=eq.${q(current.organization.id)}&contract_id=eq.${q(agreement.id)}&status=neq.archived&select=id,title,status,updated_at&order=updated_at.desc`,
          {token:current.token}
        );
        return json(res,200,{documents});
      } catch(cause) { return failure(res,cause); }
    },
    'PATCH /api/contracts/:id/summary': async (req,res,params) => {
      const current = await requirePermission(req,res,'contracts.manage');
      if (!current || !await requireOrganization(current,res)) return;
      const data = payload(await readBody(req));
      try {
        const contract = await supabase.rpc('update_contract_summary',{p_contract:params.id,p_data:data},current.token);
        return json(res,200,{contract});
      } catch(cause) { return rpcError(res,cause); }
    },
    'GET /api/contracts': async (req, res) => {
      const current = await requirePermission(req, res, 'contracts.read'); if (!current) return;
      const organization = await requireOrganization(current, res); if (!organization) return;
      const url = new URL(req.url, 'http://localhost'); const requestedStatus = url.searchParams.get('status'); const params = [`organization_id=eq.${q(organization.id)}`, requestedStatus ? `status=eq.${q(requestedStatus)}` : 'status=neq.archived', 'select=*', 'order=updated_at.desc'];
      if (url.searchParams.get('search')) params.push(`contract_number=ilike.*${q(url.searchParams.get('search').replace(/[(),]/g, ' '))}*`);
      try { return json(res, 200, { contracts: await supabase.table(`contracts?${params.join('&')}`, { token: current.token }) }); } catch (cause) { return failure(res, cause); }
    },
    'POST /api/contracts': async (req, res) => {
      const current = await requirePermission(req, res, 'contracts.manage'); if (!current) return;
      const organization = await requireOrganization(current, res); if (!organization) return;
      const body = await readBody(req); const p = payload(body); const items = normalizeItems(body.items); const invalid = validate(p, items); if (invalid) return error(res, 400, invalid, requestId());
      try { if (!await customer(current, p.customer_id)) return error(res, 400, 'Cliente inválido para a organização ativa.', requestId()); const result = await supabase.rpc('create_contract_with_items', { p_payload: p, p_items: items }, current.token); if (Number(p.installment_count) > 1 && result?.contract?.installment_count === undefined) return error(res, 503, 'A configuração de parcelas ainda não foi aplicada neste ambiente. Aplique a migration 045_contract_payment_terms.sql e tente novamente.', requestId()); return json(res, 201, result); } catch (cause) { return rpcError(res, cause); }
    },
    'POST /api/contracts/:id/items/:itemId/activate': async (req, res, params) => {
      const current = await requirePermission(req, res, 'contracts.manage'); if (!current) return;
      if (!await requireOrganization(current, res)) return;
      try {
        const activation = await supabase.rpc('activate_contracted_service', { p_contract: params.id, p_item: params.itemId }, current.token);
        return json(res, activation.reused ? 200 : 201, { activation });
      } catch (cause) { return rpcError(res, cause); }
    },
    'POST /api/contracts/:id/status': async (req, res, params) => {
      const current = await requirePermission(req,res,'contracts.manage'); if (!current) return;
      if (!await requireOrganization(current,res)) return;
      const body = await readBody(req);
      try {
        const contract = await supabase.rpc('change_dedicated_contract_status',{
          p_contract:params.id,p_state:body.status,p_reason:body.reason
        },current.token);
        return json(res,200,{contract});
      } catch (cause) { return rpcError(res,cause); }
    },
    'GET /api/contracts/:id/activations': async (req, res, params) => {
      const current = await requirePermission(req, res, 'contracts.read'); if (!current) return;
      if (!await requireOrganization(current, res)) return;
      try {
        const row = await contract(current, params.id);
        if (!row || row.status === 'archived') return error(res, 404, 'Contrato não encontrado.', requestId());
        const [activations,environmentStatus] = await Promise.all([
          supabase.rpc('get_contracted_service_activations',{p_contract:row.id},current.token),
          supabase.rpc('customer_environment_readiness',{p_customer:row.customer_id},current.token)
        ]);
        return json(res,200,{activations,environmentStatus});
      } catch (cause) { return rpcError(res, cause); }
    },
    'POST /api/contracts/:id/items/:itemId/start-implementation': async (req, res, params) => {
      const current = await requirePermission(req, res, 'implementations.manage'); if (!current) return;
      const organization = await requireOrganization(current, res); if (!organization) return;
      try {
        const row = (await supabase.table(`contracts?id=eq.${q(params.id)}&organization_id=eq.${q(organization.id)}&status=neq.archived&select=id,customer_id,contract_number,start_date,end_date`, { token: current.token }))[0];
        if (!row) return error(res, 404, 'Contrato não encontrado.', requestId());
        const item = (await supabase.table(`contract_items?id=eq.${q(params.itemId)}&contract_id=eq.${q(params.id)}&organization_id=eq.${q(organization.id)}&status=eq.active&select=id,service_id`, { token: current.token }))[0];
        if (!item) return error(res, 404, 'Serviço contratado não encontrado.', requestId());
        const service = (await supabase.table(`services?id=eq.${q(item.service_id)}&organization_id=eq.${q(organization.id)}&status=eq.active&select=id,name,standard_id`, { token: current.token }))[0];
        if (!service?.standard_id) return error(res, 400, 'O serviço contratado não possui uma norma ISO ativa vinculada.', requestId());
        const environment = (await supabase.table(
          `customer_environments?organization_id=eq.${q(organization.id)}&customer_id=eq.${q(row.customer_id)}&select=environment_id`,
          {token:current.token}
        ))[0];
        if (environment) {
          const activation = await supabase.rpc('activate_contracted_service',{p_contract:row.id,p_item:item.id},current.token);
          return json(res,activation.reused?200:201,{activation,alreadyStarted:activation.reused});
        }
        const existing = (await supabase.table(`implementations?contract_id=eq.${q(row.id)}&contract_item_id=eq.${q(item.id)}&organization_id=eq.${q(organization.id)}&status=neq.cancelled&select=*`, { token: current.token }))[0];
        if (existing) return json(res, 200, { implementation: existing, alreadyStarted: true });
        const created = await supabase.rpc('create_implementation_from_standard_with_contract', { p_customer_id: row.customer_id, p_project_id: null, p_standard_id: service.standard_id, p_name: `${service.name} — ${row.contract_number}`, p_responsible_user_id: current.user.id, p_start_date: row.start_date, p_due_date: row.end_date, p_contract_id: row.id, p_contract_item_id: item.id }, current.token);
        return json(res, 201, { implementation: Array.isArray(created) ? created[0] : created, alreadyStarted: false });
      } catch (cause) { return rpcError(res, cause); }
    },
    'GET /api/contracts/:id': async (req, res, params) => {
      const current = await requirePermission(req, res, 'contracts.read'); if (!current) return;
      const organization = await requireOrganization(current, res); if (!organization) return;
      try { const row = await contract(current, params.id); if (!row || row.status === 'archived') return error(res, 404, 'Contrato não encontrado.', requestId()); const [items, history] = await Promise.all([supabase.table(`contract_items?contract_id=eq.${q(params.id)}&organization_id=eq.${q(organization.id)}&status=eq.active&select=*`, { token: current.token }), supabase.table(`contract_change_history?contract_id=eq.${q(params.id)}&organization_id=eq.${q(organization.id)}&select=*&order=version.desc`, { token: current.token })]); return json(res, 200, { contract: row, items, history }); } catch (cause) { return failure(res, cause); }
    },
    'PATCH /api/contracts/:id': async (req, res, params) => {
      const current = await requirePermission(req, res, 'contracts.manage'); if (!current) return;
      const organization = await requireOrganization(current, res); if (!organization) return;
      const body = await readBody(req); const p = payload(body); const items = normalizeItems(body.items); const invalid = validate(p, items); if (invalid) return error(res, 400, invalid, requestId());
      try { if (!await contract(current, params.id)) return error(res, 404, 'Contrato não encontrado.', requestId()); if (!await customer(current, p.customer_id)) return error(res, 400, 'Cliente inválido para a organização ativa.', requestId()); const result = await supabase.rpc('update_contract_with_items', { p_contract_id: params.id, p_payload: p, p_items: items }, current.token); if (Number(p.installment_count) > 1 && result?.contract?.installment_count === undefined) return error(res, 503, 'A configuração de parcelas ainda não foi aplicada neste ambiente. Aplique a migration 045_contract_payment_terms.sql e tente novamente.', requestId()); return json(res, 200, result); } catch (cause) { return rpcError(res, cause); }
    },
    'POST /api/contracts/:id/archive': async (req, res, params) => {
      const current = await requirePermission(req, res, 'contracts.manage'); if (!current) return;
      await requireOrganization(current, res); try { if (!await contract(current, params.id)) return error(res, 404, 'Contrato não encontrado.', requestId()); return json(res, 200, await supabase.rpc('archive_contract', { p_contract_id: params.id }, current.token)); } catch (cause) { return failure(res, cause); }
    }
  };
}
function json(res, status, body) { res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(body)); }
export { createContractRoutes };
