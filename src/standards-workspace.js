export function standardIcon(kind) {
  const paths={task:'M4 5h16v15H4zM8 10l2 2 5-5m-7 9h7',document:'M6 3h9l4 4v14H6zM9 11h7m-7 4h7',phase:'M4 21V4m0 1h13l-3 4 3 4H4',plan:'M4 6h16v14H4zM8 3v6m8-6v6M4 11h16',layers:'m12 3 9 5-9 5-9-5zm-9 9 9 5 9-5m-18 4 9 5 9-5',clause:'M3 7h7l2 2h9v10H3z',requirement:'M6 3h9l4 4v14H6zM9 11h7m-7 4h7',question:'M4 5h16v12H9l-5 4zm5 5h7m-7 3h5',audit:'m4 12 5 5L20 6'};
  return '<svg class="norm-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+(paths[kind]||paths.requirement)+'"/></svg>';
}

export function standardOverview(counts, children, esc) {
  return '<dl class="norm-metrics">'+[['Grupos de trabalho',counts.groups],['Questões cadastradas',counts.questions],['Documentos solicitados',counts.documents]].map(([label,count])=>'<div><dt>'+label+'</dt><dd>'+count+'</dd></div>').join('')+'</dl>'+
    (children.length?'<h4>Grupos e requisitos</h4><ul class="norm-related">'+children.map(child=>'<li><button type="button" class="secondary" data-norm-locate="'+esc(child.id)+'">'+child.icon+'<span>'+esc(child.title)+'</span><small>'+child.count+'</small><span aria-hidden="true" style="flex:none">›</span></button></li>').join('')+'</ul>':'');
}
export function standardPhaseGroups(phases) {
  const groups = ['Kickoff', 'Planejamento', 'Implantação', 'Pré-auditoria', 'Auditoria']
    .map(label => ({label, phases: []}));
  for (const phase of phases) {
    const name = [phase.title, phase.name, phase.code, phase.reference_code].filter(Boolean)
      .join(' ').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
    const index = /kick.?off|diagnostico|abertura/.test(name) ? 0
      : /pre[-_ ]?auditoria|kit.*auditoria/.test(name) ? 3
      : /auditoria|stage [12]/.test(name) ? 4
      : /planejamento/.test(name) ? 1 : 2;
    groups[index].phases.push(phase);
  }
  return groups;
}

export function standardFamilies(models) {
  const groups = new Map();
  for (const model of models) {
    const code = String(model.code || '').match(/^ISO(?:[\s/-]*IEC)?[\s-]+(\d+)(?:-(\d+))?(?=$|[:\s|·])/i);
    const family = code ? 'ISO' + (/IEC/i.test(code[0]) ? '/IEC' : '') + ' ' + code[1] + (code[2] ? '-' + code[2] : '') : model.code;
    const year=code&&(String(model.code).slice(code[0].length).match(/^:(\d{4})/)?.[1]||String(model.edition_label||'').match(/^\s*(\d{4})\b/)?.[1]);
    const key = code ? family+(year?':'+year:'') : model.id;
    if (!groups.has(key)) groups.set(key, {family:key===model.id?family:key, models: []});
    groups.get(key).models.push(model);
  }
  return [...groups.values()];
}

export function standardPhaseTabs(groups, active, esc, icon=standardIcon) {
  return '<div class="io-standard-phases" role="group" aria-label="Fases da jornada">' + groups.map(({label, phases}, index) =>
    '<button type="button" class="secondary" data-standard-phase="' + index + '" aria-pressed="' + (index === active) + '">' +
    icon(['phase','plan','layers','requirement','audit'][index])+'<span>'+esc(label)+'<small>'+phases.length+(phases.length===1?' fase':' fases')+(groups[index].content==null?'':' · '+groups[index].content+' itens')+'</small></span></button>'
  ).join('') + '</div>';
}

export const standardWorkspaceStyles = `
  #standards .io-standard-phases{display:flex;flex-wrap:wrap;gap:6px;margin:12px 0 16px}
  #standards .io-standard-phases button{min-height:40px}
  #standards .io-standard-phases small{margin-inline-start:4px;font-size:.75em}
  #standards .io-standard-phases [aria-pressed=true]{background:var(--io-color-brand,#096550)!important;color:white!important}
  #standards .io-family summary{cursor:pointer;padding:8px 0}
  #standards .io-family small{margin-left:8px}
  #standards .io-family table{margin-top:6px}
  #standardDetail .standard-workspace{display:grid;grid-template-columns:minmax(225px,32%) minmax(0,1fr);border:1px solid var(--io-line,#d6e2df);border-radius:8px}
  #standardDetail :is(.standard-outline,.standard-context){padding:14px;min-width:0;max-height:70vh;overflow:auto;overflow-wrap:anywhere}
  #standardDetail .standard-outline{border-inline-end:1px solid var(--io-line,#d6e2df)}
  #standardDetail .standard-outline ul{list-style:none;margin:0;padding-inline-start:14px}
  #standardDetail .standard-outline > ul{padding:0}
  #standardDetail .standard-branch{position:relative;padding-inline-start:22px}
  #standardDetail .standard-branch > details > summary{position:absolute;top:4px;left:0}
  #standardDetail .standard-outline summary{cursor:pointer;padding:4px}
  #standardDetail .standard-outline [data-standard-pick]{background:transparent;border:1px solid transparent;color:inherit;text-align:start;padding:6px 8px;min-height:36px;white-space:normal}
  #standardDetail .standard-outline [aria-current=true]{background:#deeee8;font-weight:600}
  #standardDetail .standard-outline input{width:100%}
  #standardDetail .standard-node-actions{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-block:10px}
  #standardDetail .standard-node-actions details button{display:block;margin-block:5px}
  #standardDetail .standard-more summary{cursor:pointer;width:max-content;padding:6px}
  #standardDetail .standard-version-panel{margin-top:12px}
  #standardDetail [hidden]{display:none!important}
  @media(max-width:760px){
    #standardDetail .standard-workspace{grid-template-columns:minmax(0,1fr)}
    #standardDetail .standard-outline{border-inline-end:0;border-block-end:1px solid var(--io-line,#d6e2df);max-height:44vh}
    #standardDetail .standard-context{max-height:none}
  }

  #standards{--norm-line:#dce7e2;--norm-green:#12624f;--norm-tint:#e5f2ea}
  #standards .io-standard-phases{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px;margin:16px 0}
  #standards .io-standard-phases button{min-height:68px;display:flex;align-items:center;gap:9px;text-align:start;white-space:normal;padding:8px;border:1px solid var(--norm-line);background:white;color:#193d34}
  #standards .io-standard-phases [aria-pressed=true]{background:var(--norm-tint)!important;color:var(--norm-green)!important;border-color:#6aab96!important}
  #standards .io-standard-phases small{display:block;font-weight:400;color:#49675e;font-size:.75em}
  #standards .norm-icon{width:16px;height:16px;flex:none;vertical-align:middle;color:var(--norm-green)}
  #standards .io-standard-phases .norm-icon{width:29px;height:29px;padding:5px;border-radius:6px;background:#eff5f1}
  #standards :is(.gi-tree-navigation,[data-local-tree]) :is(ul,li){width:100%;min-width:0;margin:0;padding:0;list-style:none}
  #standards :is(.gi-branch,.standard-branch,.norm-leaf){position:relative;display:block;padding:0;min-width:0}
  #standards :is(.gi-branch,.standard-branch)>details{margin:0;padding:0;border:0;width:100%;display:block}
  #standards :is(.gi-branch,.standard-branch)>details>summary{position:absolute;z-index:1;top:0;inset-inline-start:var(--indent);width:29px;height:36px;padding:7px 2px;cursor:pointer;text-align:center;color:#49675e}
  #standards :is([data-gi-select],[data-standard-pick]){display:flex!important;align-items:center;gap:7px;width:100%;min-height:36px;margin:0!important;padding:6px 7px 6px calc(30px + var(--indent));text-align:start;white-space:normal;word-break:normal;overflow-wrap:anywhere;background:transparent!important;border:0!important;color:#193d34!important;font-weight:500;line-height:1.28}
  #standards :is([data-gi-select],[data-standard-pick]) span{flex:1;min-width:0}
  #standards :is([data-gi-select],[data-standard-pick]) small{margin-inline-start:auto;font-variant-numeric:tabular-nums;color:#526c63}
  #standards :is([data-gi-select],[data-standard-pick]):hover{background:#f1f7f3!important}
  #standards :is([data-gi-select],[data-standard-pick])[aria-current=true]{background:var(--norm-tint)!important;box-shadow:inset 3px 0 var(--norm-green);font-weight:650}
  #standards .norm-metrics{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:14px 0}
  #standards .norm-metrics div{border:1px solid var(--norm-line);background:#f5f9f6;border-radius:8px;padding:10px}
  #standards .norm-metrics dt{color:#49675e;font-size:.82rem}
  #standards .norm-metrics dd{margin:3px 0 0;color:var(--norm-green);font-weight:700;font-size:1.25rem}
  #standards .norm-related{list-style:none;padding:0!important;margin:12px 0}
  #standards .norm-related button{width:100%;display:flex;align-items:center;gap:9px;text-align:start;white-space:normal;border:1px solid var(--norm-line);background:#f5f9f6;color:#193d34;padding:10px;margin-bottom:4px}
  #standards .norm-related small{margin-inline-start:auto}
  #standards .norm-edit-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(175px,30%);gap:16px;align-items:start}
  #standards .norm-customer-preview{background:#f4f8f5;border:1px solid var(--norm-line);border-radius:8px;padding:13px;overflow-wrap:anywhere}
  #standards .norm-customer-preview h4{font-size:.8rem;color:var(--norm-green);margin:0 0 10px}
  #standards .norm-customer-preview :is(input,textarea){width:100%;min-width:0}
  #standards .norm-outline-closed :is(.gi-outline,.standard-outline){display:none}
  #standards :is(.gi-workspace,.standard-workspace).norm-outline-closed{grid-template-columns:minmax(0,1fr)!important}
  #standards .norm-variants{margin-block:5px}
  #standards .norm-variants summary{cursor:pointer;color:var(--norm-green);font-size:.8rem}
  @media(max-width:1020px){#standards .io-standard-phases{grid-template-columns:repeat(auto-fit,minmax(115px,1fr))}}
  @media(max-width:850px){#standards .norm-edit-grid{grid-template-columns:minmax(0,1fr)}}

  #standards .norm-legacy-list{list-style:none;margin:0;padding:0}
  #standards .norm-legacy-list>li{display:flex;justify-content:space-between;gap:12px;border-bottom:1px solid var(--norm-line);padding:12px 0}
  #standards .norm-legacy-list>li p{margin:4px 0 0}
  #standards .norm-legacy-list button{white-space:normal;text-align:start}
  #standards #gi-work .gi-tree-navigation :is(ul,li){width:100%;padding:0;margin:0;position:static}
  #standards #gi-work .gi-branch{padding:0}
  #standards #gi-work .gi-branch>details>summary{top:0;left:var(--indent);padding:7px 2px}
  #standards #gi-work .gi-tree-navigation button[data-gi-select],
  #standards #standardDetail .standard-outline button[data-standard-pick]{padding-inline-start:calc(30px + var(--indent));border:0!important}
  #standards #gi-work .gi-workspace{grid-template-columns:clamp(245px,27%,340px) minmax(0,1fr)}
  #standards #gi-work .gi-outline{background:white}
  #standards [data-norm-toggle],#standards [data-local-toggle]{margin-bottom:6px}
  #standards #gi-work .gi-context form input[name=title]{font-weight:600}
  @media(max-width:760px){
    #standards #gi-work .gi-workspace{grid-template-columns:minmax(0,1fr)}
    #standards .norm-legacy-list>li{display:block}
  }
  #standards #gi-work .gi-editor-tools{align-items:center;gap:10px;margin:0;padding:0}
  #standards #gi-work .gi-editor-tools label{display:flex;align-items:center;gap:7px}
  #standards #gi-work .gi-editor-tools select{margin:0}
  #standards #gi-work .gi-editor-tools [data-norm-toggle]{margin:0;min-height:36px}
  #standards #gi-work .gi-heading{margin:14px 0 9px}
  #standards #gi-work .gi-heading h2{font-size:clamp(1.3rem,2vw,1.76rem)}
  #standards #gi-work .io-standard-phases button{min-height:62px;padding:8px}
  #standards #gi-work .io-standard-phases .norm-icon{width:30px;height:30px;box-sizing:border-box}
  #standards #gi-work .norm-related button{background:#f5f9f6!important;border-color:var(--norm-line)!important}

#standards #gi-work .gi-workspace,#standards #standardDetail .standard-workspace{display:grid;grid-template-columns:minmax(0,var(--norm-outline-size,37%)) 7px minmax(0,1fr);min-width:0;align-items:stretch}
#standards :is(.gi-outline,.standard-outline){display:flex;flex-direction:column;min-width:0;padding:14px;overflow:hidden!important;border:0!important}
#standards :is(.gi-tree-navigation,[data-local-tree]){position:static!important;min-width:0;width:100%;overflow:auto!important;overscroll-behavior:contain;scrollbar-gutter:stable}
#standards :is(.gi-context,.standard-context){min-width:0;overflow:auto;overscroll-behavior:contain}
#standards [data-tree-divider]{cursor:col-resize;touch-action:none;background:#e7efea;border-inline:1px solid #dce7e2}
#standards [data-tree-divider]:is(:hover,:focus-visible){background:#79a998;outline:2px solid #12624f;outline-offset:-2px}
#standards .norm-outline-closed [data-tree-divider]{display:none}
#standards .norm-flat-tree{margin:0!important;padding:0!important;list-style:none;width:100%;min-width:0}
#standards .norm-flat-tree .norm-tree-row{display:flex;align-items:center;gap:2px;width:100%;min-width:0;padding:0 4px 0 calc(var(--depth)*clamp(8px,1vw,16px));margin:0;box-sizing:border-box;min-height:36px;border:0;border-radius:4px;background:transparent}
#standards .norm-flat-tree .norm-tree-row[data-current=true]{background:#e5f2ea;box-shadow:inset 3px 0 #12624f}
#standards .norm-flat-tree .norm-tree-row:hover{background:#eff6f1}
#standards .norm-flat-tree .norm-tree-row button{min-height:34px!important;margin:0!important;border:0!important;background:transparent!important;box-shadow:none;color:#193d34!important;font-weight:500}
#standards .norm-flat-tree [data-tree-toggle],#standards .norm-tree-spacer{display:grid;place-items:center;flex:0 0 24px;width:24px;padding:0!important;font-size:18px}
#standards .norm-flat-tree [data-tree-select]{display:flex;align-items:center;gap:8px;flex:1 1 0;min-width:0;text-align:start;padding:4px!important}
#standards .norm-flat-tree [data-tree-select] small{flex:none;margin-inline-start:auto;color:#526c63}
#standards .norm-tree-title{min-width:0;flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;word-break:normal;overflow-wrap:normal}
#standards .norm-crumb-wrap{display:flex;align-items:start;gap:8px;position:relative;min-width:0;margin-bottom:10px}
#standards :is(.gi-context,.standard-context) .norm-crumb{flex:1;min-width:0;padding:0;color:#456258}
#standards .norm-crumb ol{display:flex;gap:5px;align-items:stretch;min-width:0;list-style:none;padding:0;margin:0}
#standards .norm-crumb li{display:flex;align-items:center;gap:5px;min-width:0;flex:0 1 auto}
#standards .norm-crumb li:last-child{flex:1 1 auto}
#standards .norm-crumb-separator{flex:none}
#standards .norm-crumb :is(button,[aria-current]){display:block!important;width:auto!important;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#standards .norm-full-path{flex:none;padding:0;margin:0;border:0}
#standards .norm-full-path summary{cursor:pointer;min-width:30px;min-height:30px;text-align:center;list-style:none}
#standards .norm-full-path ol{position:absolute;top:100%;right:0;z-index:3;width:min(320px,100%);box-sizing:border-box;margin:0;padding:12px 12px 12px 32px;background:#fff;border:1px solid #dce7e2;border-radius:6px}
#standards .norm-full-path button{text-align:start}
#standards .norm-context-section{border-top:1px solid #dce7e2;padding-block:12px}
#standards .norm-context-section h4{margin:0}
#standards .norm-context-section-head{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px}
#standards :is(.standard-context,.gi-context) :is(h3,h4,p){word-break:normal;overflow-wrap:break-word}
#standards .norm-crumb button{min-height:30px!important;padding:0 2px!important;text-decoration:underline;text-underline-offset:3px;border:0!important;background:transparent!important;color:#12624f!important}
#standards .norm-tags{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0}
#standards .norm-tags span{background:#eaf2ed;padding:3px 7px;border-radius:4px;font-size:.8rem;color:#345449}
#standards .norm-question{background:#f6faf7;border:1px solid #dce7e2;border-radius:8px;margin:6px 0;padding:12px}
@media(min-width:761px){#standards :is(.gi-outline,.standard-outline,.gi-context,.standard-context){height:clamp(340px,62dvh,730px);max-height:none}}
@media(max-width:760px){
#standards #gi-work .gi-workspace,#standards #standardDetail .standard-workspace{grid-template-columns:minmax(0,1fr)}
#standards [data-tree-divider]{display:none}
#standards :is(.gi-outline,.standard-outline){max-height:44dvh}
#standards :is(.gi-context,.standard-context){overflow:visible;height:auto;max-height:none}
}
  #standards #gi-work .gi-tree-navigation .norm-flat-tree > .norm-tree-row,#standards #standardDetail [data-local-tree] .norm-flat-tree > .norm-tree-row{padding-inline-start:calc(var(--depth)*clamp(8px,1vw,16px));padding-inline-end:4px}
  #standards #gi-work .gi-context .norm-crumb,#standards #standardDetail .norm-crumb{display:block!important;padding:0!important;min-height:30px;margin-top:0}
  #standards #gi-work .gi-editor-tools label{white-space:nowrap;overflow-wrap:normal;flex:none}
  #standards .norm-flat-tree .norm-tree-row [aria-current=true]{background:transparent!important;box-shadow:none!important;font-weight:700}
  #standards .norm-flat-tree [data-tree-toggle]:focus-visible,#standards .norm-flat-tree [data-tree-select]:focus-visible{outline:2px solid #12624f;outline-offset:-2px}
`;
