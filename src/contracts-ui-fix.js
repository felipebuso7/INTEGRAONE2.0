export const contractsCustomerFixScript = String.raw`<script id="integral-contract-customer-fix">
(() => {
  const q = (selector) => document.querySelector(selector);
  const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
  let customers = [];
  let loaded = false;

  const setupListFirst = () => {
    const section = q('#contracts');
    const form = q('#contractCreate');
    const list = q('#contractList');
    if (!section || !form || !list || section.dataset.listFirstReady === 'true') return;
    section.dataset.listFirstReady = 'true';
    const formCard = form.closest('.card');
    const listCard = list.closest('.card');
    const heading = section.querySelector('h1');
    const description = heading?.nextElementSibling;
    const createButton = document.createElement('button');
    createButton.type = 'button';
    createButton.className = 'io-button';
    createButton.textContent = 'Novo contrato';
    createButton.setAttribute('aria-label', 'Criar novo contrato');
    const actionBar=document.createElement('div');
    actionBar.className='io-entry-bar';
    actionBar.append(createButton);
    listCard?.before(actionBar);
    const breadcrumb = document.createElement('p');
    breadcrumb.className = 'muted contract-form-breadcrumb';
    breadcrumb.textContent = 'Contratos / Novo contrato';
    breadcrumb.hidden = true;
    description?.after(breadcrumb);
    const showList = () => {
      if (listCard) listCard.hidden = false;
      if (formCard) formCard.hidden = true;
      if (q('#contractDetail')) q('#contractDetail').hidden = true;
      createButton.hidden = false;
      breadcrumb.hidden = true;
      list.scrollIntoView?.({ block: 'start' });
    };
    const showForm = () => {
      if(!form.dataset.ioDirty)void loadCustomers();
      if (listCard) listCard.hidden = true;
      if (formCard) formCard.hidden = false;
      if (q('#contractDetail')) q('#contractDetail').hidden = true;
      createButton.hidden = true;
      breadcrumb.hidden = false;
      form.querySelector('[name="customerId"]')?.focus();
    };
    createButton.addEventListener('click', showForm);
    const cancel=q('#cancelContract');
    if(cancel){
      cancel.textContent='Cancelar';
      cancel.addEventListener('click',event=>{
        if(!window.ioForms.discard(form)){event.stopImmediatePropagation();return}
        showList();createButton.focus();
      },true);
    }
    const permission=()=>{actionBar.hidden=!window.__ioSession?.permissions?.includes('contracts.manage')};
    window.addEventListener('integralone:authenticated',permission);
    permission();
    section.addEventListener('contract:list', showList);
    const message = q('#contractMessage');
    if (message) new MutationObserver(() => {
      if (message.classList.contains('success') || /salvo|atualizado/i.test(message.textContent || '')) showList();
    }).observe(message, { childList: true, characterData: true, attributes: true, subtree: true });
    showList();
  };

  const showState = (message, kind = '') => {
    const state = q('#contractCustomerState');
    if (!state) return;
    state.textContent = message;
    state.className = 'contract-customer-state ' + kind;
  };

  const renderOptions = () => {
    const select = q('#contractCustomer');
    const search = q('#contractCustomerSearch');
    if (!select) return;
    const term = String(search?.value || '').trim().toLocaleLowerCase('pt-BR');
    const selected = select.value;
    const visible = customers.filter((customer) => {
      const label = customer.trade_name || customer.legal_name || customer.name || '';
      return !term || (label + ' ' + (customer.tax_id || '')).toLocaleLowerCase('pt-BR').includes(term);
    });
    select.innerHTML = visible.length
      ? '<option value="">Selecione um cliente</option>' + visible.map((customer) => {
        const label = customer.trade_name || customer.legal_name || customer.name || 'Cliente';
        return '<option value="' + esc(customer.id) + '">' + esc(label) + '</option>';
      }).join('')
      : '<option value="">Nenhum cliente ativo encontrado</option>';
    if (visible.some((customer) => customer.id === selected)) select.value = selected;
    select.disabled = !visible.length;
    select.setAttribute('aria-busy', 'false');
    if (customers.length && !visible.length) showState('Ajuste a busca para encontrar um cliente ativo.', 'empty');
    else if (customers.length) showState(String(customers.length) + ' cliente(s) ativo(s) disponível(is).');
  };

  const loadCustomers = async () => {
    const select = q('#contractCustomer');
    if (!select) return;
    select.disabled = true;
    select.setAttribute('aria-busy', 'true');
    select.innerHTML = '<option value="">Carregando clientes…</option>';
    showState('Buscando clientes ativos da organização…');
    try {
      const response = await api('/api/crm/customers?status=active');
      customers = Array.isArray(response.customers) ? response.customers : [];
      loaded = true;
      renderOptions();
      if (!customers.length) {
        select.innerHTML = '<option value="">Nenhum cliente ativo cadastrado</option>';
        select.disabled = true;
        const canOpenCustomers = Boolean(document.querySelector('nav button[data-section="customers"]'));
        showState(canOpenCustomers ? 'Cadastre um cliente ativo antes de criar o contrato.' : 'Não há clientes ativos disponíveis para o seu perfil.', 'empty');
        if (canOpenCustomers) {
          const state = q('#contractCustomerState');
          state.insertAdjacentHTML('beforeend', ' <button type="button" class="contract-customer-link" data-contract-open-customers>Cadastrar cliente</button>');
          q('[data-contract-open-customers]')?.addEventListener('click', () => window.activeSection?.('customers'));
        }
      }
    } catch (error) {
      loaded = false;
      select.innerHTML = '<option value="">Não foi possível carregar clientes</option>';
      select.disabled = true;
      showState('Não foi possível carregar os clientes. Verifique a conexão e tente novamente.', 'error');
    }
  };

  const boot = () => {
    const form = q('#contractCreate');
    const select = q('#contractCustomer');
    if (!form || !select || form.dataset.customerFix === 'true') return;
    form.dataset.customerFix = 'true';
    setupListFirst();
    const label = select.closest('label');
    if (label && !q('#contractCustomerSearch')) {
      const search = document.createElement('input');
      search.id = 'contractCustomerSearch';
      search.type = 'search';
      search.placeholder = 'Pesquisar cliente';
      search.autocomplete = 'off';
      search.setAttribute('aria-label', 'Pesquisar cliente');
      const state = document.createElement('small');
      state.id = 'contractCustomerState';
      state.className = 'contract-customer-state';
      label.insertBefore(search, select);
      label.insertBefore(state, select);
      search.addEventListener('input', renderOptions);
    }
    if (!loaded && window.__ioBootstrapReady)void loadCustomers();
  };

  document.addEventListener('click', (event) => {
    if (event.target.closest?.('nav button[data-section="contracts"]') && !loaded) boot();
  }, true);
  window.addEventListener('integralone:authenticated', () => window.setTimeout(boot, 100), { once: true });
  window.setTimeout(boot, 100);
})();
</script>`;
