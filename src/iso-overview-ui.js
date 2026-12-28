export function isoOverviewUI(){
  const create=(name,text)=>{const el=document.createElement(name);el.textContent=text??'';return el;};
  const request=async path=>{
    const session=sessionStorage.getItem('integralone.tenantSession');
    const response=await fetch(path,{headers:session?{'x-integral-tenant-session':session}:{}});
    if(!response.ok)throw new Error('Indicadores indisponíveis neste ambiente.');
    return response.json();
  };
  async function loadClientOverview(trigger){
    const scope=trigger.parentElement;
    if(scope.querySelector('.io-client-overview'))return;
    const box=create('section');
    box.className='io-client-overview io-sgq-summary';
    box.append(create('h3','Indicadores da implantação'));
    const state=create('p','Consultando indicadores…');
    state.setAttribute('role','status');
    box.append(state);
    scope.insertBefore(box,trigger);
    try{
      const data=await request('/api/portal/implementations/'+encodeURIComponent(trigger.dataset.sgq)+'/overview');
      if(!box.isConnected)return;
      state.textContent=data.consultant?'Consultoria · '+data.consultant:'Consultor ainda não identificado';
      const facts=create('dl');
      for(const metric of data.metrics){
        facts.append(create('dt',metric.name),create('dd',metric.percent==null?'Sem base de cálculo':metric.percent.toLocaleString('pt-BR')+'% · '+metric.numerator+' de '+metric.denominator));
      }
      facts.append(create('dt','Evidências aguardando revisão'),create('dd',data.evidencePending));
      if(data.overdueTasks!=null)facts.append(create('dt','Tarefas obrigatórias atrasadas'),create('dd',data.overdueTasks));
      if(data.upcomingRites!=null)facts.append(create('dt','Ritos agendados'),create('dd',data.upcomingRites));
      if(data.nextMeeting)facts.append(create('dt','Próximo compromisso'),create('dd',new Date(data.nextMeeting).toLocaleString('pt-BR')));
      facts.append(create('dt','Prontidão para auditoria'),create('dd',data.auditReady?'Prontidão registrada':'Prontidão ainda não registrada'));
      box.append(facts,create('p','A certificação depende de decisão do organismo certificador.'));
      const clauses=create('details');
      clauses.append(create('summary','Farol por cláusula'));
      const list=create('ul');
      const status={Verde:'Atendimento validado',Amarelo:'Parcial ou pendente',Vermelho:'Não conformidade ou impedimento',Cinza:'Não avaliado','Não aplicável':'Justificativa aprovada'};
      for(const [clause,signal] of Object.entries(data.clauses))list.append(create('li',clause+' · '+status[signal]));
      clauses.append(list.children.length?list:create('p','Nenhuma cláusula disponível.'));
      box.append(clauses);
      const history=create('details');
      history.append(create('summary','Histórico de avaliação'));
      const timeline=create('ul');
      for(const point of data.trend){
        timeline.append(create('li',new Date(point.date).toLocaleDateString('pt-BR')+' · '+point.numerator+' de '+point.denominator+' avaliações positivas'));
      }
      history.append(timeline.children.length?timeline:create('p','Sem avaliações registradas.'));
      box.append(history);
    }catch(error){
      state.textContent=error.message;
      const retry=create('button','Tentar novamente');
      retry.type='button';
      retry.onclick=()=>{box.remove();void loadClientOverview(trigger);};
      box.append(retry);
    }
  }

  async function editionPreview(trigger) {
    const dialog=create('dialog');
    dialog.setAttribute('aria-label','Comparar edições da norma');
    const state=create('p','Consultando edições…');
    state.role='status';
    const select=create('select');
    select.hidden=true;
    select.setAttribute('aria-label','Edição publicada para comparar');
    const list=create('ul');
    const close=create('button','Fechar');
    close.type='button';
    close.onclick=()=>dialog.close();
    dialog.append(create('h2','Comparar edições da norma'),state,select,list,close);
    dialog.onclose=()=>{dialog.remove();if(trigger.isConnected)trigger.focus();};
    document.body.append(dialog);
    dialog.showModal();
    const session=sessionStorage.getItem('integralone.tenantSession');
    const compare=async editionId=>{
      const response=await fetch('/api/implementations/'+encodeURIComponent(trigger.dataset.isoEditionPreview)+'/edition-preview',{
        method:'POST',headers:{'content-type':'application/json',...(session?{'x-integral-tenant-session':session}:{})},
        body:JSON.stringify({editionId})
      });
      const body=await response.json();
      if(!response.ok)throw new Error(body.error?.message||'Comparação indisponível.');
      return body.preview;
    };
    try{
      const data=await compare(null);
      state.textContent='Edição atual v'+data.currentRevision+(data.editions.length?' · Selecione uma edição para comparar.':' · Nenhuma edição publicada mais recente.');
      if(data.editions.length){
        select.hidden=false;
        select.add(new Option('Selecione a edição',''));
        for(const edition of data.editions)select.add(new Option('v'+edition.revision+' · '+edition.title,edition.id));
        select.onchange=async()=>{
          list.replaceChildren();
          if(!select.value)return;
          select.disabled=true;
          try{
            const diff=await compare(select.value);
            const status={added:'Novo',removed:'Removido',changed:'Alterado'};
            state.textContent='v'+diff.currentRevision+' → v'+diff.targetRevision+' · '+diff.changes.length+' mudanças. A implantação atual foi preservada.';
            const options=[];
            for(const change of diff.changes){
              const item=create('li'),label=create('label',status[change.status]+' · '+change.title);
              if(change.applyState==='eligible'){
                const input=create('input');input.type='checkbox';input.value=change.id;label.prepend(input);options.push(input);
              }
              const impact={eligible:'Redação aplicável',applied:'Já aplicada',execution_exists:'Execução ou evidência existente',requires_review:'Requer revisão manual'};
              item.append(label,create('small',' · '+(impact[change.applyState]||'Requer revisão manual')));list.append(item);
            }
            if(options.length){
              list.append(create('li','A redação será aplicada apenas aos requisitos selecionados. O servidor confere novamente os impactos ao salvar.'));
              const apply=create('button','Aplicar alterações de redação');apply.type='button';list.append(apply);
              apply.onclick=async()=>{
                const nodeIds=options.filter(input=>input.checked).map(input=>input.value);
                if(!nodeIds.length){state.textContent='Selecione ao menos um requisito.';return;}
                if(!confirm('Aplicar a redação selecionada? Os registros de execução serão preservados.'))return;
                apply.disabled=true;
                try{
                  const response=await fetch('/api/implementations/'+encodeURIComponent(trigger.dataset.isoEditionPreview)+'/apply-edition-wording',{
                    method:'POST',headers:{'content-type':'application/json',...(session?{'x-integral-tenant-session':session}:{})},
                    body:JSON.stringify({editionId:select.value,nodeIds})
                  });
                  const body=await response.json();
                  if(!response.ok)throw new Error(body.error?.message||'Não foi possível aplicar.');
                  state.textContent=body.count+' requisitos confirmados. Reabra a implantação para consultar a nova redação.';
                }catch(error){state.textContent=error.message;apply.disabled=false;}
              };
            }
          }catch(error){state.textContent=error.message;}
          finally{select.disabled=false;}
        };
      }
    }catch(error){state.textContent=error.message;}
  }
  document.addEventListener('click',event=>{
    const compare=event.target.closest('[data-iso-edition-preview]');
    if(compare)void editionPreview(compare);
    const trigger=event.target.closest('#portalApp [data-sgq]');
    if(trigger)void loadClientOverview(trigger);
  });

  let generation=0;
  const clear=()=>{generation++;document.querySelector('#io-consultant-portfolio')?.remove();};
  window.addEventListener('integralone:bootstrap-start',clear);
  window.addEventListener('integralone:logout-start',clear);
  window.addEventListener('integralone:section-open',async event=>{
    if(!['account','implementations'].includes(event.detail)){clear();return;}
    const role=window.__ioSession?.organization?.role;
    if(!['consultant','project_manager'].includes(role))return;
    clear();
    const turn=generation;
    const section=document.getElementById(event.detail);
    if(!section)return;
    const box=create('section');
    box.id='io-consultant-portfolio';
    box.className='io-sgq-summary';
    const status=create('p','Consultando carteira…');
    status.setAttribute('role','status');
    box.append(create('h2','Carteira da consultoria'),status);
    section.querySelector('h1')?.after(box);
    try{
      const {metrics}=await request('/api/implementations/portfolio');
      if(turn!==generation||!box.isConnected)return;
      status.textContent='Implantações em andamento atribuídas à sua carteira.';
      for(const metric of metrics){
        const detail=create('details');
        detail.append(create('summary',metric.label+' · '+metric.records.length));
        if(!metric.records.length)detail.append(create('p','Nenhum registro nesta consulta.'));
        const list=create('ul');
        for(const record of metric.records){
          const item=create('li');
          const link=create('a',record.label);
          link.href='/implantacoes?implantacao='+encodeURIComponent(record.id);
          item.append(link);list.append(item);
        }
        if(list.children.length)detail.append(list);
        box.append(detail);
      }
    }catch(error){if(turn===generation)status.textContent=error.message;}
  });
}
