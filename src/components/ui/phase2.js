import { iconPaths } from './phase1.js';
export const phase2Style = `<style id="io-phase2-components">
.io-page-header{display:flex;align-items:flex-start;justify-content:space-between;gap:var(--io-space-6);margin-bottom:var(--io-space-6)}
.io-page-header h1{margin:0;color:var(--io-color-brand-900);font-size:clamp(26px,3vw,34px);line-height:1.15;letter-spacing:-.025em}.io-page-header p{margin:8px 0 0;color:var(--io-color-text-muted);font-size:15px}
.io-button{display:inline-flex;min-height:44px;align-items:center;justify-content:center;gap:8px;padding:0 16px;border:1px solid transparent;border-radius:var(--io-radius-md);background:var(--io-color-brand-800);color:#fff;font-size:14px;font-weight:600;cursor:pointer;transition:background-color .18s ease,box-shadow .18s ease,transform .18s ease}.io-button:hover{background:var(--io-color-brand-900);box-shadow:var(--io-shadow-sm)}.io-button:active{transform:translateY(1px)}.io-button:disabled{cursor:not-allowed;opacity:.55}.io-button.secondary{border-color:var(--io-color-border-strong);background:#fff;color:var(--io-color-brand-800)}.io-button.secondary:hover{background:var(--io-color-surface-muted);box-shadow:none}.io-button.danger{border-color:#f4c7c3;background:#fff;color:var(--io-color-danger)}
.io-leads-toolbar{display:grid;grid-template-columns:minmax(240px,1fr) repeat(3,minmax(150px,180px));gap:var(--io-space-3);align-items:end;margin-bottom:var(--io-space-4);padding:var(--io-space-4);border:1px solid var(--io-color-border);border-radius:var(--io-radius-md);background:#fff}.io-field{display:grid;gap:6px}.io-field label{color:var(--io-color-text);font-size:13px;font-weight:600}.io-field label em{color:var(--io-color-danger);font-style:normal}.io-field input,.io-field select,.io-field textarea{width:100%;min-height:44px;padding:0 12px;border:1px solid var(--io-color-border-strong);border-radius:var(--io-radius-sm);background:#fff;color:var(--io-color-text);font-size:14px}.io-field textarea{min-height:96px;padding-top:10px;resize:vertical}.io-field input:focus,.io-field select:focus,.io-field textarea:focus{border-color:var(--io-color-brand-600);box-shadow:0 0 0 4px rgba(14,116,144,.13);outline:none}.io-field small{color:var(--io-color-text-muted);font-size:12px}.io-field.has-error input,.io-field.has-error select,.io-field.has-error textarea{border-color:var(--io-color-danger);box-shadow:0 0 0 3px rgba(180,35,24,.1)}.io-field .io-field-error{color:var(--io-color-danger);font-size:12px}
.io-leads-table-wrap{overflow:auto;border:1px solid var(--io-color-border);border-radius:var(--io-radius-md);background:#fff}.io-leads-table{width:100%;border-collapse:collapse;min-width:900px}.io-leads-table th{padding:13px 16px;border-bottom:1px solid var(--io-color-border);background:var(--io-color-surface-muted);color:var(--io-color-text-muted);font-size:11px;font-weight:700;letter-spacing:.05em;text-align:left;text-transform:uppercase;white-space:nowrap}.io-leads-table td{padding:14px 16px;border-bottom:1px solid #edf2f5;color:var(--io-color-text);font-size:14px;vertical-align:middle}.io-leads-table tr:last-child td{border-bottom:0}.io-leads-table tr:hover td{background:#fbfdfe}.io-lead-company{font-weight:600}.io-lead-contact{display:grid;gap:3px}.io-lead-contact small{color:var(--io-color-text-muted)}.io-badge{display:inline-flex;min-height:26px;align-items:center;padding:0 9px;border-radius:var(--io-radius-pill);background:var(--io-color-surface-muted);color:var(--io-color-text-muted);font-size:12px;font-weight:600;white-space:nowrap}.io-badge.success{background:#eaf8ef;color:var(--io-color-success)}.io-badge.warning{background:#fff6e7;color:var(--io-color-warning)}.io-badge.danger{background:#fff0ee;color:var(--io-color-danger)}.io-badge.info{background:#e9f4fb;color:var(--io-color-info)}.io-table-actions{display:flex;gap:8px}.io-table-action{min-height:36px;padding:0 10px;border:1px solid var(--io-color-border);border-radius:var(--io-radius-sm);background:#fff;color:var(--io-color-brand-800);font-size:13px;cursor:pointer}.io-table-action:hover{background:var(--io-color-surface-muted)}.io-table-action:disabled{opacity:.55;cursor:wait}.io-empty{display:grid;place-items:center;min-height:220px;padding:32px;text-align:center}.io-empty h2{margin:0 0 8px;color:var(--io-color-brand-900);font-size:18px}.io-empty p{max-width:420px;margin:0;color:var(--io-color-text-muted);font-size:14px;line-height:1.5}.io-skeleton{height:52px;border-radius:8px;background:linear-gradient(90deg,#edf3f5 25%,#f8fbfc 37%,#edf3f5 63%);background-size:400% 100%;animation:io-shimmer 1.2s ease-in-out infinite}@keyframes io-shimmer{0%{background-position:100% 0}100%{background-position:-100% 0}}
.io-leads-pager{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:16px;color:var(--io-color-text-muted);font-size:13px}.io-leads-pager-actions{display:flex;gap:8px}.io-drawer-backdrop{position:fixed;inset:0;z-index:var(--io-z-drawer);display:none;background:rgba(15,52,66,.4)}.io-drawer-backdrop.open{display:block}.io-drawer{position:fixed;inset:0 0 0 auto;z-index:calc(var(--io-z-drawer) + 1);display:flex;width:min(100%,560px);flex-direction:column;background:#fff;box-shadow:var(--io-shadow-lg);transform:translateX(100%);transition:transform .22s ease}.io-drawer.open{transform:translateX(0)}.io-drawer-header{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;padding:24px;border-bottom:1px solid var(--io-color-border)}.io-drawer-header h2{margin:0;color:var(--io-color-brand-900);font-size:22px}.io-drawer-header p{margin:6px 0 0;color:var(--io-color-text-muted);font-size:13px}.io-drawer-close{display:grid;width:40px;height:40px;place-items:center;border:1px solid var(--io-color-border);border-radius:var(--io-radius-sm);background:#fff;color:var(--io-color-text-muted);cursor:pointer}.io-drawer-body{flex:1;overflow:auto;padding:24px}.io-form-section{margin:0 0 24px;padding:0 0 20px;border:0;border-bottom:1px solid var(--io-color-border)}.io-form-section:last-child{border-bottom:0}.io-form-section legend{margin-bottom:14px;color:var(--io-color-brand-900);font-size:15px;font-weight:700}.io-form-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}.io-form-grid .full{grid-column:1/-1}.io-drawer-footer{display:flex;justify-content:flex-end;gap:10px;padding:16px 24px;border-top:1px solid var(--io-color-border);background:#fff}.io-toast{position:fixed;right:24px;bottom:24px;z-index:var(--io-z-toast);max-width:min(380px,calc(100vw - 32px));padding:14px 16px;border:1px solid var(--io-color-border);border-radius:var(--io-radius-md);background:#fff;color:var(--io-color-text);box-shadow:var(--io-shadow-md);font-size:14px}.io-toast.error{border-color:#f4c7c3;color:var(--io-color-danger)}.io-toast.success{border-color:#b7dfc3;color:var(--io-color-success)}
@media(max-width:950px){.io-leads-toolbar{grid-template-columns:repeat(2,minmax(0,1fr))}.io-leads-toolbar .io-search{grid-column:1/-1}}@media(max-width:620px){.io-page-header{gap:16px;flex-direction:column}.io-page-header .io-button{width:100%}.io-leads-toolbar{grid-template-columns:1fr}.io-leads-toolbar .io-search{grid-column:auto}.io-form-grid{grid-template-columns:1fr}.io-form-grid .full{grid-column:auto}.io-drawer{width:100%}.io-drawer-header,.io-drawer-body,.io-drawer-footer{padding-left:16px;padding-right:16px}.io-drawer-footer{position:sticky;bottom:0}.io-leads-pager{align-items:stretch;flex-direction:column}.io-leads-pager-actions{justify-content:space-between}.io-leads-pager-actions .io-button{flex:1}}
@media(prefers-reduced-motion:reduce){.io-skeleton{animation:none}.io-drawer{transition:none}}
</style><style id="io-phase2-account">.io-eyebrow{margin:0 0 8px;color:var(--io-color-brand-700);font-size:12px;font-weight:600;letter-spacing:0;text-transform:none}.io-account-context{align-self:center;color:var(--io-color-text-muted);font-size:13px;line-height:1.4}.io-account-hero{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:24px;align-items:center;margin:0 0 20px;padding:24px;border:1px solid var(--io-color-brand-200);border-radius:12px;background:var(--io-color-brand-900);color:#fff;box-shadow:none}.io-account-hero h2{margin:0 0 8px;color:#fff;font-size:clamp(20px,2.4vw,28px);line-height:1.2}.io-account-hero p{max-width:64ch;margin:0;color:#d7e9e8;line-height:1.5}.io-account-hero .io-eyebrow{color:#b8e7d0}.io-button.light{border-color:#fff;background:#fff;color:var(--io-color-brand-900)}.io-button.light:hover{background:#eef8f4}.io-account-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px;margin-bottom:24px}.io-account-card{display:flex;min-height:112px;flex-direction:column;align-items:flex-start;gap:6px;padding:16px;border:1px solid var(--io-color-border);border-radius:12px;background:var(--io-color-surface);color:var(--io-color-text);text-align:left;box-shadow:var(--io-shadow-sm);cursor:pointer}.io-account-card:hover{border-color:var(--io-color-brand-500);box-shadow:var(--io-shadow-md);transform:none}.io-account-card strong{font-size:28px;color:var(--io-color-brand-900);font-variant-numeric:tabular-nums}.io-account-card span{font-size:14px}.io-account-card small{margin-top:auto;color:var(--io-color-brand-700);font-weight:600}.io-account-panel{margin-bottom:24px;padding:20px;border:1px solid var(--io-color-border);border-radius:12px;background:var(--io-color-surface)}.io-account-panel h2{margin:0;color:var(--io-color-brand-900);font-size:18px}.io-account-panel p{margin:6px 0 0;color:var(--io-color-text-muted);font-size:14px}.io-account-actions{display:flex;flex-wrap:wrap;gap:12px;margin-top:16px}.io-account-attention{margin-top:16px}.io-account-attention .io-empty{min-height:128px;background:var(--io-color-surface-muted);border-radius:8px}.io-account-attention .io-empty h2{font-size:16px}.io-account-attention .io-empty p{font-size:13px}@media(max-width:1100px){.io-account-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:620px){.io-account-hero{grid-template-columns:1fr;padding:20px}.io-account-hero .io-button{width:100%}.io-account-context{align-self:flex-start}.io-account-grid{grid-template-columns:1fr;gap:12px}.io-account-actions{display:grid}.io-account-actions .io-button{width:100%}}</style>`;

export const phase2LegacyStyle = `<style id="io-phase2-legacy-normalization">
body:not(.auth-shell) #app section[hidden] { display:none!important; }
body:not(.auth-shell) #app button, body:not(.auth-shell) #app a, body:not(.auth-shell) #app input, body:not(.auth-shell) #app select, body:not(.auth-shell) #app textarea { min-width:44px; min-height:44px; }
body:not(.auth-shell) #app .io-button { min-height:44px; }
body:not(.auth-shell) #app a { display:inline-flex; align-items:center; }
body:not(.auth-shell) #app section { min-width:0; }
body:not(.auth-shell) #app section > *, body:not(.auth-shell) #app section .row { min-width:0; max-width:100%; }
body:not(.auth-shell) #app .io-drawer-close { width:44px; height:44px; }
body:not(.auth-shell) .io-phase1-content section:not(#leads) > h1,
body:not(.auth-shell) .io-phase1-content section:not(#account) > h1 { margin:0; color:var(--io-color-brand-900); font-size:clamp(26px,3vw,34px); line-height:1.15; letter-spacing:-.025em; }
body:not(.auth-shell) .io-phase1-content section:not(#leads) > .muted:first-of-type { margin:8px 0 var(--io-space-6); color:var(--io-color-text-muted); font-size:15px; line-height:1.5; }
body:not(.auth-shell) .io-phase1-content .card { margin:0 0 var(--io-space-4); padding:var(--io-space-6); border:1px solid var(--io-color-border); border-radius:var(--io-radius-lg); background:var(--io-color-surface); box-shadow:var(--io-shadow-sm); }
body:not(.auth-shell) .io-phase1-content .card > h2, body:not(.auth-shell) .io-phase1-content .card > h3 { margin:0 0 var(--io-space-4); color:var(--io-color-brand-900); font-size:18px; line-height:1.25; }
body:not(.auth-shell) .io-phase1-content form { display:grid; gap:var(--io-space-4); }
body:not(.auth-shell) .io-phase1-content .form-grid { gap:var(--io-space-4); }
body:not(.auth-shell) .io-phase1-content form label { display:grid; gap:var(--io-space-2); color:var(--io-color-text); font-size:13px; font-weight:600; line-height:1.3; }
body:not(.auth-shell) .io-phase1-content form input:not([type="checkbox"]), body:not(.auth-shell) .io-phase1-content form select, body:not(.auth-shell) .io-phase1-content form textarea, body:not(.auth-shell) .io-phase1-content > section > .card > .row > input, body:not(.auth-shell) .io-phase1-content > section > .card > .row > select { width:100%; min-height:44px; padding:0 12px; border:1px solid var(--io-color-border-strong); border-radius:var(--io-radius-sm); background:var(--io-color-surface); color:var(--io-color-text); }
body:not(.auth-shell) .io-phase1-content form textarea { min-height:96px; padding-top:10px; resize:vertical; }
body:not(.auth-shell) .io-phase1-content form input:focus, body:not(.auth-shell) .io-phase1-content form select:focus, body:not(.auth-shell) .io-phase1-content form textarea:focus, body:not(.auth-shell) .io-phase1-content > section > .card > .row > input:focus, body:not(.auth-shell) .io-phase1-content > section > .card > .row > select:focus { border-color:var(--io-color-brand-600); box-shadow:0 0 0 3px color-mix(in srgb, var(--io-color-brand-600) 22%, transparent); outline:none; }
body:not(.auth-shell) .io-phase1-content table { width:100%; min-width:680px; border-collapse:collapse; background:var(--io-color-surface); }
body:not(.auth-shell) .io-phase1-content .card:has(> table), body:not(.auth-shell) .io-phase1-content .card:has(> div > table) { overflow-x:auto; }
body:not(.auth-shell) .io-phase1-content th { padding:12px 14px; border-bottom:1px solid var(--io-color-border); background:var(--io-color-surface-muted); color:var(--io-color-text-muted); font-size:11px; font-weight:700; letter-spacing:.04em; text-align:left; text-transform:uppercase; white-space:nowrap; }
body:not(.auth-shell) .io-phase1-content td { padding:13px 14px; border-bottom:1px solid var(--io-color-border); color:var(--io-color-text); font-size:14px; vertical-align:middle; }
body:not(.auth-shell) .io-phase1-content tr:last-child td { border-bottom:0; }
body:not(.auth-shell) .io-phase1-content tr:hover td { background:var(--io-color-surface-subtle); }
body:not(.auth-shell) .io-phase1-content button, body:not(.auth-shell) .io-phase1-content a { min-height:44px; }
body:not(.auth-shell) .io-phase1-content button { border-radius:var(--io-radius-sm); transition:background-color .18s ease, border-color .18s ease, box-shadow .18s ease, transform .18s ease; }
body:not(.auth-shell) .io-phase1-content button:not(.secondary):not(.danger) { background:var(--io-color-brand-800); color:var(--io-color-text-inverse); border-color:var(--io-color-brand-800); }
body:not(.auth-shell) .io-phase1-content button:not(.secondary):not(.danger):hover { background:var(--io-color-brand-900); }
body:not(.auth-shell) .io-phase1-content button.secondary { background:var(--io-color-surface); color:var(--io-color-brand-800); border:1px solid var(--io-color-border-strong); }
body:not(.auth-shell) .io-phase1-content button.secondary:hover { background:var(--io-color-surface-muted); }
body:not(.auth-shell) .io-phase1-content button.danger { background:var(--io-color-surface); color:var(--io-color-danger); border:1px solid color-mix(in srgb, var(--io-color-danger) 35%, var(--io-color-border)); }
body:not(.auth-shell) .io-phase1-content .loading, body:not(.auth-shell) .io-phase1-content .muted:only-child { min-height:96px; display:grid; place-items:center; padding:var(--io-space-6); border-radius:var(--io-radius-md); background:var(--io-color-surface-muted); color:var(--io-color-text-muted); text-align:center; }
body:not(.auth-shell) .io-phase1-content .error { padding:var(--io-space-3) var(--io-space-4); border-left:4px solid var(--io-color-danger); border-radius:var(--io-radius-sm); background:color-mix(in srgb, var(--io-color-danger) 8%, var(--io-color-surface)); color:var(--io-color-danger); }
body:not(.auth-shell) .io-phase1-content .success { padding:var(--io-space-3) var(--io-space-4); border-left:4px solid var(--io-color-success); border-radius:var(--io-radius-sm); background:color-mix(in srgb, var(--io-color-success) 8%, var(--io-color-surface)); color:var(--io-color-success); }
@media(max-width:1100px){ body:not(.auth-shell) .io-leads-toolbar { grid-template-columns:repeat(2,minmax(0,1fr)); } body:not(.auth-shell) .io-leads-toolbar .io-search { grid-column:1/-1; } }
@media(max-width:620px){ body:not(.auth-shell) .io-phase1-content .card { padding:var(--io-space-4); } body:not(.auth-shell) .io-phase1-content .form-grid { grid-template-columns:1fr; } body:not(.auth-shell) .io-phase1-content .card > .row { display:grid; grid-template-columns:1fr; gap:var(--io-space-3); } body:not(.auth-shell) .io-phase1-content table { min-width:640px; } }
@media(prefers-reduced-motion:reduce){ body:not(.auth-shell) .io-phase1-content button { transition:none; } }
</style>`;

export const phase2NormalizationScript = `<script>
(() => {
  const labels = { companyName:'Empresa', contactName:'Contato', legalName:'Razão social ou nome', tradeName:'Nome fantasia', taxId:'CNPJ', phone:'Telefone', email:'E-mail', serviceInterest:'Serviço de interesse', estimatedValue:'Valor estimado', source:'Origem', stage:'Etapa', status:'Status', nextFollowUp:'Próximo follow-up', notes:'Observações', name:'Nome', role:'Perfil', currentPassword:'Senha atual', newPassword:'Nova senha', serviceOperationModel:'Modelo de execução' };
  const labelFor = el => labels[el.name] || el.getAttribute('aria-label') || el.name?.replace(/([A-Z])/g, ' $1').replace(/^./, x => x.toUpperCase()) || 'Campo';
  const normalize = () => {
    const app = document.querySelector('#app'); if (!app) return;
    app.querySelectorAll('form:not([data-labels-ready="true"]):not([data-labels-ready="1"]) input, form:not([data-labels-ready="true"]):not([data-labels-ready="1"]) select, form:not([data-labels-ready="true"]):not([data-labels-ready="1"]) textarea').forEach((field, index) => {
      if (field.type === 'hidden' || field.type === 'checkbox') return;
      if (!field.id) field.id = 'io-field-' + (field.name || 'campo') + '-' + index;
      const hasLabel = Boolean(field.closest('label')) || [...field.parentElement.querySelectorAll('label')].some(label => label.htmlFor === field.id || label.contains(field));
      if (!hasLabel) { const label = document.createElement('label'); label.htmlFor = field.id; label.textContent = labelFor(field) + (field.required ? ' *' : ''); field.parentElement.insertBefore(label, field); }
    });
    app.querySelectorAll('table').forEach(table => { table.setAttribute('role', 'table'); table.querySelectorAll('th').forEach(th => th.setAttribute('scope', 'col')); });
    app.querySelectorAll('section > h1').forEach(h1 => { const p = h1.nextElementSibling; if (p && p.matches('.muted')) p.classList.add('io-page-description'); });
    app.querySelectorAll('a').forEach(anchor => { if (!(anchor.textContent || '').trim() && !anchor.getAttribute('aria-label') && !anchor.getAttribute('title')) { const image = anchor.querySelector('img[alt]'); anchor.setAttribute('aria-label', image?.alt || 'Abrir recurso'); } });
  };
  window.addEventListener('integralone:authenticated', () => setTimeout(normalize, 120));
  const timer = setInterval(normalize, 700); setTimeout(() => clearInterval(timer), 15000); normalize();
})();
</script>`;

export const phase2LeadsScript = (`<script>
(() => {
  const boot = () => {
    const section = document.querySelector('#leads');
    if (!section || section.dataset.phase2Ready === 'true') return;
    section.dataset.phase2Ready = 'true';
    const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[char]));
    const stageLabels = { new:'Novo', qualification:'Qualificação', diagnosis:'Diagnóstico', meeting:'Reunião', scope:'Escopo', proposal:'Proposta', negotiation:'Negociação', decision:'Decisão', accepted:'Aceito', lost:'Perdido', postponed:'Adiado' };
    const statusLabels = { active:'Ativo', qualified:'Qualificado', converted:'Convertido', archived:'Arquivado', inactive:'Inativo' };
    const state = { leads: [], page: 1, pageSize: 10, editingId: null };
    section.innerHTML = '<div class="io-page-header"><div><h1>Leads</h1><p>Acompanhe oportunidades e programe o próximo contato.</p></div><button class="io-button" type="button" data-new-lead>Novo lead</button></div><div class="io-leads-toolbar"><div class="io-field io-search"><label for="io-lead-search">Buscar</label><input id="io-lead-search" type="search" placeholder="Nome ou e-mail" autocomplete="off"></div><div class="io-field"><label for="io-lead-status">Status</label><select id="io-lead-status"><option value="">Todos</option><option value="active">Ativos</option><option value="qualified">Qualificados</option><option value="converted">Convertidos</option><option value="archived">Arquivados</option></select></div><div class="io-field"><label for="io-lead-stage">Etapa</label><select id="io-lead-stage"><option value="">Todas</option>'+Object.entries(stageLabels).map(([value,text]) => '<option value="'+value+'">'+text+'</option>').join('')+'</select></div><div class="io-field"><label for="io-lead-origin">Origem</label><select id="io-lead-origin"><option value="">Todas</option></select></div></div><div id="io-lead-results"><div class="io-skeleton"></div><div class="io-skeleton" style="margin-top:8px"></div><div class="io-skeleton" style="margin-top:8px"></div></div><div class="io-leads-pager"><span id="io-lead-page-label">Carregando…</span><div class="io-leads-pager-actions"><button class="io-button secondary" type="button" data-page-prev disabled>Anterior</button><button class="io-button secondary" type="button" data-page-next disabled>Próxima</button></div></div><div class="io-drawer-backdrop" data-drawer-backdrop></div><aside class="io-drawer" data-lead-drawer aria-hidden="true" inert aria-labelledby="io-lead-drawer-title"><div class="io-drawer-header"><div><h2 id="io-lead-drawer-title">Novo lead</h2><p>Preencha os dados para acompanhar esta oportunidade.</p></div><button type="button" class="io-drawer-close" data-close-drawer aria-label="Fechar formulário">×</button></div><form id="io-lead-form"><div class="io-drawer-body"><fieldset class="io-form-section"><legend>Empresa e contato</legend><div class="io-form-grid"><div class="io-field"><label for="io-lead-company">Empresa <em>*</em></label><input id="io-lead-company" name="companyName" required autocomplete="organization"><span class="io-field-error" data-error-for="companyName"></span></div><div class="io-field"><label for="io-lead-contact">Contato <em>*</em></label><input id="io-lead-contact" name="contactName" required autocomplete="name"><span class="io-field-error" data-error-for="contactName"></span></div><div class="io-field"><label for="io-lead-phone">Telefone</label><input id="io-lead-phone" name="phone" inputmode="tel" autocomplete="tel" placeholder="(11) 99999-9999"></div><div class="io-field"><label for="io-lead-email">E-mail</label><input id="io-lead-email" name="email" type="email" autocomplete="email" placeholder="nome@empresa.com.br"><span class="io-field-error" data-error-for="email"></span></div></div></fieldset><fieldset class="io-form-section"><legend>Interesse comercial</legend><div class="io-form-grid"><div class="io-field"><label for="io-lead-service">Serviço de interesse</label><select id="io-lead-service" name="serviceInterest"><option value="">Carregando catálogo…</option></select><small>Selecione um serviço do catálogo, quando aplicável.</small></div><div class="io-field"><label for="io-lead-value">Valor estimado</label><input id="io-lead-value" name="estimatedValue" inputmode="decimal" placeholder="R$ 0,00"><span class="io-field-error" data-error-for="estimatedValue"></span></div></div></fieldset><fieldset class="io-form-section"><legend>Funil e follow-up</legend><div class="io-form-grid"><div class="io-field"><label for="io-lead-source">Origem</label><select id="io-lead-source" name="source"><option value="">Selecione</option><option value="indication">Indicação</option><option value="website">Site</option><option value="event">Evento</option><option value="prospecting">Prospecção</option><option value="other">Outra</option></select></div><div class="io-field"><label for="io-lead-stage-form">Etapa</label><select id="io-lead-stage-form" name="stage">'+Object.entries(stageLabels).map(([value,text]) => '<option value="'+value+'">'+text+'</option>').join('')+'</select></div><div class="io-field full"><label for="io-lead-followup">Próximo follow-up</label><input id="io-lead-followup" name="nextFollowUp" type="datetime-local"></div></div></fieldset><fieldset class="io-form-section"><legend>Observações</legend><div class="io-field"><label for="io-lead-notes">Observações</label><textarea id="io-lead-notes" name="notes" placeholder="Registre contexto útil para o próximo contato."></textarea></div></fieldset></div><div class="io-drawer-footer"><button class="io-button secondary" type="button" data-close-drawer>Cancelar</button><button class="io-button" type="submit" data-save-lead>Salvar lead</button></div></form></aside><div id="io-lead-toast" class="io-toast" hidden role="status" aria-live="polite"></div>';
    const layoutStyle = document.createElement('style'); layoutStyle.textContent = '.io-form-grid{align-items:start}.io-field{align-content:start}.io-field small,.io-field-error{min-height:18px}.io-dialog{width:min(640px,calc(100vw - 32px));max-width:640px;border:1px solid var(--md-sys-color-outline-variant);border-radius:var(--md-sys-shape-corner-large);padding:24px;background:var(--md-sys-color-surface-container-lowest);color:var(--md-sys-color-on-surface);box-shadow:var(--md-sys-elevation-3)}.io-dialog::backdrop{background:rgb(15 23 42 / 32%)}.io-dialog-actions{display:flex;justify-content:flex-end;gap:8px;margin-top:24px}'; document.head.append(layoutStyle);
    const phoneInput = section.querySelector('[name="phone"]'); if (phoneInput && !phoneInput.parentElement.querySelector('[data-error-for="phone"]')) phoneInput.insertAdjacentHTML('afterend','<span class="io-field-error" data-error-for="phone"></span>');
    const q = selector => section.querySelector(selector); const drawer = q('[data-lead-drawer]'); const form = q('#io-lead-form'); const search = q('#io-lead-search'); const status = q('#io-lead-status'); const stage = q('#io-lead-stage'); const origin = q('#io-lead-origin'); const results = q('#io-lead-results'); const toast = q('#io-lead-toast'); const conversionDialog = document.createElement('dialog'); conversionDialog.id = 'io-lead-conversion'; conversionDialog.className = 'io-dialog'; conversionDialog.setAttribute('aria-labelledby','io-lead-conversion-title'); conversionDialog.innerHTML = '<form method="dialog" data-conversion-form><h2 id="io-lead-conversion-title">Converter lead em cliente</h2><p data-conversion-summary></p><div class="io-form-grid"><div class="io-field"><label for="io-conversion-legal-name">Razão social ou nome <em>*</em></label><input id="io-conversion-legal-name" name="legalName" required></div><div class="io-field"><label for="io-conversion-trade-name">Nome fantasia</label><input id="io-conversion-trade-name" name="tradeName"></div><div class="io-field"><label for="io-conversion-contact">Contato</label><input id="io-conversion-contact" name="contactName"></div><div class="io-field"><label for="io-conversion-email">E-mail</label><input id="io-conversion-email" name="email" type="email"></div><div class="io-field"><label for="io-conversion-phone">Telefone</label><input id="io-conversion-phone" name="phone" inputmode="tel"></div><div class="io-field"><label for="io-conversion-tax-id">CNPJ</label><input id="io-conversion-tax-id" name="taxId"></div></div><p class="io-field-error" data-conversion-error></p><div class="io-dialog-actions"><button type="button" class="io-button secondary" data-conversion-cancel>Cancelar</button><button type="submit" class="io-button" data-conversion-submit>Confirmar conversão</button></div></form>'; section.append(conversionDialog);
    const notify = (message, kind='success') => { toast.textContent = message; toast.className = 'io-toast '+kind; toast.hidden = false; window.setTimeout(() => { toast.hidden = true; }, 3600); };
    const interactions=document.createElement('div');
    interactions.className='io-lead-interactions';
    form.after(interactions);
    function loadInteractions(lead) {
      interactions.replaceChildren();
      if(!lead)return;
      const path='/api/crm/leads/'+encodeURIComponent(lead.id)+'/activities';
      const history=document.createElement('div');
      history.innerHTML='<h3>Histórico comercial</h3><p role="status"></p><ul></ul>';
      const activity=document.createElement('form');
      activity.innerHTML='<label>Interação<select name="type"><option value="note">Anotação ou motivo de perda</option><option value="call">Ligação</option><option value="meeting">Reunião</option><option value="proposal">Proposta</option><option value="negotiation">Negociação</option></select></label><label>Título<input name="title" minlength="2" required></label><label>Detalhes<textarea name="description"></textarea></label><button type="submit">Registrar interação</button>';
      interactions.append(history,activity);
      const notice=history.querySelector('p'),list=history.querySelector('ul');
      async function read() {
        const response=await fetch(path,{credentials:'same-origin'});
        const data=await response.json();
        if(!response.ok)throw new Error(data.error?.message||'Histórico indisponível.');
        list.replaceChildren();
        for(const item of data.activities||[]){
          const row=document.createElement('li');
          row.textContent=new Date(item.scheduled_at).toLocaleDateString('pt-BR')+' · '+item.title+(item.description?' · '+item.description:'');
          list.append(row);
        }
        notice.textContent=list.children.length?'':'Nenhuma interação registrada.';
      }
      read().catch(error=>{notice.textContent=error.message;});
      activity.onsubmit=window.ioForms.guarded(async event=>{
        event.preventDefault();
        const data=Object.fromEntries(new FormData(activity));
        try{
          const response=await fetch(path,{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json'},
            body:JSON.stringify({...data,scheduledAt:new Date().toISOString(),status:'completed'})});
          if(!response.ok)throw new Error((await response.json()).error?.message||'Não foi possível registrar a interação.');
          activity.reset();window.ioForms.clean(activity);await read();notice.textContent='Interação registrada.';
        }catch(error){notice.textContent=error.message;}
      });
    }
    let opener;const openDrawer = (lead) => { opener=document.activeElement; state.editingId = lead?.id || null; loadInteractions(lead); q('#io-lead-drawer-title').textContent = lead ? 'Editar lead' : 'Novo lead'; form.reset(); form.querySelector('[name="stage"]').value = lead?.stage || 'new'; if (lead) { Object.entries({ companyName:lead.company_name, contactName:lead.contact_name, phone:lead.phone, email:lead.email, serviceInterest:lead.service_interest, estimatedValue:lead.estimated_value === null || lead.estimated_value === undefined ? '' : Number(lead.estimated_value).toLocaleString('pt-BR',{style:'currency',currency:'BRL'}).replace(/\u00a0/g,' '), source:lead.source, nextFollowUp:lead.next_follow_up ? String(lead.next_follow_up).slice(0,16) : '', notes:lead.notes }).forEach(([key,value]) => { const field = form.querySelector('[name="'+key+'"]'); if (field) field.value = value ?? ''; }); } drawer.removeAttribute('inert'); drawer.classList.add('open'); drawer.setAttribute('aria-hidden','false'); q('[data-drawer-backdrop]').classList.add('open'); form.querySelector('[name="companyName"]').focus(); };
    const closeDrawer = () => { (opener?.isConnected?opener:q('[data-new-lead]')).focus(); drawer.classList.remove('open'); drawer.setAttribute('aria-hidden','true'); drawer.setAttribute('inert',''); q('[data-drawer-backdrop]').classList.remove('open'); state.editingId = null; };
    const money = value => { if (value === null || value === undefined || String(value).trim() === '') return ''; if (typeof value === 'number' && Number.isFinite(value)) return value.toLocaleString('pt-BR',{style:'currency',currency:'BRL'}).replace(/\u00a0/g,' '); const digits = String(value).replace(/\D/g,''); return digits ? (Number(digits)/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'}).replace(/\u00a0/g,' ') : ''; };
    const moneyNumber = value => Number(String(value ?? '').replace(/[^0-9,.-]/g,'').replace(/\./g,'').replace(',','.')) || 0;
    const phoneFormat = value => { const digits = String(value ?? '').replace(/\D/g,'').slice(0,11); if (digits.length > 10) return '('+digits.slice(0,2)+') '+digits.slice(2,7)+'-'+digits.slice(7); if (digits.length > 6) return '('+digits.slice(0,2)+') '+digits.slice(2,6)+'-'+digits.slice(6); if (digits.length > 2) return '('+digits.slice(0,2)+') '+digits.slice(2); return digits; };
    const filtered = () => state.leads.filter(lead => (!search.value || [lead.company_name,lead.contact_name,lead.email,lead.phone,lead.service_interest].join(' ').toLowerCase().includes(search.value.toLowerCase())) && (!status.value || status.value === 'all' || (status.value === 'converted' ? lead.conversion_status === 'converted' : String(lead.status||'active') === status.value)) && (!stage.value || lead.stage === stage.value) && (!origin.value || lead.source === origin.value));
    const openConversion = lead => { if (!lead || lead.conversion_status === 'converted') return; const conversionForm = conversionDialog.querySelector('[data-conversion-form]'); conversionForm.reset(); conversionDialog.querySelector('[data-conversion-summary]').textContent = 'Confira os dados herdados de '+(lead.company_name || 'este lead')+' antes de confirmar.'; conversionForm.elements.legalName.value = lead.company_name || ''; conversionForm.elements.tradeName.value = lead.company_name || ''; conversionForm.elements.contactName.value = lead.contact_name || ''; conversionForm.elements.email.value = lead.email || ''; conversionForm.elements.phone.value = lead.phone || ''; conversionDialog.dataset.leadId = lead.id; conversionDialog.querySelector('[data-conversion-error]').textContent = ''; conversionDialog.showModal(); conversionForm.elements.legalName.focus(); };
    const viewBar=document.createElement('div');
    viewBar.className='row';
    viewBar.setAttribute('role','group');
    viewBar.setAttribute('aria-label','Visualização das oportunidades');
    viewBar.innerHTML='<button type="button" class="secondary" aria-pressed="true">Lista</button><button type="button" class="secondary" aria-pressed="false">Quadro</button>';
    results.before(viewBar);
    let view='list';
    const showBoard=rows=>{
      const lanes=Object.entries(stageLabels).filter(([key])=>rows.some(lead=>(lead.stage||'new')===key));
      results.innerHTML='<div class="io-lead-board" tabindex="0" aria-label="Quadro de oportunidades">'+lanes.map(([key,label])=>{
        const leads=rows.filter(lead=>(lead.stage||'new')===key);
        return '<div class="io-lead-lane"><h3>'+esc(label)+' <small>'+leads.length+'</small></h3>'+leads.map(lead=>
          '<article><strong>'+esc(lead.company_name)+'</strong><p>'+esc(lead.contact_name)+' · '+esc(lead.service_interest||'Serviço a definir')+'</p><p>'+esc(money(Number(lead.estimated_value)))+
          '</p><button type="button" class="secondary" data-board-edit="'+esc(lead.id)+'">Abrir oportunidade</button></article>').join('')+'</div>';
      }).join('')+'</div>';
      results.querySelectorAll('[data-board-edit]').forEach(button=>button.onclick=()=>{
        form.dataset.editingId=button.dataset.boardEdit;
        openDrawer(state.leads.find(lead=>lead.id===button.dataset.boardEdit));
      });
      q('#io-lead-page-label').textContent=rows.length+' oportunidades';
      q('[data-page-prev]').disabled=q('[data-page-next]').disabled=true;
    };
    layoutStyle.textContent += '.io-lead-board{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(215px,1fr);overflow:auto;gap:12px;padding:8px 0 16px}.io-lead-lane{padding:12px;background:var(--io-color-surface-subtle,#eef3f5);border-radius:var(--io-radius-card,8px)}.io-lead-lane h3{margin:0 0 8px}.io-lead-lane article{padding:12px 0;border-top:1px solid var(--io-line,#d6e2df)}.io-lead-lane p{margin:4px 0 8px}';
    [...viewBar.children].forEach((button,index)=>button.onclick=()=>{
      view=index?'board':'list';
      for(const control of viewBar.children)control.setAttribute('aria-pressed',String(control===button));
      render();
    });
    const render = () => { const rows = filtered(); if(view==='board'&&rows.length){showBoard(rows);return;} const total = Math.max(1, Math.ceil(rows.length/state.pageSize)); state.page = Math.min(state.page,total); const slice = rows.slice((state.page-1)*state.pageSize,state.page*state.pageSize); if (!slice.length) { results.innerHTML = '<div class="io-empty"><div><h2>Nenhum lead encontrado</h2><p>Ajuste os filtros ou crie seu primeiro lead para começar a acompanhar a carteira.</p><button type="button" class="io-button" data-empty-new>Novo lead</button></div></div>'; } else { results.innerHTML = '<div class="io-leads-table-wrap"><table class="io-leads-table"><thead><tr><th>Empresa</th><th>Contato</th><th>Serviço de interesse</th><th>Valor estimado</th><th>Status</th><th>Próximo follow-up</th><th>Ações</th></tr></thead><tbody>'+slice.map(lead => '<tr><td><div class="io-lead-company">'+esc(lead.company_name)+'</div><small>'+esc(lead.source || 'Origem não informada')+'</small></td><td><div class="io-lead-contact"><span>'+esc(lead.contact_name)+'</span><small>'+esc(lead.email || 'E-mail não informado')+'</small></div></td><td>'+esc(lead.service_interest || 'Não informado')+'</td><td>'+money(Number(lead.estimated_value))+'</td><td><span class="io-badge '+(lead.status==='converted'?'success':lead.status==='archived'?'danger':'info')+'">'+esc(statusLabels[lead.status] || 'Ativo')+'</span></td><td>'+esc(lead.next_follow_up ? new Date(lead.next_follow_up).toLocaleString('pt-BR') : 'Não definido')+'</td><td><div class="io-table-actions"><button class="io-table-action" type="button" data-edit="'+esc(lead.id)+'">Editar</button>'+(lead.conversion_status==='converted' ? '<span class="io-badge success">Convertido</span>' : '<button class="io-table-action" type="button" data-convert="'+esc(lead.id)+'">Converter</button>')+(lead.status==='archived'||status.value==='archived' ? '<button class="io-table-action" type="button" data-restore="'+esc(lead.id)+'">Restaurar</button>' : '<button class="io-table-action" type="button" data-archive="'+esc(lead.id)+'">Arquivar</button>')+'</div></td></tr>').join('')+'</tbody></table></div>'; } q('#io-lead-page-label').textContent = rows.length ? 'Página '+state.page+' de '+total+' · '+rows.length+' leads' : '0 leads'; q('[data-page-prev]').disabled = state.page <= 1; q('[data-page-next]').disabled = state.page >= total; results.querySelectorAll('[data-edit]').forEach(button => button.addEventListener('click', () => openDrawer(state.leads.find(lead => lead.id === button.dataset.edit)))); results.querySelectorAll('[data-convert]').forEach(button => button.addEventListener('click', () => openConversion(state.leads.find(lead => lead.id === button.dataset.convert)))); results.querySelectorAll('[data-archive]').forEach(button => button.addEventListener('click', async () => { if (!window.confirm('Arquivar este lead?')) return; const reason = window.prompt('Motivo do arquivamento'); if (!reason?.trim()) return; const justification = window.prompt('Justificativa do arquivamento'); if (!justification?.trim()) return; button.disabled = true; try { const response = await fetch('/api/crm/leads/'+encodeURIComponent(button.dataset.archive)+'/archive',{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json'},body:JSON.stringify({reason,justification})}); const data = await response.json().catch(() => ({})); if (!response.ok) throw new Error(data.error?.message || 'Não foi possível arquivar o lead.'); notify('Lead arquivado com sucesso.'); await load(); } catch (error) { notify(error.message || 'Não foi possível arquivar o lead. Tente novamente.', 'error'); button.disabled = false; } })); results.querySelector('[data-empty-new]')?.addEventListener('click', () => openDrawer()); };
     let leadRequest=0;const load = async () => { const request=++leadRequest;results.innerHTML = '<div class="io-skeleton"></div><div class="io-skeleton" style="margin-top:8px"></div><div class="io-skeleton" style="margin-top:8px"></div>'; try { const requestedStatus = status.value || 'all'; const response = await fetch('/api/crm/leads?status='+encodeURIComponent(requestedStatus),{credentials:'same-origin'}); if (!response.ok) throw new Error(); const data = await response.json(); if(request!==leadRequest)return; if(!Array.isArray(data?.leads))throw Error();state.leads=data.leads;const selectedOrigin=origin.value; const origins = [...new Set(state.leads.map(lead => lead.source).filter(Boolean))]; origin.innerHTML = '<option value="">Todas</option>'+origins.map(value => '<option value="'+esc(value)+'">'+esc(value)+'</option>').join(''); if(selectedOrigin&&origins.includes(selectedOrigin))origin.value=selectedOrigin;render(); } catch { if(request!==leadRequest)return;state.leads=[]; results.innerHTML = '<div class="io-empty"><div><h2>Não foi possível carregar os leads</h2><p>Verifique sua conexão e tente novamente.</p><button type="button" class="io-button" data-retry>Tentar novamente</button></div></div>'; q('#io-lead-page-label').textContent = 'Erro ao carregar'; results.querySelector('[data-retry]')?.addEventListener('click', load); } };
    form.addEventListener('submit', window.ioForms.guarded(async event => { event.preventDefault(); const editingId = state.editingId || form.dataset.editingId || null; const button = q('[data-save-lead]'); button.disabled = true; button.textContent = editingId ? 'Salvando…' : 'Criando…'; const values = Object.fromEntries(new FormData(form)); values.estimatedValue = moneyNumber(values.estimatedValue); try { const response = await fetch(editingId ? '/api/crm/leads/'+encodeURIComponent(editingId) : '/api/crm/leads',{method:editingId?'PATCH':'POST',credentials:'same-origin',headers:{'content-type':'application/json'},body:JSON.stringify(values)}); const data = await response.json().catch(()=>null); if(!response.ok||!data)throw Error(window.ioForms.http(response.status,data)); if(!data.lead?.id||(editingId&&editingId!==data.lead.id))throw Error('O servidor não confirmou o lead. Confira a lista antes de repetir.'); window.ioForms.clean(form);closeDrawer(); notify(editingId ? 'Lead atualizado com sucesso.' : 'Lead criado com sucesso.'); await load(); } catch (error) { const message = error?.message === 'Failed to fetch' ? 'Não foi possível salvar o lead. Tente novamente.' : (error?.message || 'Não foi possível salvar o lead.'); window.ioForms.fail(form,message); } finally { button.disabled = false; button.textContent = 'Salvar lead'; } }));
    form.addEventListener('submit', event => {
      let first;
      const reject=(field,message)=>{window.ioForms.invalid(field,message);first ||=field};
      const {companyName,contactName,email,phone,estimatedValue}=form.elements;
      for(const field of [companyName,contactName,email])if(field.required&&!field.value.trim())reject(field,'Informe este campo.');
      if(email.value&&(email.validity.typeMismatch||!email.value.includes('@')||email.value.lastIndexOf('.')<=email.value.indexOf('@')+1))reject(email,'Informe um e-mail válido.');
      const digits=phone.value.replace(/[^0-9]/g,'');
      if(phone.value.trim()&&![10,11].includes(digits.length))reject(phone,'Informe um telefone com DDD e 8 ou 9 dígitos.');
      if(estimatedValue.value.trim()&&(/[^R$ 0-9.,]/i.test(estimatedValue.value)||!/[0-9]/.test(estimatedValue.value)))reject(estimatedValue,'Informe um valor válido, como R$ 1.500,50.');
      if(first){event.preventDefault();event.stopImmediatePropagation();first.focus();return}
      phone.value=digits;
    }, true);
    results.addEventListener('click', event => { const editButton = event.target.closest?.('[data-edit]'); if (editButton) form.dataset.editingId = editButton.dataset.edit || ''; }, true);
    form.addEventListener('submit', () => { if (form.dataset.editingId) state.editingId = form.dataset.editingId; }, true);
    q('[data-new-lead]').addEventListener('click', () => { form.dataset.editingId = ''; }, true);
    const service = q('[name="serviceInterest"]'); fetch('/api/catalog/services',{credentials:'same-origin'}).then(response => response.ok ? response.json() : Promise.reject()).then(data => { const items = Array.isArray(data.services) ? data.services : []; service.innerHTML = '<option value="">Selecione um serviço</option>'+items.map(item => '<option value="'+esc(item.name||item.title||item.id)+'">'+esc(item.name||item.title||item.id)+'</option>').join(''); }).catch(() => { service.innerHTML = '<option value="">Catálogo indisponível</option>'; });
    q('[name="phone"]').addEventListener('input', event => { event.target.value = phoneFormat(event.target.value); }); q('[name="estimatedValue"]').addEventListener('input', event => { event.target.value = money(event.target.value); }); q('[data-new-lead]').addEventListener('click', () => openDrawer()); const cancelLead=()=>{if(window.ioForms.discard(form)){closeDrawer()}};
    drawer.querySelectorAll('[data-close-drawer]').forEach(button=>button.addEventListener('click',cancelLead));
    q('[data-drawer-backdrop]').addEventListener('click',cancelLead);
    drawer.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();cancelLead()}}); conversionDialog.querySelector('[data-conversion-cancel]').addEventListener('click', () => conversionDialog.close()); conversionDialog.querySelector('[data-conversion-form]').addEventListener('submit', async event => { event.preventDefault(); const conversionForm = event.currentTarget; const button = conversionForm.querySelector('[data-conversion-submit]'); const error = conversionForm.querySelector('[data-conversion-error]'); button.disabled = true; error.textContent = ''; try { const values = Object.fromEntries(new FormData(conversionForm)); const response = await fetch('/api/crm/leads/'+encodeURIComponent(conversionDialog.dataset.leadId)+'/convert',{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json'},body:JSON.stringify({legalName:values.legalName,tradeName:values.tradeName,taxId:values.taxId,contactName:values.contactName,email:values.email,phone:values.phone,status:'active',notes:values.notes||null})}); const data = await response.json().catch(() => ({})); if (!response.ok) throw new Error(data.error?.message || 'Não foi possível converter o lead.'); conversionDialog.close(); notify('Lead convertido em cliente com sucesso.'); await load(); } catch (conversionError) { error.textContent = conversionError?.message === 'Failed to fetch' ? 'Não foi possível concluir a conversão. Tente novamente.' : (conversionError?.message || 'Não foi possível concluir a conversão.'); } finally { button.disabled = false; } }); search.addEventListener('input', () => { state.page=1; render(); }); [status,stage,origin].forEach(field => field.addEventListener('change', () => { state.page=1; render(); })); q('[data-page-prev]').addEventListener('click', () => { state.page=Math.max(1,state.page-1); render(); }); q('[data-page-next]').addEventListener('click', () => { state.page+=1; render(); }); load();
  };
  const wait = () => { if (document.querySelector('#app')?.style.display === 'block') boot(); else window.setTimeout(wait, 250); }; window.setTimeout(wait, 700);
})();
</script>`).replaceAll('/D/g', '/\\D/g').replaceAll('/d/', '/\\d/').replaceAll('/./g', '/\\./g').replace("if (!window.confirm('Arquivar este lead?')) return;", "if (window.__integraloneArchiveDialog) return;");

export const phase2AccountScript = `<script>
(() => {
  const esc = value => String(value ?? '').replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
  const api = async path => {
    try {
      const data = await window.api(path);
      return { ok: true, data };
    } catch (error) {
      return { ok: false, status: error.status };
    }
  };
  const mount = async () => {
    if (window.__phase2AccountMounting) return;
    window.__phase2AccountMounting = true;
    try {
    const section = document.querySelector('#account');
    if (!section || section.dataset.phase2AccountReady === 'true' || section.hidden) return;
    const session = window.__ioSession ? { ok: true, data: window.__ioSession } : await api('/api/auth/session');
    if (!session.ok) return;
    const user = session.data?.user || {};
    const organization = session.data?.organization || {};
    const role = organization.role || user.role || 'operational';
    if (['client_viewer', 'viewer', 'client'].includes(role)) return;
    section.dataset.phase2AccountReady = 'true';
    const heading = '<div class="io-page-header"><div><h1>Dashboard</h1><p>Carteira comercial e atividades da operação</p></div></div>';
    section.innerHTML = heading + '<p role="status">Carregando indicadores…</p><div class="io-account-grid" aria-hidden="true"><div class="io-skeleton"></div><div class="io-skeleton"></div><div class="io-skeleton"></div><div class="io-skeleton"></div></div>';
    const permissions = new Set(session.data.permissions);
    const definitions = [
      ['customers', 'Clientes', 'crm.customers.read', '/api/crm/customers', 'customers', 'customers'],
      ['contracts', 'Contratos', 'contracts.read', '/api/contracts', 'contracts', 'contracts'],
      ['projects', 'Projetos', 'projects.read', '/api/projects', 'projects', 'projects'],
      ['leads', 'Leads', 'crm.leads.read', '/api/crm/leads', 'leads', 'leads'],
      ['events', 'Atividades na Agenda', 'agenda.read', '/api/agenda/events', 'events', 'agenda'],
      ['documents', 'Documentos', 'documents.read', '/api/documents', 'documents', 'documents'],
      ['measurements', 'Medições', 'measurements.read', '/api/measurements', 'measurements', 'measurements']
    ];
    const selected = definitions.filter(item => permissions.has(item[2]));
    const results = await Promise.all(selected.map(async item => [item[0], item, await api(item[3])]));
    if (!window.__ioBootstrapReady || window.__ioSession?.organization?.id !== organization.id) return;
    const data = Object.fromEntries(results.map(([key, definition, result]) => {
      const records = result.data?.[definition[4]];
      return [key, result.ok && Array.isArray(records) ? records : null];
    }));
    const available = key => data[key] !== null;
    const rows = key => data[key];
    const paths = ${JSON.stringify(iconPaths)};
    const glyph = key => '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[key]+'"/></svg>';
    const symbols = {customers:'building', contracts:'file', projects:'folder', leads:'funnel', events:'calendar', documents:'file', measurements:'layers'};
    const availableItems = selected.filter(item => available(item[0]));
    const primaryItems = availableItems.slice(0, 4);
    const secondaryItems = availableItems.slice(4);
    const metric = (item, style) => '<button type="button" class="'+style+'" data-account-section="'+esc(item[5])+'">'+glyph(symbols[item[0]])+'<span>'+esc(item[1])+'</span><strong>'+rows(item[0]).length+'</strong>'+glyph('next')+'</button>';
    const cards = primaryItems.map(item=>metric(item,'io-account-card')).join('');
    const secondaryCards = secondaryItems.map(item=>metric(item,'io-account-secondary-item')).join('');
    const upcoming = rows('events')?.filter(e=>!['completed','cancelled'].includes(e.status) && Date.parse(e.starts_at)>=Date.now())
      .sort((a,b)=>Date.parse(a.starts_at)-Date.parse(b.starts_at)).slice(0,3);
    const schedule = upcoming?.map(e=>{
      const date = new Date(e.starts_at);
      return '<li><time datetime="'+date.toISOString()+'">'+date.toLocaleDateString('pt-BR',{day:'2-digit',month:'short'})+' · '+date.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})+'</time><span>'+esc(e.title)+'</span></li>';
    }).join('');
    const agenda = upcoming ? '<section class="io-schedule"><h2>Próximos compromissos</h2>'+
      (schedule ? '<ul>'+schedule+'</ul>' : '<p>Sem compromissos futuros na agenda consultada.</p>')+
      '<button type="button" data-account-section="agenda">Abrir agenda '+glyph('arrow')+'</button></section>' : '';
    const failed = selected.filter(item => !available(item[0]));
    const errorNotice = failed.length
      ? '<div class="io-account-panel" role="alert"><p>Não foi possível carregar ' + esc(failed.map(item => item[1]).join(', ')) + '.</p><button type="button" class="io-button secondary" data-retry-account>Tentar novamente</button></div>'
      : '';
    const followUps = rows('leads')?.filter(lead => lead.status === 'active' && lead.next_follow_up && Date.parse(lead.next_follow_up) < Date.now());
    const nextStep = followUps?.length
      ? '<section class="io-account-hero"><div><h2>Contatos em atraso</h2><p>Revise os leads com data de retorno vencida.</p></div><button type="button" class="io-button light" data-account-section="leads">Revisar leads</button></section>'
      : '';
    section.innerHTML = heading + errorNotice +
      nextStep +
      (cards ? '<section class="io-account-grid" aria-label="Indicadores">' + cards + '</section>' : '') +
      '<div class="io-overview">' + agenda +
      (secondaryCards ? '<section class="io-account-secondary"><h2>Visão operacional</h2><div class="io-account-secondary-list">' + secondaryCards + '</div></section>' : '') + '</div>' +
      (!selected.length ? '<p class="io-empty">Não há indicadores disponíveis para o seu perfil.</p>' : '');
    section.querySelector('[data-retry-account]')?.addEventListener('click', () => {
      delete section.dataset.phase2AccountReady;
      tryMount();
    });
    section.querySelectorAll('[data-account-section]').forEach(button => button.addEventListener('click', () => window.ioShowSection?.(button.dataset.accountSection)));
    } finally { window.__phase2AccountMounting = false; }
  };
  const tryMount = () => { const app = document.querySelector('#app'); const auth = document.querySelector('#auth'); if (!app || !window.__ioBootstrapReady || window.__ioShellBuilding || (auth && !auth.hidden && getComputedStyle(auth).display !== 'none')) return; if (!window.__ioSession?.user) return; mount().catch(error => { console.error('phase2-account', error); }); };
  window.addEventListener('integralone:authenticated', tryMount);
  window.addEventListener('integralone:dashboard-open', tryMount);
  window.addEventListener('integralone:logout-start', () => { window.__phase2AccountMounting = true; });
})();
</script>`;

export const phase2DrawerLayoutStyle = `<style id="integral-leads-drawer-layout">.io-drawer form{display:flex;min-height:0;flex:1;flex-direction:column}.io-drawer-body{flex:1;min-height:0;overflow:auto}.io-drawer-footer{flex:0 0 auto}</style>`;
