function setupCenter(){
 const presets={
 '9.1 · Indicadores':'monthly','6.1 · Riscos e oportunidades':'quarterly','6.2 · Objetivos da qualidade':'quarterly',
 '9.1.2 · Satisfação dos clientes':'quarterly','8.4 · Fornecedores':'semiannual','7.2 · Competências':'annual',
 '7.5 · Informação documentada':'annual','4.1 · Contexto':'annual','4.2 · Partes interessadas':'annual','4.3 · Escopo':'annual',
 '9.3 · Análise crítica':'semiannual','9.2 · Auditoria interna':'none','10.2 · Eficácia das ações':'none','Evento · Mudança ou reclamação':'none'}
 const actions={assessment:'Avaliar questão',finding:'Registrar constatação',link:'Vincular evidência',audit:'Planejar auditoria',review:'Análise crítica pela direção',rite:'Agendar rito',approval:'Aprovar exclusão justificada',resolution:'Aprovar eficácia e encerrar',close:'Encerrar auditoria',opinion:'Parecer técnico',rules:'Configurar revisão'}
 const fields={assessment:'item result process unit proof',finding:'item process unit category criteria proof',link:'item document file process unit period date expires proof',audit:'program scope criteria auditors competence independence date sampling questions',review:'item context objectives satisfaction suppliers risks resources decision owner due',rite:'title periodicity startsAt endsAt recurrenceUntil responsibleUserId description',approval:'item',resolution:'nc containment cause extent plan proof method effectiveness',close:'audit meeting report effectiveness',opinion:'result blockers',rules:'warningDays'}
 const labels={item:'Questão',result:'Resultado',process:'Processo',unit:'Unidade',proof:'Evidência objetiva',category:'Constatação',criteria:'Critérios e fundamento',document:'Documento',file:'Arquivo',period:'Período',date:'Data',expires:'Validade',program:'Programa',scope:'Escopo',auditors:'Auditores',competence:'Competência verificada',independence:'Imparcialidade verificada',sampling:'Amostras',questions:'Questões aplicáveis e exclusões',context:'Mudanças de contexto',objectives:'Objetivos e indicadores',satisfaction:'Satisfação dos clientes',suppliers:'Fornecedores',risks:'Riscos e oportunidades',resources:'Recursos e melhorias',decision:'Decisão e atividade',owner:'Responsável',due:'Prazo',title:'Rito',periodicity:'Frequência sugerida',startsAt:'Início',endsAt:'Fim',recurrenceUntil:'Repetir até',responsibleUserId:'Responsável',description:'Objetivo, pauta e evidências',nc:'Não conformidade',containment:'Contenção',cause:'Causa',extent:'Abrangência e reincidência',plan:'Ação corretiva',method:'Método de verificação',effectiveness:'Resultado da eficácia',audit:'Auditoria',meeting:'Reunião de encerramento',report:'Relatório',blockers:'Impedimentos e justificativa',warningDays:'Antecedência para revisão em dias',severity:'Severidade conforme critério',comment:'Observações e justificativa'}
 const results={unknown:'Não avaliada',yes:'Conforme',partial:'Parcialmente atendida',no:'Não conforme',pending_na:'Solicitar não aplicabilidade',na:'Não aplicável'}
 const verdicts={wait:'Não recomendado',conditional:'Preparação condicionada',recommend:'Recomendado após avaliação técnica'}
 const add=(parent,tag,value)=>{const e=document.createElement(tag);e.textContent=value??'';parent.append(e);return e}
 const detail=(p,label)=>{const d=add(p,'details');add(d,'summary',label);return d}
 document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-audit-center]')
  if(!b)return
  const root=b.nextElementSibling,id=b.dataset.auditCenter,url='/api/implementations/'+id+'/governance'
  if(root.childElementCount){root.replaceChildren();b.setAttribute('aria-expanded','false');return}
  const call=async(path,data)=>{
    const r=await fetch(path,{method:data?'POST':'GET',body:JSON.stringify(data),headers:{'Content-Type':'application/json','x-integral-tenant-session':sessionStorage.getItem('integralone.tenantSession')||''}})
    const body=await r.json()
    if(!r.ok)throw Error(body.error?.message||'Revise as permissões e os campos.')
    return body
  }
  async function render(g,notice){
   root.replaceChildren()
   add(root,'h3',g.name+' · versão '+g.edition)
   add(root,'p',notice||'Indicadores independentes. O parecer não garante certificação.').role='status'
   const search=add(root,'input');search.type='search';search.placeholder='Buscar nas seções';search.setAttribute('aria-label',search.placeholder)
   const print=add(root,'button','Imprimir relatório');print.type='button';print.onclick=()=>window.print()
   const metrics=add(root,'div');metrics.className='sgq-metrics'
   const list=(p,rows)=>{if(!rows.length)add(p,'p','Nenhum registro.');for(const r of rows)add(p,'p',r.title+(r.due?' · '+r.due.slice(0,10):''))}
   for(const m of g.metrics){
    const d=detail(metrics,m.name+' · '+(m.percent===null?'Sem base':m.percent+'%')+' ('+m.numerator+'/'+m.denominator+')')
    list(detail(d,'Numerador'),m.records);list(detail(d,'Denominador'),m.base)
   }
   for(const [key,rows] of Object.entries(g.groups))list(detail(metrics,key+' · '+rows.length),rows)
   const trend=detail(root,'Evolução das avaliações')
   for(const point of g.trend)add(trend,'p',new Date(point.date).toLocaleString('pt-BR')+' · '+point.numerator+'/'+point.denominator)
   const panel=add(root,'div')
   for(const [name,light] of Object.entries(g.clauses)){
    const group=detail(panel,name+' · '+light)
    for(const q of g.rows.filter(r=>r.clause===name)){
     const node=detail(group,q.light+' · '+q.title)
     add(node,'p',[results[q.result],q.process,q.unit].filter(Boolean).join(' · '))
     for(const file of q.records){
      add(node,'p',file.title+' · v'+file.version+' · '+(file.valid?'Validada':'Revisar'))
      if(g.files.some(x=>x.id===file.id)){
       const link=add(node,'button','Abrir evidência');link.type='button'
       link.onclick=async()=>{try{const download=await call('/api/implementations/'+id+'/evidence/'+file.id+'/download');location.assign(download.url)}catch(err){add(node,'p',err.message)}}
      }
     }
    }
   }
   const log=detail(root,'Histórico e relatórios')
   for(const h of [...g.history].reverse()){
    const d=detail(log,new Date(h.at).toLocaleString('pt-BR')+' · '+actions[h.kind]+' · '+(h.actor||'Equipe'))
    for(const [k,v] of Object.entries(h.data))if(typeof v!=='object'&&labels[k])add(d,'p',labels[k]+' — '+(results[v]||verdicts[v]||g.people.find(x=>x.id===v)?.title||g.documents.concat(g.files,g.nc).find(x=>x.id===v)?.title||v))
    if(h.data.snapshot){
     const snap=detail(d,'Registros preservados')
     list(snap,h.data.snapshot.items);list(snap,h.data.snapshot.files);list(snap,h.data.snapshot.nc)
     for(const entry of h.data.trace||[])add(snap,'p',actions[entry.kind]+' · '+entry.payload.comment)
    }
   }
   search.oninput=()=>{for(const d of root.querySelectorAll('details'))d.hidden=!d.textContent.toLowerCase().includes(search.value.toLowerCase())}
   const form=add(root,'form'),kind=add(add(form,'label','Registrar'),'select'),controls=add(form,'div')
   for(const [k,name] of Object.entries(actions)){
    if(['approval','resolution','close','opinion'].includes(k)&&g.role!=='consultant'||k==='rules'&&g.role!=='admin')continue
    kind.add(new Option(name,k))
   }
   const options={item:g.rows,document:g.documents,file:g.files,owner:g.people,responsibleUserId:g.people,nc:g.groups['Não conformidades abertas'],audit:g.history.filter(h=>h.kind==='audit').map(h=>({id:h.id,title:h.data.program})),title:Object.keys(presets).map(title=>({title,id:title})),periodicity:{monthly:'Mensal',quarterly:'Trimestral',semiannual:'Semestral',annual:'Anual',none:'Por evento ou programa'},category:{nc:'Não conformidade',observation:'Observação',opportunity:'Oportunidade',conformity:'Conformidade',insufficient:'Evidência insuficiente'},severity:{minor:'Menor',major:'Maior',critical:'Crítica'}}
   const field=(p,k)=>{
    const choices=options[k],input=add(add(p,'label',labels[k]),choices?'select':/^(date|due|expires|startsAt|endsAt|recurrenceUntil|warningDays)$/.test(k)?'input':'textarea')
    input.name=k;input.required=!['file','document','expires','recurrenceUntil'].includes(k)
    if(choices){input.add(new Option('Selecione',''));for(const x of Array.isArray(choices)?choices:Object.entries(choices).map(([id,title])=>({id,title})))input.add(new Option(x.title,x.id))}
    else if(input.tagName==='INPUT')input.type=k.endsWith('At')?'datetime-local':k==='warningDays'?'number':'date'
    return input
   }
   kind.onchange=()=>{
    controls.replaceChildren();options.result=kind.value==='opinion'?verdicts:Object.fromEntries(Object.entries(results).filter(([k])=>k!=='na'))
    for(const key of fields[kind.value].split(' ')){
     const input=field(controls,key)
     if(key==='title')input.onchange=()=>form.elements.periodicity.value=presets[input.value]
     if(key==='category'){const extra=add(controls,'div');input.onchange=()=>{extra.replaceChildren();if(input.value==='nc')for(const k of ['severity','owner','due'])field(extra,k)}}
    }
   }
   kind.onchange();field(form,'comment')
   const submit=add(form,'button','Salvar'),error=add(form,'p');error.role='alert'
   const request=crypto.randomUUID()
   form.onsubmit=async event=>{
    event.preventDefault();if(submit.disabled)return
    const data=Object.fromEntries([...new FormData(form)].filter(([,v])=>v))
    if(kind.value==='link'&&!data.file&&!data.document){error.textContent='Escolha um documento ou arquivo.';return}
    submit.disabled=true;submit.textContent='Salvando…'
    try{
     if(kind.value==='rite'){
      await call('/api/agenda/rites',{...data,implementationId:id,notes:data.comment,startsAt:new Date(data.startsAt).toISOString(),endsAt:new Date(data.endsAt).toISOString()})
      await render((await call(url)).center,'Rito agendado.')
     }else await render((await call(url,{...data,kind:kind.value,request})).center,'Registro salvo.')
    }catch(err){error.textContent=err.message;submit.disabled=false;submit.textContent='Salvar'}
   }
  }
  b.disabled=true;root.textContent='Consultando registros…'
  try{await render((await call(url)).center);b.setAttribute('aria-expanded','true')}catch(err){root.textContent=err.message}finally{b.disabled=false}
 })
}
export const centerScript='<style>.sgq-metrics{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(240px,100%),1fr));gap:12px}.sgq form :is(select,input,textarea){max-width:100%;width:100%}.sgq form label{display:block;margin-block:8px}@media print{body:has(.sgq-center h3) *{visibility:hidden}.sgq-center,.sgq-center *{visibility:visible!important}.sgq-center{position:absolute;inset:0}.sgq-center :is(form,button,input){display:none}}</style><script>('+setupCenter.toString()+')();</script>'
