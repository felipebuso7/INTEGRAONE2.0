export const agendaInterfaceRebuildScript = String.raw`<script>(()=>{
const q=s=>document.querySelector(s),esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function style(){if(q('#agenda-interface-rebuild-style'))return;document.head.insertAdjacentHTML('beforeend','<style id="agenda-interface-rebuild-style">#agenda .agenda-status{display:none}#agenda .agenda-board{height:min(70vh,760px);overflow:auto}#agenda .agenda-time-shell{min-width:760px}#agenda .agenda-time-header{position:sticky;top:0;z-index:4;background:var(--md-sys-color-surface-container-lowest,#fff)}#agenda .agenda-time-body{position:relative;min-height:1024px}#agenda .agenda-hour-slot{position:relative;min-height:64px;border-bottom:1px solid var(--md-sys-color-outline-variant,#e1e5e9);border-right:1px solid var(--md-sys-color-outline-variant,#e1e5e9)}#agenda .agenda-event{z-index:2;overflow:hidden}#agenda .agenda-sidebar{width:232px;min-width:0}#agenda .agenda-sidebar .agenda-create{font-weight:700}#agenda .agenda-calendar-filter input{flex:0 0 18px}#agenda .agenda-calendar-filter span{font-size:18px;line-height:1}@media(max-width:900px){#agenda .agenda-layout{display:block}#agenda .agenda-sidebar{display:none;position:fixed;z-index:58;inset:0 auto 0 0;height:100dvh;width:min(320px,88vw);overflow:auto;box-shadow:8px 0 24px #0b1f3330}#agenda .agenda-sidebar.agenda-mobile-open{display:block}#agenda .agenda-board{height:calc(100dvh - 230px);min-height:420px}}@media(max-width:600px){#agenda .agenda-time-shell{min-width:0!important}#agenda .agenda-time-header,#agenda .agenda-all-day,#agenda .agenda-time-body{grid-template-columns:56px repeat(3,minmax(0,1fr))}#agenda .agenda-board{height:calc(100dvh - 250px);border-radius:12px}#agenda .agenda-drawer{inset:auto 0 0;width:100%;max-height:90dvh;border-radius:20px 20px 0 0;padding:20px}#agenda .agenda-drawer-footer{padding-bottom:max(12px,env(safe-area-inset-bottom))}}</style>')}
function fieldMarkup(){const form=q('#agendaCreate'),grid=form?.querySelector('.form-grid');if(!grid||q('#agendaDescription'))return;if(q('#agendaCreateButton'))q('#agendaCreateButton').innerHTML='<span class="material-symbols-outlined" aria-hidden="true">add</span>Criar rito';if(q('#agendaSidebarCreate'))q('#agendaSidebarCreate').innerHTML='<span class="material-symbols-outlined" aria-hidden="true">add</span>Criar rito';grid.insertAdjacentHTML('beforeend','<label class="wide">Descrição<textarea id="agendaDescription" name="description" rows="3"></textarea></label><label>Tipo de rito<select name="riteType"><option value="kickoff">Kick-off</option><option value="analise_escopo">Análise de escopo</option><option value="analise_critica">Análise crítica</option><option value="reuniao_implantacao">Reunião de implantação</option><option value="pre_auditoria">Pré-auditoria</option><option value="auditoria">Auditoria</option><option value="acompanhamento">Acompanhamento</option><option value="reuniao_interna">Reunião interna</option></select></label><label>Norma modelo<select name="standardId" id="agendaStandard"><option value="">Nenhuma norma selecionada</option></select></label><label>Participantes internos<select name="participantUserIds" id="agendaParticipants" multiple size="4" aria-describedby="agendaParticipantsHint"></select><small id="agendaParticipantsHint" class="muted">Use Ctrl ou Cmd para selecionar mais de uma pessoa.</small></label><label>Documentos relacionados<select name="documentIds" id="agendaDocuments" multiple size="4"></select></label><label>Pauta<textarea name="agendaText" rows="3" placeholder="Pontos que serão tratados"></textarea></label><label><input name="allDay" type="checkbox" value="true"> Evento de dia inteiro</label><label>Periodicidade do rito<select name="periodicity"><option value="none">Não se repete</option><option value="monthly">Mensal</option><option value="quarterly">Trimestral</option><option value="semiannual">Semestral</option><option value="annual">Anual</option><option value="custom">Personalizada</option></select></label><label>Regra personalizada<input name="recurrenceRule" placeholder="FREQ=MONTHLY;INTERVAL=1"></label><label>Repetir até<input name="recurrenceUntil" type="date"></label><label>Contrato<select name="contractId" id="agendaContract"><option value="">Nenhum vínculo</option></select></label><label>Serviço<select name="serviceId" id="agendaService"><option value="">Nenhum vínculo</option></select></label><label>Implantação ISO<select name="implementationId" id="agendaImplementation"><option value="">Nenhum vínculo</option></select></label><label>Fase ISO<select name="phaseId" id="agendaPhase"><option value="">Nenhuma fase</option></select></label><label>Treinamento<select name="trainingId" id="agendaTraining"><option value="">Nenhum vínculo</option></select></label><label>Alocação<select name="allocationId" id="agendaAllocation"><option value="">Nenhum vínculo</option></select></label><label>Cor<select name="color"><option value="pavao">Pavão</option><option value="mirtilo">Mirtilo</option><option value="tomate">Tomate</option><option value="manjericao">Manjericão</option><option value="lavanda">Lavanda</option><option value="grafite">Grafite</option></select></label><label>Lembrete<select name="reminderMinutes"><option value="">Sem lembrete</option><option value="10">10 minutos antes</option><option value="30">30 minutos antes</option><option value="60">1 hora antes</option></select></label><label>Obra ou departamento<input name="workplaceName"></label><label>Origem<input name="origin" placeholder="Ex.: follow-up comercial"></label>')}
const option=(row,id,label)=>'<option value="'+esc(row[id])+'">'+esc(row[label]||row.name||row.title||row.contract_number||'Registro')+'</option>';
async function fill(){const targets=[['#agendaContract','/api/contracts','contracts','id','contract_number'],['#agendaService','/api/catalog/services?status=active','services','id','name'],['#agendaImplementation','/api/implementations','implementations','id','name'],['#agendaTraining','/api/trainings','trainings','id','name'],['#agendaAllocation','/api/allocations','allocations','id','role_name'],['#agendaStandard','/api/standards?status=active','standards','id','name'],['#agendaDocuments','/api/documents','documents','id','title']];const permissions=new Set(window.__ioSession?.permissions);
const access={contracts:'contracts.read',services:'catalog.services.read',implementations:'implementations.read',trainings:'training.read',allocations:'allocation.read',standards:'standards.read',documents:'documents.read'};
await Promise.all(targets.map(async ([selector,path,key,id,label])=>{
  const el=q(selector);
  if(!el||el.dataset.loaded)return;
  if(!permissions.has(access[key])){el.disabled=true;el.closest('label')?.setAttribute('hidden','');return}
  el.disabled=true;
  el.innerHTML='<option value="">Carregando…</option>';
  try{const response=await fetch(path,{credentials:'same-origin'}),data=await response.json();if(!response.ok||!Array.isArray(data[key]))throw new Error('Não foi possível carregar os vínculos.');
  const rows=data[key];el.innerHTML='<option value="">Nenhum vínculo</option>'+rows.filter(row=>!['archived','cancelled'].includes(row.status)).map(row=>option(row,id,label)).join('');el.disabled=false;el.dataset.loaded='true';delete el.dataset.loadFailed}
  catch(error){
    el.innerHTML='<option value="">Falha ao carregar. Reabra o formulário.</option>';
    el.dataset.loadFailed='true';
  }
}));
const responsible=q('#agendaResponsible'),participants=q('#agendaParticipants');if(responsible&&participants)participants.innerHTML=[...responsible.options].map(item=>'<option value="'+esc(item.value)+'">'+esc(item.textContent)+'</option>').join('');const implementation=q('#agendaImplementation'),phase=q('#agendaPhase');if(implementation&&phase&&!implementation.dataset.phaseWired){implementation.dataset.phaseWired='true';implementation.addEventListener('change',async()=>{phase.innerHTML='<option value="">Carregando fases…</option>';if(!implementation.value){phase.innerHTML='<option value="">Nenhuma fase</option>';return}try{const response=await fetch('/api/implementations/'+encodeURIComponent(implementation.value),{credentials:'same-origin'}),data=await response.json();if(!response.ok)throw new Error('Não foi possível carregar as fases.');phase.innerHTML='<option value="">Nenhuma fase</option>'+(data.phases||[]).filter(row=>row.status!=='archived').map(row=>option(row,'id','name')).join('')}catch(error){phase.innerHTML='<option value="">Erro ao carregar fases</option>';show(q('#agendaMessage'),error.message,'notice error')}})}}
function mobile(){const toolbar=q('.agenda-toolbar'),sidebar=q('.agenda-sidebar');if(!toolbar||!sidebar||q('#agendaMobileSidebarButton'))return;toolbar.insertAdjacentHTML('afterbegin','<button type="button" class="secondary" id="agendaMobileSidebarButton" aria-controls="agendaSidebar" aria-expanded="false"><span class="material-symbols-outlined" aria-hidden="true">menu</span>Filtros</button>');sidebar.id='agendaSidebar';const button=q('#agendaMobileSidebarButton');
 const narrow=matchMedia('(max-width: 900px)');
 const close=document.createElement('button');
 close.type='button';close.className='secondary';close.textContent='Fechar filtros';
 sidebar.prepend(close);
 function setOpen(open){
   sidebar.hidden=narrow.matches&&!open;
   sidebar.classList.toggle('agenda-mobile-open',narrow.matches&&open);
   button.hidden=close.hidden=!narrow.matches;
   button.setAttribute('aria-expanded',String(!sidebar.hidden));
 }
 function dismiss(){setOpen(false);button.focus()}
 close.onclick=dismiss;
 button.onclick=()=>{if(sidebar.hidden){setOpen(true);close.focus()}else dismiss()};
 sidebar.addEventListener('keydown',event=>{
   if(event.key==='Escape'&&narrow.matches){event.stopPropagation();dismiss()}
 });
 narrow.addEventListener('change',()=>setOpen(false));
 setOpen(false)
}
function run(){
  const agenda=q('#agenda');
  if(!agenda)return;
  style();fieldMarkup();mobile();
  const drawer=q('#agendaDrawer');
  if(!drawer || drawer.dataset.rebuildReady)return;
  drawer.dataset.rebuildReady='true';
  let loading=false,ready=false;
  const loadLinks=async()=>{
    if(drawer.hidden||!window.__ioBootstrapReady||ready||loading)return;
    loading=true;
    try{await fill();ready=!drawer.querySelector('[data-load-failed]')}
    finally{loading=false}
  };
  new MutationObserver(loadLinks).observe(drawer,{attributes:true,attributeFilter:['hidden']});
  window.addEventListener('integralone:authenticated',loadLinks,{once:true});
  void loadLinks();
}
run();new MutationObserver(run).observe(document.body,{childList:true,subtree:true});
})();</script>`;
