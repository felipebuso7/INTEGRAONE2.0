import PDFDocument from 'pdfkit';

function contractBillingRoutes({supabase, requirePermission, requireOrganization, readBody, error, failure, requestId}) {
  const months = /^\d{4}-(0[1-9]|1[0-2])-01$/;
  const brl = new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'});
  const reply = (res, result) => {
    res.writeHead(200,{'content-type':'application/json; charset=utf-8','cache-control':'no-store'});
    res.end(JSON.stringify(result));
  };
  const handleError = (res, cause) => {
    const code = cause?.details?.code;
    if (code === '42501') return error(res,403,'Acesso financeiro restrito à operação central.',requestId());
    if (code === 'P0002') return error(res,404,'Contrato, serviço ou boletim não encontrado.',requestId());
    if (code === '23514' || code === '23505') return error(res,409,cause.message,requestId());
    return failure(res,cause);
  };
  async function terms(req,res,params) {
    const current = await requirePermission(req,res,'contracts.manage');
    if (!current || !await requireOrganization(current,res)) return;
    const payload = req.method === 'GET' ? {} : await readBody(req);
    const operation = req.method === 'GET' ? 'read' : payload.operation;
    if (!['read','terms','source'].includes(operation)) return error(res,400,'Operação inválida.',requestId());
    try {
      return reply(res,await supabase.rpc('manage_contracted_billing',{
        p_contract:params.id,p_item:params.itemId,p_operation:operation,p_data:payload
      },current.token));
    } catch(cause) { return handleError(res,cause); }
  }
  async function bulletin(req,res,params) {
    const current = await requirePermission(req,res,'measurements.review');
    if (!current || !await requireOrganization(current,res)) return;
    const payload = req.method === 'GET' ? {} : await readBody(req);
    const operation = req.method === 'GET' ? 'read' : payload.operation;
    if (!months.test(params.competence) || !['read','prepare','approve','invoice','receive'].includes(operation)) {
      return error(res,400,'Competência ou operação inválida.',requestId());
    }
    try {
      const result = await supabase.rpc('contract_monthly_bulletin',{
        p_contract:params.id,p_competence:params.competence,p_operation:operation,p_reference:payload.reference ?? null
      },current.token);
      if (!params.pdf) return reply(res,result);
      if (!result.bulletin) return error(res,404,'Boletim não encontrado.',requestId());
      if (result.bulletin.state === 'review') return error(res,409,'Aprove o boletim antes de gerar o PDF.',requestId());
      const doc = new PDFDocument({size:'A4',margin:48});
      res.writeHead(200,{'content-type':'application/pdf','content-disposition':'attachment; filename="boletim-'+params.competence+'.pdf"','cache-control':'no-store'});
      doc.pipe(res);
      doc.fontSize(18).text('IntegraOne · Boletim de medição');
      doc.moveDown().fontSize(11).text('Contrato '+result.contractNumber);
      doc.text('Cliente '+result.customerName);
      doc.text('Competência '+params.competence.slice(0,7));
      doc.moveDown();
      for (const line of result.lines || []) {
        doc.text(line.service_name+' · '+line.date_due);
        doc.text(line.quantity+' × '+brl.format(line.unit_price)+' = '+brl.format(line.amount));
        doc.moveDown(0.5);
      }
      doc.fontSize(14).text('Total medido '+brl.format(result.bulletin.total));
      doc.end();
    } catch(cause) { return handleError(res,cause); }
  }
  return {
    'GET /api/contracts/:id/items/:itemId/billing':terms,
    'POST /api/contracts/:id/items/:itemId/billing':terms,
    'GET /api/contracts/:id/monthly-bulletins/:competence':bulletin,
    'POST /api/contracts/:id/monthly-bulletins/:competence':bulletin,
    'GET /api/contracts/:id/monthly-bulletins/:competence/pdf':(req,res,params)=>bulletin(req,res,{...params,pdf:true})
  };
}
export {contractBillingRoutes};
