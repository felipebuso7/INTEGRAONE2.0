export function standardPhaseGroups(phases) {
  const groups = ['Kickoff', 'Planejamento', 'Implantação', 'Kit de Pré-Auditoria', 'Auditoria']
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
    const key = code ? family : model.id;
    if (!groups.has(key)) groups.set(key, {family, models: []});
    groups.get(key).models.push(model);
  }
  return [...groups.values()];
}

export function standardPhaseTabs(groups, active, esc) {
  return '<div class="io-standard-phases" role="group" aria-label="Fases da jornada">' + groups.map(({label, phases}, index) =>
    '<button type="button" class="secondary" data-standard-phase="' + index + '" aria-pressed="' + (index === active) + '">' +
    esc(label) + ' <small>' + phases.length + '</small></button>'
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
`;
