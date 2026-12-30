// Mounted inside the authenticated standards page. Only persisted data comes from the RPC.
export function mountGlobalCatalog({root,api,esc,refresh,standardPhaseGroups,standardPhaseTabs,standardFamilies,standardIcon,standardOverview,mountStandardsTree,standardsBreadcrumb,resizeStandardsPanels}) {
  const box=document.createElement('div');
  box.id='gi-catalog';
  (root.querySelector('p.muted')||root.querySelector('h1')).after(box);
  box.innerHTML=`<style>
    #gi-catalog{overflow-wrap:anywhere;margin-block:12px}
    #gi-catalog .gi-message:empty{display:none}
    #gi-catalog [hidden]{display:none!important}
    #gi-catalog [aria-pressed=true]{background:#103832;color:white}
    #gi-catalog article{padding:12px 0}
    body.auth-ready #app .io-phase1-content #standards.gi-global > :is(.io-heading-row,h1,p.muted),
    #standards.gi-global > :is(.io-heading-row,h1,p.muted){display:none!important}
    #standards.gi-editor-view #gi-catalog > :is(#gi-open,#gi-local){display:none}
    #gi-work{--gi-line:var(--io-line,var(--io-color-border,#d6e2df));--gi-green:var(--io-color-brand,#096550);--gi-surface:var(--io-color-surface,#fff);--gi-muted:var(--io-color-text-subtle,#486861);--gi-radius:var(--io-radius-card,8px)}
    #gi-work .gi-heading{display:flex;justify-content:space-between;align-items:center;gap:16px;margin:20px 0 12px}
    #gi-work .gi-heading h2{font-size:clamp(1.25rem,2vw,1.65rem);line-height:1.25;margin:0}
    #gi-work .gi-heading p{margin:4px 0 0}
    #gi-work .gi-actions{display:flex;align-items:center;flex-wrap:wrap;gap:8px}
    #gi-work button[data-tone=primary],#gi-work .gi-save-actions button[type=submit]{background:var(--gi-green)!important;border-color:var(--gi-green)!important;color:#fff!important}
    #gi-work button[data-tone=tertiary]{background:transparent!important;border-color:transparent!important;color:var(--gi-green)!important}
    #gi-work button[data-tone=tertiary]:hover{background:#eef5f2!important}
    #gi-work .gi-filters{padding:0;margin-block:16px}
    #gi-work .gi-filters label:first-child{flex:1 1 220px}
    #gi-results{border:1px solid var(--gi-line);border-radius:var(--gi-radius);background:var(--gi-surface)}
    #gi-results table{width:100%;border-spacing:0;table-layout:fixed;margin:0}
    #gi-results :is(th,td){text-align:start;padding:12px;border:0;border-bottom:1px solid var(--gi-line);background:transparent}
    #gi-results thead th{font-size:.875rem;background:#f2f6f5}
    #gi-results thead th:first-child{width:34%}
    #gi-results thead th:last-child{width:104px;text-align:end}
    #gi-results tr:last-child td{border-bottom:0}
    #gi-results td small,#gi-results td strong{display:block}
    #gi-results td small{color:var(--gi-muted)}
    #gi-results .gi-actions{justify-content:flex-end}
    #gi-results .gi-open-editor{text-align:start;padding-inline:0;min-height:40px;color:var(--gi-green);text-decoration:underline;text-underline-offset:3px}
    #gi-results .gi-available{color:var(--gi-green);font-weight:600}
    #gi-results .gi-col-label{display:none}
    #gi-work .gi-empty{padding:24px;margin:0;color:var(--gi-muted)}
    #gi-work details.gi-menu{position:relative;border:0;margin:0}
    #gi-work .gi-menu summary{min-height:40px;padding:8px;color:var(--gi-green)}
    #gi-work .gi-menu > div{position:absolute;right:0;z-index:4;display:grid;gap:4px;width:max-content;max-width:min(230px,80vw);padding:8px;border:1px solid var(--gi-line);border-radius:8px;background:var(--gi-surface)}
    #gi-work .gi-menu button{text-align:left}
    #gi-work :is(.gi-location,.gi-breadcrumb,.gi-tree-navigation,.gi-form-tabs){position:static;max-height:none;width:auto;background:transparent;border:0}
    #gi-work .gi-location,#gi-work .gi-breadcrumb{display:flex;flex-wrap:wrap;align-items:center;gap:8px;font-size:.875rem}
    #gi-work .gi-location button{padding-inline:8px}
    #gi-work .gi-editor-tools{align-items:center}
    #gi-work .gi-family summary{cursor:pointer;padding:8px 0}
    #gi-work .gi-family table{margin-top:8px}
    #gi-work .gi-workspace{display:grid;grid-template-columns:minmax(240px,30%) minmax(0,1fr);margin:12px 0;border:1px solid var(--gi-line);border-radius:var(--gi-radius);background:var(--gi-surface);padding:0}
    #gi-work .gi-outline{min-width:0;display:flex;flex-direction:column;border-inline-end:1px solid var(--gi-line);background:#f5f8f7}
    #gi-work .gi-outline-head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;padding:12px}
    #gi-work .gi-outline-head h3{margin:0}
    #gi-work .gi-tree-tools{display:grid;gap:8px;padding:0 12px 12px;border-bottom:1px solid var(--gi-line)}
    #gi-work .gi-tree-navigation{display:block;padding:8px;overflow:auto;flex:1;min-height:0;align-self:stretch}
    #gi-work .gi-context{min-width:0;padding:20px;overflow:auto}
    #gi-work .gi-context-head{display:grid;grid-template-columns:minmax(0,1fr);gap:6px}
    #gi-work .gi-context-head h3{margin:0;font-size:1.25rem}
    #gi-work .gi-context-head small{display:block;color:var(--gi-muted)}
    #gi-work .gi-context-head + .gi-tabs{margin-top:16px}
    #gi-work .gi-tabs,#gi-work .gi-form-tabs{display:flex;flex-wrap:wrap;gap:4px;border-bottom:1px solid var(--gi-line)}
    #gi-work :is(.gi-tabs,.gi-form-tabs) button{border:0;border-radius:0;background:transparent;color:var(--gi-muted);margin:0;padding-inline:8px}
    #gi-work :is(.gi-tabs,.gi-form-tabs) button[aria-pressed=true]{border-bottom:2px solid var(--gi-green);color:var(--gi-green)}
    #gi-work .gi-facts{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(170px,100%),1fr));gap:12px;margin:16px 0}
    #gi-work .gi-facts dt{color:var(--gi-muted);font-size:.875rem}
    #gi-work .gi-facts dd{margin:0;font-weight:600}
    #gi-work .gi-breadcrumb{color:var(--io-color-text-muted,#486861);margin-bottom:12px}
    #gi-work .gi-workspace ul{list-style:none;padding-inline-start:12px;margin:4px 0}
    #gi-work .gi-tree-navigation > ul{padding:0}
    #gi-work .gi-outline button[data-gi-select]{width:100%;display:block;text-align:start;border:0!important;padding:8px;background:transparent!important}
    #gi-work .gi-outline button[data-gi-select]:hover{background:#e9f2ef!important}
    #gi-work .gi-outline button[aria-current=true]{font-weight:700;background:#d7eee7!important;color:#103832!important;box-shadow:inset 3px 0 var(--gi-green)}
    #gi-work .gi-outline button small{display:block;color:#486861}
    #gi-work .gi-branch{position:relative;padding-inline-start:26px}
    #gi-work .gi-branch > details{margin:0;border:0}
    #gi-work .gi-branch > details > summary{position:absolute;top:4px;left:0;padding:8px 4px}
    #gi-work .gi-context > details{border:0}
    #gi-work .gi-context > details > summary{font-size:1.1rem;font-weight:650}
    #gi-work .gi-editor-meta,#gi-work .gi-preview{background:var(--gi-surface);border:1px solid var(--gi-line);border-radius:8px;padding:4px 16px}
    #gi-work .gi-preview dl{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(180px,100%),1fr));gap:12px;margin:12px 0}
    #gi-work .gi-preview dt{font-size:.86rem;font-weight:650}
    #gi-work .gi-preview dd{margin:2px 0 0}
    #gi-work .gi-preview :is(h3,h4){margin:12px 0 6px}
    #gi-work .gi-preview-resource p{margin:4px 0 8px}
    #gi-work .gi-preview-kit{margin-top:12px}
    #gi-work .gi-preview-toolbar{display:grid;grid-template-columns:2fr repeat(3,1fr);gap:8px;margin:16px 0}
    #gi-work .gi-preview-nav{margin:12px 0;display:flex;flex-wrap:wrap;gap:8px}
    #gi-work .gi-preview-nav a{padding:8px 12px;color:var(--gi-green);border-bottom:2px solid var(--gi-line)}
    #gi-work .gi-preview-nav a:hover{border-color:var(--gi-green)}
    #gi-work .gi-timeline{list-style:none;padding:0;margin:12px 0}
    #gi-work .gi-timeline>li{border-inline-start:2px solid var(--gi-line);padding:0 0 12px 16px}
    #gi-work .gi-timeline small{display:block;color:var(--gi-muted)}
    #gi-work .gi-timeline details{margin-inline-start:0}
    #gi-work .gi-timeline summary{font-weight:600}
    #gi-work .gi-library li{padding-block:8px;border-bottom:1px solid var(--gi-line)}
    #gi-work .gi-library li:last-child{border-bottom:0}
    #gi-work .gi-library-heading{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px}
    #gi-work .gi-library-heading label{min-width:min(240px,100%)}
    #gi-work .gi-audit-stages{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px;padding:0;list-style:none}
    #gi-work .gi-audit-stages li{padding:8px;border-top:2px solid var(--gi-line)}
    #gi-work .gi-audit-stages strong{display:block}
    #gi-work .gi-preview ol{padding-inline-start:clamp(12px,2vw,24px)}
    @media(min-width:761px){#gi-work :is(.gi-outline,.gi-context){height:clamp(310px,58dvh,650px)}}
    @media(max-width:1040px){#gi-results thead th:last-child{width:92px}}
    @media(max-width:760px){
      #gi-work .gi-heading{align-items:flex-start;flex-wrap:wrap}
      #gi-work .gi-workspace{grid-template-columns:minmax(0,1fr)}
      #gi-work .gi-preview-toolbar{grid-template-columns:repeat(2,minmax(0,1fr))}
      #gi-results thead{position:absolute;width:1px;height:1px;clip-path:inset(50%);overflow:hidden}
      #gi-results :is(table,tbody){display:block}
      #gi-results tr.entry{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));padding:8px;border-bottom:1px solid var(--gi-line)}
      #gi-results tr:last-child{border-bottom:0}
      #gi-results td{display:block;padding:4px 8px;border:0}
      #gi-results td:first-child{grid-column:1/-1}
      #gi-results td:last-child{grid-column:2}
      #gi-results .gi-col-label{display:block;font-weight:400;color:var(--gi-muted)}
      #gi-work .gi-outline{border-inline-end:0;border-bottom:1px solid var(--gi-line)}
      #gi-work .gi-tree-navigation{max-height:34dvh}
      #gi-work .gi-context{overflow:visible;padding:12px}
      #gi-work .gi-menu > div{position:static}
    }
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
    #gi-catalog fieldset{margin:0;padding:12px;border:1px solid var(--io-color-border,#ccd9de);min-width:0}
    #gi-catalog .gi-fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(225px,100%),1fr));gap:12px}
    #gi-catalog .gi-form-tabs{display:flex;gap:4px;flex-wrap:wrap;border-bottom:1px solid var(--io-color-border,#ccd9de)}
    #gi-catalog .gi-form-tabs button{margin-bottom:4px}
    #gi-catalog .gi-materials{margin-top:16px;padding:12px;background:var(--io-color-surface,#fff);border:1px solid var(--io-color-border,#ccd9de)}
    #gi-catalog .gi-materials li{padding:6px 0}
    #gi-catalog .wide{grid-column:1/-1}
    #gi-catalog .gi-save-actions{position:sticky;bottom:-1px;justify-content:flex-end;margin:0;padding:8px 0;background:var(--io-color-surface,#fff);border-top:1px solid var(--io-color-border,#d6e2df)}
    #gi-catalog label.gi-check{display:flex;align-items:start;gap:8px}
    #gi-catalog label.gi-check input{width:18px;height:18px;min-height:0;flex:none}
    #gi-catalog :focus-visible{outline:2px solid #087477;outline-offset:3px}
    #standards.gi-global > :not(.io-heading-row,h1,p.muted,#gi-catalog),#standards.gi-global .iso-actions{display:none!important}
    #gi-catalog [aria-pressed]{margin-right:6px}
    #gi-catalog [aria-pressed=false]{background:white;color:#096550;border:1px solid #a2bcb5}
    #standards #standardDetail:focus{outline:none}
  </style><button type="button" id="gi-open" hidden>Catálogo mestre</button><button type="button" class="secondary" id="gi-local" hidden>Consultar acervo vinculado</button>
  <p class="gi-message" role="status"></p><div id="gi-work"></div>
  <dialog aria-labelledby="gi-heading"><h2 id="gi-heading"></h2><form></form><p role="alert"></p></dialog>`;
  const find=s=>box.querySelector(s), panel=find('#gi-work'), msg=find('[role=status]'), dialog=find('dialog'), modalForm=find('form'), open=find('#gi-open');
  let form=modalForm, treeFilter={term:'',kind:''};
  const states={active:'Ativa',inactive:'Inativa',archived:'Arquivada',draft:'Rascunho',published:'Publicada',withdrawn:'Retirada'};
  const types={phase:'Fase',clause:'Cláusula',criterion:'Critério',requirement:'Requisito',subrequirement:'Subrequisito',rite:'Rito'};
  const responses={text:'Texto',number:'Número',date:'Data',selection:'Seleção',checklist:'Checklist',upload:'Upload',external_link:'Link',text_evidence:'Texto e evidência',document_approval:'Documento e aprovação',indicator:'Indicador numérico',justification:'Resposta com justificativa'};
  const actions={preview:'Visualizar como cliente',audit_stages:'Inserir Stage 1 e Stage 2',journey_defaults:'Inserir fases padrão',seed_loaded:'Arquivo de catálogo carregado',seed_audit_plan:'Plano de auditoria de referência',asset:'Salvar material',import_file:'Importar XLSX ou CSV',library_review:"Revisão da biblioteca",checklist_import:'Importação do checklist',create:'Nova norma',new:'Nova versão em branco',save:'Editar',duplicate:'Duplicar versão como rascunho',copy:'Duplicar modelo',publish:'Publicar versão',withdraw:'Retirar de circulação',archive:'Arquivar modelo',deactivate:'Inativar modelo',remove:'Excluir modelo',adopt:'Usar na empresa atual',node:'Salvar estrutura',import:'Importação',baseline_103:'Estrutura anterior à revisão',draft_103:'Jornada de dez fases',award_104:'Cadastro do programa'};
  const kinds={standard:'Norma',award:'Programa de premiação'};
  const btn=(a,label,value='',tone='secondary',className='')=>`<button type="button" class="secondary ${className}" data-tone="${tone}" data-do="${a}" data-value="${esc(value)}">${esc(label)}</button>`;
  const options=(dict,v)=>Object.entries(dict).map(([k,t])=>`<option value="${esc(k)}" ${String(v)===k?'selected':''}>${esc(t)}</option>`).join('');
  const auditLabels={process:'Processo relacionado',interview_question:'Pergunta de entrevista',audit_question:'Pergunta de auditoria',objective_evidence:'Evidência objetiva sugerida',nonconformity:'Modelo de não conformidade'};
  const formTypes={legacy_text:'Texto (formato existente)',text:'Texto curto',short:'Texto curto',long:'Texto longo',number:'Número',date:'Data',boolean:'Sim ou não',select:'Seleção única',multiple:'Seleção múltipla',checklist:'Checklist',attachment:'Upload de arquivo',url:'Link externo',document:'Evidência documental'};
  const readForm=asset=>{try{return JSON.parse(asset.instructions)||{}}catch{return {}}};
  const assetLabels={question:'Pergunta',task:'Tarefa',form_field:'Campo de formulário',evidence:'Evidência',document:'Documento',...auditLabels};
  actions.audit_resource='Recurso de auditoria salvo';
  const auditFields={description:'Descrição',topic:'Tema',causes:'Possíveis causas',actions:'Ações corretivas sugeridas',closureEvidence:'Evidências sugeridas de fechamento'};
  const resourceDetails=asset=>{
    try{return JSON.parse(asset.instructions)||{}}catch{return {description:asset.instructions}}
  };
  const auditContent=asset=>{
    const values=resourceDetails(asset);
    return Object.entries(auditFields).filter(([key])=>values[key]).map(([key,label])=>
      '<p><strong>'+label+'</strong> · '+esc(values[key])+'</p>').join('');
  };
  const leadLabel=days=>days===0?'Dia da auditoria':days+(days===1?' dia antes':' dias antes');
  let epoch=0,busy=false,record,version,context,request,baseline,rows,selectedNode,authorized=false;
  let catalogFilter={search:'',editorial:'',availability:''}, expanded=new Set(), detailTab='geral';
  const normalize=value=>String(value??'').normalize('NFD').replace(/\p{M}/gu,'').toLocaleLowerCase('pt-BR').trim();
  const availability=model=>model.status==='active'?'Disponível':'Indisponível';
  const count=(number,unit)=>esc(number??'—')+' '+unit+(number===1?'':'s');
  const call=(action,data={})=>api('/api/global-catalog',{method:'POST',body:JSON.stringify({action,data})});
  const local=find('#gi-local');
  function address(model,edition,node,view){
    const url=new URL(window.location.href);
    for(const [key,value] of [['modelo',model],['edicao',edition],['item',node],['visao',view]]){
      if(value)url.searchParams.set(key,value);else url.searchParams.delete(key);
    }
    url.pathname='/normas';
    root.classList.toggle('gi-editor-view',Boolean(model));
    window.history.replaceState(window.history.state,'',url);
  }
  function selection(){
    const params=new URLSearchParams(window.location.search);
    const uuid=value=>/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(value||'')?value:null;
    return [uuid(params.get('modelo')),uuid(params.get('edicao')),(params.get('item')?.startsWith('resource:')&&uuid(params.get('item').slice(9))?params.get('item'):uuid(params.get('item'))),params.get('visao')==='previa'?'previa':null];
  }
  function mode(global){
    root.classList.toggle('gi-global',global);
    if(!global)root.classList.remove('gi-editor-view');
    open.hidden=local.hidden=true;
    open.setAttribute('aria-pressed',String(global));
    local.setAttribute('aria-pressed',String(!global));
    if(!global){panel.replaceChildren();msg.textContent=''}
  }
  local.onclick=()=>{if(!busy&&(form===modalForm||cancel())){epoch++;address();mode(false)}};
  function clear(){
    epoch++; accessCheck=null; authorized=false; mode(false); panel.replaceChildren(); msg.textContent='';
    record=version=context=request=rows=null; dialog.close(); form=modalForm; form.replaceChildren();
    catalogFilter={search:'',editorial:'',availability:''};expanded.clear();detailTab='geral';selectedNode=undefined;
  }
  let accessCheck=null;
  async function access(admin){
    if(admin&&accessCheck) return accessCheck;
    if(admin&&authorized){
      const [model,edition]=selection();
      if(model&&(record?.model.id!==model||version?.id!==edition)){mode(true);await load(...selection());}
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
  async function load(id,selected,focusNode,view){
    if(!authorized||busy||(form!==modalForm&&!cancel()))return;
    const sameModel=record?.model.id===id;
    if(!sameModel){treeFilter={term:'',kind:''};expanded.clear();detailTab='geral'}
    const turn=++epoch;
    address(id,selected,focusNode,view);
    msg.className='gi-message';msg.textContent=id?'Carregando modelo…':'Carregando catálogo…';panel.replaceChildren();
    try{
      const {result}=await call(id?'get':'list',{model:id});
      if(turn!==epoch)return;
      msg.textContent='';
      if(!id){
        record=version=context=rows=null;
        panel.innerHTML=`<div class="gi-heading"><div><h2>Banco de Normas</h2><p class="muted">Modelos normativos e programas de excelência</p></div>${btn('create',actions.create,'','primary')}</div>
          <div class="tools gi-filters"><label>Pesquisar norma<input type="search" placeholder="Nome, código ou edição"></label>
          <label>Situação editorial<select>${options({'':'Todas',draft:'Rascunho',published:'Publicada',withdrawn:'Retirada',archived:'Arquivada'})}</select></label>
          <label>Contratação<select>${options({'':'Todas',available:'Disponível',unavailable:'Indisponível'})}</select></label>
          ${btn('reset-filters','Limpar filtros','','tertiary')}</div>
          <p class="gi-result-count muted" role="status"></p><div id="gi-results"></div><button type="button" class="secondary" data-do="legacy">Consultar acervo vinculado</button>`;
        const [editorial,contracting]=panel.querySelectorAll('select'),search=panel.querySelector('input');
        search.value=catalogFilter.search;editorial.value=catalogFilter.editorial;contracting.value=catalogFilter.availability;
        const filter=()=>{
          catalogFilter={search:search.value,editorial:editorial.value,availability:contracting.value};
          const state=m=>m.status==='archived'?'archived':m.edition_status;
          const models=result.filter(m=>(!editorial.value||state(m)===editorial.value)&&
            (!contracting.value||(m.status==='active')===(contracting.value==='available'))&&
            normalize([m.code,m.name,m.edition_label].join(' ')).includes(normalize(search.value)));
          const groups=standardFamilies(models);
          find('.gi-result-count').textContent=groups.length+(groups.length===1?' cadastro':' cadastros');
          const renderRow=(m,variants=[],family=m.code)=>`<tr class="entry"><td><small>${esc(family)}</small>
            ${btn('get',m.name,m.id,'tertiary','gi-open-editor')}<small>${esc(m.edition_label||'Edição a definir')}</small>${variants.length>1?'<details class="norm-variants"><summary>Revisões vinculadas ('+variants.length+')</summary>'+variants.filter(item=>item.id!==m.id).map(item=>btn('get',item.name,item.id,'tertiary')).join('')+'</details>':''}</td>
            <td><strong>${m.revision?'v'+esc(m.revision):'Sem versão'}</strong><small>${esc(states[state(m)]||'Sem situação editorial')}</small></td>
            <td class="${m.status==='active'?'gi-available':''}"><small class="gi-col-label">Contratação</small>${availability(m)}</td>
            <td>${count(m.phases,'fase')} · ${count(m.requirements,'requisito')}</td>
            <td><div class="gi-actions"><details class="gi-menu"><summary aria-label="${esc('Ações de '+m.name)}">⋯</summary><div>
              ${btn('get','Abrir editor',m.id,'tertiary')}${m.revision?btn('open-preview','Prévia da implantação',m.id,'tertiary'):''}${btn('open-history','Histórico',m.id,'tertiary')}
            </div></details></div></td></tr>`;
          find('#gi-results').innerHTML=groups.length?`<table aria-label="Modelos do Banco de Normas"><thead><tr>
            <th scope="col">Norma e edição</th><th scope="col">Versão e situação</th><th scope="col">Contratação</th><th scope="col">Estrutura</th><th scope="col">Ações</th>
            </tr></thead><tbody>${groups.map(({family,models:variants})=>renderRow(variants.find(model=>model.edition_status==='published')||variants[0],variants,family)).join('')}</tbody></table>`:
            '<p class="gi-empty">'+(result.length?'Nenhum modelo corresponde aos filtros.':'Nenhuma norma cadastrada. Use Nova norma para começar.')+'</p>';
        };
        search.oninput=contracting.onchange=editorial.onchange=filter;
        find('[data-do=reset-filters]').onclick=()=>{search.value=editorial.value=contracting.value='';filter();search.focus()};
        filter();return;
      }
      record=result;version=result.versions.find(x=>x.id===selected)||result.versions[0];
      context={model:id,edition:version?.id,lock:version?.lock_number};
      rows=record.nodes.filter(x=>x.edition===version?.id);
      selectedNode=rows.some(node=>node.id===focusNode)||(record.assets||[]).some(asset=>asset.edition===version?.id&&'resource:'+asset.id===focusNode)?focusNode:undefined;
      if(view==='previa'&&version){renderPreview();return}
      render();
      if(view==='historico'){find('#gi-history').open=true;find('#gi-history summary').focus();return}
      if(focusNode){
        const detail=Array.from(panel.querySelectorAll('[data-gi-node]')).find(el=>el.dataset.giNode===focusNode);
        if(detail){
          for(let ancestor=detail;ancestor&&ancestor!==panel;ancestor=ancestor.parentElement){
            if(ancestor.tagName==='DETAILS')ancestor.open=true;
          }
          detail.querySelector('[data-tree-select]')?.focus();
        }
      }
    }catch(e){
      if(turn!==epoch)return;
      record=version=context=rows=null;
      msg.className='gi-message notice error';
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
      const visited=new Set();
      while(parent&&parent.kind!=='phase'&&!visited.has(parent.id)){visited.add(parent.id);parent=byId.get(parent.parent)}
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
    const materialsByNode=new Map();
    for(const asset of assets){
      const grouped=materialsByNode.get(asset.requirement)||[];
      grouped.push(asset);
      materialsByNode.set(asset.requirement,grouped);
    }
    const nodeDetail=n=>{
      const requirement=n.kind.endsWith('requirement');
      const next={phase:v.kind==='award'?'criterion':'clause',clause:'requirement',criterion:'requirement',requirement:'subrequirement'}[n.kind];
      const materials=[...(materialsByNode.get(n.id)||[])].sort((a,b)=>(a.kind==='form_field'?readForm(a).position||a.position:a.position)-(b.kind==='form_field'?readForm(b).position||b.position:b.position));
      const materialGroup=(title,kinds)=>{
        const list=materials.filter(asset=>kinds.includes(asset.kind));
        const createLabels={question:'Nova questão',document:'Solicitar documento',task:'Nova atividade',evidence:'Nova evidência'};
        return '<div class="gi-materials norm-context-section"><div class="norm-context-section-head"><h4>'+title+' · '+list.length+'</h4>'+
          (draft?'<div class="gi-actions">'+kinds.map(kind=>btn('asset',createLabels[kind]||'Adicionar '+assetLabels[kind].toLowerCase(),kind+':'+n.id,'tertiary')).join('')+'</div>':'')+'</div>'+
          (list.length?'<ul>'+list.map(a=>'<li><strong>'+esc(assetLabels[a.kind])+'</strong> · '+esc(a.title)+
            (Object.hasOwn(auditLabels,a.kind)?auditContent(a):a.kind==='form_field'?'<p class="muted">'+esc([formTypes[readForm(a).format||readForm(a).type],readForm(a).enabled===false?'Inativo':'Ativo',readForm(a).visible===false?'Oculto':'Visível'].filter(Boolean).join(' · '))+'</p>':a.instructions?'<p>'+esc(a.instructions)+'</p>':'')+
            (draft?btn('asset','Editar '+assetLabels[a.kind].toLowerCase(),a.kind+':'+n.id+':'+a.id,'tertiary'):'')+
            (['question','document','task'].includes(a.kind)?btn('locate','Visualizar','resource:'+a.id,'tertiary'):'')+'</li>').join('')+'</ul>':
            '<p class="muted">Nenhum registro vinculado.</p>')+'</div>';
      };
      const work=n.kind.endsWith('requirement')||n.kind==='rite';
      const childCount=(children.get(n.id)||[]).length;
      const facts=items=>'<dl class="gi-facts">'+items.filter(([,value])=>value!==''&&value!=null).map(([label,value])=>
        '<div><dt>'+esc(label)+'</dt><dd>'+esc(value)+'</dd></div>').join('')+'</dl>';
      const execution=facts([
        ['Tipo de resposta',responses[n.response]],['Prazo',n.deadline==null?'A definir':n.deadline+' dias'],
        ['Preparação',n.audit_lead_days==null?'':n.audit_lead_days===0?'Dia da auditoria':n.audit_lead_days+' dias antes da auditoria'],
        ['Dependência',byId.get(n.dependency)?.title||'Nenhuma'],
        ['Periodicidade',({none:'Sem repetição',monthly:'Mensal',quarterly:'Trimestral',semiannual:'Semestral',annual:'Anual',custom:'Personalizada'})[n.frequency]]
      ])+(n.rite_schedule?.anchor?'<p>Próxima ocorrência · '+(n.rite_schedule.anchor==='fixed'?'Calendário fixo':'Após a conclusão')+' · Lembrete '+esc(n.rite_schedule.noticeDays)+' dias antes</p>':'');
      const tabs={
        geral:['Geral',facts([['Referência',n.reference_code],['Obrigatoriedade',work?(n.mandatory?'Obrigatório':'Opcional'):''],['Peso',work?n.progress_weight:'']])+
          [n.interpretation===n.summary?'':n.interpretation,n.note].filter(Boolean).map(value=>'<p>'+esc(value)+'</p>').join('')+
          (n.source?'<details><summary>Fonte e referência</summary><p>'+esc(n.source)+'</p></details>':'')+
          (!work?'<p>'+childCount+(childCount===1?' item vinculado':' itens vinculados')+'</p>':'')]
      };
      if(work){
        tabs.execucao=[n.kind==='rite'?'Recorrência':'Execução',execution+materialGroup('Campos de formulário',['form_field'])];
        tabs.documentos=['Documentos e evidências',facts([['Evidência esperada',n.evidence],['Critério de aceite',n.acceptance]])];
        if(!requirement){
          tabs.execucao[1]+=materialGroup('Recursos de execução',['question','task']);
          tabs.documentos[1]+=materialGroup('Recursos documentais',['document','evidence']);
        }
        tabs.responsaveis=['Responsabilidades',facts([['Papel responsável',n.responsible||'A definir'],['Papel aprovador',n.approver||'A definir']])];
      }
      tabs.auditoria=['Auditoria',materialGroup('Processos e roteiros',['process','interview_question','audit_question'])+
        materialGroup('Biblioteca de evidências',['objective_evidence'])+
        materialGroup('Banco de não conformidades',['nonconformity'])];
      if(requirement)tabs.geral[1]=materialGroup('Questões cadastradas',['question'])+
        materialGroup('Documentos solicitados',['document'])+materialGroup('Atividades',['task'])+
        materialGroup('Evidências',['evidence'])+tabs.geral[1];
      if(!tabs[detailTab])detailTab='geral';
      const contextualActions=(next?btn(next,n.kind==='phase'?'Novo grupo':next==='requirement'?'Novo requisito':'Novo subrequisito',n.id,'tertiary'):'')+
        (n.kind==='phase'?btn('requirement','Novo requisito',n.id,'tertiary'):'')+
        (['phase','requirement'].includes(n.kind)?btn('rite','Adicionar rito',n.id,'tertiary'):'')+
        (n.kind==='clause'?btn('clause','Novo subgrupo',n.id,'tertiary'):'')+
        (n.kind==='phase'&&normalize(n.title)==='auditoria externa'?btn('audit_stages',actions.audit_stages,n.id,'tertiary'):'');
      return `<div class="gi-context-head"><h3>${esc(n.title)}</h3><div class="norm-tags">${n.reference_code?'<span>'+esc(n.reference_code)+'</span>':''}<span>${esc(types[n.kind])} · ${esc(n.position)}</span><span>${n.enabled?'Ativo':'Inativo'}</span></div>
        ${n.summary?'<p>'+esc(n.summary)+'</p>':''}
        ${draft?'<div class="gi-actions">'+btn('edit','Editar '+types[n.kind].toLowerCase(),n.id,'secondary')+contextualActions+'</div>':''}</div>
        ${'<div class="gi-tabs" role="group" aria-label="Detalhes do item">'+Object.entries(tabs).map(([key,[name]])=>
          '<button type="button" class="secondary" data-detail-tab="'+key+'" aria-pressed="'+(detailTab===key)+'">'+name+'</button>').join('')+'</div>'}
        ${Object.entries(tabs).map(([key,[,content]])=>'<div data-detail-panel="'+key+'" '+(detailTab===key?'':'hidden')+'>'+content+'</div>').join('')}`;
    };
    const operation=a=>btn(a,actions[a]);
    const preparation=new Map();
    for(const item of requirements){
      if(item.audit_lead_days==null)continue;
      const group=preparation.get(item.audit_lead_days)||[];
      group.push(item);
      preparation.set(item.audit_lead_days,group);
    }
    const preparationHtml=preparation.size?'<details><summary>Kit de pré-auditoria</summary>'+
      [...preparation].sort(([a],[b])=>b-a).map(([days,items])=>'<section><h3>'+
        leadLabel(days)+'</h3><ul>'+
        items.map(item=>'<li>'+btn('locate',item.title,item.id)+'</li>').join('')+'</ul></section>').join('')+'</details>':'';
    const children=new Map();
    const parentKinds={clause:['phase','clause'],criterion:['phase'],requirement:['clause','criterion','phase'],subrequirement:['requirement'],rite:['requirement','phase']};
    for(const node of rows){
      if(node.kind!=='phase'&&!parentKinds[node.kind]?.includes(byId.get(node.parent)?.kind))continue;
      if(node.kind==='phase'&&node.parent!==null)continue;
      const siblings=children.get(node.parent)||[];
      siblings.push(node);
      children.set(node.parent,siblings);
    }
    for(const siblings of children.values())siblings.sort((a,b)=>a.position-b.position||a.title.localeCompare(b.title,'pt-BR'));
    const ancestry=node=>{
      const path=[];
      for(let parent=node;parent&&!path.includes(parent);parent=byId.get(parent.parent))path.unshift(parent);
      return path;
    };
    const roots=children.get(null)||[];
    const valid=new Set();
    const mark=node=>{valid.add(node.id);for(const child of children.get(node.id)||[])mark(child)};
    roots.forEach(mark);
    const unplaced=rows.filter(node=>!valid.has(node.id));
    const active=byId.get(selectedNode)||byId.get((record.assets||[]).find(asset=>asset.edition===v?.id&&'resource:'+asset.id===selectedNode)?.requirement)||roots[0]||unplaced[0];
    const descendants=node=>[node,...(children.get(node.id)||[]).flatMap(descendants)];
    const phaseGroups=standardPhaseGroups(roots);
    for(const group of phaseGroups)group.content=group.phases.flatMap(descendants).filter(node=>node.kind.endsWith('requirement')||node.kind==='rite').length;
    const overview=node=>{
      if(!['phase','clause','criterion'].includes(node.kind))return '';
      const elements=descendants(node);
      const ids=new Set(elements.map(item=>item.id));
      const resources=assets.filter(asset=>ids.has(asset.requirement));
      return standardOverview({
        groups:elements.filter(item=>item!==node&&['clause','criterion'].includes(item.kind)).length,
        questions:resources.filter(asset=>asset.kind==='question').length,
        documents:resources.filter(asset=>asset.kind==='document').length
      },(children.get(node.id)||[]).map(item=>({id:item.id,title:item.title,icon:standardIcon(item.kind),count:descendants(item).length-1})),esc);
    };
    const groupOf=node=>phaseGroups.findIndex(group=>group.phases.includes(ancestry(node)[0]));
    let phaseIndex=Math.max(0,groupOf(active));
    const picksByPhase=new Map();
    panel.innerHTML=`<div role="navigation" class="gi-location" aria-label="Localização">${btn('list','Banco de Normas','','tertiary')} <span aria-hidden="true">›</span> ${esc(s.code)}</div>
      <div class="gi-heading"><div><h2 tabindex="-1">${esc(subtitle)}</h2><p class="muted">${esc(v?.edition_label||'Edição a definir')} · ${kinds[v?.kind]||'Modelo'} global${v?' · v'+esc(v.revision)+' '+esc(states[v.state]):''}${draft?' · A VALIDAR':''}</p></div>
      <div class="gi-actions">${v?btn('preview',actions.preview,'',draft?'secondary':'primary'):''}${draft?btn('publish',actions.publish,'','primary'):''}</div></div>
      <div class="tools gi-editor-tools">${v?'<label>Versão<select id="gi-version">'+options(Object.fromEntries(record.versions.map(x=>[x.id,'v'+x.revision+' · '+states[x.state]])),v.id)+'</select></label>':''}
      <span class="muted">Contratação: ${availability(s).toLowerCase()} · ${complete} de ${requirements.length} requisitos configurados${lastChange?' · '+esc(new Date(lastChange).toLocaleDateString('pt-BR')):''}</span>
      <details class="gi-menu"><summary aria-label="Ações do modelo">⋯</summary><div>
      ${draft?operation('save')+operation('import_file')+(!isAward?operation('journey_defaults'):''):''}
      ${editable&&v?operation('copy'):''}
      ${editable&&!record.versions.some(x=>x.state==='draft')?operation('new')+(v?operation('duplicate'):''):''}
      ${v?.state==='published'?operation('withdraw'):''}
      ${editable?(s.status==='active'?operation('deactivate'):'')+operation('archive')+operation('remove'):''}
      </div></details><button type="button" class="secondary" data-norm-toggle aria-expanded="true" aria-controls="gi-tree">Recolher estrutura</button></div>
      <div data-gi-phases></div>
      <section id="gi-tree" class="gi-workspace" aria-label="Editor do modelo">
        <aside class="gi-outline"><div class="gi-outline-head"><h3>Estrutura da jornada</h3><details class="gi-menu"><summary aria-label="Ações da estrutura">⋯</summary><div><button type="button" class="secondary" data-gi-expand>Expandir tudo</button><button type="button" class="secondary" data-gi-collapse>Recolher tudo</button>${draft?btn('phase','Adicionar fase'):''}</div></details></div>
        <div class="gi-tree-tools"><label>Buscar na estrutura<input type="search" id="gi-term" placeholder="Título, descrição ou referência"></label><label>Tipo<select id="gi-kind"><option value="">Todos</option>${options(types,'')}</select></label></div>
        <div role="navigation" class="gi-tree-navigation" aria-label="Fases, cláusulas e requisitos"></div></aside>
        <div data-tree-divider role="separator" tabindex="0" aria-label="Largura da árvore" aria-orientation="vertical" aria-valuemin="26" aria-valuemax="55"></div>
        <div class="gi-context" tabindex="-1"></div>
      </section>
      <div class="gi-editor-meta">
      <details><summary>Finalidade e referências</summary><p>${esc(v?.objective||'Objetivo a definir')}</p><p>${esc(v?.summary||'Escopo a definir')}</p><p>${esc(v?.source)} ${esc(v?.notice)} ${esc(v?.notice_date)}</p></details>
      ${preparationHtml}
      ${coverageHtml}
      <details id="gi-history"><summary>Histórico de alterações</summary>${record.history.map(h=>'<p>'+new Date(h.at).toLocaleString('pt-BR')+' · '+esc(actions[h.action]||h.action)+' '+esc(h.title)+' '+(h.revision?'v'+h.revision:'')+'</p>').join('')||'<p>Nenhuma alteração registrada.</p>'}</details>
      </div>`;
    const outline=find('.gi-tree-navigation'),pane=find('.gi-context'),term=find('#gi-term'),kind=find('#gi-kind');
    for(const node of ancestry(active).slice(0,-1))expanded.add(node.id);
    const phaseNav=find('[data-gi-phases]');
    const renderPhases=()=>{phaseNav.innerHTML=standardPhaseTabs(phaseGroups,phaseIndex,esc,standardIcon)};
    const linked=new Map(),resources=new Map();
    for(const asset of assets.filter(item=>['question','document','task'].includes(item.kind))){
      const leaf={...asset,id:'resource:'+asset.id,assetId:asset.id,parent:asset.requirement};
      linked.set(leaf.id,leaf);
      const siblings=resources.get(asset.requirement)||[];
      siblings.push(leaf);resources.set(asset.requirement,siblings);
    }
    const getChildren=node=>[...(children.get(node.id)||[]),...(resources.get(node.id)||[])];
    const pathOf=node=>linked.has(node.id)?[...ancestry(byId.get(node.parent)),node]:ancestry(node);
    const contextual=node=>{
      selectedNode=node?.id;
      const path=node?pathOf(node):[];
      if(node&&groupOf(path[0])>=0)picksByPhase.set(groupOf(path[0]),node.id);
      address(s.id,v?.id,selectedNode);
      const readOnly=v&&!draft?'<p class="norm-readonly">Versão '+esc((states[v.state]||'').toLowerCase())+' · Somente leitura.</p>'+
        (editable?(record.versions.find(x=>x.state==='draft')?btn('open-draft','Abrir rascunho',record.versions.find(x=>x.state==='draft').id):btn('duplicate','Criar nova revisão')):''):'';
      pane.innerHTML=standardsBreadcrumb(path,esc)+readOnly+(node?
        (linked.has(node.id)?'<h3>'+esc(node.title)+'</h3><p class="muted">'+esc(assetLabels[node.kind])+'</p>'+
          (node.instructions?'<p>'+esc(node.instructions)+'</p>':'')+
          (draft?btn('asset','Editar '+assetLabels[node.kind].toLowerCase(),node.kind+':'+node.parent+':'+node.assetId,'primary'):''):
          nodeDetail(node)+overview(node)):
        '<h3>Visão da jornada</h3><ul class="norm-related">'+roots.map(phase=>'<li>'+btn('locate',phase.title,phase.id)+'</li>').join('')+'</ul>');
    };
    const selectNode=(id)=>{
      if(form!==modalForm&&!cancel())return;
      const node=byId.get(id)||linked.get(id);
      if(node){
        const path=pathOf(node),next=groupOf(path[0]);
        if(next>=0&&next!==phaseIndex){phaseIndex=next;renderPhases()}
        for(const entry of path.slice(0,-1))expanded.add(entry.id);
      }
      detailTab='geral';
      term.value=kind.value='';
      treeFilter={term:'',kind:''};
      contextual(node);search();pane.focus({preventScroll:true});
      if(matchMedia('(max-width: 760px)').matches)pane.scrollIntoView({block:'nearest'});
    };
    const search=()=>{
      const query=normalize(term.value),filtering=Boolean(query||kind.value);
      const matches=node=>(!kind.value||kind.value===node.kind)&&normalize([node.title,node.reference_code,node.summary,node.note,node.source,node.instructions].join(' ')).includes(query);
      const detached=unplaced.length?[{id:'unplaced',title:'A organizar',kind:'clause'}]:[];
      mountStandardsTree(outline,{
        roots:[...(filtering?roots:phaseGroups[phaseIndex].phases),...detached],
        getChildren:node=>node.id==='unplaced'?unplaced:getChildren(node),match:filtering?matches:null,
        expanded,selected:selectedNode,esc,icon:standardIcon,onSelect:id=>id!=='unplaced'&&selectNode(id),
        empty:filtering?'Nenhum item encontrado.':'Nenhuma fase cadastrada neste grupo.'
      });
    };
    pane.addEventListener('click',event=>{
      const button=event.target.closest('[data-tree-crumb],[data-norm-locate],[data-do=locate]');
      if(!button)return;
      if(button.matches('[data-do=locate]'))event.stopPropagation();
      selectNode(button.dataset.treeCrumb??button.dataset.normLocate??button.dataset.value);
    });
    resizeStandardsPanels(find('#gi-tree'),find('[data-tree-divider]'));
    find('[data-norm-toggle]').onclick=event=>{
      const button=event.currentTarget;
      const collapsed=find('#gi-tree').classList.toggle('norm-outline-closed');
      button.setAttribute('aria-expanded',String(!collapsed));
      button.textContent=collapsed?'Mostrar estrutura':'Recolher estrutura';
    };
    phaseNav.onclick=e=>{
      const button=e.target.closest('[data-standard-phase]');
      if(!button||(form!==modalForm&&!cancel()))return;
      phaseIndex=Number(button.dataset.standardPhase);
      term.value=kind.value='';
      treeFilter={term:'',kind:''};
      detailTab='geral';
      contextual(byId.get(picksByPhase.get(phaseIndex))||phaseGroups[phaseIndex].phases[0]);
      renderPhases();
      search();
      phaseNav.querySelector('[aria-pressed=true]').focus();
    };
    for(const [selector,open] of [['[data-gi-expand]',true],['[data-gi-collapse]',false]]){
      find(selector).onclick=()=>{if(open){for(const root of phaseGroups[phaseIndex].phases)for(const node of descendants(root))expanded.add(node.id);expanded.add('unplaced')}else expanded.clear();term.value=kind.value='';treeFilter={term:'',kind:''};search()};
    }
    renderPhases();
    term.value=treeFilter.term;
    kind.value=treeFilter.kind;
    term.oninput=kind.onchange=()=>{
      treeFilter={term:term.value,kind:kind.value};
      search();
    };
    const initial=linked.get(selectedNode)||active;
    if(initial)for(const entry of pathOf(initial).slice(0,-1))expanded.add(entry.id);
    contextual(initial);
    search();
    if(v)find('#gi-version').onchange=e=>{const other=e.target.value;e.target.value=v.id;load(s.id,other,selectedNode)};
    panel.querySelector('h2').focus();
  }
  function renderPreview(){
    const groups=new Map(), materialsByNode=new Map();
    for(const item of rows.filter(item=>item.enabled)){
      const siblings=groups.get(item.parent)||[];
      siblings.push(item);groups.set(item.parent,siblings);
    }
    for(const siblings of groups.values())siblings.sort((a,b)=>a.position-b.position||a.title.localeCompare(b.title,'pt-BR'));
    for(const asset of record.assets||[]){
      if(asset.edition!==version.id)continue;
      const list=materialsByNode.get(asset.requirement)||[];
      list.push(asset);materialsByNode.set(asset.requirement,list);
    }
    const periods={none:'Sem recorrência',monthly:'Mensal',quarterly:'Trimestral',semiannual:'Semestral',annual:'Anual',custom:'Personalizada'};

    const phases=(groups.get(null)||[]).filter(item=>item.kind==='phase');
    const catalog=[];
    function collect(node,path=[],processes=[]){
      const parents=[...path,node];
      const related=[...new Set([...processes,...(materialsByNode.get(node.id)||[]).filter(a=>a.kind==='process').map(a=>a.title)])];
      catalog.push({node,path:parents,processes:related});
      for(const child of groups.get(node.id)||[])collect(child,parents,related);
    }
    phases.forEach(phase=>collect(phase));
    const library=kind=>catalog.flatMap(({node,path,processes})=>(materialsByNode.get(node.id)||[])
      .filter(a=>kind==='objective_evidence'?['objective_evidence','evidence'].includes(a.kind):a.kind===kind)
      .map(asset=>({asset,context:[...path.map(n=>n.title),...processes,node.responsible].filter(Boolean).join(' › ')})));
    const branch=(item,visible,opened=false,expandChildren=false)=>{
      const materials=materialsByNode.get(item.id)||[];
      const work=item.kind.endsWith('requirement')||item.kind==='rite';
      const expected=work?[
        ['Responsável',item.responsible||'A definir na implantação'],
        ['Resposta',(responses[item.response]||'A definir')+' · '+(item.mandatory?'Obrigatória':'Opcional')],
        ['Prazo',item.audit_lead_days!=null?(item.audit_lead_days===0?'Dia da auditoria':item.audit_lead_days+' dias antes da auditoria'):
          (item.deadline==null?'A definir':item.deadline+' dias após o início')],
        ['Evidência esperada',item.evidence],
        ['Critério de aceite',item.acceptance],
        ['Aprovação',item.approver]
      ]:[];
      if(item.kind==='rite'){
        const sequence=item.rite_schedule||{};
        expected.push(['Periodicidade',periods[item.frequency]],['Próxima ocorrência',
          item.frequency&&item.frequency!=='none'?(sequence.anchor==='fixed'?'Data planejada anterior':'Após a conclusão anterior'):''],
          ['Lembrete',sequence.noticeDays>0?sequence.noticeDays+' dias antes':''],
          ['Registro previsto',({minutes:'Ata',report:'Relatório'})[sequence.output]]);
      }
      const fields=kind=>materials.filter(a=>a.kind===kind||(kind==='document'&&a.kind==='evidence'));
      const section=(label,list)=>list.length?'<div class="gi-preview-resource"><h4>'+label+'</h4><ul>'+list.map(a=>{
        let note=a.instructions||'';
        if(a.kind==='form_field'){
          try{
            const field=JSON.parse(note);
            if(field.enabled===false||field.visible===false)return '';
            note=[formTypes[field.format||field.type],field.required?'Obrigatório':'Opcional',...(field.options||[])].filter(Boolean).join(' · ');
          }catch{note='Configuração pendente';}
        }
        return '<li><strong>'+esc(assetLabels[a.kind]+' · '+a.title)+'</strong>'+(note?'<p>'+esc(note)+'</p>':'')+'</li>';
      }).join('')+'</ul></div>':'';
      const checklist=['checklist','selection'].includes(item.response)&&item.choices?'<div class="gi-preview-resource"><h4>'+esc(responses[item.response])+'</h4><ul>'+
        item.choices.split('\n').filter(Boolean).map(choice=>'<li>'+esc(choice)+'</li>').join('')+'</ul></div>':'';
      const child=(groups.get(item.id)||[]).filter(n=>visible.has(n.id)).map(n=>branch(n,visible,expandChildren,expandChildren)).join('');
      return '<li><details '+(opened?'open':'')+'><summary>'+esc(types[item.kind]+' · '+item.title)+'</summary>'+
        (item.interpretation||item.summary?'<p>'+esc(item.interpretation||item.summary)+'</p>':'')+
        (expected.length?'<dl>'+expected.filter(([,value])=>value).map(([label,value])=>'<div><dt>'+label+'</dt><dd>'+esc(value)+'</dd></div>').join('')+'</dl>':'')+
        section('Perguntas',fields('question'))+section('Formulário',fields('form_field'))+section('Tarefas',fields('task'))+checklist+
        section('Documentos e evidências',fields('document'))+
        section('Processos relacionados',fields('process').map(a=>({...a,instructions:resourceDetails(a).description})))+
        section('Roteiro de entrevista e auditoria',materials.filter(a=>['interview_question','audit_question'].includes(a.kind))
          .map(a=>({...a,instructions:resourceDetails(a).description})))+
        (child?'<ol>'+child+'</ol>':'')+'</details></li>';
    };
    const kit=new Map();
    for(const {node:item} of catalog){
      if(item.audit_lead_days==null)continue;
      const list=kit.get(item.audit_lead_days)||[];
      list.push(item);kit.set(item.audit_lead_days,list);
    }
    const totalKit=[...kit.values()].flat();
    const configured=totalKit.filter(item=>item.responsible?.trim()&&item.evidence?.trim()&&item.acceptance?.trim()).length;
    const librarySection=(id,title,description)=>`<div id="${id}" role="region" aria-labelledby="${id}-heading" class="gi-preview gi-preview-kit gi-library">
      <div class="gi-library-heading"><h3 id="${id}-heading">${title}</h3><label>Buscar em ${title.toLocaleLowerCase('pt-BR')}<input type="search"></label></div>
      <p class="muted">${description}</p><div data-library-results></div></div>`;
    address(record.model.id,version.id,selectedNode,'previa');
    panel.innerHTML=`<div role="navigation" class="gi-location" aria-label="Localização">${btn('list','Banco de Normas','','tertiary')} <span aria-hidden="true">›</span> ${btn('editor','Voltar ao editor','','tertiary')}</div>
      <div class="gi-heading"><div><h2 tabindex="-1">Prévia da implantação</h2><p class="muted">${esc(version.title)} · v${esc(version.revision)} · ${esc(states[version.state])}</p></div></div>
      <p class="muted">As datas e os responsáveis individuais são definidos na implantação.</p>
      <div class="gi-preview-nav" role="navigation" aria-label="Seções da prévia"><a href="#gi-preview-journey">Jornada</a><a href="#gi-preview-kit">Kit de pré-auditoria</a><a href="#gi-preview-evidence">Evidências</a><a href="#gi-preview-nc">Modelos de NC</a><a href="#gi-preview-audit">Auditoria</a></div>
      <div id="gi-preview-journey" role="region" class="gi-preview" aria-label="Jornada que será aplicada"><h3>Jornada da implantação</h3>
        <div class="gi-preview-toolbar">
          <label>Buscar requisito ou cláusula<input id="gi-preview-term" type="search"></label>
          <label>Fase<select id="gi-preview-phase">${options({'':'Todas',...Object.fromEntries(phases.map(p=>[p.id,p.title]))})}</select></label>
          <label>Processo<select id="gi-preview-process">${options({'':'Todos',...Object.fromEntries([...new Set(catalog.flatMap(i=>i.processes))].sort().map(p=>[p,p]))})}</select></label>
          <label>Papel responsável<select id="gi-preview-role">${options({'':'Todos',...Object.fromEntries([...new Set(catalog.map(i=>i.node.responsible).filter(Boolean))].sort().map(r=>[r,r]))})}</select></label>
        </div><div id="gi-preview-results"></div></div>
      <div id="gi-preview-kit" role="region" aria-label="Kit de pré-auditoria" class="gi-preview gi-preview-kit"><h3>Kit de pré-auditoria</h3>
        ${kit.size?`<p><strong>${configured} de ${totalKit.length}</strong> atividades com papel responsável, evidência e critério de aceite definidos</p>
        <p class="muted">Prazo previsto: data da auditoria menos a antecedência. A regra de prontidão da execução considera atividades aplicáveis validadas sobre o total aplicável. A prévia mede a configuração do kit.</p>
        <ol class="gi-timeline">${[...kit].sort(([a],[b])=>b-a).map(([days,list])=>'<li><details open><summary>'+leadLabel(days)+
          (days===0?'':' da auditoria')+' · '+count(list.length,'atividade')+'</summary><ul>'+list.map(item=>
          '<li><details><summary>'+esc(item.reference_code?item.reference_code+' · '+item.title:item.title)+'</summary><small>Status inicial · Não iniciada</small><p>'+esc(item.interpretation||item.summary||'Orientação a definir')+
          '</p><p>Papel responsável · '+esc(item.responsible||'A definir')+'</p><p>Evidência esperada · '+esc(item.evidence||'A definir')+
          '</p><p>Critério de aceite · '+esc(item.acceptance||'A definir')+'</p></details></li>').join('')+'</ul></details></li>').join('')}</ol>`:'<p>Nenhuma atividade tem antecedência de auditoria configurada.</p>'}
      </div>
      ${librarySection('gi-preview-evidence','Evidências sugeridas','Referências editoriais para orientar a coleta de evidências do cliente.')}
      ${librarySection('gi-preview-nc','Modelos de não conformidade','Sugestões para análise do auditor. O registro de uma constatação exige verificação na execução.')}
      <div id="gi-preview-audit" role="region" aria-label="Jornada da auditoria" class="gi-preview gi-preview-kit"><h3>Jornada da auditoria</h3>
        <ol class="gi-audit-stages">
          <li><strong>Planejar</strong><a href="#gi-preview-kit">Kit de pré-auditoria</a></li>
          <li><strong>Auditar</strong><a href="#gi-preview-journey">Roteiros por requisito</a></li>
          <li><strong>Registrar</strong><a href="#gi-preview-evidence">Evidências sugeridas</a></li>
          <li><strong>Tratar</strong><a href="#gi-preview-nc">Modelos de NC</a></li>
          <li><strong>Entregar</strong><span>Relatório e PDF na auditoria do cliente</span></li>
        </ol>
      </div>`;
    const term=find('#gi-preview-term'),phase=find('#gi-preview-phase'),process=find('#gi-preview-process'),role=find('#gi-preview-role');
    const updateJourney=()=>{
      const visible=new Set(), search=normalize(term.value), filtering=Boolean(search||phase.value||process.value||role.value);
      for(const item of catalog){
        if((phase.value&&item.path[0].id!==phase.value)||(process.value&&!item.processes.includes(process.value))||
          (role.value&&item.node.responsible!==role.value)||!normalize([...item.path.flatMap(n=>[n.title,n.reference_code]),item.node.summary].join(' ')).includes(search))continue;
        item.path.forEach(n=>visible.add(n.id));
      }
      const journey=phases.filter(p=>visible.has(p.id)).map((p,index)=>branch(p,visible,filtering||index===0,filtering)).join('');
      find('#gi-preview-results').innerHTML=journey?'<ol>'+journey+'</ol>':'<p>Nenhuma etapa corresponde aos filtros.</p>';
    };
    term.oninput=phase.onchange=process.onchange=role.onchange=updateJourney;
    updateJourney();
    for(const [selector,kind] of [['#gi-preview-evidence','objective_evidence'],['#gi-preview-nc','nonconformity']]){
      const section=find(selector), control=section.querySelector('input'), entries=library(kind);
      const update=()=>{
        const matches=entries.filter(({asset,context})=>normalize([asset.title,asset.instructions,context].join(' ')).includes(normalize(control.value)));
        section.querySelector('[data-library-results]').innerHTML=matches.length?'<ul>'+matches.map(({asset,context})=>
          '<li><details><summary>'+esc(asset.title)+'</summary><p class="muted">'+esc(context)+'</p>'+
          (asset.kind==='evidence'?'<p>'+esc(asset.instructions)+'</p>':auditContent(asset))+'</details></li>').join('')+'</ul>':
          '<p>'+ (entries.length?'Nenhum resultado para a busca.':'Nenhum modelo configurado nesta versão.')+'</p>';
      };
      control.oninput=update;update();
    }
    panel.querySelector('h2').focus();
  }
  function edit(a,value='',adoption){
    if(form!==modalForm&&!cancel())return;
    const n=a==='edit'?rows.find(x=>x.id===value):null,kind=n?.kind||a;
    const node=Object.hasOwn(types,kind), op=node?'node':a;
    let sections;
    const obj=n?{...n,anchor:n.rite_schedule?.anchor,noticeDays:n.rite_schedule?.noticeDays,output:n.rite_schedule?.output}:((node||a==='copy'||a==='asset'||a==='create'?{}:version)||{});
    const field=(name,label,type='text',required=true,defaultValue='')=>{
      const v=obj[name]??defaultValue,attrs='name="'+name+'" '+(required?'required':'');
      return '<label class="'+(type==='area'?'wide':'')+'">'+label+(required?' *':'')+(typeof type==='object'?'<select '+attrs+'>'+options(type,v)+'</select>':type==='area'?'<textarea rows="3" '+attrs+'>'+esc(v)+'</textarea>':'<input '+attrs+' type="'+type+'" value="'+esc(v)+'" '+(type==='number'?'min="'+(['position','fieldPosition'].includes(name)?1:name==='progress_weight'?0.001:0)+'" max="'+(['position','fieldPosition'].includes(name)?99999:name==='progress_weight'?10000:name==='audit_lead_days'?365:name==='noticeDays'?999:3650)+'"'+(name==='progress_weight'?' step="0.001"':''):'')+'>')+'</label>';
    };
    request={op,data:adoption||{...context}};
    let fields='';
    if(node){
      const parent=n?n.parent:(value||null);
      request.data={...context,id:n?.id||null,kind,parent,summary:'',interpretation:'',evidence:'',responsible:'',approver:'',frequency:'none',response:'text',mandatory:true,choices:'',note:'',acceptance:'',source:'',dependency:null,deadline:null,...n,...context};
      fields=field('title','Título')+field('position','Ordem','number',true,1+Math.max(0,...rows.filter(x=>x.parent===parent).map(x=>x.position)))+field('enabled','Situação',{true:'Ativo',false:'Inativo'},true,true);
      if(n&&kind!=='phase'){
        const allowed={clause:['phase','clause'],criterion:['phase'],requirement:['clause','criterion','phase'],subrequirement:['requirement'],rite:['requirement','phase']}[kind];
        const candidate=rows.filter(row=>row.id!==n.id&&allowed?.includes(row.kind));
        const names=new Map(rows.map(row=>[row.id,row.title]));
        const branches=Object.fromEntries([['','Escolha um grupo'],...candidate.map(row=>[row.id,(names.get(row.parent)?names.get(row.parent)+' › ':'')+row.title])]);
        fields+=field('parent','Mover para',branches,true,branches[n.parent]?n.parent:'');
      }
      if(kind.endsWith('requirement')||kind==='rite'){
        sections=[
          ['Geral',fields+field('reference_code','Código do item','text',false)+field('summary','Descrição resumida','area')+field('interpretation','Orientações ao cliente','area')+
            field('source','Fonte ou referência normativa','text',true,version.source)+field('mandatory','Obrigatoriedade',{true:'Obrigatório',false:'Opcional'},true,true)+
            field('progress_weight','Peso no progresso','number',true,1)+field('note','Observação técnica','area',false)],
          ['Execução',field('response','Tipo de resposta',responses)+field('choices','Opções, uma por linha para seleção ou checklist','area',false)+
            field('deadline','Prazo desde o início, em dias','number')+
            (kind==='rite'?field('anchor','Calcular próxima ocorrência a partir de',{completion:'Conclusão anterior',fixed:'Data planejada anterior'},true,'completion')+
              field('noticeDays','Antecedência do lembrete em dias','number',true,0)+field('output','Resultado documental previsto',{none:'Nenhum',minutes:'Ata',report:'Relatório'},true,'none'):
              field('audit_lead_days','Dias antes da auditoria','number',false)+'<p class="wide muted">Para preparação de auditoria. Use 0 para o dia da auditoria.</p>')+
            field('frequency',kind==='rite'?'Periodicidade do rito':'Periodicidade de revisão',{none:'Sem repetição',monthly:'Mensal',quarterly:'Trimestral',semiannual:'Semestral',annual:'Anual',custom:'Conforme orientação técnica'})+
            field('dependency','Depende de',{'':'Sem dependência',...Object.fromEntries(rows.filter(x=>x.enabled&&x.kind.endsWith('requirement')&&x.id!==n?.id).map(x=>[x.id,x.title]))},false)],
          ['Documentos e evidências',field('evidence','Documento ou evidência esperada')+field('acceptance','Critério de aceite e conclusão','area')+
            '<p class="wide muted">Upload, texto com evidência e documento com aprovação exigem evidência no fluxo do cliente.</p>'],
          ['Responsabilidades',field('responsible','Papel responsável padrão')+field('approver','Papel aprovador','text',kind==='rite')+
            '<p class="wide muted">As pessoas são atribuídas na implantação do cliente. Um papel aprovador torna a validação obrigatória.</p>']
        ];
        fields='<div role="group" class="wide gi-form-tabs" aria-label="Seções de edição">'+sections.map(([label],index)=>'<button type="button" class="secondary" data-edit-section="'+index+'" aria-pressed="'+(index===0)+'">'+esc(label)+'</button>').join('')+'</div>'+
          sections.map(([label,content],index)=>'<fieldset class="wide" '+(index?'hidden':'')+'><legend>'+esc(label)+'</legend><div class="gi-fields">'+content+'</div></fieldset>').join('');
      }else{
        fields+=field('summary','Descrição','area',false)+field('source','Referência ou fonte','text',false);
      }
    }else if(a==='asset'){
      const [assetKind,parent,id]=value.split(':');
      const existing=(record.assets||[]).find(item=>item.edition===version.id&&item.id===id);
      request.data={...context,kind:assetKind,parent,id:id||null};
      fields=field('title',assetLabels[assetKind],'text',true,existing?.title||'');
      if(Object.hasOwn(auditLabels,assetKind)){
        request.op='audit_resource';
        const details=existing?resourceDetails(existing):{};
        const keys=assetKind==='nonconformity'?['description','causes','actions','closureEvidence']:
          assetKind==='objective_evidence'?['description','topic']:['description'];
        fields+=keys.map(key=>field(key,auditFields[key],key==='topic'?'text':'area',assetKind!=='process'&&key!=='topic',details[key]||'')).join('');
      }else if(assetKind==='form_field'){
        const cfg=existing?readForm(existing):{};
        const choice=cfg.format==='short'?'text':cfg.format||(cfg.type==='text'?'legacy_text':cfg.type)||'text';
        const choices=Object.fromEntries(Object.entries(formTypes).filter(([key])=>key!=='short'&&(key!=='legacy_text'||choice==='legacy_text')));
        fields+=field('fieldType','Tipo',choices,true,choice);
        fields+=field('fieldRequired','Obrigatório',{true:'Sim',false:'Não'},true,cfg.required??true);
        fields+=field('fieldPosition','Ordem de apresentação','number',true,cfg.position||existing?.position||1);
        fields+=field('fieldEnabled','Situação',{true:'Ativo',false:'Inativo'},true,cfg.enabled??true);
        fields+=field('fieldVisible','Visibilidade',{true:'Visível',false:'Oculto'},true,cfg.visible??true);
        fields+=field('fieldDescription','Descrição','text',false,cfg.description||'');
        fields+=field('fieldGuidance','Instruções de preenchimento','area',false,cfg.guidance||'');
        fields+=field('fieldOptions','Opções, uma por linha','area',false,(cfg.options||[]).join('\n'));
      }else fields+=field('instructions','Instruções','area',false,existing?.instructions||'');
    }else if(a==='import_file'){
      fields='<label class="wide">Arquivo <input type="file" name="file" accept=".csv,.xlsx" required></label><p class="wide">Colunas obrigatórias: fase, clausula e requisito. Use conteúdo próprio ou autorizado. Os itens entram no rascunho como A VALIDAR.</p><div class="wide" data-import-preview role="status"></div>';
    }else if(a==='copy'){
      fields=field('code','Código do novo modelo')+field('title','Título do novo modelo','text',true,version.title+' (cópia)');
    }else if(a==='create'||a==='save'){
      fields=(a==='create'?field('code','Código'):'')+field('kind','Categoria',kinds)+field('title','Título');
      fields+=field('edition_label','Edição da fonte')+field('source','Fonte')+field('summary','Escopo','area')+field('objective','Objetivo','area');
      if(a==='save')fields+=field('notice','Edital da premiação','text',false)+field('notice_date','Data do edital','date',false);
    }else{
      if(a==='audit_stages')request.data.parent=value;
      if(a==='new')request.data.kind=version?.kind||'standard';
      fields='<p class="wide">'+esc(adoption?.name||record.model.name)+' · '+esc(actions[a])+'? '+esc(({audit_stages:'Use estas etapas quando forem aplicáveis ao programa de auditoria.',journey_defaults:'Insere apenas as fases padrão ausentes. Nenhum conteúdo normativo será gerado.',publish:'A nova edição fica disponível para adoção. As implantações preservam a edição adotada.',remove:'A exclusão lógica só é aceita sem vínculos.',archive:'Não será possível editar este modelo.',adopt:'Cria uma cópia protegida na empresa ativa.'})[a])+'</p>';
    }
    if(a==='publish')fields+='<label class="wide gi-check"><input type="checkbox" name="reviewed" value="true" required> Confirmo a revisão técnica do conteúdo desta edição.</label><label class="wide gi-check"><input type="checkbox" name="edition_confirmed" value="true" required> Conferi a edição e as fontes registradas.</label><label>Itens A VALIDAR<select name="review_status" required><option value="">Selecione</option><option value="resolved">Resolvidos</option><option value="accepted">Aceitos com justificativa</option></select></label><label class="wide">Decisão da revisão<textarea name="review_decision" minlength="12" maxlength="2000" required></textarea></label>';
    function bindCustomerPreview(target){
      if(!target)return;
      const input=name=>form.elements.namedItem(name)?.value||'';
      const skeleton=type=>{
        if(['attachment','document','upload','document_approval'].includes(type))return '<input type="file" disabled aria-label="Anexo">';
        if(['long','legacy_text','justification'].includes(type))return '<textarea rows="3" disabled aria-label="Resposta longa"></textarea>';
        if(['select','multiple','boolean','checklist'].includes(type))return '<p class="muted">'+esc(({boolean:'Sim / Não',checklist:'Itens do checklist',multiple:'Múltipla escolha',select:'Selecione uma opção'})[type])+'</p>';
        return '<input type="'+esc(({number:'number',date:'date',url:'url',link:'url',external_link:'url',indicator:'number'})[type]||'text')+'" disabled aria-label="Resposta">';
      };
      const update=()=>{
        const current=(record.assets||[]).filter(asset=>asset.edition===version?.id&&asset.requirement===(n?.id||request.data.parent)&&asset.kind==='form_field'&&asset.id!==request.data.id)
          .map(asset=>({...readForm(asset),label:asset.title})).filter(cfg=>cfg.enabled!==false&&cfg.visible!==false)
          .sort((a,b)=>(a.position||0)-(b.position||0));
        const choice=input('fieldType')||input('response')||n?.response||'text';
        const isField=request.data.kind==='form_field';
        target.innerHTML='<h4>Prévia para o cliente</h4><p><strong>'+esc(input('title')||'Enunciado da questão')+'</strong></p>'+
          (input('reference_code')?'<small>'+esc(input('reference_code'))+'</small>':'')+
          (input('interpretation')||input('fieldGuidance')?'<p>'+esc(input('interpretation')||input('fieldGuidance'))+'</p>':'')+
          (current.length?current.map(cfg=>'<p>'+esc(cfg.label)+'</p>'+skeleton(cfg.format||cfg.type)).join('')+(isField?skeleton(choice):''):
            (/text.*evidence|text.*attachment/.test(choice)?skeleton('long')+skeleton('attachment'):skeleton(choice)))+
          '<small class="muted">Prévia sem envio de respostas.</small>';
      };
      form.addEventListener('input',update);form.addEventListener('change',update);update();
    }
    const bindFieldOptions=()=>{
      const type=form.elements.namedItem('fieldType');
      const input=form.elements.namedItem('fieldOptions');
      if(!type||!input)return;
      const update=()=>{
        const hasChoices=['select','multiple','checklist'].includes(type.value);
        input.closest('label').hidden=!hasChoices;
        input.required=hasChoices;
      };
      type.onchange=update;
      update();
    };
    const bindSections=()=>{
      if(!sections)return;
      const tabs=[...form.querySelectorAll('[data-edit-section]')],groups=[...form.querySelectorAll('fieldset')];
      const show=index=>{
        groups.forEach((group,i)=>{group.hidden=i!==index;tabs[i].setAttribute('aria-pressed',String(i===index))});
      };
      tabs.forEach((tab,i)=>{tab.onclick=()=>show(i)});
      form.noValidate=true;
      form.revealField=el=>{
        const index=groups.indexOf(el.closest('fieldset'));
        if(index>=0)show(index);
        el.reportValidity();
        el.focus();
      };
    };
    if((node||a==='asset')&&find('.gi-context')?.offsetWidth){
      const pane=find('.gi-context');
      const previous=pane.innerHTML;
      const path=pane.querySelector('.norm-crumb-wrap')?.outerHTML||'';
      const leaving=pane.querySelector('[data-do=edit]')||pane;
      pane.innerHTML=path+'<h3>'+esc((n||request.data.id?'Editar ':'Adicionar ')+(node?types[kind]:assetLabels[request.data.kind]).toLowerCase())+'</h3>'+((n?.kind.endsWith('requirement')||kind.endsWith('requirement')||request.data.kind==='form_field'||request.data.kind==='question')?'<div class="norm-edit-grid"><form></form><aside class="norm-customer-preview"></aside></div>':'<form></form>')+'<p role="alert"></p>';
      form=pane.querySelector('form');
      form.innerHTML=fields+'<div class="wide tools gi-save-actions">'+btn('cancel','Cancelar','','tertiary')+'<button type="submit">Salvar</button></div>';
      bindFieldOptions();
      bindSections();
      bindCustomerPreview(pane.querySelector('.norm-customer-preview'));
      if(request.data.kind==='form_field')form.querySelector('.gi-save-actions').insertAdjacentHTML('beforebegin','<p class="wide muted">Adicione um campo para cada formato que a questão precisa coletar.</p>');
      form.onsubmit=save;
      restoreInline=()=>{pane.innerHTML=previous;form=modalForm;if(leaving!==pane)pane.querySelector('[data-do=edit]')?.focus();else pane.focus();};
      baseline=new URLSearchParams(new FormData(form)).toString();
      form.querySelector('input,textarea,select')?.focus();
      return;
    }
    form=modalForm;
    dialog.classList.toggle('gi-node-editor',node);
    find('#gi-heading').textContent=node?types[kind]:a==='asset'?assetLabels[request.data.kind]:actions[a];find('[role=alert]').textContent='';
    form.innerHTML=fields+'<div class="wide tools">'+btn('cancel','Cancelar')+'<button type="submit">'+(fields.includes('<label')?'Salvar':esc(actions[a]))+'</button></div>';
    bindFieldOptions();
    bindSections();
    if(a==='import_file'){
      form.querySelector('[type=submit]').textContent='Gerar prévia';
      form.elements.file.onchange=()=>{delete request.importFile;form.querySelector('[data-import-preview]').replaceChildren();form.querySelector('[type=submit]').textContent='Gerar prévia';};
    }
    baseline=new URLSearchParams(new FormData(form)).toString();dialog.showModal();
  }
  let restoreInline;
  function cancel(){
    if(busy||(baseline!==new URLSearchParams(new FormData(form)).toString()&&!confirm('Descartar alterações não salvas?')))return false;
    if(form===modalForm)dialog.close();else restoreInline();
    return true;
  }
  dialog.oncancel=e=>{e.preventDefault();cancel()};
  box.onclick=e=>{
    const tab=e.target.closest('button[data-detail-tab]');
    if(tab){
      const pane=tab.closest('.gi-context');
      detailTab=tab.dataset.detailTab;
      for(const control of pane.querySelectorAll('[data-detail-tab]'))control.setAttribute('aria-pressed',String(control===tab));
      for(const group of pane.querySelectorAll('[data-detail-panel]'))group.hidden=group.dataset.detailPanel!==detailTab;
      return;
    }
    const b=e.target.closest('button[data-do]');if(!b||busy)return;
    const {do:a,value}=b.dataset;
    if(a==='reset-filters')return;
    if(a==='legacy'){local.click();open.hidden=false;open.textContent='Voltar ao catálogo mestre';return}
    if(a==='cancel')return cancel();
    if(a==='close'){panel.replaceChildren();open.focus();return}
    if(a==='get'||a==='list')return load(value);
    if(a==='open-draft')return load(record.model.id,value);
    if(a==='open-preview'||a==='open-history')return load(value,null,null,a==='open-preview'?'previa':'historico');
    if(a==='preview'){if(form===modalForm||cancel())renderPreview();return}
    if(a==='editor'){render();return}
    if(a==='locate'){
      if(form!==modalForm&&!cancel())return;
      treeFilter={term:'',kind:''};selectedNode=value;render();
      find('.gi-context')?.scrollIntoView({block:'nearest'});
      return;
    }
    edit(a,value);
  };
  async function save(e){
    e.preventDefault();if(busy||request?.op==='preview')return;
    const invalid=form.querySelector(':invalid');
    if(invalid){if(form.revealField)form.revealField(invalid);else invalid.reportValidity();return}
    const turn=epoch,submit=form.querySelector('[type=submit]'),label=submit.textContent;
    const data={...request.data,...Object.fromEntries(new FormData(form))};
    if(request.op==='asset'&&data.kind==='form_field'){
      const choice=data.fieldType;
      const options=choice==='boolean'?['Sim','Não']:['select','multiple','checklist'].includes(choice)?
        data.fieldOptions.split('\n').map(value=>value.trim()).filter(Boolean):[];
      const type=({legacy_text:'text',long:'text',url:'text',boolean:'select',document:'attachment'})[choice]||choice;
      const format=choice==='text'?'short':choice!==type&&choice!=='legacy_text'?choice:undefined;
      data.instructions=JSON.stringify({type,format,options,required:data.fieldRequired==='true',
        position:Number(data.fieldPosition),enabled:data.fieldEnabled==='true',visible:data.fieldVisible==='true',
        description:data.fieldDescription.trim(),guidance:data.fieldGuidance.trim()});
      for(const key of ['fieldType','fieldRequired','fieldPosition','fieldEnabled','fieldVisible','fieldDescription','fieldGuidance','fieldOptions'])delete data[key];
    }
    if(request.op==='node'){
      data.dependency||=null;
      if(data.audit_lead_days==='')data.audit_lead_days=null;
      if(data.kind==='rite'){
        data.rite_schedule={anchor:data.anchor,noticeDays:Number(data.noticeDays),output:data.output};
        delete data.anchor;delete data.noticeDays;delete data.output;
      }
      if(['selection','checklist'].includes(data.response)&&!data.choices.trim()){(form.closest('.gi-context')||form.parentElement).querySelector('[role=alert]').textContent='Preencha as opções disponíveis.';if(form.revealField)form.revealField(form.elements.choices);else form.elements.choices.focus();return}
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
      busy=false;if(form===modalForm)dialog.close();else restoreInline();
      if(request.op==='adopt'){await refresh();msg.textContent='Modelo disponível na empresa.';return}
      const operation=request.op;
      await load(operation==='remove'?null:result.id,result.edition,result.node||(operation==='asset'&&selectedNode?.startsWith('resource:')&&data.id?'resource:'+data.id:operation==='asset'?data.parent:data.id||data.parent)||selectedNode);
      if(!msg.textContent){
        msg.className='gi-message notice success';
        msg.textContent=operation==='import_file'?(result.existing?'Este arquivo já foi importado nesta edição.':result.added+' requisitos adicionados ao rascunho.'):'Alteração salva.';
      }
    }catch(err){if(turn===epoch)(form.closest('.gi-context')||form.parentElement).querySelector('[role=alert]').textContent=err.message||'Erro ao salvar. Tente novamente.'}
    finally{busy=false;submit.disabled=false;submit.textContent=request?.importFile?'Confirmar importação':label}
  };
  modalForm.onsubmit=save;
  open.onclick=()=>{if(root.querySelector('#standardDetail:not([hidden])')){root.querySelector('#standardBack')?.click();if(root.querySelector('#standardDetail:not([hidden])'))return}if(form!==modalForm&&!cancel())return;mode(true);load()};
  window.addEventListener('beforeunload',event=>{
    if(form===modalForm&&!dialog.open)return;
    if(busy||baseline!==new URLSearchParams(new FormData(form)).toString()){event.preventDefault();event.returnValue=''}
  });
  window.addEventListener('integralone:logout-start',clear);
  window.addEventListener('integralone:bootstrap-start',clear);
  window.addEventListener('integralone:unauthenticated',clear);
  return {access,hasSelection:()=>Boolean(selection()[0]),view:id=>{if(!authorized)return false;mode(true);load(id);return true}};
}
