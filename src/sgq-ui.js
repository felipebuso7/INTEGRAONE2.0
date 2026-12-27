import { isoOverviewUI } from './iso-overview-ui.js';
import {kickoff} from './kickoff.js';
import {centerScript} from './governance-ui.js';
function installJourney(kickoff){
 const states={new:'Não iniciada',doing:'Em andamento',client:'Aguardando cliente',consultant:'Aguardando consultor',review:'Em revisão',changes:'Ajustes solicitados',done:'Concluída',na:'Não aplicável',request_na:'Solicitar não aplicabilidade',assign:'Definir responsável e prazo'}
 const stages=['Kickoff e diagnóstico','Planejamento','Implantação','Preparação para auditoria','Auditoria de certificação','Manutenção do SGQ']
 const el=(tag,text)=>{const e=document.createElement(tag);if(text)e.textContent=text;return e}
 const date=v=>new Date(v).toLocaleDateString('pt-BR',{timeZone:'UTC'})
 document.addEventListener('click',async event=>{
  const button=event.target.closest('[data-sgq]')
  if(!button)return
  const root=button.nextElementSibling
  if(root.childElementCount){if(root.querySelector(".io-kick")&&root.querySelector(".io-kick")&&!await root.querySelector(".io-kick").flush())return;root.replaceChildren();button.setAttribute('aria-expanded','false');return}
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
   const kickoffPanel=el('div');
   if(Array.isArray(j.questions))kickoff(j,kickoffPanel,request,render,el)
   const trail=el('div');trail.className='io-stage-trail';root.append(trail)
   const screens=[]
   const activityByKey=new Map();
   const overview=el('section');overview.className='io-sgq-summary';root.prepend(overview);
   const goals=['Conheça a empresa','Organize as entregas','Execute os controles','Confira a prontidão','Acompanhe a avaliação','Mantenha o sistema']
   let currentStage=0
   const feedback=el('p',focus?'Atualização salva.':'Entregáveis sugeridos pela G Integral. Confirme a execução prática antes de aprovar.')
   feedback.setAttribute('role','status');root.append(feedback)
   for(const [index,name] of stages.entries()){
    const section=el('div'),rows=j.work.filter(w=>(w.stage===5&&w.seq===4?6:w.stage)===index+1)
    const finished=w=>['done','na'].includes(w.state)
    const done=rows.filter(finished).length
    const tab=el('button');tab.type='button';tab.disabled=!rows.length
    const meter=el('progress');meter.max=rows.length||1;meter.value=done;meter.setAttribute('aria-label',name)
    tab.append(el('strong',name),meter,el('small',rows.length?done+'/'+rows.length+' · '+Math.round(100*done/rows.length)+'%':'Sem atividades'))
    trail.append(tab);screens.push(section);section.append(el('h3',goals[index]));section.hidden=true;root.append(section)
    tab.onclick=()=>{screens.forEach(x=>x.hidden=x!==section);for(const b of trail.children)b.setAttribute('aria-pressed',String(b===tab))}
    if(index===0&&kickoffPanel.childElementCount)section.append(kickoffPanel);
    if(rows.some(x=>!finished(x))&&!currentStage)currentStage=index+1
    if(focus&&rows.some(w=>focus.stage===w.stage&&focus.seq===w.seq))currentStage=index+1
    for(const w of rows){
     const item=el('details')
     section.append(item)
     activityByKey.set(w.stage+':'+w.seq,item)
     item.append(el('summary',w.topic+' — '+states[w.state]),el('p',w.guidance),el('p','Entregável sugerido — '+w.output),el('p',(w.owner||'Sem responsável')+' · '+date(w.due)+' · Referências '+w.refs))
     if(w.finished)item.append(el('p','Decisão em '+date(w.finished)))
     for(const h of w.history||[])item.append(el('p',date(h.at)+' · '+(h.by||'Equipe')+' · '+states[h.state]+' — '+h.comment))
     const blocker=j.work.find(a=>!finished(a)&&(a.stage<w.stage||(a.stage===w.stage&&a.seq<w.seq&&['1.4','4.4','5.3','5.4'].includes(w.stage+'.'+w.seq))))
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
      e.preventDefault();if(save.disabled||!await root.querySelector(".io-kick").flush())return
      save.disabled=true;save.textContent='Salvando…'
      try{const updated=await request({stage:w.stage,seq:w.seq,revision:w.revision,state:select.value,owner:owner.value,due:due.value,comment:comment.value})
       if(!updated)throw Error('Reabra a implantação para verificar a alteração.')
       render(updated,w)
      }catch(err){notice.textContent=err.message;save.disabled=false;save.textContent='Salvar'}
     }
    }
   }
   const pending=j.work.filter(w=>!['done','na'].includes(w.state));
   const pendingReview=pending.filter(w=>w.state==='review').length;
   const first=pending[0];
   overview.append(el('h3',j.company||'Jornada ISO'),el('p',[j.name,j.consultant&&'Consultoria · '+j.consultant].filter(Boolean).join(' · ')));
   const facts=el('dl');
   const overviewItems=[
    ['Etapa atual',currentStage?stages[currentStage-1]:'Etapas concluídas'],
    ['Atividades pendentes',String(pending.length)],
    ['Atividades em revisão',String(pendingReview)],
    ['Próximo compromisso',j.nextMeeting?new Date(j.nextMeeting).toLocaleString('pt-BR'):'Sem compromisso informado']
   ];
   if(j.work.length)overviewItems.splice(1,0,['Progresso da jornada',(j.work.length-pending.length)+' de '+j.work.length+' atividades decididas']);
   for(const [name,value] of overviewItems)facts.append(el('dt',name),el('dd',value));
   overview.append(facts);
   const current=trail.children[(currentStage||1)-1];
   if(first&&current){
    const nextTask=pending.find(w=>(w.stage===5&&w.seq===4?6:w.stage)===(currentStage||1))||first;
    const action=el('button','Continuar: '+nextTask.topic);
    action.type='button';
    action.onclick=()=>{
      current.click();
      const activity=activityByKey.get(nextTask.stage+':'+nextTask.seq);
      if(activity){activity.open=true;activity.querySelector('summary')?.focus();}
    };
    overview.append(action);
   }
   current?.click()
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
export const journeyScript = centerScript + '<script>('+isoOverviewUI.toString()+')();</script>' + `<style>.io-sgq-summary{border:1px solid #d5e2de;border-radius:8px;padding:16px;margin-block:12px;background:white}.io-sgq-summary dl{display:grid;grid-template-columns:minmax(100px,1fr) minmax(0,2fr);gap:8px 12px}.io-sgq-summary dt{font-weight:600}.io-sgq-summary dd{margin:0;overflow-wrap:anywhere}.sgq .io-stage-trail{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,165px),1fr));gap:8px}.sgq .io-stage-trail button{min-width:0;white-space:normal}.sgq .io-stage-trail progress{width:100%}#app .sgq .io-stage-trail button[aria-pressed=false]{background:#fff!important;color:#154339!important;border:1px solid #bcd2cb!important}#app .sgq .io-stage-trail button[aria-pressed=true]{background:#103c33!important;color:white!important}#app .sgq .io-kick{padding:16px!important}#app .sgq .io-kick label{margin-block:12px!important}#app .sgq .io-kick p:empty{display:none}#app .sgq .io-kick p{margin:4px 0!important}.io-stage-trail{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(155px,100%),1fr));gap:8px;margin:16px 0}.sgq .io-stage-trail button{display:grid;text-align:left;gap:6px;white-space:normal;height:auto;padding:12px;background:#f3f7f6;color:#173d36;border:1px solid #cbdad5}.sgq .io-stage-trail button[aria-pressed=true]{background:#103c33;color:white}.sgq progress{width:100%;height:8px;accent-color:#098365}.io-kick{padding:16px;border-left:4px solid #14765e;background:#f4f9f7;display:grid;gap:10px;min-width:0}.io-kick :is(label,select,textarea,input){display:grid;width:100%;gap:6px;min-width:0}.io-kick-tools{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}.sgq details{padding:10px 0;border-bottom:1px solid #dae4df;overflow-wrap:anywhere}.sgq details details{margin-inline-start:12px}.sgq summary{cursor:pointer;font-weight:600}.sgq form{display:grid;gap:10px;max-width:630px}.sgq label[hidden]{display:none}</style><script>(${installJourney.toString()})(${kickoff.toString()});</script>`;
