export function kickoff(j,root,request,render,el){
 const block=el('section');block.className='io-kick'
 const intro=el('div'),counter=el('strong'),bar=el('progress'),next=el('button'),area=el('div'),feedback=el('p')
 bar.max=100;bar.setAttribute('aria-label','Preenchimento do diagnóstico')
 feedback.role='status';next.type='button'
 intro.append(el('h3',j.company||j.name||'Diagnóstico da empresa'),el('p',(j.name?j.name+' · ':'')+'Versão '+j.version+' · '+(j.consultant||'Responsável a definir')),
 el('p','Implantação: '+j.progress+'% · Cliente: '+j.work.filter(w=>w.state==='client').length+' pendências · Consultoria: '+j.work.filter(w=>['consultant','review'].includes(w.state)).length+' pendências'),
 el('p',j.nextMeeting?'Próximo compromisso: '+new Date(j.nextMeeting).toLocaleString('pt-BR'):'Sem compromisso agendado'))
 block.append(intro,counter,bar,next,feedback,area);root.append(block)
 const sections=[...new Set(j.questions.map(x=>x.section))]
 let timer,dirty=false,saving=false,question,answer,note
 const first=()=>j.questions.find(x=>x.position>=j.cursor&&!x.answer)||j.questions.find(x=>!x.answer)
 function update(){
  counter.textContent='Diagnóstico · '+j.answered+' de '+j.total+' respostas'
  bar.value=j.completion
  next.textContent=j.validated?'Consultar diagnóstico':first()?'Continuar diagnóstico · '+first().section:'Revisar diagnóstico'
 }
 async function save(){
  clearTimeout(timer)
  if(saving){feedback.textContent='Aguarde a confirmação do salvamento.';return false}
  if(!dirty)return true
  if(!answer.reportValidity())return false
  saving=true;feedback.textContent='Salvando…'
  const value=answer.value,notes=note.value
  try{
   const fresh=await request({state:'answer',position:question.position,revision:question.revision,answer:value,note:notes})
   Object.assign(j,fresh);question=j.questions.find(x=>x.position===question.position)
   dirty=value!==answer.value||notes!==note.value
   feedback.textContent=dirty?'Alterações pendentes':'Rascunho salvo'
   update();if(dirty)timer=setTimeout(save,400)
   return !dirty
  }catch(e){feedback.textContent=e.message;return false}finally{saving=false}
 }
 const button=(label,fn)=>{const b=el('button',label);b.type='button';b.onclick=fn;return b}
 async function open(n){
  if(!await save())return
  question=j.questions[n-1];area.replaceChildren()
  const menu=el('select');menu.setAttribute('aria-label','Seção do diagnóstico')
  for(const section of sections){
   const list=j.questions.filter(x=>x.section===section)
   menu.add(new Option(section+' · '+list.filter(x=>x.answer).length+'/'+list.length,section,false,question.section===section))
  }
  menu.onchange=()=>open(j.questions.find(x=>x.section===menu.value).position)
  const label=el('label',question.prompt)
  answer=el(['choice','boolean'].includes(question.kind)?'select':question.kind==='long'?'textarea':'input')
  if(answer.tagName==='SELECT')for(const v of question.kind==='choice'?['','Sim','Não','Parcialmente','Não sei']:['','Sim','Não'])answer.add(new Option(v||'Selecione',v))
  if(question.kind==='number'){answer.type='number';answer.min=0;answer.max=999999999}
  if(question.kind==='date')answer.type='date'
  answer.value=question.answer;label.append(answer)
  note=el('textarea');note.value=question.note
  const nl=el('label','Observação opcional');nl.append(note)
  answer.disabled=note.disabled=!!j.validated||!j.canEdit
  answer.oninput=note.oninput=()=>{dirty=true;clearTimeout(timer);timer=setTimeout(save,650)}
  const nav=el('div');nav.className='io-kick-tools'
  if(n>1)nav.append(button('Anterior',()=>open(n-1)))
  if(!answer.disabled)nav.append(button('Salvar rascunho',save))
  if(n<j.total)nav.append(button('Próxima',()=>open(n+1)))
  nav.append(button('Fechar',async()=>{if(await save())area.replaceChildren()}))
  area.append(menu,el('p','Pergunta '+n+' de '+j.total),label,nl,nav);answer.focus()
 }
 next.onclick=()=>open((first()||j.questions[0]).position)
 block.flush=save
 window.addEventListener('beforeunload',e=>{if(block.isConnected&&dirty){e.preventDefault();e.returnValue=true}})
 update()
 if(!j.review)return
 const actions=el('div');block.append(actions)
 function review(){
  actions.replaceChildren()
  if(!j.validated){
   if(j.answered===j.total)actions.append(button('Validar diagnóstico',async()=>{
    if(!await save()||!confirm('Validar e encerrar o preenchimento?'))return
    try{render(await request({state:'validate'}))}catch(e){feedback.textContent=e.message}
   }))
   return
  }
  const gaps={process:['Mapear processos e seus donos','Mapa de processos','4.4'],design:['Analisar aplicabilidade de projeto e desenvolvimento','Parecer de aplicabilidade','8.3'],metrics:['Revisar indicadores e planejar acompanhamento','Plano de indicadores','6.2,9.1'],policy:['Revisar política da qualidade','Política revisada','5.2'],versions:['Organizar controle de versões','Registro de versões','7.5'],risks:['Identificar riscos','Matriz de riscos','6.1'],audit:['Planejar auditoria interna','Programa de auditoria','9.2'],management:['Preparar análise crítica','Pauta e ata','9.3']}
  for(const [gap,[topic,output,refs]] of Object.entries(gaps)){
   const items=j.questions.filter(x=>x.gap===gap&&['Não','Parcialmente','Não sei'].includes(x.answer))
   if(!items.length||j.decisions?.includes(gap))continue
   const d=el('details'),form=el('form')
   d.append(el('summary',topic),el('p',items.map(x=>x.prompt+' '+x.answer).join(' ')),form);actions.append(d)
   function field(name,title,value,type='text'){
    const l=el('label',title),input=el(type==='select'?'select':'input')
    if(type!=='select')input.type=type
    input.name=name;input.value=value;l.append(input);form.append(l);return input
   }
   field('topic','Atividade',topic);field('output','Entregável',output);field('refs','Referência',refs)
   const owner=field('owner','Responsável','','select')
   for(const person of j.people||[])owner.add(new Option(person.name,person.id))
   field('due','Prazo','','date');field('note','Justificativa e orientação','').required=true
   const accept=el('button','Aprovar no planejamento'),reject=el('button','Rejeitar sugestão')
   form.append(accept,reject)
   form.onsubmit=async e=>{
    e.preventDefault();if(accept.disabled)return
    accept.disabled=reject.disabled=true
    try{render(await request({...Object.fromEntries(new FormData(form)),gap,state:'decision',decision:e.submitter===accept?'accept':'reject'}))}
    catch(err){feedback.textContent=err.message;accept.disabled=reject.disabled=false}
   }
  }
 }
 review()
 const observer=new MutationObserver(review)
 observer.observe(counter,{childList:true})
}
