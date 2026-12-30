export function mountStandardsTree(host, {roots,getChildren,match,expanded,selected,esc,icon,onSelect,empty='Nenhum elemento encontrado.'}) {
  const filtered=new Map();
  function matching(node){
    const keep=!match||match(node)||getChildren(node).some(matching);
    filtered.set(node.id,keep);
    return keep;
  }
  const visible=[];
  function visit(node,depth){
    if(!(filtered.get(node.id)??matching(node)))return;
    const children=getChildren(node).filter(child=>!match||(filtered.get(child.id)??matching(child)));
    const open=children.length>0&&(Boolean(match)||expanded.has(node.id));
    visible.push({node,depth,children,open});
    if(open)for(const child of children)visit(child,depth+1);
  }
  roots.forEach(node=>visit(node,0));
  const scroll=host.scrollTop;
  host.innerHTML=visible.length?'<ul class="norm-flat-tree">'+visible.map(({node,depth,children,open})=>{
    const label=esc(node.title);
    return '<li class="norm-tree-row" data-gi-node="'+esc(node.id)+'" style="--depth:'+Math.min(5,depth)+'" data-current="'+(selected===node.id)+'">'+
      (children.length?'<button type="button" data-tree-toggle="'+esc(node.id)+'" aria-expanded="'+open+'" aria-label="'+(open?'Recolher ':'Expandir ')+label+'" '+(match?'disabled':'')+'><span aria-hidden="true">'+(open?'⌄':'›')+'</span></button>':'<span class="norm-tree-spacer" aria-hidden="true"></span>')+
      '<button type="button" data-tree-select="'+esc(node.id)+'" aria-current="'+(selected===node.id)+'">'+icon(node.kind)+
      '<span class="norm-tree-title" title="'+label+'">'+label+'</span>'+(getChildren(node).length?'<small aria-label="'+getChildren(node).length+' itens vinculados">'+getChildren(node).length+'</small>':'')+'</button></li>';
  }).join('')+'</ul>':'<p class="muted">'+esc(empty)+'</p>';
  host.scrollTop=scroll;
  host.onclick=event=>{
    const toggle=event.target.closest('[data-tree-toggle]');
    if(toggle){
      const id=toggle.dataset.treeToggle;
      if(expanded.has(id))expanded.delete(id);else expanded.add(id);
      mountStandardsTree(host,{roots,getChildren,match,expanded,selected,esc,icon,onSelect,empty});
      Array.from(host.querySelectorAll('[data-tree-toggle]')).find(button=>button.dataset.treeToggle===id)?.focus({preventScroll:true});
      return;
    }
    const pick=event.target.closest('[data-tree-select]');
    if(pick)onSelect(pick.dataset.treeSelect);
  };
}

export function standardsBreadcrumb(path,esc){
  const entries=[{id:'',title:'Jornada'},...path];
  const render=(node,current=false)=>current
    ? '<span aria-current="page" title="'+esc(node.title)+'">'+esc(node.title)+'</span>'
    : '<button type="button" data-tree-crumb="'+esc(node.id)+'" title="'+esc(node.title)+'">'+esc(node.title)+'</button>';
  return '<div class="norm-crumb-wrap"><div role="navigation" class="norm-crumb gi-breadcrumb" aria-label="Caminho do item"><ol>'+
    entries.map((node,index)=>'<li>'+(index?'<span class="norm-crumb-separator" aria-hidden="true">›</span>':'')+
      render(node,index===entries.length-1)+'</li>').join('')+'</ol></div>'+
    (path.length?'<details class="norm-full-path"><summary aria-label="Ver caminho completo">⋯</summary><ol>'+
      entries.map((node,index)=>'<li>'+render(node,index===entries.length-1)+'</li>').join('')+'</ol></details>':'')+'</div>';
}

export function resizeStandardsPanels(workspace,divider){
  let width=37;
  const set=value=>{
    width=Math.round(Math.min(55,Math.max(26,value)));
    workspace.style.setProperty('--norm-outline-size',width+'%');
    divider.setAttribute('aria-valuenow',String(width));
    divider.setAttribute('aria-valuetext',width+'% da largura do editor');
  };
  divider.onpointerdown=event=>{
    if(event.button!==0)return;
    event.preventDefault();divider.focus();
    divider.setPointerCapture(event.pointerId);
  };
  divider.onpointermove=event=>{
    if(!divider.hasPointerCapture(event.pointerId))return;
    const bounds=workspace.getBoundingClientRect();
    set((event.clientX-bounds.left)*100/bounds.width);
  };
  divider.onkeydown=event=>{
    const next={ArrowLeft:width-2,ArrowRight:width+2,Home:26,End:55}[event.key];
    if(next===undefined)return;
    event.preventDefault();set(next);
  };
  set(width);
}
