export const customerActionsUiScript = String.raw`<script id="integral-customer-actions-ui">
(()=>{
  const q=s=>document.querySelector(s), esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const api=async(url,options={})=>{const r=await fetch(url,{credentials:'same-origin',...options,headers:{'content-type':'application/json',...(options.headers||{})}});const b=await r.json().catch(()=>({}));if(!r.ok)throw new Error(window.ioForms.http(r.status,b));return b};
  let permissions=new Set();
  const toast=(text,kind='success')=>{const node=q('#customerMessage');if(node){node.textContent=text;node.className='notice '+kind;}};
  const menu=(id)=>{const can=(permission)=>permissions.has(permission);return '<details class="customer-actions-menu" data-customer-menu><summary>Ações</summary><div class="customer-actions-list"><button type="button" data-customer-action="view" data-customer-id="'+esc(id)+'">Visualizar</button>'+(can('crm.customers.update')?'<button type="button" data-customer-action="edit" data-customer-id="'+esc(id)+'">Editar dados</button>':'')+(can('contracts.manage')?'<button type="button" data-customer-action="contract" data-customer-id="'+esc(id)+'">Cadastrar contrato</button>':'')+(can('contracts.read')?'<button type="button" data-customer-action="contracts" data-customer-id="'+esc(id)+'">Ver contratos</button>':'')+(can('contracts.read')?'<button type="button" data-customer-action="services" data-customer-id="'+esc(id)+'">Ver serviços</button>':'')+(can('crm.customers.archive')?'<button type="button" data-customer-action="archive" data-customer-id="'+esc(id)+'">Arquivar</button>':'')+(can('crm.customers.delete')?'<button type="button" class="danger" data-customer-action="delete" data-customer-id="'+esc(id)+'">Excluir</button>':'')+'</div></details>';};
  const normalize=()=>{const list=q('#customerList');if(!list)return;list.querySelectorAll('[data-customer-open]').forEach(button=>{const cell=button.closest('td');if(!cell||cell.querySelector('[data-customer-menu]'))return;cell.innerHTML=menu(button.dataset.customerOpen)});};
  const renderDetail=async(id,focusMode='view')=>{const detail=q('#customerDetail');if(!detail)return;detail.dataset.centralRecord=id;detail.hidden=false;detail.innerHTML='<p class="loading">Carregando cliente…</p>';try{const b=await api('/api/crm/customers/'+encodeURIComponent(id));const c=b.customer||{}, address=c.address||{}, contracts=b.contracts||[], items=b.items||[], projects=b.projects||[];const serviceNames=await Promise.all([...new Set(items.map(item=>item.service_id))].map(async serviceId=>{try{return [serviceId,(await api('/api/catalog/services/'+encodeURIComponent(serviceId))).service?.name||serviceId]}catch{return [serviceId,serviceId]}}));if(detail.dataset.centralRecord!==id)return;const names=Object.fromEntries(serviceNames);void showCustomerExecution(id,detail);detail.innerHTML='<div class="customer-detail-header"><div><h2>'+esc(c.legal_name||c.trade_name||'Cliente')+'</h2><p class="muted">'+esc(c.tax_id||'Documento não informado')+' · '+esc(c.status||'Ativo')+'</p></div><button type="button" class="secondary" data-customer-detail-close>Fechar</button></div><p>'+esc(c.email||'Sem e-mail')+' · '+esc(c.phone||'Sem telefone')+'</p><p>'+esc([address.line,address.city,address.state,address.postalCode].filter(Boolean).join(', ')||'Endereço não informado')+'</p>'+(focusMode!=='view'?'<h3>Editar dados cadastrais</h3><form id="customerActionEdit" class="form-grid"><label>Razão social/nome *<input name="legalName" required value="'+esc(c.legal_name||'')+'"></label><label>Nome fantasia<input name="tradeName" value="'+esc(c.trade_name||'')+'"></label><label>CNPJ ou documento<input name="taxId" value="'+esc(c.tax_id||'')+'"></label><label>Contato<input name="contactName" value="'+esc(c.contact_name||'')+'"></label><label>Telefone<input name="phone" value="'+esc(c.phone||'')+'"></label><label>E-mail<input name="email" type="email" value="'+esc(c.email||'')+'"></label><label>Endereço<input name="addressLine" value="'+esc(address.line||'')+'"></label><label>Cidade<input name="addressCity" value="'+esc(address.city||'')+'"></label><label>UF<input name="addressState" maxlength="2" value="'+esc(address.state||'')+'"></label><label>CEP<input name="addressPostalCode" value="'+esc(address.postalCode||'')+'"></label><label>Status<select name="status"><option value="active" '+(c.status==='active'?'selected':'')+'>Ativo</option><option value="inactive" '+(c.status==='inactive'?'selected':'')+'>Inativo</option></select></label><label class="wide">Observações<textarea name="notes">'+esc(c.notes||'')+'</textarea></label><div class="dialog-actions"><button type="submit">Salvar dados</button></div></form><p id="customerActionEditMessage" class="notice"></p>':'')+'<h3>Contratos ('+contracts.length+')</h3>'+(contracts.length?'<div class="table-wrap"><table><thead><tr><th>Contrato</th><th>Status</th><th>Valor</th></tr></thead><tbody>'+contracts.map(x=>'<tr><td>'+esc(x.contract_number)+'</td><td>'+esc(x.status)+'</td><td>R$ '+esc(Number(x.total_amount||0).toLocaleString('pt-BR',{minimumFractionDigits:2}))+'</td></tr>').join('')+'</tbody></table></div>':'<p class="muted">Nenhum contrato ativo.</p>')+'<h3>Serviços contratados ('+items.length+')</h3>'+(items.length?'<ul>'+items.map(x=>'<li>'+esc(names[x.service_id]||x.service_id)+' · quantidade '+esc(x.quantity)+'</li>').join('')+'</ul>':'<p class="muted">Nenhum serviço contratado.</p>')+'<h3>Projetos ('+projects.length+')</h3>'+(projects.length?'<ul>'+projects.map(x=>'<li>'+esc(x.name)+' · '+esc(x.status)+'</li>').join('')+'</ul>':'<p class="muted">Nenhum projeto vinculado.</p>');q('[data-customer-detail-close]')?.addEventListener('click',()=>{detail.hidden=true});q('#customerActionEdit')?.addEventListener('submit',window.ioForms.guarded(async event=>{event.preventDefault();const button=event.currentTarget.querySelector('button[type=submit]');button.disabled=true;try{const values=Object.fromEntries(new FormData(event.currentTarget));await api('/api/crm/customers/'+encodeURIComponent(id),{method:'PATCH',body:JSON.stringify({...values,address:{line:values.addressLine,city:values.addressCity,state:values.addressState,postalCode:values.addressPostalCode}})});window.ioForms.clean(event.target);toast('Dados do cliente atualizados.');await renderDetail(id,'edit');normalize()}catch(error){q('#customerActionEditMessage').textContent=error.message;q('#customerActionEditMessage').className='notice error'}finally{button.disabled=false}}));if(focusMode==='edit')q('#customerActionEdit')?.querySelector('[name="legalName"]')?.focus()}catch(error){detail.innerHTML='<p class="notice error">'+esc(error.message)+'</p>'}};
  let portfolioRevision=0;
  const centralPortfolio=async section=>{
    if(!['account','customers'].includes(section))return;
    const root=document.getElementById(section);
    if(!root)return;
    const revision=++portfolioRevision;
    root.querySelector('[data-central-portfolio]')?.remove();
    if(!window.__ioSession?.permissions?.includes('crm.customers.read'))return;
    const box=document.createElement('div');
    box.dataset.centralPortfolio='';
    box.className='card';
    try{
      const data=await api('/api/crm/central-portfolio');
      if(revision!==portfolioRevision||!data.central)return;
      const p=data.portfolio;
      box.innerHTML='<h2>Operação central da GIntegral</h2><p>'+
        esc(p.customers)+' clientes · '+esc(p.contracts)+' contratos · '+esc(p.environments)+' ambientes dedicados · '+esc(p.active_services)+' serviços ativos</p>'+
        (p.legacy.length?'<details><summary>Ambientes legados para conferência</summary><p>Os números abaixo apresentam a origem dos registros. A classificação da carteira depende da conferência de CNPJ e titularidade.</p><ul>'+
          p.legacy.map(o=>'<li><strong>'+esc(o.name)+'</strong> · '+esc(o.customers)+' clientes · '+esc(o.contracts)+' contratos · '+esc(o.implementations)+' implantações</li>').join('')+'</ul></details>':'');
      (root.querySelector(':scope > .io-heading-row,:scope > h1')||root.firstElementChild)?.after(box);
    }catch(error){
      if(revision!==portfolioRevision)return;
      box.textContent='Indicadores centrais indisponíveis. '+error.message;
      (root.querySelector(':scope > .io-heading-row,:scope > h1')||root.firstElementChild)?.after(box);
    }
  };
  const showCustomerExecution=async(id,detail)=>{
    if(!window.__ioSession?.permissions?.includes('crm.customers.read'))return;
    const box=document.createElement('section');
    try{
      const result=await api('/api/crm/customers/'+encodeURIComponent(id)+'/central-execution');
      if(!result.central||detail.dataset.centralRecord!==id)return;
      const data=result.execution,env=data.environment;
      box.innerHTML='<h3>Execução no cliente</h3>'+
        (env?'<p>'+esc(env.name)+'</p>':'<p>Ambiente dedicado ainda não vinculado.</p>')+
        (data.services.length?'<ul>'+data.services.map(item=>'<li>'+esc(item.service)+' · '+esc(item.contract)+' · '+esc(item.executionStatus)+
          (item.implementation?' · '+esc(item.implementation)+' ('+esc(item.progress??0)+'%)':'')+'</li>').join('')+'</ul>':'<p>Nenhum serviço ativado.</p>');
      if(env?.can_open){
        const open=document.createElement('button');
        open.type='button';open.textContent='Abrir ambiente do cliente';
        open.onclick=async()=>{
          open.disabled=true;
          try{
            const session=sessionStorage.getItem('integralone.tenantSession');
            await api('/api/organizations/active',{method:'POST',headers:session?{'x-integral-tenant-session':session}:{},body:JSON.stringify({organizationId:env.id})});
            window.location.assign('/dashboard');
          }catch(error){toast(error.message,'error');open.disabled=false;}
        };
        box.append(open);
      }
      detail.querySelector('.customer-detail-header')?.after(box);
    }catch(error){if(detail.dataset.centralRecord===id)toast(error.message,'error');}
  };
  window.addEventListener('integralone:section-open',event=>{void centralPortfolio(event.detail)});
  for(const name of ['integralone:logout-start','integralone:bootstrap-start']){
    window.addEventListener(name,()=>{portfolioRevision++;document.querySelectorAll('[data-central-portfolio]').forEach(el=>el.remove())});
  }  const deleteDialog=()=>{let d=q('#customer-delete-dialog');if(d)return d;d=document.createElement('dialog');d.id='customer-delete-dialog';d.className='io-dialog';d.innerHTML='<h2>Excluir cliente</h2><p>A exclusão física só ocorrerá quando não houver contratos, serviços, projetos, documentos ou histórico. Caso contrário, o cliente será arquivado.</p><form><label>Nome exato<input name="confirmName" required></label><label>Documento <span class="muted">se cadastrado</span><input name="confirmDocument"></label><p class="io-field-error" data-delete-error></p><div class="io-dialog-actions"><button type="button" class="secondary" data-delete-cancel>Cancelar</button><button type="submit" class="danger">Confirmar exclusão</button></div></form>';document.body.append(d);d.querySelector('[data-delete-cancel]').onclick=()=>d.close();return d};
  const handle=async(action,id)=>{if(action==='view'){return renderDetail(id)}if(action==='edit'){return renderDetail(id,'edit')}if(action==='contract'){sessionStorage.setItem('integralone.contract.customerId',id);window.activeSection?.('contracts');toast('Abra o formulário de contrato para continuar com este cliente.');return}if(action==='contracts'||action==='services'){return renderDetail(id,action)}if(action==='archive'){if(!window.confirm('Arquivar este cliente? O histórico será preservado.'))return;try{await api('/api/crm/customers/'+encodeURIComponent(id)+'/archive',{method:'POST'});toast('Cliente arquivado.');q('#customerRefresh')?.click()}catch(error){toast(error.message,'error')}return}if(action==='delete'){const customer=(await api('/api/crm/customers/'+encodeURIComponent(id))).customer;const d=deleteDialog(),form=d.querySelector('form');form.reset();form.dataset.customerId=id;form.querySelector('[name="confirmName"]').placeholder=customer.legal_name||'';form.querySelector('[name="confirmDocument"]').placeholder=customer.tax_id||'Não informado';form.onsubmit=window.ioForms.guarded(async event=>{event.preventDefault();const button=form.querySelector('button[type=submit]');button.disabled=true;try{const values=Object.fromEntries(new FormData(form));const result=await api('/api/crm/customers/'+encodeURIComponent(id)+'/delete',{method:'POST',body:JSON.stringify({confirm:true,...values})});window.ioForms.clean(event.target);d.close();toast(result.message||'Operação concluída.');q('#customerRefresh')?.click()}catch(error){form.querySelector('[data-delete-error]').textContent=error.message}finally{button.disabled=false}});d.showModal()}};
  const boot=()=>{if(!window.__ioBootstrapReady||!window.__ioSession||boot.bound)return;boot.bound=true;permissions=new Set(window.__ioSession.permissions||[]);normalize();const observer=new MutationObserver(normalize);observer.observe(q('#customerList')||document.body,{childList:true,subtree:true});document.addEventListener('click',event=>{const action=event.target.closest?.('[data-customer-action]');if(!action)return;event.preventDefault();action.closest('details')?.removeAttribute('open');handle(action.dataset.customerAction,action.dataset.customerId).catch(error=>toast(error.message,'error'))})};window.addEventListener('integralone:authenticated',()=>setTimeout(boot,250),{once:true});if(q('#auth')?.style.display==='none')setTimeout(boot,250);
})();</script>`;
