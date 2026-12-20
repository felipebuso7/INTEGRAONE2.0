export const agendaUnslopFoundation = String.raw`<style id="integral-agenda-unslop-foundation">
  #agenda {
    display: block;
    width: 100%;
    max-width: none;
    min-width: 0;
    box-sizing: border-box;
    padding: 0 0 32px;
  }
  #agenda .agenda-head { margin: 0 0 16px; }
  #agenda .agenda-head h1 { font-size: clamp(28px, 3vw, 36px); line-height: 1.15; }
  #agenda .agenda-head .muted { max-width: 64ch; margin: 4px 0 0; }
  #agenda .agenda-layout { display: grid; grid-template-columns: 240px minmax(0, 1fr); gap: 16px; width: 100%; align-items: start; }
  #agenda .agenda-sidebar, #agenda .agenda-main { min-width: 0; }
  #agenda .agenda-main { width: 100%; }
  #agenda .agenda-toolbar {
    display: grid;
    grid-template-columns: auto minmax(180px, 1fr) 152px auto;
    gap: 12px;
    align-items: end;
    padding: 0 0 12px;
    border-bottom: 1px solid var(--io-color-border, #d9e1e5);
  }
  #agenda .period-nav { margin-right: 0; }
  #agenda .period-title { min-width: 176px; }
  #agenda .agenda-toolbar > label { min-width: 0; }
  #agenda .agenda-toolbar > label input, #agenda .agenda-toolbar > label select { width: 100%; box-sizing: border-box; }
  #agenda .agenda-views { grid-column: 1 / -1; justify-content: flex-start; padding-top: 4px; }
  #agenda .agenda-views button { min-height: 36px; border-radius: 8px; }
  #agenda #agendaA4SettingsButton, #agenda #agendaA4HelpButton { min-height: 36px; width: 36px; padding: 0; }
  #agenda .agenda-status {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 12px;
    margin: 16px 0;
  }
  #agenda .agenda-status .card { min-width: 0; min-height: 0; padding: 12px 16px; margin: 0; }
  #agenda .agenda-status strong { font-variant-numeric: tabular-nums; }
  #agenda .agenda-board { width: 100%; min-width: 0; border-radius: 12px; }
  #agenda .agenda-time-shell, #agenda .agenda-grid { width: 100%; }
  #agenda .agenda-event { border-radius: 6px; }
  #agenda .agenda-sidebar { border-radius: 12px; padding: 16px; }
  #agenda .agenda-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 24px; }
  #agenda .agenda-head .eyebrow { margin: 0 0 4px; }
  #agenda .agenda-head h1 { letter-spacing: -0.02em; }
  #agenda .agenda-actions { flex: 0 0 auto; }
  #agenda .agenda-actions .agenda-create { width: auto; margin: 0; }
  #agenda .agenda-toolbar { grid-template-columns: auto minmax(220px, 1fr) 168px auto; }
  #agenda .period-nav { display: flex; align-items: center; gap: 8px; }
  #agenda .period-nav .icon-button { width: 36px; min-width: 36px; height: 36px; min-height: 36px; }
  #agenda .period-title { color: var(--io-color-brand-900, #123b4b); font-size: 15px; font-weight: 600; }
  #agenda .agenda-toolbar > label { color: var(--io-color-text-muted, #526773); font-size: 12px; font-weight: 600; }
  #agenda .agenda-toolbar input, #agenda .agenda-toolbar select { min-height: 40px; }
  #agenda .agenda-views { align-items: center; gap: 2px; }
  #agenda .agenda-views button { padding: 0 12px; color: var(--io-color-text-muted, #526773); }
  #agenda .agenda-views button[aria-pressed="true"] { color: var(--io-color-brand-900, #123b4b); }
  #agenda .agenda-status .card { border-radius: 10px; background: var(--io-color-surface-muted, #f5f8f9); }
  #agenda .agenda-status .card span { color: var(--io-color-text-muted, #526773); font-size: 13px; }
  #agenda .agenda-board { min-height: 520px; }
  #agenda .agenda-time-shell { min-width: 720px; }
  #agenda .agenda-time-header, #agenda .agenda-all-day, #agenda .agenda-time-body { grid-template-columns: 64px repeat(7, minmax(104px, 1fr)); }
  #agenda .agenda-time-header { min-height: 56px; }
  #agenda .agenda-day-head { padding: 10px 8px; border-right: 1px solid var(--io-color-border, #d9e1e5); border-bottom: 1px solid var(--io-color-border, #d9e1e5); }
  #agenda .agenda-day-head span { color: var(--io-color-text-muted, #526773); font-size: 11px; font-weight: 600; letter-spacing: 0; text-transform: none; }
  #agenda .agenda-day-head strong { color: var(--io-color-brand-900, #123b4b); font-size: 18px; font-weight: 600; }
  #agenda .agenda-hour-label { color: var(--io-color-text-muted, #526773); font-size: 11px; font-variant-numeric: tabular-nums; }
  #agenda .agenda-event { border-left-width: 3px; padding: 6px 8px; }
  #agenda #agendaA4HelpButton { width:auto; padding:4px 8px; }
  #agenda #agendaA4SettingsButton { width: auto; min-width: 36px; padding: 0 10px; }
  #agenda #agendaA4SettingsButton .material-symbols-outlined { font-size: 18px; }
  #agenda .agenda-drawer { border-radius: 16px 0 0 16px; }
  #agenda .agenda-rite-summary { display: grid; grid-template-columns: 120px minmax(0,1fr); gap: 8px 12px; margin: 20px 0; }
  #agenda .agenda-rite-summary dt { color: var(--io-color-text-muted, #526773); font-size: 12px; font-weight: 600; }
  #agenda .agenda-rite-summary dd { margin: 0; color: var(--io-color-text, #243b45); }
  #agenda .agenda-rite-actions { display: flex; flex-wrap: wrap; gap: 8px; margin: 20px 0; }
  #agenda .agenda-rite-followup { display: grid; gap: 12px; padding: 16px 0; border-top: 1px solid var(--io-color-border, #d9e1e5); }
  #agenda .agenda-rite-followup label { display: grid; gap: 6px; font-size: 13px; font-weight: 600; }
  #agenda .agenda-rite-followup textarea, #agenda .agenda-rite-followup input { width: 100%; box-sizing: border-box; }
  #agenda .agenda-rite-reminders { border-top: 1px solid var(--io-color-border, #d9e1e5); margin-top: 20px; padding-top: 16px; }
  #agenda .agenda-reminder-list { display: grid; gap: 10px; padding: 0; list-style: none; }
  #agenda .agenda-reminder-list li { border: 1px solid var(--io-color-border, #d9e1e5); border-radius: 8px; padding: 12px; }
  #agenda .agenda-reminder-form { display: grid; gap: 10px; margin-top: 16px; }
  #agenda .agenda-reminder-form label { display: grid; gap: 6px; font-size: 13px; font-weight: 600; }
  #agenda .agenda-reminder-form input, #agenda .agenda-reminder-form select { width: 100%; box-sizing: border-box; }
  @media (max-width: 1100px) {
    #agenda .agenda-toolbar { grid-template-columns: 1fr 168px; }
    #agenda .period-nav { grid-column: 1 / -1; }
    #agenda .agenda-views { grid-column: 1 / -1; }
  }
  @media (max-width: 900px) {
    #agenda .agenda-layout { grid-template-columns: 1fr; }
    #agenda .agenda-sidebar { display: none; }
    #agenda .agenda-toolbar { grid-template-columns: minmax(0, 1fr) 152px; }
    #agenda .period-nav { grid-column: 1 / -1; }
    #agenda .agenda-head { gap: 16px; }
  }
  @media (max-width: 600px) {
    #agenda { padding-bottom: 24px; }
    #agenda .agenda-head { align-items: flex-start; }
    #agenda .agenda-actions { width: 100%; }
    #agenda .agenda-toolbar { grid-template-columns: 1fr; gap: 8px; }
    #agenda .period-nav, #agenda .agenda-views { grid-column: 1; }
    #agenda .period-title { min-width: 0; flex: 1; }
    #agenda .agenda-status { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
    #agenda .agenda-status .card { padding: 10px 12px; }
    #agenda .agenda-head { gap: 12px; }
    #agenda .agenda-actions .agenda-create { flex: 1; }
    #agenda .agenda-time-shell { min-width: 0; }
    #agenda .agenda-time-header, #agenda .agenda-all-day, #agenda .agenda-time-body { grid-template-columns: 52px repeat(3, minmax(116px, 1fr)); }
    #agenda .agenda-board { min-height: 440px; }
    #agenda .agenda-rite-summary { grid-template-columns: 1fr; gap: 4px; }
  }
</style><script id="integral-agenda-unslop-foundation-script">(()=>{
  const agenda=document.querySelector('#agenda');
  if(!agenda||agenda.dataset.unslopFoundation==='true')return;
  agenda.dataset.unslopFoundation='true';
  const apply=()=>{
    agenda.style.width='100%';
    agenda.style.maxWidth='none';
    agenda.style.minWidth='0';
  };
  apply();
  const relabel=()=>{
    const primary=agenda.querySelector('#agendaCreateButton');
    const sidebar=agenda.querySelector('#agendaSidebarCreate');
    const createLabel='<span class="material-symbols-outlined" aria-hidden="true">add</span>Criar rito';
    for(const button of [primary,sidebar]){
      if(button && button.innerHTML!==createLabel)button.innerHTML=createLabel;
    }
    const setText=(el,text)=>{if(el && el.textContent!==text)el.textContent=text};
    const title=agenda.querySelector('#agendaTitle');
    setText(title,'Agenda e ritos');
    const intro=agenda.querySelector('.agenda-head .muted');
    setText(intro,'Organize reuniões, tarefas e prazos da operação.');
    const drawerTitle=agenda.querySelector('#agendaDrawerTitle');
    setText(drawerTitle,'Criar rito');
    const drawerEyebrow=agenda.querySelector('#agendaDrawer .eyebrow');
    setText(drawerEyebrow,'Agenda e ritos');
    const form=agenda.querySelector('#agendaCreate');
    const periodicity=form?.querySelector('[name="periodicity"]');
    if(form&&periodicity&&!periodicity.dataset.recurrenceReady){
      periodicity.dataset.recurrenceReady='true';
      periodicity.innerHTML='<option value="none">Não se repete</option><option value="daily">Diária</option><option value="weekly">Semanal</option><option value="biweekly">Quinzenal</option><option value="monthly">Mensal</option><option value="quarterly">Trimestral</option><option value="annual">Anual</option><option value="custom">Personalizada</option>';
      const until=form.querySelector('[name="recurrenceUntil"]');
      const anchor=until?.closest('label')||periodicity.closest('label');
      const fields=document.createElement('div');
      fields.className='agenda-recurrence-fields';
      fields.innerHTML='<label>Quantidade de ocorrências<input type="number" min="1" max="366" name="recurrenceCount" inputmode="numeric"></label><fieldset><legend>Dias da semana</legend><label><input type="checkbox" value="MO" data-recurrence-day> Seg</label><label><input type="checkbox" value="TU" data-recurrence-day> Ter</label><label><input type="checkbox" value="WE" data-recurrence-day> Qua</label><label><input type="checkbox" value="TH" data-recurrence-day> Qui</label><label><input type="checkbox" value="FR" data-recurrence-day> Sex</label><label><input type="checkbox" value="SA" data-recurrence-day> Sáb</label><label><input type="checkbox" value="SU" data-recurrence-day> Dom</label></fieldset>';
      anchor?.after(fields);
      const hidden=document.createElement('input');hidden.type='hidden';hidden.name='customRecurrenceConfig';form.append(hidden);
      const syncRecurrence=()=>{hidden.value=JSON.stringify({count:form.elements.recurrenceCount?.value||null,weekdays:[...form.querySelectorAll('[data-recurrence-day]:checked')].map(item=>item.value)});};
      fields.addEventListener('change',syncRecurrence);fields.addEventListener('input',syncRecurrence);syncRecurrence();
    }
  };
  relabel();
  new MutationObserver(relabel).observe(agenda,{childList:true,subtree:true});
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const api=async(path,options={})=>{const response=await fetch(path,{credentials:'same-origin',headers:{'content-type':'application/json'},...options});const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.error?.message||'Não foi possível concluir a operação.');return data};
  let currentRiteId = null;
  let openRiteActions;
  let revision = 0;
  const may = key => window.__ioSession?.permissions?.includes(key);
  const toLocalInput = value => {
    const date = new Date(value);
    return new Date(date.getTime() - date.getTimezoneOffset()*60000).toISOString().slice(0,16);
  };
  const renderRiteDetail = async (id,record) => {
    if (id !== currentRiteId) return;
    const version = ++revision;
    const panel=agenda.querySelector('#agendaDetail');
    if(!panel)return;
    const current=()=>revision===version && currentRiteId===id && !panel.hidden;
    const report=error=>{
      if (!current()) return;
      const notice=document.createElement('p');
      notice.className='notice error';
      notice.setAttribute('role','alert');
      notice.textContent=error.message||'Não foi possível carregar os dados do rito.';
      panel.prepend(notice);
    };
    try{
      const detail=record || (await api('/api/agenda/events/'+encodeURIComponent(id))).event;
      if (version!==revision || detail.id!==id) return;
      const responsible=[...agenda.querySelectorAll('#agendaResponsible option')].find(item=>item.value && item.value===detail.responsible_user_id);
      const recurrence=detail.periodicity&&detail.periodicity!=='none'?(detail.periodicity==='biweekly'?'Quinzenal':detail.periodicity==='daily'?'Diária':detail.periodicity==='weekly'?'Semanal':detail.periodicity==='monthly'?'Mensal':detail.periodicity==='quarterly'?'Trimestral':detail.periodicity==='annual'?'Anual':'Personalizada'):'Não se repete';panel.innerHTML='<header><div><p class="eyebrow">Detalhe do rito</p><h2 id="agendaDetailTitle">'+esc(detail.title)+'</h2><p class="muted">'+esc(detail.rite_type||detail.event_type||'Rito')+' · '+esc(detail.status||'Agendado')+'</p></div><button type="button" class="icon-button" data-rite-close aria-label="Fechar">×</button></header><dl class="agenda-rite-summary"><dt>Quando</dt><dd>'+esc(new Date(detail.starts_at).toLocaleString('pt-BR'))+' – '+esc(new Date(detail.ends_at).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}))+'</dd><dt>Responsável</dt><dd>'+esc(responsible?.textContent||(detail.responsible_user_id?'Responsável atribuído':'Sem responsável'))+'</dd><dt>Recorrência</dt><dd>'+esc(recurrence)+(detail.recurrence_until?' até '+esc(new Date(detail.recurrence_until).toLocaleDateString('pt-BR')):'')+'</dd><dt>Participantes</dt><dd>'+esc(String(detail.participants?.length||0))+'</dd><dt>Documentos</dt><dd>'+esc(String(detail.document_ids?.length||0))+'</dd><dt>Observações e pauta</dt><dd>'+esc(detail.notes||detail.description||'Nenhuma registrada')+'</dd></dl><section class="agenda-rite-actions"><button type="button" class="secondary" data-rite-status="confirmed">Confirmar participação</button><button type="button" class="secondary" data-rite-status="in_progress">Iniciar rito</button><button type="button" class="secondary" data-rite-reschedule>Reagendar</button><button type="button" class="primary" data-rite-complete>Concluir rito</button><button type="button" class="secondary" data-rite-cancel>Cancelar</button></section><form class="agenda-rite-followup" hidden><label>Resultado ou ata<textarea name="result" rows="4" required></textarea></label><label>Nova data e hora<input name="startsAt" type="datetime-local"></label><label>Nova data e hora final<input name="endsAt" type="datetime-local"></label><button type="submit" class="primary">Salvar</button></form><section><h3>Próximos passos</h3><p class="muted">Registre o resultado e crie tarefas a partir do projeto vinculado, quando aplicável.</p></section><section><h3>Histórico</h3>'+(detail.history?.length?'<ul>'+detail.history.map(item=>'<li>'+esc(item.action)+' · '+esc(new Date(item.changed_at).toLocaleString('pt-BR'))+'</li>').join('')+'</ul>':'<p class="empty-state">Nenhuma alteração registrada.</p>')+'</section>';panel.hidden=false;agenda.querySelector('#agendaBackdrop').hidden=false;panel.querySelector('[data-rite-close]').onclick=()=>{currentRiteId=null;revision++;panel.hidden=true;agenda.querySelector('#agendaBackdrop').hidden=true};
      panel.querySelector('[data-rite-close]').focus();
      if(may('agenda.manage') && openRiteActions){
        const actions=openRiteActions;
        const other=document.createElement('button');
        other.type='button';
        other.className='secondary';
        other.textContent='Mais ações';
        other.onclick=()=>{panel.querySelector('[data-rite-close]').click();actions()};
        panel.querySelector('.agenda-rite-actions').append(other);
      }
      const followup=panel.querySelector('.agenda-rite-followup');
      const context={panel, detail, id, current, report};
      addRiteContext(context);
      void addRiteReminders(context);
      if (!may('agenda.manage')) {
        panel.querySelector('.agenda-rite-actions').remove();
        followup.remove();
        return;
      }
      void enrichRiteDetail(context);
      let saving=false;
      const save=async (suffix,body)=>{
        if (saving || !current()) return;
        saving=true;
        const controls=panel.querySelectorAll('.agenda-rite-actions button, .agenda-rite-followup button');
        controls.forEach(button=>button.disabled=true);
        try {
          await api('/api/agenda/events/'+encodeURIComponent(id)+suffix,{method:suffix?'POST':'PATCH',body:JSON.stringify(body)});
          if (!current()) return;
          agenda.dispatchEvent(new Event('integralone:rite-updated'));
          await renderRiteDetail(id);
        } catch(error){report(error)}
        finally{saving=false;controls.forEach(button=>button.disabled=false)}
      };
      panel.querySelectorAll('[data-rite-status]').forEach(button=>button.onclick=()=>save('',{status:button.dataset.riteStatus}));
      panel.querySelector('[data-rite-cancel]').onclick=()=>{
        const reason=window.prompt('Motivo do cancelamento')?.trim();
        if(reason)void save('/cancel',{reason});
      };
      const fields=followup.elements;
      const edit=mode=>{
        followup.dataset.mode=mode;
        followup.hidden=false;
        for(const field of [fields.result,fields.startsAt,fields.endsAt]){
          const enabled=(field===fields.result)===(mode==='complete');
          field.disabled=!enabled;
          field.required=enabled;
          field.closest('label').hidden=!enabled;
        }
        if(mode==='complete')fields.result.focus();
        else{
          fields.startsAt.value=toLocalInput(detail.starts_at);
          fields.endsAt.value=toLocalInput(detail.ends_at);
          fields.startsAt.focus();
        }
      };
      panel.querySelector('[data-rite-complete]').onclick=()=>edit('complete');
      panel.querySelector('[data-rite-reschedule]').onclick=()=>edit('reschedule');
      followup.onsubmit=event=>{
        event.preventDefault();
        if(followup.dataset.mode==='complete'){
          const result=fields.result.value.trim();
          if(!result)return report(new Error('Informe o resultado ou a ata.'));
          return save('/complete',{result,notes:result});
        }
        const start=new Date(fields.startsAt.value),end=new Date(fields.endsAt.value);
        if(!(end>start))return report(new Error('O término precisa ser posterior ao início.'));
        return save('/reschedule',{startsAt:start.toISOString(),endsAt:end.toISOString()});
      };
    }catch(error){report(error)}
  };
  agenda.addEventListener('integralone:open-rite',event=>{
    currentRiteId=event.detail.record.id;
    openRiteActions=event.detail.openActions;
    void renderRiteDetail(currentRiteId,event.detail.record);
  });
  const enrichRiteDetail=async({panel,detail,id,current,report})=>{try{const actions=panel.querySelector('.agenda-rite-actions');if(may('projects.manage')&&detail.project_id&&detail.responsible_user_id&&actions&&!actions.querySelector('[data-rite-create-task]')){const button=document.createElement('button');button.type='button';button.className='secondary';button.dataset.riteCreateTask='true';button.textContent='Criar tarefa';actions.append(button);button.onclick=async()=>{const title=window.prompt('Título da tarefa');if(!title?.trim())return;button.disabled=true;try{await api('/api/projects/'+encodeURIComponent(detail.project_id)+'/tasks',{method:'POST',body:JSON.stringify({title:title.trim(),responsibleUserId:detail.responsible_user_id,dueDate:detail.ends_at?.slice(0,10)||null,description:'Tarefa criada a partir do rito '+detail.title})});button.textContent='Tarefa criada';}catch(error){window.alert(error.message||'Não foi possível criar a tarefa.')}finally{button.disabled=false}}}if(!may('documents.read'))return;const section=document.createElement('section');section.className='agenda-rite-documents';section.innerHTML='<h3>Documentos relacionados</h3><p class="muted">Anexe um documento já cadastrado na organização ativa.</p><form><select name="documentId" required aria-label="Documento para anexar"><option value="">Selecione um documento</option></select><button type="submit" class="secondary">Anexar documento</button><p class="notice" role="status" aria-live="polite"></p></form>';const select=section.querySelector('select');const notice=section.querySelector('.notice');const docs=(await api('/api/documents')).documents||[];if(!current())return;select.insertAdjacentHTML('beforeend',docs.filter(document=>!detail.document_ids?.includes(document.id)).map(document=>'<option value="'+esc(document.id)+'">'+esc(document.title)+'</option>').join(''));section.querySelector('form').onsubmit=window.ioForms.guarded(async event=>{event.preventDefault();const button=event.target.querySelector('button');button.disabled=true;try{await api('/api/agenda/events/'+encodeURIComponent(id)+'/documents',{method:'POST',body:JSON.stringify({documentId:select.value})});window.ioForms.clean(event.target);notice.className='notice success';notice.textContent='Documento anexado ao rito.';select.querySelector('option:checked')?.remove();select.value='';}catch(error){notice.className='notice error';notice.textContent=error.message||'Não foi possível anexar o documento.'}finally{button.disabled=false}});panel.append(section)}catch(error){report(error)}};
  const addRiteContext=({panel,detail})=>{const related=document.createElement('dl');related.className='agenda-rite-summary';related.innerHTML='<dt>Cliente</dt><dd>'+esc(detail.customer?.trade_name||detail.customer?.legal_name||'Não informado')+'</dd><dt>Implantação</dt><dd>'+esc(detail.implementation?.name||'Não vinculada')+'</dd><dt>Fase</dt><dd>'+esc(detail.phase?.name||'Não informada')+'</dd><dt>Próximo passo</dt><dd>'+esc(detail.status==='completed'?'Consultar histórico e ações geradas':detail.status==='cancelled'?'Reagendar ou criar novo rito':'Confirmar participação e registrar resultado')+'</dd>';panel.querySelector('.agenda-rite-summary')?.before(related);};
  const addRiteReminders=async context=>{const {panel,detail,id,current,report}=context;try{const data=await api('/api/agenda/events/'+encodeURIComponent(id)+'/reminders');if(!current())return;const section=document.createElement('section');section.className='agenda-rite-reminders';const labels={before_5_days:'5 dias antes',before_2_days:'2 dias antes',day_of:'No dia',overdue:'Em atraso',cancelled:'Cancelamento',rescheduled:'Reagendamento'};const statuses={pending:'Pendente',queued:'Na fila',sent:'Enviado',failed:'Falhou',skipped:'Ignorado',cancelled:'Cancelado'};section.innerHTML='<h3>Lembretes</h3><p class="muted">Prévia e histórico registrados; nenhum envio externo é realizado sem provedor configurado.</p>'+(data.reminders?.length?'<ul class="agenda-reminder-list">'+data.reminders.map(reminder=>'<li><strong>'+esc(labels[reminder.trigger_type]||reminder.trigger_type)+'</strong> · '+esc(reminder.channel)+' · '+esc(statuses[reminder.delivery?.status]||'Pendente')+'<br><span class="muted">Próxima: '+esc(reminder.delivery?.scheduled_for?new Date(reminder.delivery.scheduled_for).toLocaleString('pt-BR'):'não calculada')+'</span><br><span>'+esc(reminder.preview)+'</span>'+(reminder.delivery?.last_error?'<br><span class="notice error">'+esc(reminder.delivery.last_error)+'</span>':'')+(reminder.delivery?.status==='failed'?'<br><button type="button" class="secondary" data-reminder-retry="'+esc(reminder.delivery.id)+'">Reenviar</button>':'')+'</li>').join('')+'</ul>':'<p class="empty-state">Nenhum lembrete configurado.</p>')+'<form class="agenda-reminder-form"><input type="hidden" name="participantUserId" value="'+esc(detail.responsible_user_id||'')+'"><label>Quando<select name="triggerType" required><option value="before_5_days">5 dias antes</option><option value="before_2_days">2 dias antes</option><option value="day_of">No dia</option><option value="overdue">Em atraso</option><option value="cancelled">Cancelamento</option><option value="rescheduled">Reagendamento</option></select></label><label>Canal<select name="channel"><option value="email">E-mail</option><option value="in_app">Dentro do sistema</option><option value="whatsapp">WhatsApp (futuro)</option></select></label><label>E-mail externo, se necessário<input name="participantEmail" type="email" placeholder="opcional"></label><button type="submit" class="secondary">Adicionar lembrete</button><p class="notice" role="status" aria-live="polite"></p></form>';const form=section.querySelector('form');form.onsubmit=window.ioForms.guarded(async event=>{event.preventDefault();const button=event.target.querySelector('button');button.disabled=true;try{await api('/api/agenda/events/'+encodeURIComponent(id)+'/reminders',{method:'POST',body:JSON.stringify(Object.fromEntries(new FormData(form)))});window.ioForms.clean(event.target);if(current()){section.remove();void addRiteReminders(context)}}catch(error){const notice=form.querySelector('.notice');notice.className='notice error';notice.textContent=error.message||'Não foi possível configurar o lembrete.'}finally{button.disabled=false}});section.querySelectorAll('[data-reminder-retry]').forEach(button=>button.onclick=async()=>{button.disabled=true;try{await api('/api/agenda/events/'+encodeURIComponent(id)+'/reminders/'+encodeURIComponent(button.dataset.reminderRetry)+'/retry',{method:'POST',body:'{}'});if(current()){section.remove();void addRiteReminders(context)}}catch(error){button.textContent=error.message||'Falha ao reenfileirar'}finally{button.disabled=false}});if(!may('agenda.manage'))section.querySelectorAll('form,[data-reminder-retry]').forEach(el=>el.remove());panel.append(section)}catch(error){report(error)}};
  window.addEventListener('integralone:authenticated',apply,{once:true});
})();</script>`;
