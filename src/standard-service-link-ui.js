import { parseCatalogPrice } from './catalog-prices.js';

export function mountCatalogInputs(form,api,standardCode,parsePrice){
  const money=new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'});
  const reference=form.elements.referencePrice,minimum=form.elements.minimumPrice;
  const validatePrices=()=>{
    for(const input of [reference,minimum]){
      const value=parsePrice(input.value);
      input.setCustomValidity(input.value&&value===null?'Informe um valor válido em reais, com até duas casas decimais.':'');
    }
    const ref=parsePrice(reference.value),min=parsePrice(minimum.value);
    if(ref!==null&&min!==null&&Number(min)>Number(ref))minimum.setCustomValidity('O preço mínimo não pode ser maior que o preço de referência.');
  };
  for(const input of [reference,minimum]){
    input.addEventListener('input',validatePrices);
    input.addEventListener('blur',()=>{
      const price=parsePrice(input.value);
      if(price!==null)input.value=money.format(Number(price));
      validatePrices();
    });
    input.addEventListener('focus',()=>input.select());
  }
  validatePrices();

  const model=form.elements.executionModelCode;
  const group=document.createElement('div');
  group.className='lpu-standard';
  group.innerHTML='<label>Norma vinculada <span data-required hidden>*</span><input type="text" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="lpuStandardResults" autocomplete="off" placeholder="Código, edição ou nome"></label><input type="hidden" name="standardId"><ul id="lpuStandardResults" class="lpu-standard-options" role="listbox" aria-label="Normas publicadas" hidden></ul><p role="status"></p><button type="button" class="secondary lpu-standard-clear" hidden>Limpar seleção</button><button type="button" class="secondary" data-retry hidden>Tentar novamente</button>';
  model.closest('label').after(group);
  const lookup=group.querySelector('[role=combobox]'),value=form.elements.standardId;
  const list=group.querySelector('ul'),status=group.querySelector('p');
  const clear=group.querySelector('.lpu-standard-clear'),retry=group.querySelector('[data-retry]');
  const normalize=text=>String(text||'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
  let standards=[],selected=null,selectionText=form.dataset.standardLabel,loading=true,failed=false,open=false,index=-1,filtered=[];
  value.value=form.dataset.standardId;
  lookup.value=value.value?selectionText:'';
  function render(){
    const required=model.value==='IMPLANTACAO_ISO';
    const relevant=required||/AUDITOR|TREINAMENTO|CONSULTORIA/.test(model.value)||Boolean(value.value);
    group.hidden=!relevant;
    group.querySelector('[data-required]').hidden=!required;
    lookup.required=relevant&&required;
    if(!relevant)open=false;
    lookup.setCustomValidity(relevant&&lookup.value&&!value.value?'Selecione uma norma publicada nos resultados.':'');
    clear.hidden=!value.value;
    retry.hidden=!failed;
    const query=normalize(lookup.value===selectionText?'':lookup.value.trim());
    const matches=standards.filter(row=>normalize([row.code,row.name,row.edition,standardCode(row)].join(' ')).includes(query));
    const groups=new Map();
    for(const row of matches){
      const code=standardCode(row);
      if(!groups.has(code)||row.id===value.value||(!standards.some(item=>item.id===value.value)&&Number(groups.get(code).edition)<Number(row.edition)))groups.set(code,row);
    }
    filtered=[...groups.values()].slice(0,30);
    index=Math.min(index,filtered.length-1);
    list.replaceChildren(...filtered.map((row,i)=>{
      const option=document.createElement('li');
      option.id='lpu-norma-'+i;option.setAttribute('role','option');option.setAttribute('aria-selected',String(i===index||row.id===value.value&&index<0));
      const title=document.createElement('strong'),subtitle=document.createElement('small');
      title.textContent=standardCode(row);subtitle.textContent=row.name.split(' · piloto consultivo')[0];
      option.append(title,subtitle);
      option.onmousedown=event=>event.preventDefault();option.onclick=()=>choose(row);
      return option;
    }));
    list.hidden=!open||!filtered.length;
    lookup.setAttribute('aria-expanded',String(!list.hidden));
    if(!list.hidden&&index>=0){lookup.setAttribute('aria-activedescendant','lpu-norma-'+index);list.children[index]?.scrollIntoView({block:'nearest'})}
    else lookup.removeAttribute('aria-activedescendant');
    status.textContent=relevant?(loading?'Carregando normas publicadas…':failed?'Não foi possível carregar as normas.':
      open&&!filtered.length?(standards.length?'Nenhuma norma corresponde à busca.':'Nenhuma norma publicada disponível para esta empresa.'):
      value.value?(selected?'Publicada':'Vínculo existente'):''):'';
  }
  function choose(row){
    selected=row;value.value=row.id;selectionText=lookup.value=standardCode(row);
    open=false;index=-1;render();lookup.focus();
  }
  async function refresh(){
    loading=true;failed=false;render();
    try{
      const result=await api('/api/catalog/service-standards');
      if(!group.isConnected)return;
      standards=result.standards||[];
      selected=standards.find(row=>row.id===value.value);
      if(selected&&lookup.value===selectionText)selectionText=lookup.value=standardCode(selected);
    }catch{failed=true}
    finally{loading=false;if(group.isConnected)render()}
  }
  model.addEventListener('change',render);
  lookup.addEventListener('click',()=>{open=true;index=-1;render()});
  lookup.addEventListener('input',()=>{value.value='';selected=null;selectionText='';open=true;index=-1;render()});
  lookup.addEventListener('blur',()=>{open=false;render()});
  lookup.addEventListener('keydown',event=>{
    if(event.key==='ArrowDown'||event.key==='ArrowUp'){
      event.preventDefault();open=true;
      index=Math.max(0,Math.min(filtered.length-1,index+(event.key==='ArrowDown'?1:-1)));render();
    }else if(event.key==='Enter'&&open&&filtered[index]){event.preventDefault();choose(filtered[index])}
    else if(event.key==='Escape'&&open){event.preventDefault();event.stopPropagation();open=false;render()}
  });
  retry.onclick=refresh;
  clear.onclick=()=>{selected=null;value.value=lookup.value=selectionText='';open=true;index=-1;render();lookup.focus()};
  void refresh();
}

export const catalogPriceParser = parseCatalogPrice;
