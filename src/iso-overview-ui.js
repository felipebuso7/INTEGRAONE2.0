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
      if(data.nextMeeting)facts.append(create('dt','Próximo compromisso'),create('dd',new Date(data.nextMeeting).toLocaleString('pt-BR')));
      box.append(facts);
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
  document.addEventListener('click',event=>{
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
