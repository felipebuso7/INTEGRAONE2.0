const encode=encodeURIComponent;

export async function consultantOverview(supabase,current,implementations,now=new Date()){
  const metrics=[
    ['customers','Clientes ativos'],['stages','Projetos por etapa'],['overdue','Implantações atrasadas'],
    ['diagnosis','Diagnósticos aguardando revisão'],['reviews','Atividades aguardando aprovação'],
    ['evidence','Evidências pendentes'],['nc','Não conformidades abertas'],
    ['audits','Auditorias programadas'],['rites','Ritos vencidos'],['critical','Clientes com pendências críticas']
  ].map(([key,label])=>({key,label,records:[]}));
  const byKey=Object.fromEntries(metrics.map(metric=>[metric.key,metric]));
  if(!implementations.length)return metrics;
  const ids=implementations.map(i=>encode(i.id)).join(',');
  const customers=[...new Set(implementations.map(i=>i.customer_id).filter(Boolean))].map(encode).join(',');
  const org=encode(current.organization.id);
  const read=(query)=>supabase.table(query,{token:current.token});
  const scope='organization_id=eq.'+org+'&implementation_id=in.('+ids+')';
  const [clients,work,evidence,nc,events]=await Promise.all([
    customers?read('customers?organization_id=eq.'+org+'&id=in.('+customers+')&status=eq.active&select=id,legal_name,trade_name'):[],
    // A falta de permissão ou de relação deve falhar a consulta, evitando zeros enganosos.
    supabase.rpc('read_iso_portfolio_work',{implementation_ids:implementations.map(i=>i.id)},current.token),
    read('implementation_evidence?'+scope+'&status=in.(submitted,under_review,needs_correction,rejected)&select=implementation_id,file_name'),
    read('implementation_nonconformities?'+scope+'&status=not.in.(resolved,cancelled)&select=implementation_id,title,severity'),
    read('calendar_events?'+scope+'&event_type=eq.ritual&archived_at=is.null&status=not.in.(cancelled,completed)&select=implementation_id,title,starts_at,ends_at,rite_type')
  ]);
  const clientById=new Map(clients.map(client=>[client.id,client.trade_name||client.legal_name]));
  const itemById=new Map(implementations.map(i=>[i.id,i]));
  function add(key,id,label){
    const implementation=itemById.get(id);
    if(implementation)byKey[key].records.push({id,label:label||implementation.name});
  }
  const today=now.toISOString().slice(0,10);
  for(const [customer,name] of clientById){
    const record=implementations.find(i=>i.customer_id===customer);
    add('customers',record.id,name);
  }
  const stageNames=['Kickoff e diagnóstico','Planejamento','Implantação','Pré-auditoria','Auditoria','Manutenção'];
  for(const i of implementations){
    const pending=work.filter(w=>w.implementation===i.id&&!['done','na'].includes(w.state));
    const stage=pending.map(w=>w.stage).sort((a,b)=>a-b)[0];
    if(i.project_id||stage)add('stages',i.id,(stageNames[stage-1]||'Etapa não registrada')+' · '+i.name);
    if(i.due_date&&i.due_date<today&&i.status!=='completed')add('overdue',i.id);
    if(pending.some(w=>w.stage===1&&w.state==='review'))add('diagnosis',i.id);
    for(const w of pending.filter(w=>w.state==='review'))add('reviews',i.id,i.name+' · '+(stageNames[w.stage-1]||'Etapa não registrada'));
  }
  for(const row of evidence)add('evidence',row.implementation_id,row.file_name);
  const critical=new Set();
  for(const row of nc){
    add('nc',row.implementation_id,row.title);
    const customer=itemById.get(row.implementation_id)?.customer_id;
    if(row.severity==='critical'&&customer&&!critical.has(customer)){
      critical.add(customer);
      add('critical',row.implementation_id,clientById.get(customer));
    }
  }
  for(const row of events){
    if(row.ends_at&&new Date(row.ends_at)<now)add('rites',row.implementation_id,row.title);
    if(['internal_audit','pre_audit','stage_1','stage_2'].includes(row.rite_type)&&new Date(row.starts_at)>=now)add('audits',row.implementation_id,row.title);
  }
  return metrics;
}
