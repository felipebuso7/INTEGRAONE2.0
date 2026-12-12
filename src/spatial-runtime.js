export const spatialRuntimePatch = `<script>
(() => {
  const labels = {
    account: 'Dashboard',
    leads: 'Leads',
    customers: 'Clientes',
    contracts: 'Contratos',
    lpu: 'Catálogo e LPU',
    serviceOperations: 'Serviços contratados',
    projects: 'Projetos e tarefas',
    agenda: 'Agenda e ritos',
    documents: 'Documentos ISO',
    training: 'Treinamentos',
    trainings: 'Treinamentos',
    allocations: 'Alocações',
    measurements: 'Medições e BM',
    standards: 'Normas e modelos',
    implementations: 'Implantações ISO',
    members: 'Usuários'
  };

  const style = document.createElement('style');
  style.id = 'integral-spatial-runtime';
  style.textContent = 'html,body{max-width:100%;overflow-x:hidden}' +
    'main{max-width:100%;overflow-x:hidden}' +
    'main:has(>section.active)>section.active{min-width:0!important;width:100%!important;flex:1 1 auto!important;overflow-x:hidden}' +
    'main:has(>section.active)>section.active>.card,main:has(>section.active)>section.active>.workspace-card{width:100%;max-width:none;min-width:0}' +
    'main:has(>section.active)>section.active .io-page-header{max-width:none}' +
    'main:has(>section.active)>section.active .form-grid{grid-template-columns:repeat(2,minmax(0,1fr))}' +
    '#global-breadcrumb{max-width:none;margin-bottom:var(--io-space-4)}' +
    '@media(max-width:820px){main:has(>section.active)>section.active{width:100%!important}main:has(>section.active)>section.active .form-grid{grid-template-columns:1fr}}';
  document.head.append(style);

  const normalizeButton = (button) => {
    const label = labels[button.dataset.section];
    if (!label) return;
    [...button.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE).forEach((node) => node.remove());
    let text = button.querySelector('span:not([aria-hidden="true"])');
    if (!text) {
      text = document.createElement('span');
      button.append(text);
    }
    text.textContent = label;
    button.setAttribute('aria-label', label);
    if (button.dataset.spatialObserver !== 'true') {
      button.dataset.spatialObserver = 'true';
      new MutationObserver(() => {
        [...button.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE).forEach((node) => node.remove());
        const current = button.querySelector('span:not([aria-hidden="true"])');
        if (current && current.textContent !== label) current.textContent = label;
      }).observe(button, { childList: true });
    }
    if (button.dataset.section === 'agenda' && button.dataset.agendaVisibilityGuard !== 'true') {
      button.dataset.agendaVisibilityGuard = 'true';
      button.addEventListener('click', () => {
        [0, 120, 400, 900].forEach((delay) => window.setTimeout(() => {
          const section = document.getElementById('agenda');
          if (section) {
            section.hidden = false;
            section.classList.add('active');
          }
        }, delay));
      });
    }
  };
  const normalizeNav = () => document.querySelectorAll('nav button[data-section]').forEach(normalizeButton);

  const normalizeLayout = () => {
    const main = document.querySelector('main');
    if (!main) return;
    const legacyWrapper = [...main.children].find((child) => child.matches('div') && child.querySelector('#account'));
    const active = [...main.querySelectorAll(':scope > section.active')][0];
    if (!legacyWrapper || !active) return;
    const breadcrumb = legacyWrapper.querySelector('#global-breadcrumb');
    if (active.id === 'account') {
      legacyWrapper.style.display = '';
      return;
    }
    legacyWrapper.style.display = 'none';
    if (breadcrumb && breadcrumb.parentElement !== active) active.prepend(breadcrumb);
  };

  const run = () => {
    normalizeNav();
    normalizeLayout();
  };
  run();
  const observer = new MutationObserver(run);
  observer.observe(document.body, { childList: true, subtree: true });
  // Alguns módulos legados reescrevem os rótulos de navegação depois do boot.
  // A reconciliação curta mantém um único contrato visual sem depender da ordem
  // de carregamento desses módulos.
  const timer = window.setInterval(run, 50);
  window.setTimeout(() => {
    observer.disconnect();
    window.clearInterval(timer);
  }, 15000);
})();
</script>`;
