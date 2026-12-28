import { parseCatalogPrice } from './catalog-prices.js';

export const standardServiceLinkUiScript = String.raw`<script id="integral-standard-service-link">
(()=>{
  const parsePrice=(${parseCatalogPrice.toString()});
  const q=(selector,root=document)=>root.querySelector(selector);
  const money=new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'});
  const normalize=value=>value.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();

  function mountPrices(form){
    const reference=q('[name="referencePrice"]',form), minimum=q('[name="minimumPrice"]',form);
    const inputs=[reference,minimum];
    function validate(){
      for(const input of inputs){
        const price=parsePrice(input.value);
        input.setCustomValidity(input.value&&!price?'Informe um valor de 0 a 999.999.999.999,99, com até duas casas decimais.':'');
      }
      const ref=parsePrice(reference.value), min=parsePrice(minimum.value);
      if(ref!==null&&min!==null&&Number(min)>Number(ref))minimum.setCustomValidity('O preço mínimo não pode ser maior que o preço de referência.');
    }
    for(const input of inputs){
      input.addEventListener('input',()=>{
        const raw=input.value;
        if(!/^\d+(?:,\d{0,2})?$/.test(raw.replace(/^R\$\s*/, '').replace(/\./g,'')) || /\.\d{1,2}$/.test(raw)&&!raw.includes(',')){
          validate();return;
        }
        const body=raw.replace(/^R\$\s*/,'').replace(/\./g,'');
        const [units, decimals]=body.split(',');
        const caret=input.selectionStart;
        const digitsRight=raw.slice(caret).replace(/[^\d,]/g,'').length;
        input.value='R$ '+units.replace(/\B(?=(\d{3})+(?!\d))/g,'.')+(decimals===undefined?'':','+decimals);
        let position=input.value.length, remaining=digitsRight;
        while(position>3&&remaining>0){if(/[\d,]/.test(input.value[--position]))remaining--;}
        input.setSelectionRange(position,position);
        validate();
      });
      input.addEventListener('focus',()=>input.select());
      input.addEventListener('blur',()=>{
        const price=parsePrice(input.value.replace(/,$/,''));
        if(price!==null)input.value=money.format(Number(price));
        validate();
      });
    }
  }

  function mountStandard(form){
    const model=q('[name="executionModelCode"]',form);
    const modelField=model?.closest('label');
    if(!modelField)return;
    const group=document.createElement('div');
    group.innerHTML='<label>Buscar norma<input type="search" placeholder="Código, edição ou nome"></label><label>Norma vinculada ao serviço<select name="standardId"></select></label><p role="status" class="muted"></p><button type="button" class="secondary" hidden>Tentar novamente</button>';
    modelField.after(group);
    const select=q('select',group), search=q('input',group), status=q('p',group), retry=q('button',group);
    let standards=[], selected=form.dataset.standardId||'', state='loading', revision=0;
    const label=row=>row.code+' · edição '+row.edition+' — '+row.name;
    function render(){
      const iso=model.value==='IMPLANTACAO_ISO';
      const filtered=standards.filter(row=>row.id===selected||normalize(label(row)).includes(normalize(search.value.trim())));
      select.replaceChildren(new Option(iso?'Selecione uma norma publicada':'Nenhuma norma vinculada',''));
      for(const row of filtered)select.add(new Option(label(row),row.id));
      if(selected&&!standards.some(row=>row.id===selected)){
        const option=new Option(form.dataset.standardLabel||'Norma vinculada indisponível',selected);
        option.disabled=true;select.add(option);
      }
      select.value=selected;
      select.required=iso;
      select.setCustomValidity(state==='loading'&&(iso||selected)?'Aguarde o carregamento das normas.':
        state==='error'&&(iso||selected)?'Recarregue a lista de normas.':
        selected&&!standards.some(row=>row.id===selected)?'Selecione uma norma publicada disponível.':'');
      retry.hidden=state!=='error';
      status.textContent={loading:'Carregando normas publicadas…',error:'Não foi possível carregar as normas.',ready:!standards.length?'Nenhuma norma publicada nesta empresa. Adote uma versão publicada no Banco de Normas.':!filtered.length?'Nenhuma norma corresponde à busca.':''}[state];
    }
    async function refresh(){
      const ticket=++revision, generation=window.__ioBootstrapGeneration;
      state='loading';render();
      try{
        const result=await api('/api/catalog/service-standards');
        if(ticket!==revision||generation!==window.__ioBootstrapGeneration||!form.isConnected)return;
        standards=result.standards;state='ready';
      }catch{
        if(ticket!==revision||generation!==window.__ioBootstrapGeneration||!form.isConnected)return;
        state='error';
      }
      render();
    }
    retry.onclick=refresh;
    search.oninput=render;
    select.onchange=()=>{selected=select.value;render();};
    model.addEventListener('change',render);
    form.addEventListener('reset',()=>{selected=form.dataset.standardId||'';search.value='';queueMicrotask(render);});
    void refresh();
    const card=form.closest('.workspace-card');
    if(card?.hidden){
      new MutationObserver(()=>{if(!card.hidden)void refresh();}).observe(card,{attributes:true,attributeFilter:['hidden']});
    }
  }
  function mount(){
    if(!window.__ioBootstrapReady)return;
    for(const form of document.querySelectorAll('#catalogServiceCreate,#catalogServiceEdit')){
      if(form.dataset.catalogInputs)continue;
      form.dataset.catalogInputs='true';
      mountPrices(form);mountStandard(form);
    }
  }
  new MutationObserver(mount).observe(document.body,{childList:true,subtree:true});
  window.addEventListener('integralone:authenticated',mount);
})();</script>`;
