// Mounted inside the authenticated standards page. Only persisted data comes from the RPC.
export function mountGlobalCatalog({root,api,esc,refresh}) {
  const box=document.createElement('div');
  box.id='gi-catalog';
  (root.querySelector('p.muted')||root.querySelector('h1')).after(box);
  box.innerHTML=`<style>
    #gi-catalog{overflow-wrap:anywhere;margin-block:12px}
    #gi-catalog [hidden]{display:none!important}
    #gi-catalog [aria-pressed=true]{background:#103832;color:white}
    #gi-catalog article{padding:12px 0}
    #gi-catalog details p{white-space:pre-line}
    #gi-catalog summary{cursor:pointer;padding:10px 0}
    #gi-catalog details{border-bottom:1px solid #ccd9de}
    #gi-catalog details details{margin-inline-start:clamp(4px,1vw,16px)}
    #gi-catalog .tools{display:flex;flex-wrap:wrap;align-items:end;gap:8px;margin:12px 0}
    #gi-catalog dialog{width:min(700px,94vw);max-height:90dvh;border:1px solid #b9c9cf;border-radius:8px;padding:20px;overflow:auto}
    #gi-catalog dialog.gi-node-editor{margin:0 0 0 auto;inset:0 0 0 auto;width:min(640px,100vw);max-width:100vw;height:100dvh;max-height:100dvh;border-radius:0}
    #gi-catalog dialog::backdrop{background:#102b3980}
    #gi-catalog form{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(245px,100%),1fr));gap:14px}
    #gi-catalog label{display:grid;gap:4px;min-width:0}
    #gi-catalog :is(input,textarea,select){width:100%;min-width:0}
    #gi-catalog :is(textarea,button){height:auto;white-space:normal}
    #gi-catalog .wide{grid-column:1/-1}
    #gi-catalog :focus-visible{outline:2px solid #087477;outline-offset:3px}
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
  const types={phase:'Fase',clause:'Cláusula',criterion:'Critério',requirement:'Requisito',subrequirement:'Subrequisito',rite:'Rito'};
  const responses={text:'Texto',number:'Número',date:'Data',selection:'Seleção',checklist:'Checklist',upload:'Upload',external_link:'Link',text_evidence:'Texto e evidência',document_approval:'Documento e aprovação',indicator:'Indicador numérico',justification:'Resposta com justificativa'};
  const actions={seed_loaded:'Arquivo de catálogo carregado',seed_audit_plan:'Plano de auditoria de referência',asset:'Salvar material',import_file:'Importar XLSX ou CSV',library_review:"Revisão da biblioteca",checklist_import:'Importação do checklist',create:'Nova norma',new:'Nova versão em branco',save:'Editar',duplicate:'Duplicar versão como rascunho',copy:'Duplicar modelo',publish:'Publicar versão',withdraw:'Retirar de circulação',archive:'Arquivar modelo',deactivate:'Inativar modelo',remove:'Excluir modelo',adopt:'Usar na empresa atual',node:'Salvar estrutura',import:'Importação',baseline_103:'Estrutura anterior à revisão',draft_103:'Jornada de dez fases',award_104:'Cadastro do programa'};
  const kinds={standard:'Norma',award:'Programa de premiação'};
  const btn=(a,label,value='')=>`<button type="button" class="secondary" data-do="${a}" data-value="${esc(value)}">${esc(label)}</button>`;
  const options=(dict,v)=>Object.entries(dict).map(([k,t])=>`<option value="${esc(k)}" ${String(v)===k?'selected':''}>${esc(t)}</option>`).join('');
  const assetLabels={question:'Pergunta',evidence:'Evidência',document:'Documento'};
  let epoch=0,busy=false,record,version,context,request,baseline,rows,authorized=false;
  const call=(action,data={})=>api('/api/global-catalog',{method:'POST',body:JSON.stringify({action,data})});
  const local=find('#gi-local');
  function address(model,edition){
    const url=new URL(window.location.href);
    for(const [key,value] of [['modelo',model],['edicao',edition]]){
      if(value)url.searchParams.set(key,value);else url.searchParams.delete(key);
    }
    url.pathname='/normas';
    window.history.replaceState(window.history.state,'',url);
  }
  function selection(){
    const params=new URLSearchParams(window.location.search);
    const uuid=value=>/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(value||'')?value:null;
    return [uuid(params.get('modelo')),uuid(params.get('edicao'))];
  }
  function mode(global){
    root.classList.toggle('gi-global',global);
    local.hidden=open.hidden=!authorized;
    open.setAttribute('aria-pressed',String(global));
    local.setAttribute('aria-pressed',String(!global));
    if(!global){panel.replaceChildren();msg.textContent=''}
  }
  local.onclick=()=>{if(!busy){epoch++;address();mode(false)}};
  function clear(){
    epoch++; accessCheck=null; authorized=false; mode(false); panel.replaceChildren(); msg.textContent='';
    record=version=context=request=rows=null; dialog.close(); form.replaceChildren();
  }
  let accessCheck=null;
  async function access(admin){
    if(admin&&accessCheck) return accessCheck;
    if(admin&&authorized){
      const [model,edition]=selection();
      if(model&&record?.model.id!==model){mode(true);await load(model,edition);}
      return;
    }
    clear();
    if(!admin)return;
    const turn=epoch;
    const pending=(async()=>{
      try{const result=await call('access');if(turn===epoch){authorized=result.editor===true;mode(authorized);if(authorized)await load(...selection())}}
      catch(e){if(turn===epoch)msg.textContent=e.message||'Não foi possível conferir o acesso ao catálogo.'}
    })();
    accessCheck=pending;
    try{await pending}finally{if(accessCheck===pending)accessCheck=null}
  }
  async function load(id,selected,focusNode){
    if(!authorized||busy)return;
    const turn=++epoch;
    address(id,selected);
    msg.textContent='Carregando catálogo…';panel.replaceChildren();
    try{
      const {result}=await call(id?'get':'list',{model:id});
      if(turn!==epoch)return;
      msg.textContent='';
      if(!id){
        record=version=context=rows=null;
        panel.innerHTML=`<p>Publicações disponíveis para todas as empresas. Rascunhos restritos à G Integral.</p>
        <div class="tools">${btn('create',actions.create)}<label>Busca<input type="search"></label><label>Situação<select>${options({'':'Todas',active:'Ativa',inactive:'Inativa',archived:'Arquivada'})}</select></label></div><div id="gi-results"></div>`;
        const filter=()=>{find('#gi-results').innerHTML=result.filter(m=>(!find('#gi-work select').value||m.status===find('#gi-work select').value)&&(m.code+' '+m.name).toLowerCase().includes(find('#gi-work input').value.toLowerCase())).map(m=>`<div class="entry"><strong>${esc(m.name)}</strong> ${esc(m.code)} · ${states[m.status]}${m.revision?' · v'+esc(m.revision)+' '+esc(states[m.edition_status]||''):''} ${m.requirements!=null?'<span class="muted">'+esc(m.phases)+' fases · '+esc(m.complete)+' de '+esc(m.requirements)+' requisitos completos</span>':''} ${btn('get','Visualizar',m.id)}</div>`).join('')||'<p>Nenhum modelo encontrado.</p>'};
        find('#gi-work input').oninput=filter;find('#gi-work select').onchange=filter;filter();return;
      }
      record=result;version=result.versions.find(x=>x.id===selected)||result.versions[0];
      context={model:id,edition:version?.id,lock:version?.lock_number};
      address(id,version?.id);
      rows=record.nodes.filter(x=>x.edition===version?.id);
      render();
      if(focusNode){
        const detail=Array.from(panel.querySelectorAll('[data-gi-node]')).find(el=>el.dataset.giNode===focusNode);
        if(detail){
          for(let ancestor=detail;ancestor&&ancestor!==panel;ancestor=ancestor.parentElement){
            if(ancestor.tagName==='DETAILS')ancestor.open=true;
          }
          detail.querySelector('summary')?.focus();
        }
      }
    }catch(e){
      if(turn!==epoch)return;
      record=version=context=rows=null;
      msg.textContent=e.message||'Erro ao abrir o catálogo.';
      panel.innerHTML=btn('get','Tentar novamente',id||'')+btn('list','Voltar ao catálogo');
    }
  }
  function render(){
    const s=record.model,v=version,editable=s.status!=='archived',draft=editable&&v?.state==='draft';
    const requirements=rows.filter(n=>n.enabled&&n.kind.endsWith('requirement'));
    const complete=requirements.filter(n=>n.responsible&&n.acceptance&&n.evidence).length;
    const isAward=v?.kind==='award';
    const assets=(record.assets||[]).filter(asset=>asset.edition===v?.id);
    const questions=new Set(assets.filter(asset=>asset.kind==='question').map(asset=>asset.requirement));
    const byId=new Map(rows.map(node=>[node.id,node]));
    const coverageByPhase=new Map(rows.filter(node=>node.kind==='phase'&&node.enabled).map(node=>[node.id,{title:node.title,total:0,gaps:[]}]));
    for(const requirement of requirements){
      let parent=byId.get(requirement.parent);
      while(parent&&parent.kind!=='phase')parent=byId.get(parent.parent);
      const phase=coverageByPhase.get(parent?.id);
      if(!phase)continue;
      phase.total++;
      const missing=[
        [!questions.has(requirement.id),'Pergunta'],
        [!requirement.evidence?.trim(),'Evidência'],
        [!requirement.responsible?.trim(),'Responsável'],
        [!requirement.acceptance?.trim(),'Critério de aceite']
      ].filter(([absent])=>absent).map(([,label])=>label);
      if(missing.length)phase.gaps.push([requirement.title,missing.join(', ')]);
    }
    const coverageHtml='<details><summary>Cobertura por fase</summary>'+
      [...coverageByPhase.values()].map(phase=>'<section><h3>'+esc(phase.title)+'</h3><p>'+phase.total+
        ' requisitos ativos · '+phase.gaps.length+' com lacunas</p>'+
        (phase.gaps.length?'<ul>'+phase.gaps.map(([title,missing])=>'<li>'+esc(title)+' · '+esc(missing)+'</li>').join('')+'</ul>':'')+'</section>').join('')+'</details>';

    const lastChange=record.history[0]?.at;
    const title=v?.title||s.name;
    const subtitle=title.toLowerCase().startsWith(s.code.toLowerCase())?title:s.code+' · '+title;
    const imported=rows.filter(n=>n.kind==='requirement'&&n.source.startsWith('checklist-auditoria-interna-iso-9001.xlsx'));
    const groups=rows.filter(c=>c.kind==='clause'&&imported.some(n=>n.parent===c.id))
      .sort((a,b)=>a.title.localeCompare(b.title,'pt-BR',{numeric:true}));
    const nodeDetail=n=>{
      const next={phase:v.kind==='award'?'criterion':'clause',clause:'requirement',criterion:'requirement',requirement:'subrequirement'}[n.kind];
      const materials=(record.assets||[]).filter(a=>a.edition===v.id&&a.requirement===n.id);
      const materialActions=draft&&n.kind.endsWith('requirement')?Object.entries(assetLabels).map(([kind,label])=>btn('asset','Adicionar '+label.toLowerCase(),kind+':'+n.id)).join(''):'';
      return `<details data-gi-node="${esc(n.id)}"><summary>${n.position} · ${types[n.kind]} — ${esc(n.title)}${n.enabled?'':' (inativo)'}</summary>
      ${n.summary&&n.summary!==n.interpretation?'<p>'+esc(n.summary)+'</p>':''}${(n.responsible||(n.kind.endsWith('requirement')||n.kind==='rite'))?`<p>${esc(n.responsible||'Responsável a definir')} · ${responses[n.response]} · ${n.mandatory?'Obrigatório':'Opcional'} · ${n.deadline??'Prazo a definir'} dias</p><p>Aprovador — ${esc(n.approver||'A definir')}</p><p>${esc(n.interpretation)}</p><p>Evidência — ${esc(n.evidence||"Definir na revisão técnica")}</p><p>Validação — ${esc(n.acceptance)}</p><p>Periodicidade — ${({none:'Na abertura',monthly:'Mensal',quarterly:'Trimestral',semiannual:'Semestral',annual:'Anual',custom:'Personalizada'})[n.frequency]||'A definir'}</p>
      <p>Depende de — ${esc(rows.find(x=>x.id===n.dependency)?.title||'Sem pré-requisito')}</p>
      <p>${esc(n.note)}</p><p>Fonte — ${esc(n.source)}</p>`:''}
      ${materials.map(a=>'<p>'+assetLabels[a.kind]+' · '+esc(a.title)+(a.instructions?' · '+esc(a.instructions):'')+(draft?btn('asset','Editar '+assetLabels[a.kind].toLowerCase(),a.kind+':'+n.id+':'+a.id):'')+'</p>').join('')}${materialActions}
      ${draft?btn('edit','Editar',n.id)+(next?btn(next,'Adicionar '+types[next].toLowerCase(),n.id):'')+(n.kind==='requirement'?btn('rite','Adicionar rito',n.id):''):''}</details>`;
    };
    const operation=a=>btn(a,actions[a]);
    const hierarchy=()=>{
      const children=new Map();
      for(const node of rows){
        const peers=children.get(node.parent)||[];
        peers.push(node);
        children.set(node.parent,peers);
      }
      const branch=node=>{
        const descendants=children.get(node.id)||[];
        return '<li><details><summary>'+esc(types[node.kind]+' · '+node.title)+
          ' <span class="muted">'+(descendants.length?' · '+descendants.length+' filhos':'')+
          (node.enabled?'':' · Inativo')+'</span></summary>'+
          nodeDetail(node)+(descendants.length?'<ul>'+descendants.map(branch).join('')+'</ul>':'')+'</details></li>';
      };
      return '<details id="gi-tree"><summary>Árvore de fases e requisitos</summary><ul>'+
        (children.get(null)||[]).map(branch).join('')+'</ul></details>';
    };
    panel.innerHTML=`<div class="tools">${btn('list','Voltar ao catálogo')}</div>
    <h2 tabindex="-1">${esc(subtitle)}</h2><p>${states[s.status]} · ${kinds[v?.kind]||'Modelo'} global</p>
    <p class="muted">${isAward?'Programa de excelência · pontuação de referência nos critérios':'Modelo administrativo para novas implantações'}${draft?' · A VALIDAR':''}</p>
    <p><strong>${requirements.length}</strong> requisitos ativos · <strong>${complete} de ${requirements.length}</strong> com responsável, evidência e critério de aceite${lastChange?' · Última alteração em '+esc(new Date(lastChange).toLocaleDateString('pt-BR')):''}</p>
    ${coverageHtml}
    <div class="tools">${v?'<label>Versão<select id="gi-version">'+options(Object.fromEntries(record.versions.map(x=>[x.id,'v'+x.revision+' · '+states[x.state]])),v.id)+'</select></label>':''}
    ${draft?operation('save')+operation('publish')+operation('import_file'):''}
    ${editable&&v?operation('copy'):''}
    ${editable&&!record.versions.some(x=>x.state==='draft')?operation('new')+(v?operation('duplicate'):''):''}
    ${v?.state==='published'?operation('withdraw'):''}</div>
    <details><summary>Finalidade e referências</summary><p>${esc(v?.edition_label||'Edição da fonte a definir')}</p><p>${esc(v?.objective||'Defina o objetivo do modelo.')}</p><p>${esc(v?.summary||'Defina o escopo do modelo.')}</p><p>${esc(v?.source)} ${esc(v?.notice)} ${esc(v?.notice_date)}</p></details>
    ${imported.length?`<section aria-label="Cobertura do checklist"><h3>Cobertura do checklist</h3>
    <p>${imported.length} perguntas · ${groups.length} grupos · ${imported.filter(n=>n.enabled).length} ativas</p>
    <p>${s.code==='ISO 9001:2015'?'A fonte não cobre 9.2. Revisar as reclassificações de 9.3.3 e 10.2 e a emenda de 2024.':'Preparação para transição. Confirmar referências na edição oficial.'}</p>
    <div class="tools"><label>Buscar pergunta<input type="search" id="gi-question"></label>
    <label>Cláusula<select id="gi-clause"><option value="">Todas</option>${groups.map(g=>'<option value="'+esc(g.id)+'">'+esc(g.title)+' ('+imported.filter(n=>n.parent===g.id).length+')</option>').join('')}</select></label></div>
    <p id="gi-count" role="status"></p></section>`:''}
    <h3>Biblioteca de normas</h3>${draft?btn('phase','Adicionar fase'):''}<div class="tools"><label>Tipo<select id="gi-kind"><option value="">Todos</option>${options(types,'')}</select></label><label>Pesquisar na biblioteca<input type="search" id="gi-term"></label></div><div id="gi-grid"></div>${rows.length?hierarchy():''}
    <details><summary>Histórico de alterações</summary>${record.history.map(h=>'<p>'+new Date(h.at).toLocaleString('pt-BR')+' · '+esc(actions[h.action]||h.action)+' '+esc(h.title)+' '+(h.revision?'v'+h.revision:'')+'</p>').join('')}</details>
    <div class="tools">${editable?(s.status==='active'?operation('deactivate'):'')+operation('archive')+operation('remove'):''}</div>`;
    if(v)find('#gi-version').onchange=e=>load(s.id,e.target.value);
    const grid=find('#gi-grid'),term=find('#gi-term'),kind=find('#gi-kind')
    const parents=new Map(rows.map(n=>[n.id,n.title]))
    if(v && /^ISO 9001:(2015|2026)$/.test(s.code)){
      const tabs=['Visão geral','Requisitos','Banco de perguntas','Evidências','Modelos de documentos','Ritos','Histórico de versões']
      const history=grid.nextElementSibling, controls=term.closest('.tools'), heading=controls.previousElementSibling
      const intro=find('#gi-count')?.closest('section')
      const phase=find('[data-do="phase"]')
      const section=document.createElement('section')
      ;(intro||phase||controls).before(section)
      section.innerHTML='<nav aria-label="Biblioteca ISO 9001" class="tools">'+tabs.map((label,i)=>'<button type="button" class="secondary" data-section="'+i+'">'+label+'</button>').join('')+'</nav><div id="gi-summary"></div>'
      const buttons=section.querySelectorAll('button'), summary=find('#gi-summary')
      const meta=(n,key)=>n.note?.split('\n').find(line=>line.startsWith(key+': '))?.slice(key.length+2)||''
      const refs=rows.filter(n=>['clause','criterion'].includes(n.kind))
      const ref=n=>refs.find(c=>c.id===n.parent||c.id===n.id||c.id===rows.find(r=>r.id===n.parent)?.parent)
      const filter=(label,dict)=>{
        const el=document.createElement('label')
        el.innerHTML=label+'<select>'+options({'':'Todas',...dict},'')+'</select>'
        controls.append(el)
        return el.querySelector('select')
      }
      const clauseFilter=filter('Cláusula',Object.fromEntries(refs.map(c=>[c.id,c.title])))
      const byMeta=key=>filter(key,Object.fromEntries(rows.map(n=>meta(n,key)||'A definir').map(x=>[x,x])))
      const validation=byMeta('Validação'),scope=byMeta('Aplicabilidade')
      const edition=filter('Edição',{2015:'2015',2026:'Preparação 2026'})
      edition.options[0].remove()
      edition.value=s.code.slice(-4)
      edition.onchange=async()=>{
        const requestId=++epoch
        try{
          const {result}=await call('list')
          if(requestId!==epoch)return
          const other=result.find(x=>x.code==='ISO 9001:'+edition.value)
          if(!other)throw new Error('Edição indisponível.')
          await load(other.id)
        }catch(e){edition.value=s.code.slice(-4);msg.textContent=e.message}
      }
      let active=0
      const matches=n=>{
        if(active===2&&!n.kind.endsWith('requirement'))return false
        if(active===3&&!n.evidence)return false
        if(active===4&&!['upload','document_approval','text_evidence'].includes(n.response))return false
        if(active===5&&n.kind!=='rite'&&!meta(n,'Rito'))return false
        return (!clauseFilter.value||ref(n)?.id===clauseFilter.value)&&(!validation.value||(meta(n,'Validação')||'A definir')===validation.value)&&(!scope.value||(meta(n,'Aplicabilidade')||'A definir')===scope.value)
      }
      function show(page=0){
        const subset=rows.filter(n=>matches(n)&&(!kind.value||kind.value===n.kind)&&[n.title,n.summary,n.note,n.evidence,n.responsible,n.acceptance,ref(n)?.title].join(' ').toLowerCase().includes(term.value.trim().toLowerCase()))
        grid.innerHTML='<p role="status">'+(subset.length?subset.length+' itens encontrados':'Nenhum item para esta seleção.')+'</p>'+
          (active===4?'<p>Solicitações de documentos. A evidência sugerida não é um arquivo de modelo anexado.</p>':'')+
          subset.slice(page*10,page*10+10).map(n=>'<article><small>'+esc(ref(n)?.title||types[n.kind])+' · '+esc(meta(n,'Validação')||'A definir')+'</small>'+
            (active===5?'<strong> '+esc(meta(n,'Rito')||n.title)+'</strong>':active===3||active===4?'<strong> '+esc(n.evidence)+'</strong>':active===2?'<p>'+esc(meta(n,'Diagnóstico'))+'</p>':'')+nodeDetail(n)+'</article>').join('')
        for(const [label,target] of [['Anterior',page-1],['Próxima',page+1]]){
          if(target<0||target*10>=subset.length)continue
          const b=document.createElement('button')
          b.type='button';b.textContent=label;b.onclick=()=>{show(target);grid.tabIndex=-1;grid.focus()};grid.append(b)
        }
      }
      for(const el of [term,kind,clauseFilter,validation,scope])el.oninput=()=>show()
      if(intro)intro.querySelector('.tools').remove()
      function select(i){
        active=i
        buttons.forEach((b,k)=>b.setAttribute('aria-pressed',String(i===k)))
        history.hidden=i!==6;history.open=i===6
        if(intro)intro.hidden=i!==0
        controls.hidden=grid.hidden=i===0||i===6
        const tree=find('#gi-tree');
        if(tree)tree.hidden=i!==1
        if(phase)phase.hidden=i!==1
        if(heading.tagName==='H3')heading.hidden=true
        summary.innerHTML='<h3>'+tabs[i]+'</h3>'
        if(!i)summary.innerHTML+=refs.map(c=>'<p>'+esc(c.title)+' · '+rows.filter(n=>n.parent===c.id).length+' itens diretos</p>').join('')||'<p>Sem cláusulas cadastradas.</p>'
        term.value=kind.value=clauseFilter.value=validation.value=scope.value=''
        if(!grid.hidden)show()
      }
      buttons.forEach((b,i)=>{b.onclick=()=>select(i)})
      select(0)
      find('#gi-work h2').focus()
      return
    }
    const filters=document.createElement('nav');
    filters.className='tools';
    filters.setAttribute('aria-label','Explorar estrutura do modelo');
    const sections=[
      ['Estrutura',()=>true],
      ['Fases',n=>n.kind==='phase'],
      ['Ritos',n=>n.kind==='rite'],
      ['Requisitos',n=>n.kind.endsWith('requirement')],
      ['Evidências',n=>Boolean(n.evidence)],
      ['Responsáveis',n=>Boolean(n.responsible)]
    ];
    let scope=sections[0][1];
    const sectionButtons=sections.map(([label,predicate],index)=>{
      const button=document.createElement('button');
      button.type='button';
      button.className='secondary';
      button.textContent=label;
      button.setAttribute('aria-pressed',String(index===0));
      button.onclick=()=>{
        scope=predicate;
        for(const other of sectionButtons)other.setAttribute('aria-pressed',String(other===button));
        kind.value='';
        draw();
      };
      filters.append(button);
      return button;
    });
    grid.before(filters);
    function draw(page=0){
      const clause=find('#gi-clause')?.value,question=find('#gi-question')?.value.trim().toLowerCase()
      const filtered=rows.filter(n=>scope(n)&&(!kind.value||n.kind===kind.value)&&(!clause||n.parent===clause)&&
        (!question||imported.includes(n)&&(n.title+' '+n.summary+' '+n.evidence).toLowerCase().includes(question))&&
        (n.title+' '+n.summary+' '+(parents.get(n.parent)||'')).toLowerCase().includes(term.value.trim().toLowerCase()))
      if(find('#gi-count'))find('#gi-count').textContent=filtered.length+' itens encontrados'
      grid.innerHTML=filtered.length?'<div class="table-wrap"><table><thead><tr><th>Tipo</th><th>Grupo</th><th>Conteúdo e ações</th></tr></thead><tbody>'+filtered.slice(page*12,page*12+12).map(n=>'<tr><td>'+esc(types[n.kind])+'</td><td>'+esc(parents.get(n.parent)||'—')+'</td><td>'+nodeDetail(n)+'</td></tr>').join('')+'</tbody></table></div>':'<p>Nenhum item encontrado.</p>'
      if(filtered.length>12){
        const tools=document.createElement('div');tools.className='tools'
        for(const [label,offset] of [['Anterior',-1],['Próxima',1]]){
          const button=document.createElement('button');button.type='button';button.textContent=label
          button.disabled=page+offset<0||(page+offset)*12>=filtered.length
          button.onclick=()=>draw(page+offset);tools.append(button)
        }
        tools.append('Página '+(page+1)+' de '+Math.ceil(filtered.length/12));grid.append(tools)
      }
    }
    for(const input of [term,kind,find('#gi-question'),find('#gi-clause')])if(input)input.oninput=()=>draw()
    draw()
    find('#gi-work h2').focus();
  }
  function edit(a,value='',adoption){
    const n=a==='edit'?rows.find(x=>x.id===value):null,kind=n?.kind||a;
    const node=Object.hasOwn(types,kind), op=node?'node':a;
    const obj=n||(node||a==='copy'?{}:version)||{};
    const field=(name,label,type='text',required=true,defaultValue='')=>{
      const v=obj[name]??defaultValue,attrs='name="'+name+'" '+(required?'required':'');
      return '<label class="'+(type==='area'?'wide':'')+'">'+label+(required?' *':'')+(typeof type==='object'?'<select '+attrs+'>'+options(type,v)+'</select>':type==='area'?'<textarea rows="3" '+attrs+'>'+esc(v)+'</textarea>':'<input '+attrs+' type="'+type+'" value="'+esc(v)+'" '+(type==='number'?'min="'+(name==='position'?1:0)+'" max="'+(name==='position'?100000:3650)+'"':'')+'>')+'</label>';
    };
    request={op,data:adoption||{...context}};
    let fields='';
    if(node){
      const parent=n?n.parent:(value||null);
      request.data={...context,id:n?.id||null,kind,parent,summary:'',interpretation:'',evidence:'',responsible:'',approver:'',frequency:'none',response:'text',mandatory:true,choices:'',note:'',acceptance:'',source:'',dependency:null,deadline:null};
      fields=field('title','Título')+field('position','Ordem','number',true,1+Math.max(0,...rows.filter(x=>x.parent===parent).map(x=>x.position)))+field('enabled','Situação',{true:'Ativo',false:'Inativo'},true,true);
      if(kind.endsWith('requirement')||kind==='rite'){
        fields+=field('summary','Descrição resumida','area')+field('interpretation','Interpretação operacional','area')+field('response','Tipo de resposta',responses)+field('mandatory','Obrigatoriedade',{true:'Obrigatório',false:'Opcional'},true,true)+field('choices','Opções, uma por linha para seleção ou checklist','area',false)+field('responsible','Perfil responsável')+field('approver','Perfil aprovador','text',kind==='rite')+field('deadline','Prazo em dias','number')+field('frequency','Revisão',{none:'Sem repetição',monthly:'Mensal',quarterly:'Trimestral',semiannual:'Semestral',annual:'Anual',custom:'Conforme orientação técnica'})+field('dependency','Depende de',{'':'Sem dependência',...Object.fromEntries(rows.filter(x=>x.enabled&&x.kind.endsWith('requirement')&&x.id!==n?.id).map(x=>[x.id,x.title]))},false)+field('evidence','Evidência esperada')+field('acceptance','Critério de aprovação','area')+field('source','Fonte ou referência','text',true,version.source)+field('note','Observação técnica','area',false);
      }
    }else if(a==='asset'){
      const [assetKind,parent,id]=value.split(':');
      const existing=(record.assets||[]).find(item=>item.edition===version.id&&item.id===id);
      request.data={...context,kind:assetKind,parent,id:id||null};
      fields=field('title',assetLabels[assetKind],'text',true,existing?.title||'');
    }else if(a==='import_file'){
      fields='<label class="wide">Arquivo <input type="file" name="file" accept=".csv,.xlsx" required></label><p class="wide">Colunas obrigatórias: fase, clausula e requisito. Use conteúdo próprio ou autorizado. Os itens entram no rascunho como A VALIDAR.</p><div class="wide" data-import-preview role="status"></div>';
    }else if(a==='copy'){
      fields=field('code','Código do novo modelo')+field('title','Título do novo modelo','text',true,version.title+' (cópia)');
    }else if(a==='create'||a==='save'){
      fields=(a==='create'?field('code','Código'):'')+field('kind','Categoria',kinds)+field('title','Título');
      fields+=field('edition_label','Edição da fonte')+field('source','Fonte')+field('summary','Escopo','area')+field('objective','Objetivo','area');
      if(a==='save')fields+=field('notice','Edital da premiação','text',false)+field('notice_date','Data do edital','date',false);
    }else{
      if(a==='new')request.data.kind=version?.kind||'standard';
      fields='<p class="wide">'+esc(adoption?.name||record.model.name)+' · '+esc(actions[a])+'? '+esc(({publish:'A versão ficará disponível a todas as empresas e substituirá a anterior.',remove:'A exclusão lógica só é aceita sem vínculos.',archive:'Não será possível editar este modelo.',adopt:'Cria uma cópia protegida na empresa ativa.'})[a])+'</p>';
    }
    if(a==='publish')fields+='<label class="wide"><input type="checkbox" name="reviewed" value="true" required> Confirmo a revisão técnica do conteúdo desta edição.</label><label class="wide"><input type="checkbox" name="edition_confirmed" value="true" required> Conferi a edição e as fontes registradas.</label><label>Itens A VALIDAR<select name="review_status" required><option value="">Selecione</option><option value="resolved">Resolvidos</option><option value="accepted">Aceitos com justificativa</option></select></label><label class="wide">Decisão da revisão<textarea name="review_decision" minlength="12" maxlength="2000" required></textarea></label>';
    dialog.classList.toggle('gi-node-editor',node);
    find('#gi-heading').textContent=node?types[kind]:a==='asset'?assetLabels[request.data.kind]:actions[a];find('[role=alert]').textContent='';
    form.innerHTML=fields+'<div class="wide tools">'+btn('cancel','Cancelar')+'<button type="submit">'+(fields.includes('<label')?'Salvar':esc(actions[a]))+'</button></div>';
    if(a==='import_file'){
      form.querySelector('[type=submit]').textContent='Gerar prévia';
      form.elements.file.onchange=()=>{delete request.importFile;form.querySelector('[data-import-preview]').replaceChildren();form.querySelector('[type=submit]').textContent='Gerar prévia';};
    }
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
      if(request.op==='import_file'&&!request.importFile){
        const file=form.elements.file.files[0];
        if(!file||file.size>512000)throw new Error('Selecione um arquivo de até 500 KB.');
        const bytes=new Uint8Array(await file.arrayBuffer());
        let binary='';
        for(const byte of bytes)binary+=String.fromCharCode(byte);
        const payload={name:file.name,content:btoa(binary)};
        const {result:preview}=await call('preview_import',payload);
        const output=form.querySelector('[data-import-preview]');
        output.innerHTML='<p>'+preview.rows.length+' linhas · '+preview.errors.length+' erros</p>'+
          (preview.errors.length?'<ul>'+preview.errors.map(row=>'<li>Linha '+row.line+' · '+esc(row.message)+'</li>').join('')+'</ul>':
           '<ul>'+preview.rows.slice(0,20).map(row=>'<li>'+esc(row.fase+' / '+row.clausula+' / '+row.requisito)+'</li>').join('')+'</ul>');
        if(!preview.errors.length){request.importFile={...payload,digest:preview.digest};submit.textContent='Confirmar importação';}
        return;
      }
      if(request.importFile)Object.assign(data,request.importFile,{file:undefined});
      const {result}=await call(request.op,data);
      if(turn!==epoch)return;
      busy=false;dialog.close();
      if(request.op==='adopt'){await refresh();msg.textContent='Modelo disponível na empresa.';return}
      const operation=request.op;
      await load(operation==='remove'?null:result.id,result.edition,result.node||data.parent||data.id);
      if(!msg.textContent)msg.textContent=operation==='import_file'?(result.existing?'Este arquivo já foi importado nesta edição.':result.added+' requisitos adicionados ao rascunho.'):'Alteração salva.';
    }catch(err){if(turn===epoch)find('[role=alert]').textContent=err.message||'Erro ao salvar. Tente novamente.'}
    finally{busy=false;submit.disabled=false;submit.textContent=request?.importFile?'Confirmar importação':label}
  };
  open.onclick=()=>{mode(true);load()};
  window.addEventListener('integralone:logout-start',clear);
  window.addEventListener('integralone:bootstrap-start',clear);
  window.addEventListener('integralone:unauthenticated',clear);
  return {access,hasSelection:()=>Boolean(selection()[0]),view:id=>{if(!authorized)return false;mode(true);load(id);return true},adopt:s=>edit('adopt','',{model:s.id,name:s.name,revision:s.version})};
}
