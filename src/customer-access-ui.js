export const customerAccessAdminScript = String.raw`<script id="customer-access-requests">
(() => {
  const labels = {access:'Acesso',responsible:'Indicação de responsável',pending:'Pendente',accepted:'Aprovada',rejected:'Recusada'};
  async function load() {
    const list = document.querySelector('#membersList');
    if (!list) return;
    let box = document.querySelector('#customerAccessRequests');
    if (!box) {
      box = document.createElement('section');
      box.className = 'card';
      box.id = 'customerAccessRequests';
      list.parentElement.after(box);
    }
    box.innerHTML = '<h2>Solicitações do Portal</h2><p role="status">Carregando…</p><ul></ul>';
    const notice = box.querySelector('p');
    try {
      const [result, platform] = await Promise.all([
        api('/api/crm/customer-access-requests'), api('/api/admin/platform-administrator')
      ]);
      notice.textContent = result.requests.length ? '' : 'Nenhuma solicitação.';
      if (platform.administrator) {
        const badge = document.createElement('p');
        badge.textContent = 'Administrador global verificado';
        box.prepend(badge);
      }
      for (const request of result.requests) {
        const row = document.createElement('li');
        row.textContent = request.candidate_email+' · '+labels[request.kind]+' · '+labels[request.status]+' ';
        function action(label, callback) {
          const button = document.createElement('button');
          button.type = 'button';
          button.className = 'secondary';
          button.textContent = label;
          button.onclick = async () => {
            button.disabled = true;
            try { const message = await callback(); await load(); if (typeof message === 'string') box.querySelector('p[role=status]').textContent = message; }
            catch (cause) { notice.textContent = cause.message || 'A ação não foi concluída.'; button.disabled = false; }
          };
          row.append(button);
        }
        const route = '/api/crm/customer-access-requests/'+encodeURIComponent(request.id);
        if (request.status === 'pending') {
          for (const [label,status] of [['Aprovar','accepted'],['Recusar','rejected']]) {
            action(label,()=>api(route,{method:'PATCH',body:JSON.stringify({status})}));
          }
        }
        if (request.status === 'accepted') {
          const select = document.createElement('select');
          select.setAttribute('aria-label','Perfil do Portal para '+request.candidate_email);
          for (const [value,label] of [['viewer','Visualizador'],['operational','Operacional'],['manager','Gestor do cliente']]) {
            select.add(new Option(label,value));
          }
          action('Convidar',async ()=>{
            const result = await api(route+'/invite',{method:'POST'});
            return result.status==='confirmed'?'A conta já confirmou o e-mail.':'Solicitação de convite aceita pelo Supabase Auth.';
          });
          row.append(select);
          action('Atribuir acesso',()=>api(route+'/assignment',{method:'POST',body:JSON.stringify({role:select.value})}));
        }
        box.querySelector('ul').append(row);
      }
    } catch (cause) {
      notice.textContent = cause.message || 'Não foi possível carregar as solicitações.';
    }
  }
  addEventListener('integralone:section-open',event=>{if(event.detail==='members')void load()});
})();
</script>`;

export const customerAccessPortalScript = String.raw`<script id="customer-portal-services">
(() => {
  const root = document.querySelector('#portalApp');
  if (!root) return;
  const panel = document.createElement('section');
  panel.className = 'card';
  panel.innerHTML = '<h2>Meus serviços</h2><p role="status">Carregando…</p><ul></ul><form hidden><h3>Solicitar acesso ou indicar responsável</h3><label>Tipo<select name="kind"><option value="access">Solicitar acesso</option><option value="responsible">Indicar responsável</option></select></label><label>E-mail<input type="email" name="email" required maxlength="254"></label><button type="submit">Enviar solicitação</button><p role="status"></p></form>';
  (root.querySelector('[data-portal-panel=overview]') || root).append(panel);
  const form = panel.querySelector('form');
  async function request(path, options) {
    const response = await fetch('/api/portal/'+path,options);
    if (!response.ok) {
      const body = await response.json().catch(()=>({}));
      throw new Error(body.error?.message || 'A operação não pôde ser concluída.');
    }
    return response.json();
  }
  async function load() {
    const notice = panel.querySelector('p');
    const rows = panel.querySelector('ul');
    rows.replaceChildren();
    form.hidden = true;
    try {
      const { services, canRequestAccess } = await request('dedicated-services');
      form.hidden = !canRequestAccess;
      notice.textContent = services.length ? '' : 'Nenhum serviço no ambiente dedicado.';
      const statuses={planned:'Planejado',pending:'Pendente',in_progress:'Em andamento',blocked:'Bloqueado',completed:'Concluído',cancelled:'Cancelado',waiting_customer:'Aguardando cliente',suspended:'Suspenso'};
      for (const service of services) {
        const li = document.createElement('li');
        li.textContent = service.name+' · '+(statuses[service.status] || service.status)+' · '+service.progress+'%';
        rows.append(li);
      }
    } catch (cause) { notice.textContent = cause.message; }
  }
  form.onsubmit = async event => {
    event.preventDefault();
    const button = form.querySelector('button');
    const notice = form.querySelector('p');
    button.disabled = true;
    try {
      await request('access-requests',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(Object.fromEntries(new FormData(form)))});
      form.reset();
      notice.textContent = 'Solicitação encaminhada à G Integral.';
    } catch (cause) { notice.textContent = cause.message; }
    finally { button.disabled = false; }
  };
  const visible = () => {
    if (root.hidden || root.style.display==='none') return;
    void load();
  };
  new MutationObserver(visible).observe(root,{attributes:true,attributeFilter:['hidden','style']});
  visible();
})();
</script>`;
