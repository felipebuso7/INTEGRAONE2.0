export function setupIsoAudits(){
 const el=(tag,text)=>{const node=document.createElement(tag);if(text!=null)node.textContent=text;return node;};
 const results={conformity:'Conforme',major:'Não conformidade maior',minor:'Não conformidade menor',opportunity:'Oportunidade de melhoria',strength:'Ponto forte'};
 const states={open:'Aberta',in_treatment:'Em tratamento',pending_validation:'Aguardando eficácia',resolved:'Encerrada'};
 const call=async(url,data)=>{
  const session=sessionStorage.getItem('integralone.tenantSession');
  const response=await fetch(url,{method:data?'POST':'GET',headers:{'Content-Type':'application/json',...(session?{'x-integral-tenant-session':session}:{})},body:data?JSON.stringify(data):undefined});
  if(!response.ok){const problem=await response.json().catch(()=>({}));throw Error(problem.error?.message||problem.error||'Não foi possível consultar a auditoria.');}
  return response;
 };
 const button=(label,handler)=>{const b=el('button',label);b.type='button';b.className='secondary';b.onclick=async()=>{try{await handler();}catch(error){const message=el('p',error.message);message.role='alert';b.after(message);}};return b;};
 const field=(form,name,label,type='text',value='',choices)=>{
  const wrap=el('label',label),input=el(choices?'select':type==='textarea'?'textarea':'input');
  input.name=name;input.required=true;
  if(choices)for(const [key,title] of choices)input.add(new Option(title,key));
  else if(type!=='textarea')input.type=type;
  input.value=value||(choices?.[0]?.[0]??'');
  wrap.append(input);form.append(wrap);return input;
 };
 document.addEventListener('click',async event=>{
  const trigger=event.target.closest('[data-iso-audits]');
  if(!trigger)return;
  const root=trigger.nextElementSibling;
  const url='/api/implementations/'+encodeURIComponent(trigger.dataset.isoAudits)+'/audits';
  if(root.childElementCount){root.replaceChildren();trigger.setAttribute('aria-expanded','false');return;}
  trigger.setAttribute('aria-expanded','true');
  const message=el('p','Consultando auditorias…');message.role='status';root.append(message);
  let data;
  const json=async(path='',payload)=> (await (await call(url+path,payload)).json()).result;
  async function act(form,action,extra,after){
   const save=el('button','Salvar');form.append(save);
   const error=el('p');error.role='alert';form.append(error);
   form.onsubmit=async e=>{
    e.preventDefault();if(save.disabled)return;
    save.disabled=true;error.textContent='Salvando…';
    try{
     const payload={...Object.fromEntries(new FormData(form)),...extra(),action};
     const result=await json('',payload);await after(result);
    }catch(cause){error.textContent=cause.message;save.disabled=false;}
   };
  }
  function planForm(audit,plan={}){
   root.replaceChildren(el('h3',audit?'Editar plano de auditoria':'Novo plano de auditoria'),button('Voltar',audit?()=>open(audit.id):list));
   const form=el('form');root.append(form);
   field(form,'title','Título','text',plan.title);
   const type=field(form,'auditType','Tipo','text',plan.auditType,[['internal','Interna'],['external','Externa']]);
   const body=field(form,'certificationBody','Organismo certificador','text',plan.certificationBody);
   type.onchange=()=>{body.required=type.value==='external';body.disabled=!body.required;body.parentElement.hidden=body.disabled;};type.onchange();
   for(const [key,label] of [['objective','Objetivo'],['scope','Escopo'],['criteria','Critérios e referenciais'],['methodology','Metodologia'],
     ['team','Equipe auditora'],['leader','Auditor líder'],['processes','Processos auditados'],['resources','Sala e recursos'],
     ['ppe','EPI necessário'],['escort','Acompanhante'],['auditeeSigner','Representante do auditado']])
      field(form,key,label,'textarea',plan[key]);
   const schedule=el('div');form.append(el('h4','Cronograma'),schedule);
   const addSlot=(slot={})=>{
    const row=el('fieldset');
    for(const [key,label,inputType] of [['date','Data','date'],['time','Horário','time'],['activity','Atividade','text'],['auditee','Auditado','text'],['place','Local','text']])
      field(row,key,label,inputType,slot[key]).removeAttribute('name');
    row.append(button('Retirar atividade',()=>{if(schedule.children.length>1)row.remove();}));
    schedule.append(row);
   };
   (plan.schedule?.length?plan.schedule:[{}]).forEach(addSlot);
   form.append(button('Adicionar atividade',()=>{if(schedule.children.length<30)addSlot();}));
   act(form,audit?'plan':'create',()=>({audit:audit?.id,schedule:[...schedule.children].map(row=>{
     const [date,time,activity,auditee,place]=[...row.querySelectorAll('input')].map(input=>input.value);
     return {date,time,activity,auditee,place};
   })}),result=>open(result.id));
  }
  async function list(){
   data=await json();root.replaceChildren(el('h3','Auditorias da implantação'));
   if(data.canWrite)root.append(button('Novo plano de auditoria',()=>planForm(null)));
   for(const audit of data.audits)root.append(el('p')).append(button(audit.title+' · '+(audit.audit_type==='external'?'Externa':'Interna'),()=>open(audit.id)));
   if(!data.audits.length)root.append(el('p','Nenhuma auditoria cadastrada.'));
  }
  async function open(id){
   const {audit,plan,entries,nc,canWrite}=await json('?audit='+encodeURIComponent(id));
   root.replaceChildren(el('h3',audit.title),el('p',audit.audit_type==='external'?'Auditoria externa · '+audit.certification_body:'Auditoria interna'),button('Voltar às auditorias',list));
   const status=el('p');status.role='status';root.append(status);
   if(plan){
    root.append(button('Baixar plano em PDF',async()=>{
      try{
       const response=await call(url+'?audit='+encodeURIComponent(id)+'&format=pdf');
       const object=URL.createObjectURL(await response.blob());const link=el('a');
       link.href=object;link.download='plano-de-auditoria.pdf';link.click();setTimeout(()=>URL.revokeObjectURL(object),1000);
      }catch(error){status.textContent=error.message;}
    }));
    if(canWrite&&['draft','scheduled'].includes(audit.status))root.append(button('Editar plano',()=>planForm(audit,plan)));
   }
   const checklist=el('details');checklist.open=true;checklist.append(el('summary','Checklist por requisito'));root.append(checklist);
   const latest=new Map();
   for(const entry of entries)if(entry.entry_kind==='finding')latest.set(entry.details.item,entry.details);
   for(const item of data.items)checklist.append(el('p',item.title+' · '+(results[latest.get(item.id)?.result]||'A avaliar')));
   if(canWrite){
    const form=el('form');checklist.append(form);
    field(form,'item','Requisito','text','',data.items.map(item=>[item.id,item.title]));
    const classification=field(form,'result','Classificação','text','',Object.entries(results));
    for(const [key,label] of [['fact','Fato observado'],['proof','Evidência objetiva'],['sample','Amostra'],['interviewee','Entrevistado']])field(form,key,label,'textarea');
    const owner=field(form,'owner','Responsável','text','',data.people.map(person=>[person.id,person.name]));
    const due=field(form,'due','Prazo','date');
    classification.onchange=()=>{const required=['major','minor'].includes(classification.value);for(const input of [owner,due]){input.disabled=!required;input.required=required;input.parentElement.hidden=!required;}};classification.onchange();
    act(form,'finding',()=>({audit:id}),()=>open(id));
   }
   const findings=el('details');findings.append(el('summary','Histórico de constatações e eficácia'));root.append(findings);
   for(const entry of entries){
    const record=entry.details;
    const auditItem=data.items.find(item=>item.id===record.item);
    findings.append(el('p',[new Date(entry.recorded_at).toLocaleString('pt-BR'),auditItem?.title,results[record.result]||({'effective':'Eficaz','ineffective':'Ineficaz'})[record.result],record.fact,record.proof,record.sample,record.interviewee].filter(Boolean).join(' · ')));
   }
   root.append(el('h4','Não conformidades e PAC'));
   if(!nc.length)root.append(el('p','Nenhuma não conformidade registrada.'));
   for(const row of nc){
    const details=el('details');details.append(el('summary',row.title+' · '+(states[row.status]||row.status)));
    root.append(details);
    const item=data.items.find(item=>item.id===row.item_id);
    const owner=data.people.find(person=>person.id===row.responsible_user_id);
    details.append(el('p',[results[row.severity],item?.title,owner?.name,row.due_date].filter(Boolean).join(' · ')),el('p',row.description));
    for(const planRow of row.plans)details.append(el('p',planRow.action+(planRow.completion_comment?' · '+planRow.completion_comment:'')));
    if(!canWrite||row.status==='resolved')continue;
    const active=row.plans.find(p=>['planned','in_progress','pending_validation'].includes(p.status));
    const form=el('form');details.append(form);
    if(!active){
     field(form,'correction','Correção imediata','textarea');field(form,'cause','Causa','textarea');field(form,'action','Ação corretiva','textarea');
     act(form,'pac',()=>({audit:id,nc:row.id}),()=>open(id));
    }else if(active.status==='pending_validation'){
     field(form,'result','Resultado da eficácia','text','',[['effective','Eficaz · Encerrar NC'],['ineffective','Ineficaz · Reabrir NC']]);
     field(form,'proof','Verificação e evidência de eficácia','textarea');
     act(form,'verify',()=>({audit:id,nc:row.id,pac:active.id}),()=>open(id));
    }else{
     field(form,'proof','Implementação e evidência','textarea');
     act(form,'implement',()=>({audit:id,nc:row.id,pac:active.id}),()=>open(id));
    }
   }
  }
  try{await list();}catch(error){message.textContent=error.message;}
 });
}
export const isoAuditScript='<script>('+setupIsoAudits.toString()+')();</script>';
