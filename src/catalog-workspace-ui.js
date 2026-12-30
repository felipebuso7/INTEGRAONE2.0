import { mountCatalogInputs, catalogPriceParser } from './standard-service-link-ui.js';
import { catalogWorkspaceStyles } from './catalog-workspace-style.js';
export const catalogWorkspaceScript = String.raw`${catalogWorkspaceStyles}<script id="integral-catalog-workspace-script">(()=>{
const mountCatalogInputs=(${mountCatalogInputs.toString()});
const parsePrice=(${catalogPriceParser.toString()});
function billingUnitField(current=''){
  const units=['unidade','mensal','hora','diária','semanal','quinzenal','trimestral','semestral','anual','projeto','visita','turma','participante'];
  if(current&&!units.includes(current))units.push(current);
  const options=units.map(unit=>'<option value="'+esc(unit)+'"'+(unit===current?' selected':'')+'>'+esc(unit.charAt(0).toUpperCase()+unit.slice(1))+'</option>').join('');
  return '<label>Unidade *<select name="billingUnit" data-unit-choice required><option value="">Selecione a unidade</option>'+options+'<option data-custom>Outra unidade</option></select></label><label data-unit-custom hidden>Outra unidade *<input maxlength="40" disabled></label>';
}
function syncUnit(select){
  const label=select.form.querySelector('[data-unit-custom]');
  const field=label.querySelector('input');
  const custom=select.selectedOptions[0]?.hasAttribute('data-custom')===true;
  label.hidden=field.disabled=!custom;
  field.required=custom;
  if(custom){select.removeAttribute('name');field.name='billingUnit'}
  else{field.removeAttribute('name');select.name='billingUnit'}
}
document.addEventListener('change',e=>{if(e.target.matches('[data-unit-choice]'))syncUnit(e.target)});
document.addEventListener('reset',e=>{const select=e.target.querySelector('[data-unit-choice]');if(select)queueMicrotask(()=>syncUnit(select))});
const q=s=>document.querySelector(s),qa=s=>[...document.querySelectorAll(s)],esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),money=v=>Number(v||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'}),message=(text,kind='')=>{const el=q('#catalogWorkspaceMessage');if(el){el.textContent=text;el.className='notice workspace-message '+kind}},statusLabel=s=>({active:'Ativo',inactive:'Inativo',archived:'Arquivado',draft:'Rascunho',suspended:'Suspenso',completed:'Concluído',cancelled:'Cancelado'}[s]||s||'—'),modelLabel=s=>({IMPLANTACAO_ISO:'Implantação ISO',TREINAMENTO:'Treinamento',ALOCACAO_PROFISSIONAL:'Alocação profissional',OPERACAO_RECORRENTE:'Operação recorrente',SERVICO_AVULSO:'Serviço avulso'}[s]||s||'—');let categories=[],services=[],models=[],contracts=[];const apiJson=async(url,opts)=>api(url,opts);const workspace='<section id="catalogWorkspace" class="catalog-workspace lpu24"><div class="lpu-heading"><div><h1>Catálogo e LPU</h1><p class="muted">Gerencie os serviços ofertados, condições comerciais e modelos de execução.</p></div><button type="button" id="catalogNew" hidden>Novo serviço</button></div><div class="workspace-kpi"><div><span class="muted">Serviços cadastrados</span><strong id="catalogTotalCount">—</strong></div><div><span class="muted">Serviços ativos</span><strong id="catalogServiceCount">—</strong></div><div><span class="muted">Categorias</span><strong id="catalogCategoryCount">—</strong></div><div><span class="muted">Serviços contratados</span><strong id="catalogContractedCount">—</strong></div></div><p id="catalogWorkspaceMessage" class="notice workspace-message" role="status" aria-live="polite"></p><div class="workspace-tabs" role="tablist"><button type="button" class="secondary" data-catalog-tab="services" aria-selected="true">Serviços / LPU</button><button type="button" class="secondary" data-catalog-tab="categories" aria-selected="false">Categorias</button><button type="button" class="secondary" data-catalog-tab="prices" aria-selected="false">Histórico de preços</button><button type="button" class="secondary" data-catalog-tab="models" aria-selected="false">Modelos de execução</button><button type="button" class="secondary" data-catalog-tab="contracted" aria-selected="false">Serviços contratados</button></div><section class="workspace-panel" data-catalog-panel="services"><div class="workspace-card lpu-list-card"><div class="lpu-list-head"><div><h2>Serviços cadastrados</h2><p id="catalogListCount" class="muted" aria-live="polite"></p></div><button type="button" class="secondary" id="catalogExport" disabled>⇩ Exportar</button></div><div class="lpu-filters"><input type="search" id="catalogServiceSearch" aria-label="Buscar serviço" placeholder="Buscar serviço por nome ou código"><select id="catalogFilterCategory" aria-label="Categoria"><option value="">Todas as categorias</option></select><select id="catalogFilterModel" aria-label="Modelo de execução"><option value="">Todos os modelos</option></select><select id="catalogServiceStatus" aria-label="Status"><option value="">Todos os status</option><option value="active">Ativos</option><option value="inactive">Inativos</option></select><button type="button" class="secondary" id="catalogClear">Limpar filtros</button></div><div id="catalogServiceList"></div><footer id="catalogPager"></footer></div><p class="muted">Os preços contratados permanecem preservados quando a LPU é atualizada.</p></section><section class="workspace-panel" data-catalog-panel="categories" hidden><div class="workspace-grid"><div class="workspace-card"><h2>Nova categoria</h2><form id="catalogCategoryCreate"><div class="form-grid"><label>Nome *<input name="name" required></label><label>Código *<input name="code" required maxlength="40"></label></div><button type="submit">Criar categoria</button></form><p id="catalogCategoryMessage" class="notice" role="status"></p></div><div class="workspace-card"><h2>Categorias</h2><div class="workspace-toolbar"><label>Buscar<input id="catalogCategorySearch" placeholder="Nome ou código"></label><button type="button" class="secondary" id="catalogCategoryRefresh">Atualizar</button></div><div id="catalogCategoryList" class="workspace-table" aria-live="polite"></div></div></div></section><section class="workspace-panel" data-catalog-panel="prices" hidden><div class="workspace-card"><h2>Histórico de preços</h2><p class="workspace-help">Cada alteração de preço é exibida como uma versão persistida. O preço usado no contrato permanece no item contratado.</p><div class="workspace-toolbar"><label>Serviço<select id="catalogPriceService"><option value="">Selecione um serviço</option></select></label></div><div id="catalogPriceList" class="workspace-table"><div class="workspace-empty">Selecione um serviço para consultar o histórico.</div></div></div></section><section class="workspace-panel" data-catalog-panel="models" hidden><div class="workspace-card"><h2>Modelos de execução</h2><p class="workspace-help">O modelo define a forma operacional do serviço e é salvo no catálogo.</p><div class="workspace-toolbar"><label>Buscar<input id="catalogModelSearch" placeholder="Nome ou código"></label><button type="button" class="secondary" id="catalogModelRefresh">Atualizar</button></div><div id="catalogModelList" class="workspace-table" aria-live="polite"></div></div></section><section class="workspace-panel" data-catalog-panel="contracted" hidden><div class="workspace-card"><h2>Serviços contratados</h2><p class="workspace-help">Itens carregados dos contratos autorizados para a organização ativa. O preço contratado é o snapshot persistido no item.</p><div class="workspace-toolbar"><label>Buscar<input id="catalogContractedSearch" placeholder="Contrato ou serviço"></label><button type="button" class="secondary" id="catalogContractedRefresh">Atualizar</button></div><div id="catalogContractedList" class="workspace-table" aria-live="polite"></div></div></section></section>';const mount=()=>{const old=q('#lpu'),nav=q('nav');if(!old||!nav||q('#catalogWorkspace'))return false;old.insertAdjacentHTML('afterend',workspace);old.hidden=true;return true};const fillOptions=()=>{
  const refresh=(selector,items,label,value='id')=>{
    const select=q(selector),initial=select.value;
    select.replaceChildren(select.options[0],...items.map(item=>new Option(label(item),item[value])));
    select.value=items.some(item=>item[value]===initial)?initial:'';
  };
  refresh('#catalogFilterCategory',categories,x=>x.name);
  refresh('#catalogFilterModel',models,x=>x.name||modelLabel(x.code),'code');
  refresh('#catalogPriceService',services,x=>x.code+' — '+x.name);
};
const loadCategories=async()=>{const b=await apiJson('/api/catalog/categories');categories=b.categories||[];fillOptions();const term=(q('#catalogCategorySearch')?.value||'').toLowerCase();const rows=categories.filter(x=>(x.name+' '+x.code).toLowerCase().includes(term));q('#catalogCategoryCount').textContent=categories.length;q('#catalogCategoryList').innerHTML=rows.length?'<table><thead><tr><th>Código</th><th>Categoria</th><th>Status</th><th>Ações</th></tr></thead><tbody>'+rows.map(x=>'<tr><td>'+esc(x.code)+'</td><td>'+esc(x.name)+'</td><td>'+esc(statusLabel(x.status))+'</td><td class="workspace-actions"><button type="button" class="secondary" data-category-edit="'+esc(x.id)+'">Editar</button><button type="button" class="danger" data-category-archive="'+esc(x.id)+'">Arquivar</button></td></tr>').join('')+'</tbody></table>':'<div class="workspace-empty">Nenhuma categoria encontrada.</div>';qa('[data-category-edit]').forEach(b=>b.onclick=async()=>{const row=b.closest('tr'),name=prompt('Nome da categoria',row.children[1].textContent),code=prompt('Código da categoria',row.children[0].textContent);if(!name||!code)return;try{await apiJson('/api/catalog/categories/'+b.dataset.categoryEdit,{method:'PATCH',body:JSON.stringify({name,code})});message('Categoria atualizada.','success');await loadCategories()}catch(e){message(e.message||'Não foi possível atualizar a categoria.','error')}});qa('[data-category-archive]').forEach(b=>b.onclick=async()=>{if(!confirm('Arquivar esta categoria?'))return;try{await apiJson('/api/catalog/categories/'+b.dataset.categoryArchive+'/archive',{method:'POST'});message('Categoria arquivada.','success');await loadCategories()}catch(e){message(e.message||'Não foi possível arquivar a categoria.','error')}})};const loadModels=async()=>{const b=await apiJson('/api/execution-models');models=b.models||[];const term=(q('#catalogModelSearch')?.value||'').toLowerCase();const rows=models.filter(x=>(x.name+' '+x.code).toLowerCase().includes(term));q('#catalogModelList').innerHTML=rows.length?'<table><thead><tr><th>Modelo</th><th>Descrição</th><th>Versão</th><th>Status</th><th>Ações</th></tr></thead><tbody>'+rows.map(x=>'<tr><td><strong>'+esc(modelLabel(x.code))+'</strong><br><span class="muted">'+esc(x.code)+'</span></td><td>'+esc(x.description||'—')+'</td><td>'+esc(x.version||1)+'</td><td>'+esc(statusLabel(x.status))+'</td><td><button type="button" class="secondary" data-model-history="'+esc(x.id)+'">Histórico</button></td></tr>').join('')+'</tbody></table>':'<div class="workspace-empty">Nenhum modelo de execução disponível.</div>';qa('[data-model-history]').forEach(b=>b.onclick=async()=>{try{const h=await apiJson('/api/execution-models/'+b.dataset.modelHistory+'/history');alert(h.history?.length? h.history.map(x=>x.action+' · '+x.changed_at).join('\n'):'Nenhuma alteração registrada.')}catch(e){message(e.message||'Não foi possível carregar o histórico do modelo.','error')}})};
const normalized=value=>String(value||'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
const standardCode=row=>{
  const source=row?.code||'';
  const match=source.match(/^ISO(?:[\s/-]*IEC)?[\s-]+(\d+)(?:-(\d+))?(?=$|[:\s|·])/i);
  if(!match)return source;
  const edition=source.slice(match[0].length).match(/^:(\d{4})/)?.[1];
  return 'ISO'+(/IEC/i.test(match[0])?'/IEC':'')+' '+match[1]+(match[2]?'-'+match[2]:'')+(edition?':'+edition:'');
};
const icon=(path)=>'<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+path+'"/></svg>';
const editIcon=icon('m4 16 12-12 4 4-12 12H4zM13 7l4 4');
let page=1,serviceRevision=0,permissions=new Set();
const allowed=action=>permissions.has('catalog.services.'+action);
const filters=()=>services.filter(s=>{
  const term=normalized(q('#catalogServiceSearch').value.trim());
  return normalized(s.name+' '+s.code).includes(term)&&
    (!q('#catalogServiceStatus').value||s.status===q('#catalogServiceStatus').value)&&
    (!q('#catalogFilterCategory').value||s.category_id===q('#catalogFilterCategory').value)&&
    (!q('#catalogFilterModel').value||s.execution_model_code===q('#catalogFilterModel').value);
});
const renderServices=()=>{
  const rows=filters(), pages=Math.max(1,Math.ceil(rows.length/12));
  page=Math.min(page,pages);
  const start=(page-1)*12;
  const cell=(label,content,cls='')=>'<td data-label="'+label+'" class="'+cls+'">'+content+'</td>';
  q('#catalogListCount').textContent=rows.length+(rows.length===1?' serviço no catálogo':' serviços no catálogo');
  q('#catalogServiceList').innerHTML=rows.length?'<table aria-label="Serviços cadastrados"><thead><tr>'+
    ['Serviço / Código','Categoria','Modelo de execução','Norma','Preço de ref.','Preço mínimo','Status','Ações'].map(label=>'<th scope="col">'+label+'</th>').join('')+'</tr></thead><tbody>'+
    rows.slice(start,start+12).map(s=>'<tr>'+
      cell('Serviço / Código','<strong>'+esc(s.name)+'</strong><small>'+esc(s.code)+' · '+esc(s.billing_unit)+'</small>')+
      cell('Categoria',esc(s.service_categories?.name||'—'))+cell('Modelo de execução',esc(modelLabel(s.execution_model_code)))+
      cell('Norma','<span class="lpu-standard-code">'+esc(standardCode(s.standard)||(s.standard_id?'Vínculo existente':'—'))+'</span>')+cell('Preço de ref.',money(s.reference_price),'lpu-money')+
      cell('Preço mínimo',money(s.minimum_price),'lpu-money')+cell('Status','<span class="lpu-status" data-state="'+esc(s.status)+'">'+esc(statusLabel(s.status))+'</span>')+
      cell('Ações','<div class="lpu-row-actions">'+(allowed('update')?'<button type="button" class="secondary" data-service-open="'+esc(s.id)+'" aria-label="Editar '+esc(s.name)+'" title="Editar">'+editIcon+'</button>':'')+
       '<details><summary aria-label="Ações de '+esc(s.name)+'">⋯</summary><div><button type="button" class="secondary" data-price-history="'+esc(s.id)+'">Histórico de preços</button>'+
       (allowed('archive')?'<button type="button" class="secondary" data-service-archive="'+esc(s.id)+'">Arquivar</button>':'')+'</div></details></div>')+'</tr>').join('')+'</tbody></table>':'<p class="workspace-empty">Nenhum serviço corresponde aos filtros.</p>';
  q('#catalogPager').innerHTML='<span>'+(rows.length?'Exibindo '+(start+1)+'–'+Math.min(start+12,rows.length)+' de '+rows.length+' serviços':'0 serviços')+'</span><div>'+
    (pages>1?'<button type="button" class="secondary" data-page="-1" '+(page===1?'disabled':'')+'>Anterior</button> ':'')+
    page+' de '+pages+(pages===1?' página':' páginas')+(pages>1?' <button type="button" class="secondary" data-page="1" '+(page===pages?'disabled':'')+'>Próxima</button>':'')+'</div>';
  q('#catalogExport').disabled=!rows.length;
};
const loadServices=async()=>{
  const ticket=++serviceRevision,generation=window.__ioBootstrapGeneration;
  q('#catalogServiceList').innerHTML='<p class="workspace-empty" role="status">Carregando serviços…</p>';
  q('#catalogExport').disabled=true;
  try{
    const result=await apiJson('/api/catalog/services');
    if(ticket!==serviceRevision||generation!==window.__ioBootstrapGeneration)return;
    services=result.services||[];
    fillOptions();
    q('#catalogTotalCount').textContent=services.length;
    q('#catalogServiceCount').textContent=services.filter(s=>s.status==='active').length;
    renderServices();
  }catch(err){
    if(ticket!==serviceRevision||generation!==window.__ioBootstrapGeneration)return;
    q('#catalogServiceList').innerHTML='<p class="notice error" role="alert">'+esc(err.message||'Não foi possível carregar os serviços.')+'</p><button type="button" class="secondary" data-service-retry>Tentar novamente</button>';
  }
};
const exportServices=()=>{
  const escapeCell=value=>{
    const text=String(value??'');
    return '"'+(/^[=\-+@\t\r\n]/.test(text)?"'":"")+text.replaceAll('"','""')+'"';
  };
  const rows=[['Serviço','Código','Categoria','Modelo','Norma','Unidade','Preço de referência','Preço mínimo','Status'],
    ...filters().map(s=>[s.name,s.code,s.service_categories?.name,modelLabel(s.execution_model_code),standardCode(s.standard),s.billing_unit,money(s.reference_price),money(s.minimum_price),statusLabel(s.status)])];
  const url=URL.createObjectURL(new Blob(['\ufeff'+rows.map(row=>row.map(escapeCell).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
  const link=document.createElement('a');link.href=url;link.download='catalogo-lpu.csv';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
};

const editorMarkup='<dialog id="catalogEditor" aria-labelledby="catalogEditorTitle"><form id="catalogServiceCreate" data-labels-ready="true"></form></dialog>';
let saving=false,editorTurn=0,lastAction,baseline='';
const modelOptions=current=>models.filter(item=>item.status==='active'||item.code===current)
  .map(item=>'<option value="'+esc(item.code)+'">'+esc(item.name||modelLabel(item.code))+'</option>').join('');
const closeEditor=(force=false)=>{
  const dialog=q('#catalogEditor'),form=dialog.querySelector('form');
  if(saving&&!force)return;
  if(!force&&baseline!==new URLSearchParams(new FormData(form)).toString()&&!confirm('Descartar alterações não salvas?'))return;
  editorTurn++;dialog.close();lastAction?.focus();
};
function openService(service=null,action){
  const dialog=q('#catalogEditor'),form=dialog.querySelector('form');
  const ticket=++editorTurn;
  lastAction=action;
  const row=service||{};
  form.id=service?'catalogServiceEdit':'catalogServiceCreate';
  form.dataset.standardId=row.standard_id||'';
  form.dataset.standardLabel=standardCode(row.standard)||'Norma vinculada';
  delete form.dataset.catalogInputs;
  form.innerHTML='<header class="lpu-editor-head"><div><h2 id="catalogEditorTitle">'+(service?'Editar serviço':'Novo serviço')+'</h2>'+
    (service?'<p>'+esc(row.name)+' · '+esc(row.code)+'</p>':'')+'</div>'+
    (service?'<span class="lpu-status" data-state="'+esc(row.status)+'">'+esc(statusLabel(row.status))+'</span>':'')+
    '<button type="button" class="secondary" data-editor-close aria-label="Fechar editor">×</button></header>'+
    '<div class="lpu-editor-body"><fieldset><legend>Identificação do serviço</legend><div class="lpu-fields">'+
    '<label>Nome do serviço *<input name="name" maxlength="120" required value="'+esc(row.name)+'"></label>'+
    '<label>Código *<input name="code" maxlength="40" required value="'+esc(row.code)+'"></label>'+
    '<label>Categoria<select name="categoryId"><option value="">Sem categoria</option>'+categories.map(item=>'<option value="'+esc(item.id)+'">'+esc(item.name)+'</option>').join('')+'</select></label>'+
    billingUnitField(row.billing_unit||'')+'<label class="lpu-wide">Descrição<textarea name="description" rows="2">'+esc(row.description)+'</textarea></label></div></fieldset>'+
    '<fieldset><legend>Condições comerciais</legend><div class="lpu-fields">'+
    '<label>Preço de referência *<input name="referencePrice" inputmode="decimal" required value="'+(service?esc(money(row.reference_price)):'')+'" placeholder="R$ 0,00"></label>'+
    '<label>Preço mínimo *<input name="minimumPrice" inputmode="decimal" required value="'+(service?esc(money(row.minimum_price)):'')+'" placeholder="R$ 0,00"></label>'+
    '<details class="lpu-wide"><summary>Vigência e parâmetros comerciais</summary><div class="lpu-fields">'+
    '<label>Início da vigência<input name="validFrom" type="date" value="'+esc(row.valid_from)+'"></label><label>Fim da vigência<input name="validUntil" type="date" value="'+esc(row.valid_until)+'"></label>'+
    '<label>Periodicidade<select name="periodicity"><option value="one_time">Única</option><option value="monthly">Mensal</option><option value="quarterly">Trimestral</option><option value="semiannual">Semestral</option><option value="annual">Anual</option></select></label>'+
    '<label>Prazo padrão em dias<input name="defaultTermDays" type="number" min="1" max="3650" required value="'+esc(row.default_term_days||1)+'"></label></div></details></div></fieldset>'+
    '<fieldset><legend>Modelo de execução e vínculo normativo</legend><div class="lpu-fields lpu-execution">'+
    '<label>Modelo de execução *<select name="executionModelCode" required><option value="">Selecione</option>'+modelOptions(row.execution_model_code)+'</select></label>'+
    (service?'<label>Status<select name="status"><option value="active">Ativo</option><option value="inactive">Inativo</option></select></label>':'')+
    '</div></fieldset><div class="lpu-price-note"><strong>Histórico de preços preservado</strong><span>Alterações na LPU não modificam valores de contratos já formalizados.</span></div>'+
    '<p data-editor-error class="notice error" role="alert" hidden></p></div>'+
    '<footer class="lpu-editor-foot"><span>* Campos obrigatórios</span><button type="button" class="secondary" data-editor-close>Cancelar</button>'+
    '<button type="submit">'+(service?'Salvar alterações':'Criar serviço')+'</button></footer>';
  form.elements.categoryId.value=row.category_id||'';
  if(row.category_id&&!form.elements.categoryId.value){form.elements.categoryId.add(new Option('Categoria vinculada',row.category_id));form.elements.categoryId.value=row.category_id;}
  form.elements.executionModelCode.value=row.execution_model_code||'';
  form.elements.periodicity.value=row.periodicity||'one_time';
  if(service)form.elements.status.value=row.status;
  mountCatalogInputs(form,apiJson,standardCode,parsePrice);
  baseline=new URLSearchParams(new FormData(form)).toString();
  form.querySelectorAll('[data-editor-close]').forEach(button=>button.onclick=()=>closeEditor());
  form.onsubmit=async event=>{
    event.preventDefault();
    if(saving)return;
    const error=form.querySelector('[data-editor-error]'),submit=form.querySelector('[type=submit]');
    const data=Object.fromEntries(new FormData(form));
    if(data.validFrom&&data.validUntil&&data.validUntil<data.validFrom){
      form.elements.validUntil.setCustomValidity('O fim da vigência deve ser igual ou posterior ao início.');
      form.elements.validUntil.reportValidity();return;
    }
    saving=submit.disabled=true;
    submit.textContent='Salvando…';error.hidden=true;
    try{
      await apiJson('/api/catalog/services'+(service?'/'+encodeURIComponent(service.id):''),{method:service?'PATCH':'POST',body:JSON.stringify(data)});
      if(ticket!==editorTurn)return;
      saving=false;closeEditor(true);
      message(service?'Serviço atualizado.':'Serviço criado.','success');
      await loadServices();
    }catch(err){
      if(ticket!==editorTurn)return;
      error.textContent=err.message||'Não foi possível salvar o serviço.';
      error.hidden=false;error.scrollIntoView({block:'nearest'});
    }finally{if(ticket===editorTurn){saving=submit.disabled=false;submit.textContent=service?'Salvar alterações':'Criar serviço'}}
  };
  for(const name of ['validFrom','validUntil'])form.elements[name].oninput=()=>form.elements.validUntil.setCustomValidity('');
  dialog.showModal();
  form.elements.name.focus();
}
const bindServiceActions=()=>{
  q('#catalogWorkspace').insertAdjacentHTML('beforeend',editorMarkup);
  q('#catalogNew').onclick=event=>openService(null,event.currentTarget);
  q('#catalogEditor').oncancel=event=>{event.preventDefault();closeEditor()};
  for(const id of ['catalogServiceSearch','catalogFilterCategory','catalogFilterModel','catalogServiceStatus']){
    q('#'+id).addEventListener(id==='catalogServiceSearch'?'input':'change',()=>{page=1;renderServices()});
  }
  q('#catalogClear').onclick=()=>{for(const input of q('.lpu-filters').querySelectorAll('input,select'))input.value='';page=1;renderServices();q('#catalogServiceSearch').focus()};
  q('#catalogExport').onclick=exportServices;
  q('#catalogPager').onclick=event=>{const control=event.target.closest('[data-page]');if(control){page+=Number(control.dataset.page);renderServices()}};
  q('#catalogServiceList').onclick=async event=>{
    const action=event.target.closest('button');
    if(!action)return;
    if(action.hasAttribute('data-service-retry'))return loadServices();
    const id=action.dataset.serviceOpen||action.dataset.priceHistory||action.dataset.serviceArchive;
    if(!id)return;
    if(action.dataset.serviceOpen){const row=services.find(s=>s.id===id);if(row&&models.length)openService(row,action);else message('Aguarde o carregamento dos modelos de execução.','error');return}
    if(action.dataset.priceHistory){q('#catalogPriceService').value=id;activate('prices');return}
    const row=services.find(s=>s.id===id);
    if(!confirm('Arquivar “'+(row?.name||'este serviço')+'”?'))return;
    action.disabled=true;
    try{await apiJson('/api/catalog/services/'+encodeURIComponent(id)+'/archive',{method:'POST'});message('Serviço arquivado.','success');await loadServices()}
    catch(error){message(error.message,'error');action.disabled=false}
  };
  const clear=()=>{editorTurn++;serviceRevision++;saving=false;services=[];categories=[];models=[];permissions.clear();q('#catalogEditor')?.close();q('#catalogNew').hidden=true;q('#catalogServiceList').replaceChildren();q('#catalogExport').disabled=true;page=1;for(const input of q('.lpu-filters').querySelectorAll('input,select'))input.value=''};
  for(const event of ['integralone:logout-start','integralone:bootstrap-start'])window.addEventListener(event,clear);
};
const loadContracted=async()=>{q('#catalogContractedList').innerHTML='<div class="workspace-empty">Carregando serviços contratados…</div>';const b=await apiJson('/api/contracts');contracts=b.contracts||[];const details=await Promise.all(contracts.filter(c=>c.status!=='archived').map(c=>apiJson('/api/contracts/'+c.id)));const term=(q('#catalogContractedSearch').value||'').toLowerCase();const rows=details.flatMap(d=>(d?.items||[]).map(i=>{const c=details.find(x=>x?.contract?.id===d.contract?.id)?.contract||d.contract;const s=services.find(x=>x.id===i.service_id);return {i,c,s}})).filter(x=>(x.c?.contract_number+' '+(x.s?.name||'')).toLowerCase().includes(term));q('#catalogContractedCount').textContent=rows.length;q('#catalogContractedList').innerHTML=rows.length?'<table><thead><tr><th>Contrato</th><th>Serviço</th><th>Quantidade</th><th>Preço contratado</th><th>Total</th><th>Status</th></tr></thead><tbody>'+rows.map(x=>'<tr><td>'+esc(x.c.contract_number)+'</td><td>'+esc(x.s?.name||'Serviço contratado')+'</td><td>'+esc(x.i.quantity)+'</td><td>'+money(x.i.final_unit_price)+'</td><td>'+money(x.i.line_total)+'</td><td>'+esc(statusLabel(x.i.status))+'</td></tr>').join('')+'</tbody></table>':'<div class="workspace-empty">Nenhum serviço contratado encontrado nos contratos autorizados.</div>'};const loadAll=async()=>{try{const session=await apiJson('/api/auth/session');const permissionCatalog=session.permissions?null:await apiJson('/api/permissions');permissions=new Set(session.permissions||permissionCatalog?.roles?.[session.organization?.role]||[]);q('#catalogNew').hidden=!allowed('create');q('#catalogNew').disabled=true;await Promise.all([loadCategories(),loadModels(),loadServices()]);fillOptions();q('#catalogNew').disabled=!models.some(model=>model.status==='active');if(permissions.has('contracts.read'))void loadContracted().catch(()=>{})}catch(e){message(e.message||'Não foi possível carregar o catálogo. Verifique a sessão e as permissões.','error')}};const activate=tab=>{qa('[data-catalog-tab]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.catalogTab===tab)));qa('[data-catalog-panel]').forEach(p=>p.hidden=p.dataset.catalogPanel!==tab);q('#catalogNew').hidden=tab!=='services'||!allowed('create');if(tab==='contracted')void loadContracted().catch(error=>{q('#catalogContractedList').textContent=error.message||'Não foi possível carregar os serviços contratados.'});if(tab==='prices'){fillOptions();if(q('#catalogPriceService').value)loadPriceHistory(q('#catalogPriceService').value)}};const loadPriceHistory=async id=>{if(!id){q('#catalogPriceList').innerHTML='<div class="workspace-empty">Selecione um serviço para consultar o histórico.</div>';return}try{const b=await apiJson('/api/catalog/services/'+id+'/history');q('#catalogPriceList').innerHTML=b.history?.length?'<table><thead><tr><th>Versão</th><th>Vigência</th><th>Preço de referência</th><th>Preço mínimo</th><th>Alterado em</th></tr></thead><tbody>'+b.history.map(x=>'<tr><td>'+esc(x.version)+'</td><td>'+esc(x.effective_from)+'</td><td>'+money(x.reference_price)+'</td><td>'+money(x.minimum_price)+'</td><td>'+esc(x.changed_at)+'</td></tr>').join('')+'</tbody></table>':'<div class="workspace-empty">Nenhum histórico de preço disponível.</div>'}catch(e){q('#catalogPriceList').innerHTML='<div class="notice error">'+esc(e.message||'Não foi possível carregar o histórico.')+'</div>'}};const boot=()=>{if(!mount())return false;qa('[data-catalog-tab]').forEach(b=>b.onclick=()=>activate(b.dataset.catalogTab));bindServiceActions();q('#catalogCategorySearch').oninput=loadCategories;q('#catalogCategoryRefresh').onclick=loadCategories;q('#catalogModelSearch').oninput=loadModels;q('#catalogModelRefresh').onclick=loadModels;q('#catalogContractedSearch').onchange=()=>activate('contracted');q('#catalogContractedRefresh').onclick=()=>activate('contracted');q('#catalogPriceService').onchange=e=>loadPriceHistory(e.target.value);q('#catalogCategoryCreate').onsubmit=window.ioForms.guarded(async e=>{e.preventDefault();const b=e.target.querySelector('button');b.disabled=true;try{await apiJson('/api/catalog/categories',{method:'POST',body:JSON.stringify(Object.fromEntries(new FormData(e.target)))});window.ioForms.clean(e.target);e.target.reset();message('Categoria criada e persistida.','success');await loadCategories()}catch(err){message(err.message||'Não foi possível criar a categoria.','error')}finally{b.disabled=false}});const nav=q('nav');const button=nav?.querySelector('[data-section="lpu"]');if(button)button.textContent='Catálogo e LPU';if(button)button.onclick=()=>{activeSection('lpu');setTimeout(()=>{q('#lpu').hidden=true;q('#catalogWorkspace').hidden=false},0);activate('services');loadAll()};window.addEventListener('integralone:section-open',event=>{if(event.detail==='lpu')loadAll()});return true};if(!boot()){const observer=new MutationObserver(()=>{if(boot())observer.disconnect()});observer.observe(document.body,{childList:true,subtree:true})}})();</script>`;
