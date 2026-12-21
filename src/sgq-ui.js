import {centerScript} from './governance-ui.js';
function installJourney(){
 const states={new:'Não iniciada',doing:'Em andamento',client:'Aguardando cliente',consultant:'Aguardando consultor',review:'Em revisão',changes:'Ajustes solicitados',done:'Concluída',na:'Não aplicável',request_na:'Solicitar não aplicabilidade',assign:'Definir responsável e prazo'}
 const stages=['Kickoff e diagnóstico','Planejamento','Implantação','Preparação para auditoria','Auditoria de certificação']
 const el=(tag,text)=>{const e=document.createElement(tag);if(text)e.textContent=text;return e}
 const date=v=>new Date(v).toLocaleDateString('pt-BR',{timeZone:'UTC'})
 document.addEventListener('click',async event=>{
  const button=event.target.closest('[data-sgq]')
  if(!button)return
  const root=button.nextElementSibling
  if(root.childElementCount){root.replaceChildren();button.setAttribute('aria-expanded','false');return}
  button.disabled=true;root.textContent='Consultando atividades…'
  const url='/api/'+(button.closest('#portalApp')?'portal/':'')+'implementations/'+encodeURIComponent(button.dataset.sgq)+'/journey'
  const request=async data=>{
   const headers={'Content-Type':'application/json'}
   const session=sessionStorage.getItem('integralone.tenantSession')
   if(session)headers['x-integral-tenant-session']=session
   const r=await fetch(url,{method:data?'POST':'GET',headers,body:data?JSON.stringify(data):undefined})
   const result=await r.json()
   if(!r.ok)throw Error(result.error?.message||'Verifique as permissões e as etapas anteriores.')
   return result.journey
  }
  function render(j,focus){
   root.replaceChildren()
   if(!j){root.textContent='Esta implantação não possui jornada vinculada.';return}
   const feedback=el('p',focus?'Atualização salva.':'Entregáveis sugeridos pela G Integral. Confirme a execução prática antes de aprovar.')
   feedback.setAttribute('role','status');root.append(feedback)
   for(const [index,name] of stages.entries()){
    const section=el('details'),rows=j.work.filter(w=>w.stage===index+1)
    const finished=w=>['done','na'].includes(w.state)
    section.append(el('summary',name+' · '+rows.filter(finished).length+'/'+rows.length))
    root.append(section)
    for(const w of rows){
     const item=el('details')
     section.append(item)
     item.append(el('summary',w.topic+' — '+states[w.state]),el('p',w.guidance),el('p','Entregável sugerido — '+w.output),el('p',(w.owner||'Sem responsável')+' · '+date(w.due)+' · Referências '+w.refs))
     if(w.finished)item.append(el('p','Decisão em '+date(w.finished)))
     for(const h of w.history||[])item.append(el('p',date(h.at)+' · '+(h.by||'Equipe')+' · '+states[h.state]+' — '+h.comment))
     const blocker=j.work.find(a=>!finished(a)&&(a.stage<w.stage||(a.stage===w.stage&&a.seq<w.seq&&['1.4','4.4','5.3'].includes(w.stage+'.'+w.seq))))
     if(blocker)item.append(el('p','Aguardando '+blocker.topic))
     if(focus&&w.stage===focus.stage&&w.seq===focus.seq){section.open=item.open=true;item.firstChild.focus()}
     if(!j.canEdit||finished(w)||blocker)continue
     const options=w.state==='review'?(j.review?[w.reason?'na':'done','changes']:[]):['doing','client','consultant','review']
     if(w.state!=='review'&&!['1.4','4.4','5.3'].includes(w.stage+'.'+w.seq))options.push('request_na')
     if(j.people?.length)options.push('assign')
     if(!options.length)continue
     const f=el('form'),select=el('select'),comment=el('textarea'),save=el('button','Salvar'),notice=el('p')
     const field=(name,input)=>{const label=el('label',name);label.append(input);f.append(label);return label}
     options.forEach(k=>select.add(new Option(states[k],k)))
     field('Ação',select)
     const owner=el('select'),due=el('input')
     due.type='date';due.value=w.due
     for(const person of j.people||[])owner.add(new Option(person.name,person.id,false,w.owner_id===person.id))
     const who=field('Responsável',owner),when=field('Prazo',due)
     select.onchange=()=>{who.hidden=when.hidden=select.value!=='assign';due.required=!when.hidden}
     select.onchange()
     field('Comentário, evidência ou justificativa',comment)
     comment.required=true;comment.minLength=3;comment.maxLength=3000
     notice.setAttribute('role','alert');f.append(save,notice);item.append(f)
     f.onsubmit=async e=>{
      e.preventDefault();if(save.disabled)return
      save.disabled=true;save.textContent='Salvando…'
      try{const updated=await request({stage:w.stage,seq:w.seq,revision:w.revision,state:select.value,owner:owner.value,due:due.value,comment:comment.value})
       if(!updated)throw Error('Reabra a implantação para verificar a alteração.')
       render(updated,w)
      }catch(err){notice.textContent=err.message;save.disabled=false;save.textContent='Salvar'}
     }
    }
   }
   const matrix=el('details');matrix.append(el('summary','Matriz de verificação por requisito'))
   for(const row of j.matrix||[]){
    const r=el('details')
    r.append(el('summary',row.clause+' · '+row.title),el('p',row.owner||'Sem responsável'),el('p','Esperado — '+(row.expected||'A definir')),el('p','Documentos e evidências — '+([row.documents,row.files].filter(Boolean).join(', ')||'Sem registro')),el('p',(row.activities||[]).join(' · ')),el('p',({approved:'Aprovado',completed:'Concluído',submitted:'Enviado',needs_correction:'Corrigir',blocked:'Bloqueado'})[row.result]||'Pendente de aprovação'))
    matrix.append(r)
   }
   root.append(matrix)
  }
  try{render(await request());button.setAttribute('aria-expanded','true')}catch(err){root.textContent=err.message}finally{button.disabled=false}
 })
}
export const journeyScript = centerScript + `<style>.sgq details{padding:10px 0;border-bottom:1px solid #dae4df;overflow-wrap:anywhere}.sgq details details{margin-inline-start:12px}.sgq summary{cursor:pointer;font-weight:600}.sgq form{display:grid;gap:10px;max-width:630px}.sgq label[hidden]{display:none}</style><script>(${installJourney.toString()})();</script>`;
