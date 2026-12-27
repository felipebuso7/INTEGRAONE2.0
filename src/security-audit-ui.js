export function mountSecurityAudit(root, api, includeSession) {
  if(!root||root.dataset.auditMounted)return;
  root.dataset.auditMounted='true';
  const title=root.querySelector('h1');
  if(title)title.textContent='Segurança e auditoria';
  const description=root.querySelector(':scope > p');
  if(description)description.textContent='Consulte a atividade registrada na empresa ativa.';
  const container=document.createElement('div');
  container.className='security-audit';
  const categories=['Autenticação','Sessão','Troca de empresa','Acesso','Administração','Usuários','Permissões','Normas','Implantação ISO','Documentos','Agenda','Contratos','Financeiro','Segurança'];
  const select=(name,label,values)=>'<label>'+label+'<select name="'+name+'"><option value="">Todos</option>'+values.map(value=>'<option>'+value+'</option>').join('')+'</select></label>';
  container.innerHTML=`<style>
    .security-audit .audit-controls{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,170px),1fr));gap:12px}
    .security-audit label{display:grid;gap:4px;min-width:0}
    .security-audit :is(select,input){width:100%;min-width:0}
    .security-audit .audit-tools{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:12px 0}
    .security-audit .audit-metrics{display:flex;gap:8px 24px;flex-wrap:wrap;padding:12px 0}
    .security-audit .audit-metrics strong{display:block;font-size:1.25rem}
    .security-audit dialog{inset:0 0 0 auto;margin:0;width:min(480px,100vw);max-width:100vw;height:100dvh;max-height:100dvh;padding:20px;border:0}
    .security-audit dialog::backdrop{background:#10383280}
    .security-audit dd{margin:0 0 12px;overflow-wrap:anywhere}
    .security-audit pre{white-space:pre-wrap;overflow-wrap:anywhere}
    .security-audit :focus-visible{outline:2px solid #087477;outline-offset:3px}
    @media(max-width:750px){
      .security-audit table,.security-audit tbody,.security-audit tr,.security-audit td{display:block;width:100%}
      .security-audit thead{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
      .security-audit tr{border:1px solid #d5e2de;border-radius:8px;margin-bottom:8px}
      .security-audit td{display:grid;grid-template-columns:minmax(80px,1fr) minmax(0,2fr);gap:8px;overflow-wrap:anywhere;white-space:normal!important}
      .security-audit td::before{content:attr(data-label);font-weight:600}
    }
  </style>
  <p data-audit-company class="muted"></p>
  ${includeSession?'<div class="card"><h2>Sessões</h2><p data-audit-session></p><p class="muted">O serviço informa a sessão atual. O histórico de sessões depende do registro de login e encerramento.</p></div>':''}
  <div class="card"><h2>Eventos de auditoria</h2>
  <form><div class="audit-controls">
    <label>Data inicial<input type="date" name="from"></label><label>Data final<input type="date" name="to"></label>
    <label>Usuário<input name="user" type="search" aria-label="Usuário"></label><label>Perfil<input name="role"></label>
    <label>Tipo de evento<input name="event" placeholder="Código do evento"></label>
    ${select('category','Categoria',categories)}${select('severity','Severidade',['Crítica','Atenção','Informativa'])}
    <label>Recurso<input name="resource"></label>${select('outcome','Resultado',['Concluído','Falha','Registrado'])}
    <label>Origem<input name="origin"></label><label>Buscar no histórico<input type="search" name="search" aria-label="Buscar no histórico"></label>
    <label>Ordenação<select name="order"><option value="desc">Mais recentes</option><option value="asc">Mais antigos</option></select></label>
  </div><div class="audit-tools"><button>Aplicar</button><button type="button" class="secondary" data-clear>Limpar</button><button type="button" class="secondary" data-refresh>Atualizar</button></div></form>
  <div class="audit-metrics" aria-label="Resumo da consulta"></div>
  <p data-audit-status role="status"></p><div data-audit-rows class="table-wrap"></div>
  <div class="audit-tools"><button type="button" class="secondary" data-prev>Anterior</button><button type="button" class="secondary" data-next>Próxima</button></div>
  </div><dialog aria-label="Detalhe do evento"><div data-audit-detail></div><button type="button" class="secondary" data-close>Fechar</button></dialog>`;
  if(!includeSession)container.id='auditAdminList';
  root.querySelector('#audit')?.closest('.card')?.remove();
  root.querySelector('#auditAdminList')?.closest('.card')?.remove();
  root.append(container);
  const q=selector=>container.querySelector(selector);
  const form=q('form'), dialog=q('dialog');
  const status=q('[data-audit-status]'), rows=q('[data-audit-rows]');
  const next=q('[data-next]'), prev=q('[data-prev]');
  const metrics=q('.audit-metrics');
  let generation=0,page=1,filters=new URLSearchParams();
  const format=raw=>new Date(raw).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'});
  function node(tag,value){
    const el=document.createElement(tag);
    el.textContent=value;
    return el;
  }
  function open(event,organization){
    const detail=q('[data-audit-detail]');
    const facts=document.createElement('dl');
    for(const [label,value] of [['Data e hora',format(event.created_at)],['Empresa',organization],['Usuário',event.actor],
      ['Perfil no evento',event.role],['Categoria',event.category],['Recurso',event.resource],['Resultado',event.outcome],['Severidade',event.severity],['Origem',event.origin]]){
      facts.append(node('dt',label),node('dd',value));
    }
    detail.replaceChildren(node('h2',event.label),facts);
    if(event.technical){
      const disclosure=document.createElement('details');
      const raw=JSON.stringify(event.technical,null,2);
      const copy=node('button','Copiar referência técnica');
      copy.type='button';
      copy.onclick=async()=>{
        try{await navigator.clipboard.writeText(raw);copy.textContent='Referência copiada';}
        catch{copy.textContent='Não foi possível copiar';}
      };
      disclosure.append(node('summary','Detalhes técnicos'),node('pre',raw),copy);
      detail.append(disclosure);
    }
    dialog.showModal();
  }
  q('[data-close]').onclick=()=>dialog.close();
  function show(result){
    const {events,organization,total,pageSize,summary}=result;
    const interval=[filters.get('from'),filters.get('to')].map(date=>date?date.split('-').reverse().join('/'):'');
    q('[data-audit-company]').textContent=organization+' · '+(interval.some(Boolean)?(interval[0]||'Início')+' a '+(interval[1]||'Hoje'):'Todo o período registrado')+' · Horário de Brasília';
    for(const [label,value] of [['Eventos',total],['Acessos registrados',summary.accesses],['Falhas registradas',summary.failures],
      ['Alterações administrativas',summary.administrative],['Eventos críticos',summary.critical]]){
      const item=node('div',label);
      item.prepend(node('strong',String(value)));
      metrics.append(item);
    }
    status.textContent=total?'Página '+page+' de '+Math.ceil(total/pageSize)+' · '+total+' eventos':'Nenhum evento corresponde aos filtros.';
    prev.disabled=page===1;
    next.disabled=page*pageSize>=total;
    if(!events.length)return;
    const headers=['Data e hora','Evento','Categoria','Usuário','Perfil','Recurso','Resultado','Severidade','Empresa','Ações'];
    const table=document.createElement('table');
    const head=table.createTHead().insertRow();
    for(const label of headers){const cell=node('th',label);cell.scope='col';head.append(cell);}
    const body=table.createTBody();
    for(const event of events){
      const row=body.insertRow();
      [format(event.created_at),event.label,event.category,event.actor,event.role,event.resource,event.outcome,event.severity,organization].forEach((value,index)=>{
        const cell=row.insertCell();
        cell.dataset.label=headers[index];
        cell.textContent=value;
      });
      const action=row.insertCell();
      action.dataset.label='Ações';
      const button=node('button','Ver detalhe');
      button.setAttribute('aria-label','Ver detalhe de '+event.label);
      button.type='button';button.className='secondary';
      button.onclick=()=>open(event,organization);
      action.append(button);
    }
    rows.append(table);
  }
  async function load(){
    const ticket=++generation;
    const query=new URLSearchParams(filters);
    query.set('page',String(page));
    status.textContent='Carregando eventos…';
    rows.replaceChildren();metrics.replaceChildren();
    next.disabled=prev.disabled=true;
    if(includeSession){
      const sessionLabel=q('[data-audit-session]');
      sessionLabel.textContent='Consultando sessão atual…';
      void api('/api/security/sessions').then(result=>{
        if(ticket!==generation)return;
        sessionLabel.textContent=result.sessions.some(item=>item.current)?'Sessão atual ativa':'Nenhuma sessão atual encontrada.';
      }).catch(()=>{if(ticket===generation)sessionLabel.textContent='Sessão indisponível para consulta.';});
    }
    try{
      const result=await api('/api/audit?'+query);
      if(ticket===generation)show(result);
    }catch(e){
      if(ticket===generation)status.textContent=e.message||'Não foi possível consultar o histórico.';
    }
  }
  form.onsubmit=e=>{e.preventDefault();filters=new URLSearchParams(new FormData(form));page=1;void load();};
  q('[data-clear]').onclick=()=>{form.reset();filters=new URLSearchParams();page=1;void load();};
  q('[data-refresh]').onclick=load;
  next.onclick=()=>{page++;void load();};prev.onclick=()=>{page--;void load();};
  const reset=()=>{generation++;form.reset();filters=new URLSearchParams();page=1;dialog.close();rows.replaceChildren();metrics.replaceChildren();status.textContent='';q('[data-audit-company]').textContent='';if(includeSession)q('[data-audit-session]').textContent='';};
  window.addEventListener('integralone:logout-start',reset);
  window.addEventListener('integralone:bootstrap-start',reset);
  return load;
}
