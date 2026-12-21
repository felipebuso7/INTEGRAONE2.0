// Mounted inside the authenticated standards page. Only persisted data comes from the RPC.
export function mountGlobalCatalog({root,api,esc,refresh}) {
  const box=document.createElement('div');
  box.id='gi-catalog';
  (root.querySelector('p.muted')||root.querySelector('h1')).after(box);
  box.innerHTML=`<style>
    #gi-catalog{overflow-wrap:anywhere;margin-block:12px}
    #gi-catalog summary{cursor:pointer;padding:10px 0}
    #gi-catalog details{border-bottom:1px solid #ccd9de}
    #gi-catalog details details{margin-inline-start:clamp(4px,1vw,16px)}
    #gi-catalog .tools{display:flex;flex-wrap:wrap;align-items:end;gap:8px;margin:12px 0}
    #gi-catalog dialog{width:min(700px,94vw);max-height:90dvh;border:1px solid #b9c9cf;border-radius:8px;padding:20px;overflow:auto}
    #gi-catalog dialog::backdrop{background:#102b3980}
    #gi-catalog form{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(245px,100%),1fr));gap:14px}
    #gi-catalog label{display:grid;gap:4px;min-width:0}
    #gi-catalog :is(input,textarea,select){width:100%;min-width:0}
    #gi-catalog :is(textarea,button){height:auto;white-space:normal}
    #gi-catalog .wide{grid-column:1/-1}
    #gi-catalog :focus-visible{outline:2px solid #087477;outline-offset:3px}
    #gi-catalog [hidden]{display:none!important}
    #gi-catalog .entry{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;padding-block:10px;border-bottom:1px solid #d6dfe2}
    #standards.gi-global > :not(.io-heading-row,h1,p.muted,#gi-catalog),#standards.gi-global .iso-actions{display:none!important}
    #gi-catalog [aria-pressed]{margin-right:6px}
    #gi-catalog [aria-pressed=false]{background:white;color:#096550;border:1px solid #a2bcb5}
    #gi-catalog .entry{padding:14px 16px;background:white;border-bottom:1px solid #dbe7e4}
    #gi-catalog .entry strong{flex:1 1 240px}
    #gi-catalog .tools [data-do=create]{background:#096550;color:white}
    #standards #standardDetail:focus{outline:none}
  </style><button type="button" id="gi-open" hidden>Modelos globais</button><button type="button" class="secondary" id="gi-local" hidden>Modelos da empresa</button>
  <p role="status"></p><div id="gi-work"></div>
  <dialog aria-labelledby="gi-heading"><h2 id="gi-heading"></h2><form></form><p role="alert"></p></dialog>`;
  const find=s=>box.querySelector(s), panel=find('#gi-work'), msg=find('[role=status]'), dialog=find('dialog'), form=find('form'), open=find('#gi-open');
  const states={active:'Ativa',inactive:'Inativa',archived:'Arquivada',draft:'Rascunho',published:'Publicada',withdrawn:'Retirada'};
  const types={phase:'Fase',clause:'Cláusula',criterion:'Critério',requirement:'Requisito',subrequirement:'Subrequisito'};
  const responses={text:'Texto',number:'Número',date:'Data',selection:'Seleção',checklist:'Checklist',upload:'Upload',external_link:'Link',text_evidence:'Texto e evidência',document_approval:'Documento e aprovação',indicator:'Indicador numérico',justification:'Resposta com justificativa'};
  const actions={checklist_import:'Importação do checklist',create:'Cadastrar modelo',new:'Nova versão em branco',save:'Editar',duplicate:'Duplicar como rascunho',publish:'Publicar versão',withdraw:'Retirar de circulação',archive:'Arquivar modelo',deactivate:'Inativar modelo',remove:'Excluir modelo',adopt:'Usar na empresa atual',node:'Salvar estrutura',import:'Importação',baseline_103:'Estrutura anterior à revisão',draft_103:'Jornada de dez fases',award_104:'Cadastro do programa'};
  const kinds={standard:'Norma',award:'Programa de premiação'};
  const btn=(a,label,value='')=>`<button type="button" class="secondary" data-do="${a}" data-value="${esc(value)}">${esc(label)}</button>`;
  const options=(dict,v)=>Object.entries(dict).map(([k,t])=>`<option value="${esc(k)}" ${String(v)===k?'selected':''}>${esc(t)}</option>`).join('');
  let epoch=0,busy=false,record,version,context,request,baseline,rows,authorized=false;
  const call=(action,data={})=>api('/api/global-catalog',{method:'POST',body:JSON.stringify({action,data})});
  const local=find('#gi-local');
  function mode(global){
    root.classList.toggle('gi-global',global);
    local.hidden=open.hidden=!authorized;
    open.setAttribute('aria-pressed',String(global));
    local.setAttribute('aria-pressed',String(!global));
    if(!global){panel.replaceChildren();msg.textContent=''}
  }
  local.onclick=()=>{if(!busy){epoch++;mode(false)}};
  function clear(){
    epoch++; authorized=false; mode(false); panel.replaceChildren(); msg.textContent='';
    record=version=context=request=rows=null; dialog.close(); form.replaceChildren();
  }
  async function access(admin){
    if(admin&&authorized)return;
    clear();
    if(!admin)return;
    const turn=epoch;
    try{const result=await call('access');if(turn===epoch){authorized=result.editor===true;mode(authorized);if(authorized)await load()}}
    catch(e){if(turn===epoch)msg.textContent=e.message||'Não foi possível conferir o acesso ao catálogo.'}
  }
  async function load(id,selected){
    if(!authorized||busy)return;
    const turn=++epoch;
    msg.textContent='Carregando catálogo…';panel.replaceChildren();
    try{
      const {result}=await call(id?'get':'list',{model:id});
      if(turn!==epoch)return;
      msg.textContent='';
      if(!id){
        record=version=context=null;
        panel.innerHTML=`<p>Publicações disponíveis para todas as empresas. Rascunhos restritos à G Integral.</p>
        <div class="tools">${btn('create',actions.create)}<label>Busca<input type="search"></label><label>Situação<select>${options({'':'Todas',active:'Ativa',inactive:'Inativa',archived:'Arquivada'})}</select></label></div><div id="gi-results"></div>`;
        const filter=()=>{find('#gi-results').innerHTML=result.filter(m=>(!find('#gi-work select').value||m.status===find('#gi-work select').value)&&(m.code+' '+m.name).toLowerCase().includes(find('#gi-work input').value.toLowerCase())).map(m=>`<div class="entry"><strong>${esc(m.name)}</strong> ${esc(m.code)} · ${states[m.status]} ${btn('get','Visualizar',m.id)}</div>`).join('')||'<p>Nenhum modelo encontrado.</p>'};
        find('#gi-work input').oninput=filter;find('#gi-work select').onchange=filter;filter();return;
      }
      record=result;version=result.versions.find(x=>x.id===selected)||result.versions[0];
      context={model:id,edition:version?.id,lock:version?.lock_number};
      rows=record.nodes.filter(x=>x.edition===version?.id);
      render();
    }catch(e){if(turn===epoch){msg.textContent=e.message||'Erro ao abrir o catálogo.';panel.innerHTML=btn('list','Voltar ao catálogo')}}
  }
  function render(){
    const s=record.model,v=version,editable=s.status!=='archived',draft=editable&&v?.state==='draft';
    const imported=rows.filter(n=>n.kind==='requirement'&&n.source.startsWith('checklist-auditoria-interna-iso-9001.xlsx'));
    const groups=rows.filter(c=>c.kind==='clause'&&imported.some(n=>n.parent===c.id))
      .sort((a,b)=>a.title.localeCompare(b.title,'pt-BR',{numeric:true}));
    const tree=parent=>rows.filter(x=>x.parent===parent).map(n=>{
      const next={phase:v.kind==='award'?'criterion':'clause',clause:'requirement',criterion:'requirement',requirement:'subrequirement'}[n.kind];
      return `<details data-gi-node="${esc(n.id)}"><summary>${n.position} · ${types[n.kind]} — ${esc(n.title)}${n.enabled?'':' (inativo)'}</summary>
      <p>${esc(n.summary)}</p>${(n.responsible||n.kind.endsWith('requirement'))?`<p>${esc(n.responsible||'Responsável a definir')} · ${responses[n.response]} · ${n.mandatory?'Obrigatório':'Opcional'} · ${n.deadline??'Prazo a definir'} dias</p><p>${esc(n.interpretation)}</p><p>Evidência — ${esc(n.evidence||"Definir na revisão técnica")}</p><p>Validação — ${esc(n.acceptance)}</p><p>Periodicidade — ${({none:'Na abertura',monthly:'Mensal',quarterly:'Trimestral',semiannual:'Semestral',annual:'Anual',custom:'Personalizada'})[n.frequency]||'A definir'}</p>
      <p>Depende de — ${esc(rows.find(x=>x.id===n.dependency)?.title||'Sem pré-requisito')}</p>
      <p>${esc(n.note)}</p><p>Fonte — ${esc(n.source)}</p>`:''}
      ${draft?btn('edit','Editar',n.id)+(next?btn(next,'Adicionar '+types[next].toLowerCase(),n.id):''):''}${tree(n.id)}</details>`;
    }).join('');
    const operation=a=>btn(a,actions[a]);
    panel.innerHTML=`<div class="tools">${btn('list','Voltar ao catálogo')}</div>
    <h2 tabindex="-1">${esc(s.code)} · ${esc(v?.title||s.name)}</h2><p>${states[s.status]} · ${kinds[v?.kind]||'Modelo'} global</p>
    <div class="tools">${v?'<label>Versão<select id="gi-version">'+options(Object.fromEntries(record.versions.map(x=>[x.id,'v'+x.revision+' · '+states[x.state]])),v.id)+'</select></label>':''}
    ${draft?operation('save')+operation('publish'):''}
    ${editable&&!record.versions.some(x=>x.state==='draft')?operation('new')+(v?operation('duplicate'):''):''}
    ${v?.state==='published'?operation('withdraw'):''}</div>
    <p>${esc(v?.summary||'Defina o escopo do modelo.')}</p><p>${esc(v?.source)} ${esc(v?.notice)} ${esc(v?.notice_date)}</p>
    ${imported.length?`<section aria-label="Cobertura do checklist"><h3>Cobertura do checklist</h3>
    <p>${imported.length} perguntas · ${groups.length} grupos · ${imported.filter(n=>n.enabled).length} ativas</p>
    <p>${s.code==='ISO 9001:2015'?'A fonte não cobre 9.2. Revisar as reclassificações de 9.3.3 e 10.2 e a emenda de 2024.':'Preparação para transição. Confirmar referências na edição oficial.'}</p>
    <div class="tools"><label>Buscar pergunta<input type="search" id="gi-question"></label>
    <label>Cláusula<select id="gi-clause"><option value="">Todas</option>${groups.map(g=>'<option value="'+esc(g.id)+'">'+esc(g.title)+' ('+imported.filter(n=>n.parent===g.id).length+')</option>').join('')}</select></label></div>
    <p id="gi-count" role="status"></p></section>`:''}
    <h3>Estrutura</h3>${draft?btn('phase','Adicionar fase'):''}${tree(null)||'<p>Sem fases nesta versão.</p>'}
    <details><summary>Histórico de alterações</summary>${record.history.map(h=>'<p>'+new Date(h.at).toLocaleString('pt-BR')+' · '+esc(actions[h.action]||h.action)+' '+esc(h.title)+' '+(h.revision?'v'+h.revision:'')+'</p>').join('')}</details>
    <div class="tools">${editable?(s.status==='active'?operation('deactivate'):'')+operation('archive')+operation('remove'):''}</div>`;
    if(v)find('#gi-version').onchange=e=>load(s.id,e.target.value);
    if(imported.length){
      const search=find('#gi-question'),filter=find('#gi-clause');
      const update=()=>{
        const term=search.value.trim().toLocaleLowerCase('pt-BR');
        const matches=imported.filter(n=>(!filter.value||n.parent===filter.value)&&
          (n.title+' '+n.summary+' '+n.evidence).toLocaleLowerCase('pt-BR').includes(term));
        const active=Boolean(term||filter.value),visible=new Set(matches.map(n=>n.id));
        const parents=new Map(rows.map(n=>[n.id,n.parent]));
        for(const id of visible)if(parents.get(id))visible.add(parents.get(id));
        panel.querySelectorAll('[data-gi-node]').forEach(el=>{
          const id=el.dataset.giNode;
          el.hidden=active&&!visible.has(id);
          el.open=active&&!el.hidden&& !matches.some(n=>n.id===id);
        });
        find('#gi-count').textContent=active?(matches.length?matches.length+' pergunta(s) encontrada(s)':'Nenhuma pergunta encontrada.'):'';
      };
      search.oninput=filter.onchange=update;
    }
    find('#gi-work h2').focus();
  }
  function edit(a,value='',adoption){
    const n=a==='edit'?rows.find(x=>x.id===value):null,kind=n?.kind||a;
    const node=Object.hasOwn(types,kind), op=node?'node':a;
    const obj=n||(node?{}:version)||{};
    const field=(name,label,type='text',required=true,defaultValue='')=>{
      const v=obj[name]??defaultValue,attrs='name="'+name+'" '+(required?'required':'');
      return '<label class="'+(type==='area'?'wide':'')+'">'+label+(required?' *':'')+(typeof type==='object'?'<select '+attrs+'>'+options(type,v)+'</select>':type==='area'?'<textarea rows="3" '+attrs+'>'+esc(v)+'</textarea>':'<input '+attrs+' type="'+type+'" value="'+esc(v)+'" '+(type==='number'?'min="'+(name==='position'?1:0)+'" max="'+(name==='position'?100000:3650)+'"':'')+'>')+'</label>';
    };
    request={op,data:adoption||{...context}};
    let fields='';
    if(node){
      const parent=n?.parent||value||null;
      request.data={...context,id:n?.id||null,kind,parent,summary:'',interpretation:'',evidence:'',responsible:'',frequency:'none',response:'text',mandatory:true,choices:'',note:'',acceptance:'',source:'',dependency:null,deadline:null};
      fields=field('title','Título')+field('position','Ordem','number',true,1+Math.max(0,...rows.filter(x=>x.parent===parent).map(x=>x.position)))+field('enabled','Situação',{true:'Ativo',false:'Inativo'},true,true);
      if(kind.endsWith('requirement')){
        fields+=field('summary','Descrição resumida','area')+field('interpretation','Interpretação operacional','area')+field('response','Tipo de resposta',responses)+field('mandatory','Obrigatoriedade',{true:'Obrigatório',false:'Opcional'},true,true)+field('choices','Opções, uma por linha para seleção ou checklist','area',false)+field('responsible','Perfil responsável')+field('deadline','Prazo em dias','number')+field('frequency','Revisão',{none:'Sem repetição',monthly:'Mensal',quarterly:'Trimestral',semiannual:'Semestral',annual:'Anual',custom:'Conforme orientação técnica'})+field('dependency','Depende de',{'':'Sem dependência',...Object.fromEntries(rows.filter(x=>x.enabled&&x.kind.endsWith('requirement')&&x.id!==n?.id).map(x=>[x.id,x.title]))},false)+field('evidence','Evidência esperada')+field('acceptance','Critério de aprovação','area')+field('source','Fonte ou referência','text',true,version.source)+field('note','Observação técnica','area',false);
      }
    }else if(a==='create'||a==='save'){
      fields=(a==='create'?field('code','Código'):'')+field('kind','Categoria',kinds)+field('title','Título');
      if(a==='save')fields+=field('summary','Finalidade e escopo','area')+field('source','Fonte e edição')+field('notice','Edital da premiação','text',false)+field('notice_date','Data do edital','date',false);
    }else{
      if(a==='new')request.data.kind=version?.kind||'standard';
      fields='<p class="wide">'+esc(adoption?.name||record.model.name)+' · '+esc(actions[a])+'? '+esc(({publish:'A versão ficará disponível a todas as empresas e substituirá a anterior.',remove:'A exclusão lógica só é aceita sem vínculos.',archive:'Não será possível editar este modelo.',adopt:'Cria uma cópia protegida na empresa ativa.'})[a])+'</p>';
    }
    find('#gi-heading').textContent=node?types[kind]:actions[a];find('[role=alert]').textContent='';
    form.innerHTML=fields+'<div class="wide tools">'+btn('cancel','Cancelar')+'<button type="submit">'+(fields.includes('<label')?'Salvar':esc(actions[a]))+'</button></div>';
    baseline=new URLSearchParams(new FormData(form)).toString();dialog.showModal();
  }
  function cancel(){if(!busy&&(baseline===new URLSearchParams(new FormData(form)).toString()||confirm('Descartar alterações não salvas?')))dialog.close()}
  dialog.oncancel=e=>{e.preventDefault();cancel()};
  box.onclick=e=>{
    const b=e.target.closest('button[data-do]');if(!b||busy)return;
    const {do:a,value}=b.dataset;
    if(a==='cancel')return cancel();
    if(a==='close'){panel.replaceChildren();open.focus();return}
    if(a==='get'||a==='list')return load(value);
    edit(a,value);
  };
  form.onsubmit=async e=>{
    e.preventDefault();if(busy)return;
    const turn=epoch,submit=form.querySelector('[type=submit]'),label=submit.textContent;
    const data={...request.data,...Object.fromEntries(new FormData(form))};
    if(request.op==='node'){
      data.dependency||=null;
      if(['selection','checklist'].includes(data.response)&&!data.choices.trim()){find('[role=alert]').textContent='Preencha as opções disponíveis.';form.elements.choices.focus();return}
    }
    busy=true;submit.disabled=true;submit.textContent='Salvando…';
    try{
      const {result}=await call(request.op,data);
      if(turn!==epoch)return;
      busy=false;dialog.close();
      if(request.op==='adopt'){await refresh();msg.textContent='Modelo disponível na empresa.';return}
      await load(request.op==='remove'?null:result.id,result.edition);
      if(!msg.textContent)msg.textContent='Alteração salva.';
    }catch(err){if(turn===epoch)find('[role=alert]').textContent=err.message||'Erro ao salvar. Tente novamente.'}
    finally{busy=false;submit.disabled=false;submit.textContent=label}
  };
  open.onclick=()=>{mode(true);load()};
  window.addEventListener('integralone:logout-start',clear);
  window.addEventListener('integralone:bootstrap-start',clear);
  window.addEventListener('integralone:unauthenticated',clear);
  return {access,view:id=>{if(!authorized)return false;mode(true);load(id);return true},adopt:s=>edit('adopt','',{model:s.id,name:s.name,revision:s.version})};
}
