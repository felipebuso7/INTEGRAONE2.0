export const contractsPage = `
<script>
(()=>{
const main=document.querySelector('main'); if(!main)return;
const nav=main.querySelector('nav');
nav.insertAdjacentHTML('beforeend','<button data-section="contracts">Contratos</button>');
nav.insertAdjacentHTML('afterend','<section id="contracts"><h1>Contratos</h1><p class="muted">Consulte vigências e serviços por contrato.</p><div class="card"><h2>Novo contrato</h2><form id="contractCreate"><fieldset><legend>Dados gerais</legend><div class="form-grid"><label>Cliente<select name="customerId" id="contractCustomer" required><option value="">Selecione o cliente</option></select></label><label>Número do contrato<input name="contractNumber" required placeholder="Ex.: CT-2026-001"></label><label>Início da vigência<input name="startDate" type="date" required></label><label>Fim da vigência<input name="endDate" type="date"></label><label>Status<select name="status"><option value="draft">Rascunho</option><option value="active">Ativo</option><option value="suspended">Suspenso</option></select></label></div></fieldset><fieldset><legend>Serviços contratados</legend><p class="muted">Escolha serviços ativos da LPU. O preço final é calculado no backend a partir do catálogo.</p><div id="contractItems"></div><button type="button" class="secondary" id="addContractItem">Adicionar serviço</button></fieldset><fieldset><legend>Observações</legend><textarea name="notes" placeholder="Informações importantes para a execução"></textarea></fieldset><div class="form-actions"><button type="submit">Salvar contrato</button><button type="button" class="secondary" id="cancelContract">Limpar</button></div></form><p id="contractMessage" class="notice" role="status" aria-live="polite"></p></div><div class="card"><div class="row"><input id="contractSearch" placeholder="Buscar por número do contrato" aria-label="Buscar contratos"><select id="contractStatus" aria-label="Filtrar contratos"><option value="">Ativos</option><option value="draft">Rascunhos</option><option value="active">Ativos</option><option value="suspended">Suspensos</option><option value="archived">Arquivados</option></select><button class="secondary" id="contractRefresh">Atualizar</button></div><div id="contractList" aria-live="polite"></div></div><div id="contractDetail" class="card" hidden></div></section>');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); const q=s=>document.querySelector(s); const qa=s=>[...document.querySelectorAll(s)]; let services=[]; let customers=[];
async function loadOptions(){const [customerResult,serviceResult]=await Promise.all([api('/api/crm/customers'),api('/api/catalog/services?status=active')]);customers=customerResult.customers||[];services=serviceResult.services||[];if(!q('#contractCreate').dataset.customerFix)q('#contractCustomer').innerHTML='<option value="">Selecione o cliente</option>'+customers.map(x=>'<option value="'+esc(x.id)+'">'+esc(x.legal_name||x.trade_name||'Cliente')+'</option>').join('');}
function addItem(item={}){const wrap=document.createElement('div');wrap.className='row contract-item';wrap.innerHTML='<label>Serviço<select name="serviceId" required><option value="">Selecione da LPU</option>'+services.map(s=>'<option value="'+esc(s.id)+'" '+(item.service_id===s.id?'selected':'')+'>'+esc(s.code||'')+' — '+esc(s.name||'Serviço')+' · preço de referência R$ '+esc(s.reference_price||s.minimum_price||'0')+'</option>').join('')+'</select></label><label>Quantidade<input name="quantity" type="number" min="0.001" step="0.001" value="'+esc(item.quantity||1)+'" required></label><label>Desconto autorizado<input name="discountAmount" type="number" min="0" step="0.01" value="'+esc(item.discount_amount||0)+'"></label><button type="button" class="danger" data-remove-item>Remover</button>';wrap.querySelector('[data-remove-item]').onclick=()=>wrap.remove();q('#contractItems').append(wrap)}
function collectItems(){return qa('.contract-item').map(x=>Object.fromEntries(new FormData(x)))}
async function loadContracts(){q('#contractList').innerHTML='<p class="loading">Carregando contratos…</p>';try{const p=new URLSearchParams();if(q('#contractSearch').value)p.set('search',q('#contractSearch').value);if(q('#contractStatus').value)p.set('status',q('#contractStatus').value);const b=await api('/api/contracts?'+p);q('#contractList').innerHTML=b.contracts?.length?'<div class="table-wrap"><table><thead><tr><th>Contrato</th><th>Cliente</th><th>Vigência</th><th>Status</th><th>Total</th><th>Ações</th></tr></thead><tbody>'+b.contracts.map(c=>'<tr><td>'+esc(c.contract_number)+'</td><td>'+esc(customers.find(x=>x.id===c.customer_id)?.legal_name||'Cliente vinculado')+'</td><td>'+esc(c.start_date)+' até '+esc(c.end_date||'sem fim')+'</td><td>'+esc(c.status)+'</td><td>R$ '+esc(c.total_amount)+'</td><td><button class="secondary" data-contract-open="'+esc(c.id)+'">Detalhes</button> <button class="danger" data-contract-archive="'+esc(c.id)+'">Arquivar</button></td></tr>').join('')+'</tbody></table></div>':'<p class="muted">Nenhum contrato encontrado para os filtros atuais.</p>';qa('[data-contract-open]').forEach(b=>b.onclick=()=>openContract(b.dataset.contractOpen));qa('[data-contract-archive]').forEach(b=>b.onclick=async()=>{if(!confirm('Arquivar este contrato?'))return;const button=b;button.disabled=true;try{await api('/api/contracts/'+button.dataset.contractArchive+'/archive',{method:'POST'});show(q('#contractMessage'),'Contrato arquivado.','notice success');await loadContracts()}catch(e){show(q('#contractMessage'),e.message||'Não foi possível arquivar o contrato.','notice error')}finally{button.disabled=false}})}catch(e){q('#contractList').innerHTML='<p class="error">Não foi possível carregar os contratos.</p>'}}
async function openContract(id){try{const b=await api('/api/contracts/'+id);const c=b.contract;q('#contractDetail').hidden=false;q('#contractDetail').innerHTML='<h2>'+esc(c.contract_number)+'</h2><p class="muted">'+esc(customers.find(x=>x.id===c.customer_id)?.legal_name||'Cliente vinculado')+' · '+esc(c.status)+' · R$ '+esc(c.total_amount)+'</p><h3>Dados gerais</h3><form id="contractEdit"><div class="form-grid"><label>Número<input name="contractNumber" value="'+esc(c.contract_number)+'" required></label><label>Início<input name="startDate" type="date" value="'+esc(c.start_date)+'" required></label><label>Fim<input name="endDate" type="date" value="'+esc(c.end_date||'')+'"></label><label>Status<select name="status"><option value="draft">Rascunho</option><option value="active">Ativo</option><option value="suspended">Suspenso</option><option value="completed">Concluído</option><option value="cancelled">Cancelado</option></select></label></div><textarea name="notes" placeholder="Observações">'+esc(c.notes||'')+'</textarea><button>Salvar alterações</button></form><p id="contractEditMessage" class="notice" role="status"></p><h3>Serviços contratados</h3>'+(b.items?.length?'<table><thead><tr><th>Serviço</th><th>Quantidade</th><th>Preço final</th><th>Total</th></tr></thead><tbody>'+b.items.map(i=>{const service=services.find(s=>s.id===i.service_id);return '<tr><td>'+esc(service?.name||'Serviço contratado')+'</td><td>'+esc(i.quantity)+'</td><td>R$ '+esc(i.final_unit_price)+'</td><td>R$ '+esc(i.line_total)+'</td></tr>'}).join('')+'</tbody></table>':'<p class="muted">Nenhum serviço ativo neste contrato.</p>')+'<h3>Histórico</h3>'+(b.history?.length?'<ul>'+b.history.map(h=>'<li>Alteração v'+esc(h.version)+' em '+esc(h.changed_at)+' · '+esc(h.action)+'</li>').join('')+'</ul>':'<p class="muted">Nenhuma alteração registrada.</p>');q('#contractEdit').querySelector('[name=status]').value=c.status; mountContractWorkspace(c);loadActivations(c,b.items||[]);q('#contractEdit').onsubmit=window.ioForms.guarded(async e=>{e.preventDefault();const button=e.target.querySelector('button');button.disabled=true;try{const p=Object.fromEntries(new FormData(e.target));await api('/api/contracts/'+id+'/summary',{method:'PATCH',body:JSON.stringify(p)});window.ioForms.clean(e.target);show(q('#contractEditMessage'),'Contrato atualizado.','notice success');await loadContracts();await openContract(id)}catch(err){show(q('#contractEditMessage'),err.message||'Não foi possível atualizar o contrato.','notice error')}finally{button.disabled=false}})}catch(e){show(q('#contractMessage'),e.message||'Não foi possível abrir o contrato.','notice error')}}
const contractMoney = new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'});
let contractTab='summary';
function mountContractWorkspace(contract) {
  const detail=q('#contractDetail'), editable=window.__ioSession?.permissions?.includes('contracts.manage');
  const [,identity,summaryHeading,edit,feedback,servicesHeading,servicesTable,historyHeading,historyList]=detail.children;
  const customer=customers.find(item=>item.id===contract.customer_id);
  identity.textContent=(customer?.legal_name||'Cliente vinculado')+(customer?.tax_id?' · CNPJ '+customer.tax_id:'')+' · '+
    ({draft:'Rascunho',active:'Ativo',suspended:'Suspenso',completed:'Concluído',cancelled:'Cancelado'}[contract.status]||contract.status)+' · '+contractMoney.format(contract.total_amount);
  edit.hidden=!editable || contract.status!=='draft';
  edit.elements.status.closest('label').hidden=true;
  const toolbar=document.createElement('div');
  toolbar.className='row io-contract-tabs';
  toolbar.setAttribute('role','group');
  toolbar.setAttribute('aria-label','Áreas do contrato');
  detail.insertBefore(toolbar,summaryHeading);
  const keys={summary:'Resumo',services:'Serviços',finance:'Condições financeiras',documents:'Documentos',amendments:'Aditivos',execution:'Execução',history:'Histórico'};
  const panels={};
  function showTab(key) {
    contractTab=key;
    for(const [name,panel] of Object.entries(panels)) {
      panel.hidden=name!==key;
      toolbar.querySelector('[data-tab='+name+']').setAttribute('aria-pressed',String(name===key));
    }
  }
  for(const [key,label] of Object.entries(keys)){
    const control=document.createElement('button');
    control.type='button';control.className='secondary';control.dataset.tab=key;control.textContent=label;
    control.onclick=()=>showTab(key);
    toolbar.append(control);
    const panel=document.createElement('div');panel.dataset.contractPanel=key;panels[key]=panel;detail.append(panel);
  }
  panels.summary.append(summaryHeading,edit,feedback);
  const dates=document.createElement('p');
  dates.textContent='Vigência · '+contract.start_date+' a '+(contract.end_date||'prazo indeterminado');
  summaryHeading.after(dates);
  if(edit.hidden&&contract.notes){const note=document.createElement('p');note.textContent=contract.notes;dates.after(note);}
  panels.services.append(servicesHeading,servicesTable);
  panels.history.append(historyHeading,historyList);
  const documentLink=document.createElement('button');
  documentLink.type='button';documentLink.className='secondary';documentLink.textContent='Abrir documentos no GED';
  documentLink.onclick=()=>window.ioShowSection?.('documents');
  panels.documents.innerHTML='<p>Use o GED para vincular o original, anexos e aditivos a este contrato.</p>';
  if(window.__ioSession?.permissions?.includes('documents.read')){
    const list=document.createElement('ul');
    const notice=document.createElement('p');notice.setAttribute('role','status');notice.textContent='Consultando documentos…';
    panels.documents.append(list,notice,documentLink);
    api('/api/contracts/'+encodeURIComponent(contract.id)+'/documents').then(({documents})=>{
      notice.textContent=documents.length?'':'Nenhum documento vinculado.';
      for(const document of documents){
        const item=list.ownerDocument.createElement('li');
        item.textContent=document.title;
        list.append(item);
      }
    }).catch(error=>{notice.textContent=error.message;});
  }
  if(editable)mountCommercialTerms(contract,panels.finance,panels.amendments);
  else panels.finance.textContent='Condições comerciais disponíveis para os responsáveis pelo contrato.';
  showTab(contractTab);
}
function mountCommercialTerms(contract,finance,amendments) {
  const route='/api/contracts/'+encodeURIComponent(contract.id)+'/commercial-terms';
  const status=document.createElement('p');status.setAttribute('role','status');
  const versions=document.createElement('div');
  const form=document.createElement('form');
  finance.append(status,form);amendments.prepend(versions);
  form.innerHTML='<div class="form-grid"><label>Modalidade<select name="mode"><option value="fixed">Valor fechado por projeto</option><option value="installments">Parcelamento personalizado</option><option value="monthly">Mensalidade fixa</option><option value="hours">Por hora</option><option value="allocation">Por profissional</option><option value="training">Por treinamento ou turma</option><option value="delivery">Por entrega</option><option value="custom">Outra modalidade</option></select></label><label>Vigência da condição<input name="effectiveFrom" type="date" required></label><label>Justificativa<input name="reason" required minlength="3" maxlength="1000"></label></div><label>Condições de pagamento<textarea name="conditions" maxlength="4000"></textarea></label><div data-installments></div><p data-installment-total aria-live="polite"></p><div class="form-actions"><button type="button" class="secondary" data-add-installment>Adicionar parcela</button><button type="submit">Salvar condições</button></div>';
  const entries=form.querySelector('[data-installments]');
  let revision=0;
  function showTotal() {
    const total=[...entries.querySelectorAll('[name=amount]')].reduce((sum,field)=>sum+Math.round(Number(field.value)*100),0);
    form.querySelector('[data-installment-total]').textContent='Parcelas '+contractMoney.format(total/100)+' · Contrato '+contractMoney.format(contract.total_amount);
  }
  function addInstallment(item={}) {
    if(entries.children.length>=120)return;
    const row=document.createElement('div');row.className='row';
    row.innerHTML='<label>Vencimento<input type="date" name="dueDate" required></label><label>Valor (R$)<input type="number" name="amount" min="0.01" max="999999999999.99" step="0.01" required></label><button type="button" class="secondary">Remover parcela</button>';
    row.querySelector('[name=dueDate]').value=item.dueDate||'';
    row.querySelector('[name=amount]').value=item.amount??'';
    row.querySelector('button').onclick=()=>{row.remove();showTotal();};
    entries.append(row);showTotal();
  }
  form.querySelector('[data-add-installment]').onclick=()=>addInstallment();
  entries.oninput=showTotal;
  async function loadTerms(){
    const {revisions}=await api(route), current=revisions[0];
    revision=current?.revision||0;
    form.elements.effectiveFrom.value=current?.effective_from||contract.start_date;
    form.elements.mode.value=current?.mode||'fixed';
    form.elements.conditions.value=current?.conditions||'';
    form.elements.reason.value='';
    entries.replaceChildren();
    current?.installments.forEach(addInstallment);showTotal();
    form.querySelector('[type=submit]').textContent=revision?'Registrar aditivo':'Salvar condições';
    form.hidden=!['draft','active','suspended'].includes(contract.status);
    versions.innerHTML=revisions.length?'<h3>Versões das condições comerciais</h3>'+revisions.map(term=>'<details><summary>Revisão '+esc(term.revision)+' · '+esc(term.effective_from)+' · '+esc(contractMoney.format(term.agreement_total))+'</summary><p>'+esc(term.reason)+'</p><p>'+esc(term.conditions)+'</p><ul>'+term.installments.map(item=>'<li>'+esc(item.dueDate)+' · '+esc(contractMoney.format(item.amount))+'</li>').join('')+'</ul></details>').join(''):'<p>Nenhuma revisão registrada.</p>';
  }
  form.hidden=true;status.textContent='Carregando condições…';
  loadTerms().then(()=>{status.textContent='';}).catch(error=>{status.textContent=error.message;});
  form.onsubmit=window.ioForms.guarded(async event=>{
    event.preventDefault();
    const values=Object.fromEntries(new FormData(form));
    const installments=[...entries.children].map(row=>({dueDate:row.querySelector('[name=dueDate]').value,amount:row.querySelector('[name=amount]').value}));
    delete values.dueDate;delete values.amount;
    try{
      await api(route,{method:'POST',body:JSON.stringify({...values,revision,installments})});
      window.ioForms.clean(form);
      await loadTerms();
      status.textContent='Condições salvas.';
    }catch(error){status.textContent=error.message;}
  });
}
function mountBillingItem(row, route) {
  const details = document.createElement('details');
  details.innerHTML = '<summary>Condições e valores previstos</summary><p role="status"></p><ul></ul><form><label>Registro<select name="operation"><option value="terms">Condição ou aditivo</option><option value="source">Parcela ou produção elegível</option></select></label><label>Data de vigência ou vencimento<input name="date" type="date" required></label><div data-terms><label>Fim da vigência<input name="until" type="date"></label><label>Modalidade<select name="mode"><option value="fixed">Parcela fixa</option><option value="monthly">Mensalidade</option><option value="hours">Horas</option><option value="delivery">Entrega</option><option value="training">Treinamento</option><option value="allocation">Alocação</option></select></label><label>Valor unitário<input name="unitPrice" type="number" min="0" step="0.01"></label><label>Quantidade contratada<input name="quantityLimit" type="number" min="0.001" step="0.001"></label><label>Condições personalizadas<textarea name="conditions"></textarea></label></div><div data-source hidden><label>Quantidade<input name="quantity" type="number" min="0.001" step="0.001"></label><label>Referência da parcela ou evidência<input name="reference" maxlength="200"></label></div><button type="submit">Salvar registro</button></form>';
  row.after(details);
  const form = details.querySelector('form');
  const notice = details.querySelector('p');
  const brl = new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'});
  const redraw = async () => {
    const data = await api(route);
    notice.textContent = '';
    const list = details.querySelector('ul');
    list.replaceChildren();
    for (const term of data.terms) {
      const element = document.createElement('li');
      const used = data.sources.filter(source=>source.terms_id===term.id).reduce((sum,source)=>sum+Number(source.quantity),0);
      element.textContent = term.effective_from+' · '+brl.format(term.unit_price)+' por unidade · saldo '+(Number(term.quantity_limit)-used).toLocaleString('pt-BR');
      list.append(element);
    }
    for (const source of data.sources) {
      const element = document.createElement('li');
      element.textContent = source.date_due+' · '+source.source_key+' · '+(source.measured?'Medido':'Previsto');
      list.append(element);
    }
    if (!list.children.length) notice.textContent = 'Sem condições ou valores previstos.';
  };
  details.ontoggle = async () => {
    if (!details.open) return;
    try { await redraw(); } catch(cause) { notice.textContent = cause.message; }
  };
  form.elements.operation.onchange = () => {
    const terms = form.elements.operation.value === 'terms';
    form.querySelector('[data-terms]').hidden = !terms;
    form.querySelector('[data-source]').hidden = terms;
  };
  form.onsubmit = window.ioForms.guarded(async event => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    if (!data.until) delete data.until;
    try {
      await api(route,{method:'POST',body:JSON.stringify(data)});
      await redraw();
      notice.textContent = 'Registro salvo.';
    } catch(cause) { notice.textContent = cause.message; }
  });
}
function mountContractBulletin(section,base) {
  const form = document.createElement('form');
  form.innerHTML = '<h3>Boletim mensal</h3><label>Competência<input name="month" type="month" required></label><label>Ação<select name="operation"><option value="read">Consultar</option><option value="prepare">Preparar revisão</option><option value="approve">Aprovar medição</option><option value="invoice">Registrar faturamento</option><option value="receive">Registrar recebimento</option></select></label><label>Referência de faturamento ou recebimento<input name="reference" maxlength="200"></label><button type="submit">Executar</button><p role="status"></p><ul></ul>';
  section.append(form);
  form.onsubmit = window.ioForms.guarded(async event => {
    event.preventDefault();
    const { month,operation,reference } = Object.fromEntries(new FormData(form));
    const path = base+'/monthly-bulletins/'+encodeURIComponent(month+'-01');
    const notice = form.querySelector('p');
    const rows = form.querySelector('ul');
    rows.replaceChildren();
    try {
      const result = await api(path,operation==='read' ? undefined : {method:'POST',body:JSON.stringify({operation,reference})});
      const bulletin = result.bulletin;
      if (!bulletin) { notice.textContent = 'Nenhum boletim com valor elegível nesta competência.'; return; }
      const state = {review:'Em revisão',approved:'Medido e aprovado',invoiced:'Faturado',received:'Recebido'};
      const brl = new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'});
      notice.textContent = state[bulletin.state]+' · '+brl.format(bulletin.total);
      for (const line of result.lines || []) {
        const item = document.createElement('li');
        item.textContent = line.service_name+' · '+line.date_due+' · '+brl.format(line.amount);
        rows.append(item);
      }
      if (bulletin.state !== 'review') {
        const download = document.createElement('button');
        download.type = 'button';
        download.className = 'secondary';
        download.textContent = 'Baixar PDF';
        download.onclick = async () => {
          try {
            const sid = sessionStorage.getItem('integralone.tenantSession');
            const response = await fetch(path+'/pdf',{headers:sid?{'x-integral-tenant-session':sid}:{}});
            if (!response.ok) throw new Error('PDF indisponível para esta sessão.');
            const url = URL.createObjectURL(await response.blob());
            const link = document.createElement('a');
            link.href = url; link.download = 'boletim-'+month+'.pdf'; link.click();
            setTimeout(()=>URL.revokeObjectURL(url),1000);
          } catch(cause) { notice.textContent = cause.message; }
        };
        notice.append(' ',download);
      }
    } catch(cause) { notice.textContent = cause.message; }
  });
}
async function loadActivations(contract, items) {
  const detail = q('#contractDetail');
  const section = document.createElement('div');
  const heading = document.createElement('h3');
  heading.textContent = 'Execução no ambiente do cliente';
  const result = document.createElement('div');
  result.setAttribute('role', 'status');
  result.textContent = 'Consultando serviços ativados…';
  section.append(heading, result);
  detail.querySelector('[data-contract-panel=execution]').append(section);
  try {
    const base = '/api/contracts/'+encodeURIComponent(contract.id);
    const { activations, environmentStatus } = await api(base+'/activations');
    if (!section.isConnected) return;
    result.replaceChildren();
    if (activations.length || contract.status!=='draft') q('#contractEdit').hidden = true;
    if (window.__ioSession?.permissions?.includes('contracts.manage') && environmentStatus === 'linked' && ['draft','active','suspended'].includes(contract.status)) {
      const stateForm = document.createElement('form');
      stateForm.innerHTML = '<label>Novo status<select name="status"><option value="active">Ativo</option><option value="suspended">Suspenso</option><option value="cancelled">Cancelado</option><option value="completed">Concluído</option></select></label><label>Justificativa<input name="reason" minlength="3" maxlength="1000" required></label><button type="submit">Alterar status</button><p role="status"></p>';
      stateForm.elements.status.value = contract.status;
      stateForm.onsubmit = window.ioForms.guarded(async event => {
        event.preventDefault();
        try {
          await api(base+'/status',{method:'POST',body:JSON.stringify(Object.fromEntries(new FormData(stateForm)))});
          await loadContracts();
          await openContract(contract.id);
        } catch(cause) { stateForm.querySelector('p').textContent = cause.message; }
      });
      section.append(stateForm);
    }
    if (activations.length && window.__ioSession?.permissions?.includes('measurements.review')) mountContractBulletin(detail.querySelector('[data-contract-panel=finance]'),base);
    if (environmentStatus === 'invalid_cnpj' || environmentStatus === 'reconciliation_pending') {
      const warning = document.createElement('p');
      warning.textContent = environmentStatus === 'invalid_cnpj'
        ? 'CNPJ ausente ou inválido. Regularize o cadastro antes de ativar novos serviços.'
        : 'Vínculo com o ambiente dedicado aguarda reconciliação.';
      result.append(warning);
    }
    if (!items.length && !result.children.length) result.textContent = 'Nenhum serviço neste contrato.';
    for (const item of items) {
      const row = document.createElement('p');
      const linked = activations.find(entry => entry.itemId === item.id);
      const label = services.find(service => service.id === item.service_id)?.name || 'Serviço contratado';
      row.textContent = linked ? label+' · '+linked.environmentName+' · '+linked.progress+'%' : label+' · Sem execução dedicada';
      if (!linked && window.__ioSession?.permissions?.includes('contracts.manage') && contract.status === 'active' && environmentStatus === 'linked') {
        const activate = document.createElement('button');
        activate.type = 'button';
        activate.className = 'secondary';
        activate.textContent = 'Ativar '+label;
        activate.onclick = async () => {
          activate.disabled = true;
          try {
            await api(base+'/items/'+encodeURIComponent(item.id)+'/activate',{method:'POST'});
            if (section.isConnected) await openContract(contract.id);
          } catch (cause) {
            row.textContent = cause.message;
            row.append(activate);
            activate.disabled = false;
          }
        };
        row.append(' ',activate);
      }
      result.append(row);
      if (linked && window.__ioSession?.permissions?.includes('contracts.manage')) { const finance=detail.querySelector('[data-contract-panel=amendments]'); const labelRow=document.createElement('p'); labelRow.textContent=label; finance.append(labelRow); mountBillingItem(labelRow,base+'/items/'+encodeURIComponent(item.id)+'/billing'); }
    }
  } catch (cause) {
    result.textContent = cause.message || 'Não foi possível consultar as ativações.';
  }
}
window.addEventListener('integralone:section-open',event=>{
  if(event.detail!=='contracts')return;
  if(q('#contractCreate').dataset.ioDirty==='true'){loadContracts();return}
  q('#contractList').innerHTML='<p class="loading">Carregando contratos…</p>';
  loadOptions().then(()=>{if(!q('.contract-item'))addItem()}).finally(loadContracts)
    .catch(()=>show(q('#contractMessage'),'Não foi possível carregar clientes e serviços da LPU.','notice error'));
});
q('#addContractItem').onclick=()=>addItem();q('#cancelContract').onclick=()=>{q('#contractCreate').reset();q('#contractItems').innerHTML='';addItem()};q('#contractCreate').onsubmit=window.ioForms.guarded(async e=>{e.preventDefault();if(!collectItems().length)return show(q('#contractMessage'),'Adicione ao menos um serviço da LPU.','notice error');const button=e.target.querySelector('button[type="submit"]');button.disabled=true;try{const form=Object.fromEntries(new FormData(e.target));form.items=collectItems();await api('/api/contracts',{method:'POST',body:JSON.stringify(form)});window.ioForms.clean(e.target);show(q('#contractMessage'),'Contrato salvo no Supabase.','notice success');e.target.reset();q('#contractItems').innerHTML='';addItem();await loadContracts()}catch(err){show(q('#contractMessage'),err.message||'Não foi possível salvar o contrato.','notice error')}finally{button.disabled=false}});q('#contractSearch').oninput=loadContracts;q('#contractStatus').onchange=loadContracts;q('#contractRefresh').onclick=loadContracts;
})();
</script>
`;
