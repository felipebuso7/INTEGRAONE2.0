export const standardServiceLinkUiScript = String.raw`<script id="integral-standard-service-link">
(()=>{
  const q=(s,r=document)=>r.querySelector(s);
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const render = (select, rows, iso, value) => {
    select.innerHTML='<option value="">'+(iso?'Selecione uma norma ativa':'Nenhuma norma vinculada')+'</option>'+rows.map(row=>'<option value="'+esc(row.id)+'">'+esc(row.code)+' — '+esc(row.name)+' · versão '+esc(row.version)+'</option>').join('');
    select.value=value||'';
  };
  const refresh = async (form, select, value) => {
    const generation=window.__ioBootstrapGeneration;
    try {
      const response=await api('/api/standards?status=active');
      if(generation!==window.__ioBootstrapGeneration||!select.isConnected)return;
      render(select,(response.standards||[]).filter(row=>row.scope==='tenant'&&row.status==='active'),form.dataset.isoService==='true',value??select.value);
    } catch(error) {
      if(generation===window.__ioBootstrapGeneration&&select.isConnected)select.firstElementChild.textContent='Não foi possível carregar as normas. Abra a lista para tentar novamente.';
      console.warn('standard-service-link',error.message);
    }
  };
  const add = form => {
    if(!form||form.dataset.standardLink)return;
    const model=q('[name="executionModelCode"]',form);
    const modelField=model?.closest('label');
    if(!modelField)return;
    form.dataset.standardLink='true';
    const field=document.createElement('label');field.textContent='Norma vinculada ao serviço';
    const select=document.createElement('select');select.name='standardId';
    field.append(select);modelField.after(field);
    const sync=()=>{
      const iso=model.value==='IMPLANTACAO_ISO';
      form.dataset.isoService=String(iso);select.required=iso;
      return iso;
    };
    render(select,[],sync());
    model.addEventListener('change',()=>{sync();void refresh(form,select);});
    select.addEventListener('focus',()=>{void refresh(form,select);});
    void refresh(form,select);
  };
  let editingServiceId=null;
  document.addEventListener('click',event=>{const button=event.target.closest?.('[data-service-open]');if(button)editingServiceId=button.dataset.serviceOpen||null},true);
  const mount=async()=>{if(!window.__ioBootstrapReady)return;add(q('#catalogServiceCreate'));const edit=q('#catalogServiceEdit');if(edit){edit.dataset.serviceStandard=edit.dataset.serviceStandard||'';add(edit);if(editingServiceId&&!edit.dataset.serviceLoaded){edit.dataset.serviceLoaded='true';try{const response=await api('/api/catalog/services/'+encodeURIComponent(editingServiceId));if(response.service){const service=response.service;edit.dataset.serviceStandard=service.standard_id||'';edit.dataset.isoService=service.execution_model_code==='IMPLANTACAO_ISO'?'true':'false';const select=edit.querySelector('[name="standardId"]');if(select){void refresh(edit,select,service.standard_id||'');select.required=edit.dataset.isoService==='true';select.firstElementChild.textContent=edit.dataset.isoService==='true'?'Selecione uma norma ativa':'Nenhuma norma vinculada'}}}catch(error){console.warn('standard-service-link-edit',error.message)}}}};
  const observer=new MutationObserver(()=>mount());observer.observe(document.body,{childList:true,subtree:true});window.addEventListener('integralone:authenticated',mount,{once:true});
})();</script>`;
