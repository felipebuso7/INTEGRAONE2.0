export function mountIsoWorkflow(){
 const el=(tag,value)=>{const node=document.createElement(tag);if(value!=null)node.textContent=value;return node;};
 const status={not_started:'Não iniciado',in_progress:'Em andamento',awaiting_customer:'Em andamento',submitted:'Em análise',awaiting_consultant:'Em análise',needs_correction:'Devolvido',approved:'Aprovado',completed:'Aprovado',blocked:'Bloqueado'};
 const labels={workflow_submit:'Resposta enviada',workflow_return:'Devolvido',workflow_approve:'Aprovado',workflow_not_applicable:'Não aplicável'};
 const submit=async(url,data)=>{
  const session=sessionStorage.getItem('integralone.tenantSession');
  const response=await fetch(url,{method:data?'POST':'GET',headers:{'content-type':'application/json',...(session?{'x-integral-tenant-session':session}:{})},body:data?JSON.stringify(data):undefined});
  const result=await response.json();
  if(!response.ok)throw new Error(result.error?.message||'Não foi possível consultar o requisito.');
  return result;
 };
 document.addEventListener('click',async event=>{
  const trigger=event.target.closest('[data-iso-workflow]');
  if(!trigger)return;
  const portal=trigger.closest('#portalApp');
  const scope=trigger.closest(portal?'.portal-iso-implementation':'#implementationDetail');
  const id=scope?.querySelector('[data-sgq]')?.dataset.sgq||scope?.dataset.implementationId;
  if(!id)return;
  const base='/api/'+(portal?'portal/':'')+'implementations/'+encodeURIComponent(id);
  const item=encodeURIComponent(trigger.dataset.isoWorkflow);
  const url=base+'/items/'+item+'/workflow';
  const dialog=el('dialog'),body=el('div'),close=el('button','Fechar');
  dialog.setAttribute('aria-label','Detalhe do requisito');
  dialog.style.cssText='width:min(640px,96vw);max-height:90dvh;overflow:auto;padding:20px';
  close.type='button';close.onclick=()=>dialog.close();
  dialog.append(body,close);document.body.append(dialog);
  dialog.addEventListener('close',()=>{dialog.remove();if(trigger.isConnected)trigger.focus();});
  dialog.showModal();
  async function load(){
   body.replaceChildren(el('p','Carregando requisito…'));
   try{
    const {workflow:w}=await submit(url);
    if(!dialog.open)return;
    const state=w.applicability?'Não aplicável':status[w.status]||'Não iniciado';
    const notice=el('p');notice.role='status';
    body.replaceChildren(el('h2',trigger.dataset.title||'Requisito'),el('p',state+' · Progresso da implantação '+w.progress+'%'),
      el('p','Responsável: '+(w.owner||'A definir')),el('p','Prazo: '+(w.deadline||'A definir')),el('p','Evidência esperada: '+(w.evidence||'Não definida')));
    if(w.applicability)body.append(el('p',w.applicability));
    if(w.deadline&&w.deadline<new Date().toISOString().slice(0,10)&&!w.applicability&&!['approved','completed'].includes(w.status))body.append(el('p','Prazo vencido'));
    if(w.questions.length){
     const list=el('ol');w.questions.forEach(question=>list.append(el('li',question)));body.append(el('h3','Perguntas'),list);
    }
    const response=w.response||{};
    if(Object.keys(response).length)body.append(el('h3','Resposta registrada'),el('p',response.answer||Object.values(response).filter(x=>typeof x==='string').join(' · ')));
    if(w.review)body.append(el('p','Devolutiva: '+w.review));
    const link=typeof response.link==='string'&&/^https?:\/\//i.test(response.link)?response.link:null;
    if(link){const a=el('a','Abrir link enviado');a.href=link;a.target='_blank';a.rel='noopener noreferrer';body.append(a);}
    if(w.files.length){
     const files=el('ul');
     for(const file of w.files){
      const li=el('li',file.name+' · '+({approved:'Aprovada',submitted:'Em análise',rejected:'Devolvida'}[file.status]||'Registrada'));
      files.append(li);
     }
     body.append(el('h3','Evidências'),files);
    }
    const actions=el('form');
    const field=(caption,control)=>{const label=el('label',caption);label.style.display='grid';label.style.marginBlock='8px';label.append(control);actions.append(label);return control;};
    const select=el('select');
    const pending=!w.applicability&&!['approved','completed'].includes(w.status);
    if(w.canSubmit&&pending)select.add(new Option('Enviar resposta','submit'));
    if(w.canReview&&pending){
     if(w.responseStatus==='submitted'){select.add(new Option('Aprovar','approve'));select.add(new Option('Devolver para correção','return'));}
     select.add(new Option('Marcar como não aplicável','not_applicable'));
    }
    if(select.options.length){
     field('Ação',select);
     const answer=field('Resposta',el('textarea',response.answer||''));
     answer.maxLength=4000;
     const reference=w.linkAllowed?field('Link externo',el('input')):null;
     if(reference){reference.type='url';reference.value=response.link||'';}
     const file=field('Enviar evidência antes da resposta',el('input'));file.type='file';
     const comment=field('Comentário ou justificativa',el('textarea'));
     comment.maxLength=1000;
     const save=el('button','Salvar');
     actions.append(save,notice);body.append(actions);
     select.onchange=()=>{const writing=select.value==='submit';for(const control of [answer,reference,file])if(control){control.parentElement.hidden=!writing;control.disabled=!writing;}answer.required=writing;comment.required=['return','not_applicable'].includes(select.value);};
     select.onchange();
     actions.onsubmit=async e=>{
      e.preventDefault();if(save.disabled)return;
      save.disabled=true;notice.textContent='Salvando…';
      try{
       if(select.value==='submit'&&file.files.length){
        const source=file.files[0];
        if(source.size>5*1024*1024)throw new Error('Selecione um arquivo de até 5 MB.');
        const contentBase64=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onerror=reject;reader.onload=()=>resolve(String(reader.result).split(',')[1]);reader.readAsDataURL(source);});
        await submit(base+'/items/'+item+'/evidence',{fileName:source.name,contentType:source.type||'application/octet-stream',contentBase64});
        file.value='';
       }
       await submit(url,{action:select.value,answer:answer.value,link:reference?.value||'',comment:comment.value});
       await load();
      }catch(error){notice.textContent=error.message||'Não foi possível salvar.';save.disabled=false;}
     };
    }
    const history=el('details');history.append(el('summary','Histórico'));
    for(const entry of w.history)history.append(el('p',new Date(entry.changed_at).toLocaleString('pt-BR')+' · '+(labels[entry.action]||'Atualização')+(entry.comment?' · '+entry.comment:'')));
    if(!w.history.length)history.append(el('p','Sem alterações registradas.'));
    body.append(history);
   }catch(error){body.replaceChildren(el('p',error.message));}
  }
  await load();
 });
}
export const isoWorkflowScript='<script>('+mountIsoWorkflow.toString()+')();</script>';
