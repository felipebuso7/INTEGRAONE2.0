export const organizationConceptUi = String.raw`<style id="integral-organization-concept-ui">
  #organization .organization-concept-note { border-left: 3px solid var(--io-color-brand-600, #087f5b); background: var(--io-color-surface-muted, #f5f8f9); padding: 12px 16px; margin: 16px 0; }
  #organization #orgCreate[hidden] { display: none !important; }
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
  note.textContent='Cada cliente convertido para a carteira recebe automaticamente um ambiente isolado. O ambiente é criado e vinculado ao cliente durante a conversão.';
  card.insertBefore(note,form);
  form.hidden=true;
  const list=section.querySelector('#orgList');
  if(list)list.classList.add('organization-list');

})();</script>`;
