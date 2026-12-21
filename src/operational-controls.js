// Shared browser controls. All mutations still belong to the module handlers.
export const operationalControls = String.raw`<style>
body #app [data-lead-drawer][aria-hidden=true]{display:none!important}
body #app #io-lead-form{display:flex;flex-direction:column;min-height:0;flex:1}
body #app #io-lead-form .io-drawer-body{overflow-y:auto;min-height:0;flex:1}
body #app #io-lead-form :is(.io-save-error,.io-edit-note):not(:empty){margin:4px 16px 8px}
.io-field-feedback,.io-save-error{display:block;color:#96271b;font-size:14px;line-height:1.5;overflow-wrap:anywhere}
.io-field-feedback:empty,.io-save-error:empty{display:none}
body #app form[data-io-dirty=true]::before{content:none}
.io-edit-note{grid-column:1/-1;font-size:14px;color:#754300}
form:not([data-io-dirty=true])>.io-edit-note{display:none}
body #app .io-list-tools{display:flex;align-items:end;flex-wrap:wrap;gap:8px 12px;padding:12px 0}
body #app .io-list-tools label{display:grid;gap:4px;flex:1 1 160px;min-width:0}
body #app .io-list-tools :is(input,select){min-width:0;width:100%}
body #app .io-records :is(td,th){white-space:normal;overflow-wrap:anywhere;max-width:none;text-overflow:clip}
body #app .io-records .io-number{text-align:right;font-variant-numeric:tabular-nums}
body #app .io-records .io-sort{padding:4px 0;min-height:36px;background:none;color:#164654;border:none;box-shadow:none;text-align:inherit;font-size:inherit}
body #app .io-records tr[hidden]{display:none!important}
body #app .io-records td::before{content:none}
@media(max-width:640px){
 body #app table.io-records{display:block;width:100%!important;min-width:0!important;table-layout:auto}
 body #app .io-records :is(thead,tbody){display:block}
 body #app .io-records tr:not([hidden]){display:grid;grid-template-columns:minmax(0,1fr);padding:8px;border-bottom:1px solid #bccbd0}
 body #app .io-records tr:has(>th){display:flex;flex-wrap:wrap;gap:8px}
 body #app .io-records th{padding:0!important;background:none}
 body #app .io-records td{display:grid;grid-template-columns:minmax(88px,32%) minmax(0,1fr);gap:4px;min-width:0;width:auto!important;text-align:left!important;padding:8px 0!important;border:0}
 body #app .io-records td::before{content:attr(data-caption);font-weight:600;color:#405c68}
 body #app .io-records td>*{grid-column:2;min-width:0;max-width:100%}
 body #app :is(.io-records,.io-list-tools) button{min-height:44px!important}
}

body #app :is(#standards,#documents,#implementations) [hidden]{display:none!important}
body #app :is(#standards,#documents,#implementations) .iso-actions{display:flex;justify-content:flex-end;margin:0 0 12px}
body #app :is(#standards,#documents,#implementations) .iso-actions:has(button[hidden]){display:none}
body #app #standards .standard-create-grid label.io-field{display:block}
body #app #standards .standard-create-grid label.io-field :is(input,textarea,select){display:block;margin-top:4px;width:100%}
body #app #implementationDetail .kit-summary{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(160px,100%),1fr));gap:12px;padding:12px 0;border-block:1px solid #cedce0}
body #app #implementationDetail .kit-summary .card{padding:0;background:none;border:none;box-shadow:none;margin:0}
body #app #implementationDetail .kit-tabs{display:flex;flex-wrap:wrap;gap:4px;margin-block:16px}
body #app #implementationDetail .kit-tabs button{background:transparent;color:#164654;border:1px solid transparent;min-height:40px;padding:8px 12px}
body #app #implementationDetail .kit-tabs button[aria-selected=true]{background:#e2eff0;border-color:#89b5bb;font-weight:600}
body #app .iso-history{list-style:none;padding:0}
body #app .iso-history li{display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px 16px;border-bottom:1px solid #dbe5ea;padding-block:12px}
body #app .iso-history time{color:#405c68;font-variant-numeric:tabular-nums}
@media(max-width:640px){body #app .iso-actions button{width:100%;min-height:44px}}
</style><script>(()=>{
 const busy=new WeakSet();
 const dirty='form[data-io-dirty=true]';
 const draft=form=>{
   if(!form || form.matches('#login,#register,#passwordChange,[role=search]') || !form.querySelector('button[type=submit],button:not([type]),[data-guided-next]'))return;
   form.dataset.ioDirty=form.dataset.tenantDirty='true';
   if(!form.querySelector('.io-edit-note')){
     const note=document.createElement('small');
     note.className='io-edit-note';note.textContent='Alterações não salvas';form.append(note);
   }
 };
 function clean(form){
   if(!form)return;
   delete form.dataset.ioDirty;delete form.dataset.tenantDirty;
   form.querySelectorAll('.io-field-feedback,.io-save-error,[data-error-for]').forEach(el=>{if(el.textContent)el.textContent=''});
   form.querySelectorAll('[aria-invalid=true]').forEach(el=>el.removeAttribute('aria-invalid'));
 }
 function discard(form){
   if(!form)return true;
   if(busy.has(form)||form.getAttribute('aria-busy')==='true')return false;
   if(form.matches(dirty)&&!confirm('Descartar as alterações não salvas?'))return false;
   clean(form);return true;
 }
 let seq=0;
 function invalid(field,text){
   const parent=field.closest('.io-field')||field.parentElement;
   let msg=parent.querySelector('[data-error-for="'+CSS.escape(field.name)+'"]')||document.getElementById(field.dataset.feedbackId);
   if(!msg){msg=document.createElement('span');msg.className='io-field-feedback';field.after(msg)}
   msg.id||='io-error-'+(++seq);
   field.dataset.feedbackId=msg.id;
   const ids=new Set((field.getAttribute('aria-describedby')||'').split(' ').filter(Boolean));
   ids.add(msg.id);field.setAttribute('aria-describedby',[...ids].join(' '));
   field.setAttribute('aria-invalid','true');msg.setAttribute('role','alert');msg.textContent=text;
 }
 function fail(form,message){
   let node=form.querySelector('.io-save-error');
   if(!node){node=document.createElement('p');node.className='io-save-error';node.setAttribute('role','alert');form.append(node)}
   node.textContent=message;
 }
 function http(status,body){
   const messages={400:'Revise os campos e tente novamente.',401:'Sua sessão expirou. Entre novamente.',403:'Seu perfil não permite esta ação neste ambiente.',404:'Registro indisponível. Atualize a lista antes de tentar novamente.',409:'Os dados já existem ou foram alterados. Confira o registro antes de reenviar.',422:'Confira os campos obrigatórios e os valores informados.'};
   const detail=body?.error?.message||body?.message;
   const useful=[400,409,422].includes(status)&&typeof detail==='string'&&detail.length<250&&!/supabase|postgres|sqlstate|constraint|requestId/i.test(detail);
   return useful?detail:messages[status]||'Não foi possível confirmar a operação. Verifique os dados antes de tentar novamente.';
 }
 function guarded(handler){
   return async function(event){
     const form=event.target;
     event.preventDefault();
     if(busy.has(form)||event.submitter?.disabled)return;
     const buttons=[...form.querySelectorAll('button')].filter(b=>b.type==='submit'&&!b.disabled);
     const button=event.submitter||buttons[0];
     const label=button?.textContent;
     const message=form.querySelector('.io-save-error');if(message)message.textContent='';
     busy.add(form);form.setAttribute('aria-busy','true');
     try{
       const result=handler.call(this,event);
       buttons.forEach(b=>b.disabled=true);
       if(button&&!button.children.length)button.textContent='Salvando...';
       await result;
     }catch(error){
       fail(form,error instanceof TypeError?'Não foi possível confirmar o salvamento. Verifique a conexão.':http(error?.status));console.error('Falha no envio do formulário',error?.name);
     }finally{
       buttons.forEach(b=>b.disabled=false);
       if(button?.textContent==='Salvando...')button.textContent=label;
       form.setAttribute('aria-busy','false');busy.delete(form);
     }
   };
 }
 window.ioForms={clean,discard,invalid,fail,http,guarded};
 document.addEventListener('invalid',e=>{
   const f=e.target;
   if(!f.form||!f.willValidate)return;
   invalid(f,f.validity.valueMissing?'Preencha este campo.':f.type==='email'?'Informe um e-mail válido.':f.validationMessage);
 },true);
 for(const type of ['input','change'])document.addEventListener(type,e=>{
   const f=e.target;if(!f.form)return;
   if(f.dataset.feedbackId){
     const msg=document.getElementById(f.dataset.feedbackId);if(msg)msg.textContent='';
     f.removeAttribute('aria-invalid');f.closest('.io-field')?.classList.remove('has-error');
   }
   draft(f.form);
 });
 document.addEventListener('reset',e=>clean(e.target));
 window.addEventListener('integralone:logout-start',()=>document.querySelectorAll(dirty).forEach(clean));
 window.addEventListener('beforeunload',e=>{
   if([...document.querySelectorAll(dirty)].some(f=>f.getClientRects().length&&!f.closest('[inert],[aria-hidden=true]'))){e.preventDefault();e.returnValue=''}
 });
 window.addEventListener('click',e=>{
   if(!e.target.closest('nav [data-section], [data-account-section]'))return;
   const forms=[...document.querySelectorAll(dirty)].filter(f=>f.getClientRects().length&&!f.closest('[inert],[aria-hidden=true]'));
   if(forms.length&&(forms.some(f=>busy.has(f))||!confirm('Sair desta tela e descartar alterações não salvas?'))){
     e.preventDefault();e.stopImmediatePropagation();return;
   }
   for(const form of forms){form.reset();clean(form)}
 },true);
// Keep the existing forms and their submit handlers in the same section.
 const journey={
   standards:['standardCreate','Novo modelo','standards.manage'],
   implementations:['implementationCreate','Nova implantação','implementations.manage'],
   documents:['documentCreate','Enviar documento','documents.manage']
 };
 function prepare(id){
   const config=journey[id];
   if(!config)return;
   const [formId,title,permission]=config;
   const form=document.getElementById(formId),card=form?.closest('.card');
   if(!card)return;
   const allowed=window.__ioSession?.permissions?.includes(permission);
   if(card.dataset.isoPanel){
      document.querySelector('#'+id+' [data-iso-create]')?.toggleAttribute('hidden',!allowed);
      if(!allowed)card.hidden=true;
      return;
   }
   card.dataset.isoPanel='true';card.id||=formId+'Panel';card.hidden=true;
   const bar=document.createElement('div');bar.className='iso-actions';
   const start=document.createElement('button');start.type='button';start.textContent=title;
   start.dataset.isoCreate='true';start.hidden=!allowed;start.setAttribute('aria-controls',card.id);
   start.setAttribute('aria-expanded','false');bar.append(start);card.before(bar);
   const cancel=document.createElement('button');cancel.type='button';cancel.className='secondary';cancel.textContent='Cancelar';
   const submit=form.querySelector('button[type=submit],button:not([type])');
   submit?.after(cancel);
   function close(){
     if(!window.ioForms.discard(form))return;
     form.reset();card.hidden=true;start.setAttribute('aria-expanded','false');start.focus();
   }
   cancel.onclick=close;
   start.onclick=()=>{
     if(!card.hidden)return close();
     card.hidden=false;start.setAttribute('aria-expanded','true');
     form.querySelector('input:not([type=hidden]),select,textarea')?.focus();
   };
   card.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();close()}});
 }
 window.addEventListener('integralone:section-open',e=>prepare(e.detail));
 window.addEventListener('integralone:authenticated',()=>Object.keys(journey).forEach(prepare));
 // Preserve module handlers, values and permission-controlled visibility.
 const creation = {
   projectCreate:'Novo projeto',trainingCreate:'Novo treinamento',measurementCreate:'Nova medição',
   serviceOperationCreate:'Nova execução',catalogCategoryCreate:'Nova categoria',
   catalogServiceCreate:'Novo serviço',catalogModelCreate:'Novo modelo de execução',
   allocationManagementForm:'Nova alocação',memberAdd:'Associar usuário'
 };
 const entryPermission={
   projectCreate:'projects.manage',trainingCreate:'training.manage',measurementCreate:'measurements.manage',
   serviceOperationCreate:'service_operations.manage',catalogCategoryCreate:'catalog.services.create',
   catalogServiceCreate:'catalog.services.create',catalogModelCreate:'catalog.execution_models.manage',
   allocationManagementForm:'allocation.manage',memberAdd:'members.manage'
 };
 const filters={
   customerSearch:'Cliente',contractSearch:'Número do contrato',contractStatus:'Status',
   projectSearch:'Projeto',projectStatus:'Status',serviceOperationModel:'Modelo de execução',
   serviceOperationSearch:'Execução',documentSearch:'Documento',documentStatus:'Status',
   trainingSearch:'Treinamento',implementationSearch:'Implantação',implementationStatus:'Status',
   measurementStatus:'Status',memberSearch:'Nome ou e-mail',memberStatusFilter:'Status'
 };
 function filterLabel(field){
   if(field.labels?.length || field.closest('form'))return;
   const label=document.createElement('label');
   label.className='io-filter-field';
   label.htmlFor=field.id;
   label.textContent=filters[field.id];
   field.parentElement.classList.add('io-filter-line');
   field.before(label);
   label.append(field);
 }
 function creationPanel(form){
   if(form.dataset.ioEntry)return;
   const panel=form.closest('.card,.workspace-card');
   if(!panel)return;
   form.dataset.ioEntry='true';
   const allocation=form.id==='allocationManagementForm';
   const heading=panel.querySelector(':scope > h2,:scope > h3');
   const trigger=document.createElement('button');
   trigger.type='button';trigger.className='io-create-toggle';
   trigger.textContent=creation[form.id];
   const area=document.createElement('div');
   area.className='io-entry-body';area.id=form.id+'Body';
   trigger.setAttribute('aria-controls',area.id);
   const slot=document.createElement('div');
   slot.className='io-entry-bar';
   slot.append(trigger);
   if(allocation){
     const intro=panel.querySelector(':scope > div:first-child');
     if(intro)area.append(intro);
     form.before(slot);
   }else{
     panel.classList.add('io-entry-panel');
     panel.prepend(slot);
   }
   form.before(area);
   if(heading&&!allocation)area.append(heading);
   if(form.id==='memberAdd'){const note=panel.querySelector(':scope > p.muted');if(note)area.append(note)}
   const help=panel.querySelector(':scope > .workspace-help');
   if(help)area.append(help);
   area.append(form);
   const cancel=document.createElement('button');
   cancel.type='button';cancel.className='secondary io-entry-cancel';cancel.textContent='Cancelar';
   const submit=form.querySelector('button[type=submit],button:not([type])');
   if(submit){
     const footer=document.createElement('div');footer.className='io-entry-actions';
     submit.before(footer);footer.append(submit,cancel);
   }else area.append(cancel);
   function setOpen(open){
     area.hidden=!open;
     trigger.setAttribute('aria-expanded',String(open));
     trigger.hidden=open;
     if(open)form.querySelector('input:not([type=hidden]):not(:disabled),select:not(:disabled),textarea:not(:disabled)')?.focus();
   }
   function close(){
     if(!discard(form))return;
     form.reset();
     if(allocation)form.querySelector('#allocationManagementCustomer')?.dispatchEvent(new Event('change'));
     setOpen(false);trigger.focus();
   }
   const syncPermission=()=>{
     const allowed=window.__ioSession?.permissions?.includes(entryPermission[form.id]);
     trigger.disabled=!allowed;
     if(!allowed)setOpen(false);
     slot.hidden=!allowed;
   };
   setOpen(false);
   syncPermission();
   window.addEventListener('integralone:authenticated',syncPermission);
   trigger.onclick=()=>setOpen(true);
   cancel.onclick=close;
   area.addEventListener('keydown',event=>{
     if(event.key==='Escape'&&!event.defaultPrevented&&!event.target.matches('select')){
       event.preventDefault();close();
     }
   });
 }
 // Keep the original buttons and their permission checks when aligning page actions.
 function alignActions(section){
   if(!section||section.id==='catalogWorkspace')return;
   const row=section.querySelector(':scope > .io-heading-row');
   if(!row)return;
   const bar=section.querySelector('.iso-actions,.io-entry-bar');
   if(!bar||bar.parentNode===row)return;
   row.append(bar);
   const shortcut=section.querySelector('[data-model-shortcut]');
   if(shortcut)bar.before(shortcut);
 }
 window.addEventListener('integralone:section-open',event=>{
   requestAnimationFrame(()=>alignActions(document.getElementById(event.detail)));
 });
 const targets=Object.keys({...filters,...creation}).map(id=>'#'+id).join(',');
 function prepareFields(root){
   const apply=el=>creation[el.id]?creationPanel(el):filterLabel(el);
   if(root.matches(targets))apply(root);
   root.querySelectorAll(targets).forEach(apply);
 }
 const hosts='#auditAdminList,#serviceExecutionList,#customerList,#contactList,#projectList,#contractList,#trainingList,#serviceOperationList,#measurementList,#catalogServiceList,#catalogPriceList,#catalogCategoryList,#catalogContractedList,#standardList,#allocationList,#membersList,#implementationList,#documentsList';
 const collator=new Intl.Collator('pt-BR',{numeric:true,sensitivity:'base'});
 const fold=text=>text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
 function enhance(table){
   const host=table.closest(hosts);
   if(host?.id==='membersList' && !table.matches('.io-records')){
     const [head,...members]=table.rows;if(!head)return;
     table.classList.add('io-records','io-editable');
     for(const row of members)for(const cell of row.cells){
       const label=head.cells[cell.cellIndex]?.textContent||'';cell.dataset.caption=label;
       const control=cell.querySelector('select,button');if(control)control.setAttribute('aria-label',(control.tagName==='SELECT'?label:control.textContent)+' de '+row.cells[0].textContent);
     }
     return;
   }
   if(!host||table.matches('.io-records')||table.closest('form')||table.querySelector('input,select,textarea,[colspan],th button'))return;
   const [head,...rows]=table.rows;
   if(!head?.querySelector('th')||(!rows.length&&!table.dataset.emptyMessage)||rows.some(r=>r.cells.length!==head.cells.length))return;
   table.classList.add('io-records');
   const labels=[...head.cells].map(c=>c.textContent.trim());
   const status=labels.findIndex(t=>/^(status|situação|estado)$/i.test(t));
   const tools=document.createElement('div');
   tools.className='io-list-tools';
   tools.innerHTML='<label>Buscar na lista<input type="search"></label><label>Status<select><option value="">Todos</option></select></label><button type="button" class="secondary">Anterior</button><span role="status"></span><button type="button" class="secondary">Próxima</button>';
   const search=tools.querySelector('input'),filter=tools.querySelector('select'),count=tools.querySelector('span');
   const [prev,next]=tools.querySelectorAll('button');
   table.parentNode.insertBefore(tools,table);
   const container=host.closest('.card,.workspace-card')||host.parentElement;
   const existingSearch=container.querySelector('input[id$=Search],input[type=search]:not(.io-list-tools input),#standard-search,#implementationSearch,#documentSearch');
   if(existingSearch&&container.querySelectorAll('table').length===1)search.parentNode.remove();
   const value=(row,i)=>row.cells[i].textContent.trim();
   if(!rows.length||status<0||container.querySelector('select[id$=Status],#memberStatusFilter'))filter.parentNode.remove();
   else for(const label of new Set(rows.map(row=>value(row,status)).filter(Boolean)))filter.add(new Option(label,label));
   const line=container.querySelector('.io-filter-line');
   if(line&&existingSearch&&filter.parentNode&&container.querySelectorAll('table').length===1){
     line.querySelector('[data-list-filter]')?.remove();
     const field=filter.parentNode;
     field.dataset.listFilter='';
     line.insertBefore(field,line.querySelector(':scope>button'));
     field.dataset.owner=host.id;
   }
   const order=document.createElement('select');
   const sortLabel=document.createElement('label');
   sortLabel.className='io-mobile-order';sortLabel.textContent='Ordenar por';
   order.add(new Option('Selecione uma coluna',''));
   sortLabel.append(order);
   order.options[0].disabled=true;
   order.onchange=()=>{
     if(!order.value)return;
     const [col,dir]=order.value.split(':');
     sortBy(Number(col),dir==='ascending');
   };
   let page=0,sort=-1,ascending=true;
   const size=15;
   const numeric=labels.map(t=>/valor|preço|total|quantidade|saldo|parcela|custo/i.test(t));
   function update(){
     const query=fold(search.value);
     const matches=rows.filter(r=>(!filter.value||value(r,status)===filter.value)&&(!query||fold(r.textContent).includes(query)));
     const pages=Math.ceil(matches.length/size);
     const shown=new Set(matches.slice(page*size,page*size+size));
     for(const r of rows)r.hidden=!shown.has(r);
     count.textContent=!rows.length&&!query?table.dataset.emptyMessage:pages?matches.length+(matches.length===1?' registro':' registros')+(pages>1?' · Página '+(page+1)+' de '+pages:''):'Nenhum resultado. Revise a busca ou o filtro.';
     prev.disabled=!page;next.disabled=page+1>=pages;
     prev.hidden=next.hidden=pages<=1;
   }
   search.oninput=filter.onchange=()=>{page=0;update()};
   prev.onclick=()=>{page--;update()};next.onclick=()=>{page++;update()};
   labels.forEach((label,i)=>{
     const th=head.cells[i];th.scope='col';
     for(const row of rows){row.cells[i].dataset.caption=label;if(numeric[i])row.cells[i].classList.add('io-number')}
     if(!label||/ações|opções/i.test(label)||rows.some(r=>r.cells[i].querySelector('button')))return;
     const button=document.createElement('button');
     button.type='button';button.className='io-sort';button.textContent=label;
     button.setAttribute('aria-label','Ordenar por '+label);
     th.replaceChildren(button);
     order.add(new Option(label+' · crescente',i+':ascending'));
     order.add(new Option(label+' · decrescente',i+':descending'));
     button.onclick=()=>sortBy(i,sort!==i||!ascending);
   });
   function sortBy(i,ascendingOrder){
     const th=head.cells[i],button=th.querySelector('.io-sort'),label=labels[i];
     ascending=ascendingOrder;
     sort=i;
     for(const cell of head.cells){cell.removeAttribute('aria-sort');const b=cell.querySelector('.io-sort');if(b)b.textContent=labels[cell.cellIndex]}
     order.value=i+':'+(ascending?'ascending':'descending');
     th.setAttribute('aria-sort',ascending?'ascending':'descending');
     button.textContent=label+(ascending?' ↑':' ↓');
     const key=r=>value(r,i).replace(/^(\d\d)\/(\d\d)\/(\d{4})/,'$3-$2-$1');
     const number=r=>Number(key(r).replace(/[^0-9,-]/g,'').replace(',','.'));
     rows.sort((a,b)=>(ascending?1:-1)*((numeric[i]&&number(a)-number(b))||collator.compare(key(a),key(b))));
     if(rows.length)rows[0].parentNode.append(...rows);page=0;update();
   }
   if(order.options.length>1)tools.insertBefore(sortLabel,prev);
   update();
 }
 document.addEventListener('DOMContentLoaded',()=>{
   const root=document.querySelector('#app');if(!root)return;
   prepareFields(root);
   root.querySelectorAll('table').forEach(enhance);
   new MutationObserver(records=>{
     for(const record of records){
       if(record.target.matches?.(hosts)&&!record.target.querySelector('table.io-records')){
         const container=record.target.closest('.card,.workspace-card')||record.target.parentElement;
         container?.querySelector('[data-list-filter][data-owner="'+record.target.id+'"]')?.remove();
       }
     }
     for(const record of records)for(const node of record.addedNodes){
       if(node.nodeType!==1)continue;
       if(node.matches('.io-heading-row,.iso-actions,.io-entry-bar'))alignActions(node.closest('section'));
       if(!node.matches('tr,td,th,option,button,svg,path'))prepareFields(node);
       if(node.matches('table'))enhance(node);
       else if(node.childElementCount&&!node.matches('tr'))node.querySelectorAll('table').forEach(enhance);
     }
   }).observe(root,{subtree:true,childList:true});
 });
})();</script>`;
