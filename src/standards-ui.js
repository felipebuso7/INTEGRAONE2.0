import { mountStandardsTree, standardsBreadcrumb, resizeStandardsPanels } from './standards-tree.js';
import { mountGlobalCatalog } from './global-catalog-ui.js';
import { standardFamilies, standardPhaseGroups, standardPhaseTabs, standardIcon, standardOverview, standardWorkspaceStyles } from './standards-workspace.js';
export const standardsPage = `<script>(()=>{
const main=document.querySelector('main');const nav=main?.querySelector('nav');if(!nav)return;
const modelCopy=()=>{const button=nav.querySelector('[data-section="standards"]');if(button)button.textContent='Banco de Normas';const heading=document.querySelector('#standards>h1');if(heading)heading.textContent='Banco de Normas';const description=document.querySelector('#standards>p.muted');if(description)description.textContent='Defina as fases, cláusulas e evidências de cada modelo.';const createHeading=document.querySelector('#standardCreate')?.closest('.card')?.querySelector('h2');if(createHeading)createHeading.textContent='Novo modelo de norma'};
const placeNavItem=(id,label,group)=>{let target=[...nav.querySelectorAll('details.nav-group')].find(d=>d.querySelector('summary')?.textContent?.toLowerCase().includes(group));if(!target){target=document.createElement('details');target.className='nav-group';target.open=true;const summary=document.createElement('summary');summary.textContent=group.toUpperCase();const content=document.createElement('div');content.className='nav-group-buttons';target.append(summary,content);nav.append(target)}const content=target.querySelector('.nav-group-buttons');if(content&&!content.querySelector('[data-section="'+id+'"]')){const button=document.createElement('button');button.dataset.section=id;button.textContent=label;content.append(button)}};placeNavItem('standards','Banco de Normas','gestão iso');
nav.insertAdjacentHTML('afterend','<section id="standards"><h1>Banco de Normas</h1><p class="muted">Cadastre o modelo reutilizável. Cada implantação recebe uma cópia versionada e independente.</p><div class="card standard-create-card"><div class="standard-section-heading"><div><h2>Novo modelo de norma</h2><p class="muted">Depois de salvar, abra o modelo para configurar as cinco fases, requisitos, documentos e tarefas.</p></div></div><form id="standardCreate" data-labels-ready="true"><div class="form-grid standard-create-grid"><label class="io-field" for="standard-code">Código da norma <span aria-hidden="true">*</span><input id="standard-code" name="code" placeholder="Ex.: ISO-9001" required></label><label class="io-field" for="standard-name">Nome da norma <span aria-hidden="true">*</span><input id="standard-name" name="name" placeholder="Ex.: Sistema de Gestão da Qualidade" required></label><label class="io-field" for="standard-version">Versão<input id="standard-version" name="version" type="number" min="1" value="1" required></label><label class="io-field" for="standard-status">Status<select id="standard-status" name="status"><option value="active">Ativa</option><option value="inactive">Inativa</option></select></label><label class="io-field" for="standard-valid-from">Vigência<input id="standard-valid-from" name="validFrom" type="date"></label><label class="io-field standard-create-wide" for="standard-description">Descrição do modelo<textarea id="standard-description" name="description" placeholder="Explique quando e como este modelo será usado."></textarea></label></div><button type="submit">Criar modelo</button></form><p id="standardMessage" class="notice" aria-live="polite"></p></div><div class="card standard-list-card"><div class="standard-section-heading"><div><h2>Modelos cadastrados</h2><p class="muted">Consulte, pesquise e abra um modelo para editar sua estrutura.</p></div><div class="row standard-list-toolbar"><label class="io-field" for="standard-search">Buscar modelo<input id="standard-search" name="search" placeholder="Nome ou código"></label><button id="standardRefresh" class="secondary" type="button">Atualizar modelos</button></div></div><div id="standardList" aria-live="polite"></div></div><div id="standardDetail" class="card" hidden></div></section>');modelCopy();
document.head.insertAdjacentHTML('beforeend',${JSON.stringify('<style>'+standardWorkspaceStyles+'</style>')});
const standardFamilies=(${standardFamilies.toString()});
const standardPhaseGroups=(${standardPhaseGroups.toString()});
const standardPhaseTabs=(${standardPhaseTabs.toString()});
const standardIcon=(${standardIcon.toString()});
const standardOverview=(${standardOverview.toString()});
const mountStandardsTree=(${mountStandardsTree.toString()});
const standardsBreadcrumb=(${standardsBreadcrumb.toString()});
const resizeStandardsPanels=(${resizeStandardsPanels.toString()});
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const typeLabel={phases:'Fase',clauses:'Cláusula',requirements:'Requisito',items:'Questão',tasks:'Atividade',documents:'Solicitação de documento'};
const childForms={phases:{label:'fase',endpoint:'phases',fields:'<input name="name" placeholder="Nome da fase" required>'},clauses:{label:'cláusula',endpoint:'clauses',fields:'<input name="title" placeholder="Título da cláusula" required><input name="code" placeholder="Código">'},requirements:{label:'requisito',endpoint:'requirements',fields:'<input name="title" placeholder="Título do requisito" required><input name="code" placeholder="Código">'},items:{label:'item',endpoint:'items',fields:'<input name="title" placeholder="Título do item" required><input name="code" placeholder="Código">'},tasks:{label:'tarefa padrão',endpoint:'tasks',fields:'<input name="title" placeholder="Título da tarefa" required>'},documents:{label:'documento esperado',endpoint:'documents',fields:'<input name="title" placeholder="Título do documento" required>'}};
const feedback=document.createElement('p');feedback.setAttribute('role','status');
q('#standards>p').after(feedback);
const globalCatalog=(${mountGlobalCatalog.toString()})({root:q('#standards'),api:(...args)=>api(...args),esc,refresh:list,standardFamilies,standardPhaseGroups,standardPhaseTabs,standardIcon,standardOverview,mountStandardsTree,standardsBreadcrumb,resizeStandardsPanels});
let revision=0, canManageModels=false;async function list(){const ticket=++revision;const listRoot=q('#standardList');if(!listRoot)return;listRoot.innerHTML='<p class="loading">Carregando normas…</p>';try{const p=new URLSearchParams();const search=q('#standardSearch')||q('#standard-search');if(search?.value)p.set('search',search.value);const b=await api('/api/standards?'+p);if(ticket!==revision)return;canManageModels=b.canManage===true;if(!search?.value)void globalCatalog.access(b.canManage);const standardLink=s=>'<button type="button" class="secondary" data-standard-open="'+esc(s.id)+'">'+esc(s.name)+'</button>';
const groups=standardFamilies(b.standards);
listRoot.innerHTML=groups.length?'<ul class="norm-legacy-list">'+groups.map(({family,models})=>{
const primary=models.find(model=>model.scope==='global'&&model.status==='active')||models[0];
const alternatives=models.filter(model=>model.id!==primary.id);
return '<li><div><strong>'+esc(family)+'</strong><p class="muted">v'+esc(primary.version)+' · '+esc(({active:'Ativa',inactive:'Inativa',archived:'Arquivada'})[primary.status]||'Em revisão')+'</p></div><div>'+standardLink(primary)+(alternatives.length?'<details class="norm-variants"><summary>Consultar revisões vinculadas</summary>'+alternatives.map(standardLink).join('')+'</details>':'')+'</div></li>';
}).join('')+'</ul>':'<p class="muted">'+(search?.value?'Nenhuma norma corresponde à busca.':'Nenhuma norma cadastrada.')+'</p>';qa('[data-standard-open]').forEach(button=>button.onclick=()=>{
  const item=b.standards.find(x=>x.id===button.dataset.standardOpen);
  if(item?.scope==='global'&&globalCatalog.view(item.id))return;
  openStandard(button.dataset.standardOpen);
});}catch(e){if(ticket!==revision)return;listRoot.innerHTML='<p role="alert" class="error">Não foi possível carregar as normas. Use Atualizar modelos para tentar novamente.</p>'}}
window.addEventListener('integralone:shell-ready',()=>{
  if(!globalCatalog.hasSelection())return;
  window.ioShowSection?.('standards');
},{once:true});
const childTypes={phases:['clauses'],clauses:['requirements'],requirements:['items'],items:['tasks','documents']};
const addLabels={phases:'Novo grupo',clauses:'Novo requisito',requirements:'Nova questão',items:'Nova atividade'};
let localState;
function localWorkspace(detail,s,editable,bind){
  if(localState?.id!==s.id)localState={id:s.id,phase:0,term:'',selected:'',expanded:new Set(),picks:new Map()};
  const state=localState,groups=standardPhaseGroups(s.phases||[]),nodes=new Map();
  const indexNode=(node,type,path)=>{
    const key=type+':'+node.id,title=node.title||node.name;
    const entry={node,type,key,id:key,title,path,kind:({phases:'phase',clauses:'clause',items:'question',tasks:'task',documents:'document'})[type]||'requirement',children:[]};
    nodes.set(key,entry);
    entry.children=(childTypes[type]||[]).flatMap(child=>(node[child]||[]).map(item=>indexNode(item,child,[...path,entry])));
    return entry;
  };
  const roots=groups.map(group=>group.phases.map(phase=>indexNode(phase,'phases',[])));
  if(!nodes.has(state.selected)&&!roots[state.phase].length)state.phase=Math.max(0,roots.findIndex(group=>group.length));
  const tabs=q('[data-local-phases]'),tree=q('[data-local-tree]'),search=q('[data-local-search]'),pane=q('[data-local-selected]'),editor=q('#nodeEditor');
  const normalize=value=>String(value||'').normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').toLowerCase();
  const discard=()=>Array.from(editor.querySelectorAll('form')).every(form=>window.ioForms.discard(form));
  const byPhase=groups.map((group,index)=>({...group,content:roots[index].flatMap(function walk(entry){return [entry,...entry.children.flatMap(walk)]}).filter(item=>['requirements','items'].includes(item.type)).length}));
  const draw=()=>{
    tabs.innerHTML=standardPhaseTabs(byPhase,state.phase,esc,standardIcon);
    const query=normalize(state.term.trim());
    mountStandardsTree(tree,{
      roots:query?roots.flat():roots[state.phase],getChildren:entry=>entry.children,
      match:query?entry=>normalize([entry.title,entry.node.code,entry.node.description].join(' ')).includes(query):null,
      expanded:state.expanded,selected:state.selected,esc,icon:standardIcon,
      onSelect:id=>{if(discard()){state.term=search.value='';select(nodes.get(id),true);draw()}},
      empty:query?'Nenhum elemento encontrado.':'Nenhuma fase neste grupo.'
    });
  };
  editor.addEventListener('click',event=>{if(event.target.closest('[data-local-cancel]')&&discard()){editor.replaceChildren();pane.querySelector('[data-node-edit]')?.focus()}});
  const select=(entry,focus=false)=>{
    state.selected=entry?.key||'';
    editor.replaceChildren();
    if(!entry){pane.innerHTML=standardsBreadcrumb([],esc)+'<h3>Visão da jornada</h3>'+standardOverview({groups:roots.flat().length,questions:[...nodes.values()].filter(item=>item.type==='items').length,documents:[...nodes.values()].filter(item=>item.type==='documents').length},roots.flat().map(item=>({id:item.key,title:item.title,icon:standardIcon(item.kind),count:item.children.length})),esc);return}
    const {node,type,key,title,path}=entry;
    state.phase=roots.findIndex(group=>group.includes(path[0]||entry));
    state.picks.set(state.phase,key);
    for(const parent of path)state.expanded.add(parent.key);
    const add=editable&&addLabels[type]?'<button type="button" class="secondary" data-node-add="'+esc(key)+'">'+addLabels[type]+'</button>':'';
    const requestDocument=editable&&type==='items'?'<button type="button" class="secondary" data-node-add-document="'+esc(node.id)+'">Solicitar documento</button>':'';
    pane.innerHTML=standardsBreadcrumb([...path,entry],esc)+
      '<h3 tabindex="-1">'+esc(title)+'</h3><p class="muted">'+(node.code?esc(node.code)+' · ':'')+typeLabel[type]+' · '+esc(({inactive:'Inativo',archived:'Arquivado'})[node.status]||'Ativo')+'</p>'+
      (node.description?'<p>'+esc(node.description)+'</p>':'')+
      (editable?'<div class="standard-node-actions"><button type="button" class="secondary" data-node-edit="'+esc(key)+'" data-node-title="'+esc(title)+'" data-node-order="'+esc(node.sort_order||1)+'" data-node-status="'+esc(node.status||'active')+'">Editar '+typeLabel[type].toLowerCase()+'</button></div>':
      '<p class="norm-readonly">Somente leitura. '+(s.scope==='global'?'As revisões são administradas no catálogo mestre por editores autorizados.':'Esta estrutura está protegida contra edição.')+'</p>');
    if(['phases','clauses','requirements','items'].includes(type)){
      const elements=entry.children.flatMap(function walk(item){return [item,...item.children.flatMap(walk)]});
      const sections=type==='items'?[['Atividades','tasks',add],['Documentos solicitados','documents',requestDocument]]:
        [['Grupos de trabalho','clauses',type==='phases'?add:''],['Requisitos','requirements',type==='clauses'?add:''],
          ['Questões cadastradas','items',type==='requirements'?add:''],['Documentos solicitados','documents','']];
      pane.insertAdjacentHTML('beforeend',sections.map(([label,kind,action])=>{
        const entries=elements.filter(item=>item.type===kind);
        return '<div class="norm-context-section"><div class="norm-context-section-head"><h4>'+label+' · '+entries.length+'</h4>'+action+'</div>'+
          (entries.length?'<ul class="norm-related">'+entries.map(child=>'<li><button type="button" class="secondary" data-norm-locate="'+esc(child.key)+'">'+standardIcon(child.kind)+'<span>'+esc(child.title)+'</span></button></li>').join('')+'</ul>':'<p class="muted">Nenhum registro neste nível.</p>')+'</div>';
      }).join(''));
    }
    bind();
    if(focus){pane.querySelector('h3').focus({preventScroll:true});if(matchMedia('(max-width:760px)').matches)pane.scrollIntoView({block:'nearest'})}
  };
  search.value=state.term;
  search.oninput=()=>{state.term=search.value;draw()};
  pane.addEventListener('click',event=>{const button=event.target.closest('[data-norm-locate],[data-tree-crumb]');if(button&&discard()){state.term=search.value='';select(nodes.get(button.dataset.normLocate??button.dataset.treeCrumb),true);draw()}});
  const toggle=q('[data-local-toggle]');
  toggle.onclick=()=>{const closed=detail.querySelector('.standard-workspace').classList.toggle('norm-outline-closed');toggle.setAttribute('aria-expanded',String(!closed));toggle.textContent=closed?'Mostrar estrutura':'Recolher estrutura'};
  resizeStandardsPanels(detail.querySelector('.standard-workspace'),detail.querySelector('[data-tree-divider]'));
  tabs.onclick=event=>{
    const button=event.target.closest('[data-standard-phase]');
    if(!button||!discard())return;
    state.phase=Number(button.dataset.standardPhase);
    state.term=search.value='';
    select(nodes.get(state.picks.get(state.phase))||roots[state.phase][0]);draw();
    tabs.querySelector('[aria-pressed=true]').focus();
  };
  for(const [selector,open] of [['[data-local-expand]',true],['[data-local-collapse]',false]]){
    detail.querySelector(selector).onclick=()=>{if(open){for(const entry of nodes.values())if(entry.children.length)state.expanded.add(entry.key)}else state.expanded.clear();state.term=search.value='';draw()};
  }
  select(nodes.get(state.selected)||roots[state.phase][0]);draw();
}
document.addEventListener('standard:refresh',event=>{
 const detail=q('#standardDetail');
 if(detail&&!detail.hidden&&detail.dataset.standardId===event.detail)void openStandard(event.detail);
});
async function openStandard(id){try{const b=await api('/api/standards/'+id);const s=b.standard;const detail=q('#standardDetail');const editable=s.scope==='tenant'&&canManageModels&&!b.protected;detail.dataset.readOnly=String(!editable);detail.dataset.standardId=id;detail.hidden=false;const listCard=q('#standardList').closest('.card');if(listCard)listCard.hidden=true;
let back=q('#standardBack');
if(!back){
 back=document.createElement('button');back.id='standardBack';back.type='button';back.className='secondary';back.textContent='Voltar ao Banco de Normas';detail.before(back);
}
back.hidden=false;back.onclick=()=>{
 for(const form of detail.querySelectorAll('form'))if(!window.ioForms.discard(form))return;
 detail.hidden=true;back.hidden=true;if(listCard)listCard.hidden=false;qa('[data-standard-open]').find(el=>el.dataset.standardOpen===id)?.focus()};
detail.tabIndex=-1;
requestAnimationFrame(()=>{detail.focus();detail.scrollIntoView({block:'start'})});q('#standardDetail').innerHTML='<h2>'+esc(s.code)+' — '+esc(s.name)+'</h2><p>'+esc(s.description||'Sem descrição.')+'</p><p class="muted">Versão '+esc(s.version)+' · '+esc(s.status==='active'?'Ativa':s.status==='inactive'?'Inativa':s.status||'—')+' · '+esc(s.scope!=='tenant'?'Consulta do modelo':'Modelo normativo')+'</p>'+(editable?'<form id="standardMetaEdit" class="form-grid"><h3>Metadados do modelo</h3><input name="code" value="'+esc(s.code)+'" required><input name="name" value="'+esc(s.name)+'" required><input name="version" type="number" min="1" value="'+esc(s.version||1)+'" required><select name="status"><option value="active" '+(s.status==='active'?'selected':'')+'>Ativa</option><option value="inactive" '+(s.status==='inactive'?'selected':'')+'>Inativa</option></select><input name="validFrom" type="date" value="'+esc(s.valid_from||'')+'"><textarea name="description" placeholder="Descrição">'+esc(s.description||'')+'</textarea><button type="submit">Salvar metadados e criar nova versão</button></form><p id="standardMetaMessage" class="notice"></p><form id="phaseCreate"><h3>Adicionar fase</h3><label>Nome da fase<input name="name" required></label><button>Adicionar fase</button></form><p id="phaseMessage" class="notice"></p>':'')+'<div data-local-phases></div><button type="button" class="secondary" data-local-toggle aria-expanded="true" aria-controls="standard-workspace">Recolher estrutura</button><div id="standard-workspace" class="standard-workspace"><aside class="standard-outline" aria-label="Estrutura hierárquica da norma"><details class="standard-more"><summary>Ações da estrutura</summary><button type="button" class="secondary" data-local-expand>Expandir tudo</button> <button type="button" class="secondary" data-local-collapse>Recolher tudo</button></details><label>Buscar na estrutura<input type="search" data-local-search placeholder="Nome, código ou descrição"></label><div role="navigation" aria-label="Elementos desta fase" data-local-tree></div></aside><div data-tree-divider role="separator" tabindex="0" aria-label="Largura da árvore" aria-orientation="vertical" aria-valuemin="26" aria-valuemax="55"></div><div class="standard-context"><div data-local-selected></div><div id="nodeEditor"></div></div></div>'+(editable?'<button class="danger" id="standardArchive">Arquivar norma</button>':'');

if(editable){
 const controls=document.createElement('details');controls.className='standard-more';controls.innerHTML='<summary>Ações do modelo</summary>';
 const first=detail.querySelector('#standardMetaEdit');first.before(controls);
 for(const selector of ['#standardMetaEdit','#standardMetaMessage','#phaseCreate','#phaseMessage','#standardArchive'])controls.append(detail.querySelector(selector));
}
if(q('#standardMetaEdit')){
 const meta=q('#standardMetaEdit'),toggle=document.createElement('button');
 toggle.type='button';toggle.textContent='Editar';toggle.setAttribute('aria-controls',meta.id);toggle.setAttribute('aria-expanded','false');meta.hidden=true;
 for(const [field,label] of Object.entries({code:'Código',name:'Nome da norma',version:'Versão',status:'Situação',validFrom:'Início da vigência',description:'Descrição'})){
 const input=meta.elements.namedItem(field);
 const wrapper=document.createElement('label');
 wrapper.textContent=label+(input.required?' *':'');
 input.before(wrapper);wrapper.append(input);
 }
 meta.before(toggle);toggle.onclick=()=>{if(!meta.hidden&&!window.ioForms.discard(meta))return;
 meta.hidden=!meta.hidden;toggle.textContent=meta.hidden?'Editar':'Cancelar edição';toggle.setAttribute('aria-expanded',String(!meta.hidden));if(meta.hidden)meta.reset();else meta.querySelector('input').focus()};
}
if(q('#standardMetaEdit'))q('#standardMetaEdit').onsubmit=window.ioForms.guarded(async e=>{e.preventDefault();const button=e.target.querySelector('button');button.disabled=true;try{await api('/api/standards/'+s.id,{method:'PATCH',body:JSON.stringify(Object.fromEntries(new FormData(e.target)))});window.ioForms.clean(e.target);await openStandard(s.id);await list();show(q('#standardMetaMessage'),'Dados da norma salvos.','notice success')}catch(error){show(q('#standardMetaMessage'),error.message||'Não foi possível salvar os metadados.','notice error')}finally{button.disabled=false}});
if(q('#phaseCreate'))q('#phaseCreate').onsubmit=window.ioForms.guarded(async e=>{e.preventDefault();const button=e.target.querySelector('button');button.disabled=true;try{await api('/api/standards/'+s.id+'/phases',{method:'POST',body:JSON.stringify(Object.fromEntries(new FormData(e.target)))});window.ioForms.clean(e.target);show(q('#phaseMessage'),'Fase adicionada.','notice success');await openStandard(s.id)}catch(e){show(q('#phaseMessage'),e.message||'Não foi possível adicionar a fase.','notice error')}finally{button.disabled=false}});
if(q('#standardArchive')&&canManageModels){
  const remove=document.createElement('button');
  remove.type='button';remove.className='danger';remove.textContent='Excluir norma';
  q('#standardArchive').after(remove);
  remove.onclick=async()=>{
    if(remove.disabled||!confirm('Excluir “'+s.name+'”? Normas com vínculos só podem ser arquivadas.'))return;
    remove.disabled=true;
    try{
      const result=await api('/api/standards/'+encodeURIComponent(s.id),{method:'DELETE'});
      if(result.removed!==s.id)throw Error('Exclusão não confirmada.');
      detail.hidden=true;back.hidden=true;if(listCard)listCard.hidden=false;feedback.textContent='Norma excluída. O histórico foi preservado.';await list();
    }catch(e){show(q('#standardMetaMessage')||feedback,e.message,'notice error')}
    finally{remove.disabled=false}
  };
}
if(q('#standardArchive'))q('#standardArchive').onclick=async()=>{if(!confirm('Arquivar esta norma?'))return;try{await api('/api/standards/'+s.id+'/archive',{method:'POST'});show(q('#standardMessage'),'Norma arquivada.','notice success');q('#standardBack')?.click();await list()}catch(e){show(q('#standardMessage'),'Não foi possível arquivar a norma.','notice error')}};
const bindActions=()=>{qa('[data-node-add]').forEach(button=>button.onclick=()=>{const [parentType,parentId]=button.dataset.nodeAdd.split(':');const child=parentType==='phases'?'clauses':parentType==='clauses'?'requirements':parentType==='requirements'?'items':'tasks';const form=childForms[child];q('#nodeEditor').innerHTML='<h3>Adicionar '+form.label+'</h3><form id="nodeCreate">'+form.fields+'<input name="description" placeholder="Descrição"><input name="sortOrder" type="number" min="1" value="1" required><button type="button" class="secondary" data-local-cancel>Cancelar</button><button>Salvar</button></form><p id="nodeMessage" class="notice"></p>';q('#nodeCreate').onsubmit=window.ioForms.guarded(async e=>{e.preventDefault();const b=e.target.querySelector('button');b.disabled=true;try{await api('/api/standards/'+s.id+'/'+form.endpoint+'/'+parentId,{method:'POST',body:JSON.stringify(Object.fromEntries(new FormData(e.target)))});window.ioForms.clean(e.target);show(q('#nodeMessage'),form.label+' adicionado.','notice success');await openStandard(s.id)}catch(error){show(q('#nodeMessage'),error.message||'Não foi possível adicionar.','notice error')}finally{b.disabled=false}})});
qa('[data-node-add-document]').forEach(button=>button.onclick=()=>{const form=childForms.documents;const parentId=button.dataset.nodeAddDocument;q('#nodeEditor').innerHTML='<h3>Adicionar documento esperado</h3><form id="nodeCreate">'+form.fields+'<input name="description" placeholder="Descrição"><input name="sortOrder" type="number" min="1" value="1" required><button type="button" class="secondary" data-local-cancel>Cancelar</button><button>Salvar</button></form><p id="nodeMessage" class="notice"></p>';q('#nodeCreate').onsubmit=window.ioForms.guarded(async e=>{e.preventDefault();const b=e.target.querySelector('button');b.disabled=true;try{await api('/api/standards/'+s.id+'/documents/'+parentId,{method:'POST',body:JSON.stringify(Object.fromEntries(new FormData(e.target)))});window.ioForms.clean(e.target);show(q('#nodeMessage'),'Documento esperado adicionado.','notice success');await openStandard(s.id)}catch(error){show(q('#nodeMessage'),error.message||'Não foi possível adicionar.','notice error')}finally{b.disabled=false}})});
qa('[data-node-edit]').forEach(button=>button.onclick=()=>{const [type,id]=button.dataset.nodeEdit.split(':');q('#nodeEditor').innerHTML='<p class="notice">Edite o elemento selecionado. Arquivar preserva o histórico e o remove das novas implantações.</p><form id="nodeEdit"><input name="title" placeholder="Nome ou título" value="'+esc(button.dataset.nodeTitle)+'" required><input name="sortOrder" type="number" min="1" value="'+esc(button.dataset.nodeOrder||1)+'" required><select name="status"><option value="active" '+(button.dataset.nodeStatus==='active'?'selected':'')+'>Ativo</option><option value="inactive" '+(button.dataset.nodeStatus==='inactive'?'selected':'')+'>Inativo</option><option value="archived">Arquivado</option></select><button type="button" class="secondary" data-local-cancel>Cancelar</button><button>Salvar alteração</button></form><p id="nodeMessage" class="notice"></p>';q('#nodeEdit').onsubmit=window.ioForms.guarded(async e=>{e.preventDefault();const save=e.target.querySelector('button');save.disabled=true;try{await api('/api/standards/nodes/'+type+'/'+id,{method:'PATCH',body:JSON.stringify(Object.fromEntries(new FormData(e.target)))});window.ioForms.clean(e.target);show(q('#nodeMessage'),'Elemento atualizado e versionado.','notice success');await openStandard(s.id)}catch(error){show(q('#nodeMessage'),error.message||'Não foi possível atualizar.','notice error')}finally{save.disabled=false}})});
};
localWorkspace(detail,s,editable,bindActions);
}catch(e){show(q('#standardMessage'),'Não foi possível abrir a norma.','notice error')}}
window.addEventListener('integralone:section-open',event=>{if(event.detail==='standards'&&window.__ioBootstrapReady)void list()});q('#standardCreate')?.addEventListener('submit',window.ioForms.guarded(async e=>{e.preventDefault();const b=e.target.querySelector('button');b.disabled=true;try{await api('/api/standards',{method:'POST',body:JSON.stringify(Object.fromEntries(new FormData(e.target)))});window.ioForms.clean(e.target);show(q('#standardMessage'),'Norma criada.','notice success');e.target.reset();await list()}catch(e){show(q('#standardMessage'),e.message||'Não foi possível criar a norma.','notice error')}finally{b.disabled=false}}));const standardSearch=q('#standardSearch')||q('#standard-search');standardSearch?.addEventListener('input',list);q('#standardRefresh')?.addEventListener('click',list);
})();</script>`;
