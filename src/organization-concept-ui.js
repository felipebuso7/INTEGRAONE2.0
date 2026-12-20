export const organizationConceptUi = String.raw`<style id="integral-organization-concept-ui">
  #organization .organization-concept-note { border-left: 3px solid var(--io-color-brand-600, #087f5b); background: var(--io-color-surface-muted, #f5f8f9); padding: 12px 16px; margin: 16px 0; }
  #organization .organization-concept-note strong { display: block; margin-bottom: 4px; }
  #organization .organization-concept-note a { color: var(--io-color-brand-700, #056044); font-weight: 600; }
  #organization .organization-create-help { margin: 8px 0 0; color: var(--io-color-text-muted, #5e6b73); font-size: .9rem; }
  #organization .organization-list { display: grid; gap: 8px; margin-top: 16px; }
  #organization .organization-list .row { justify-content: space-between; border-top: 1px solid var(--io-color-border, #d9e1e5); padding-top: 10px; }
</style><script id="integral-organization-concept-script">(()=>{
  const section=document.querySelector('#organization');
  if(!section||section.dataset.conceptBound==='true')return;
  section.dataset.conceptBound='true';
  const form=section.querySelector('#orgCreate');
  const card=form?.closest('.card');
  if(!card)return;
  const heading=section.querySelector('h1');
  const subtitle=section.querySelector(':scope > p');
  if(heading)heading.textContent='Ambiente da empresa';
  if(subtitle)subtitle.textContent='Gerencie o ambiente isolado da empresa que usa o Integral One.';
  const note=document.createElement('div');
  note.className='organization-concept-note';
  note.innerHTML='<strong>Cliente e ambiente são conceitos diferentes</strong><span>Clientes da sua carteira são cadastrados em <a href="#" data-open-customers>Clientes</a>. Este ambiente representa a empresa que opera o sistema e define o isolamento dos dados. Só crie outro ambiente quando houver uma empresa ou operação realmente separada.</span>';
  card.insertBefore(note,form);
  const help=document.createElement('p');
  help.className='organization-create-help';
  help.textContent='A criação de um ambiente não substitui o cadastro de clientes e não deve ser repetida para cada cliente da carteira.';
  form.insertAdjacentElement('afterend',help);
  const input=form.querySelector('[name="name"]');
  if(input){input.setAttribute('aria-label','Nome do novo ambiente');input.placeholder='Nome da empresa ou ambiente separado';}
  const submit=form.querySelector('button');
  if(submit)submit.textContent='Criar novo ambiente';
  const list=section.querySelector('#orgList');
  if(list)list.classList.add('organization-list');
  const customers=note.querySelector('[data-open-customers]');
  window.addEventListener('integralone:shell-ready',()=>{
    if(!document.querySelector('.io-phase1-nav [data-section="customers"]:not([hidden])')){
      customers?.replaceWith(customers.textContent);
    }
  },{once:true});
  customers?.addEventListener('click',event=>{event.preventDefault();window.ioShowSection?.('customers')});
})();</script>`;
