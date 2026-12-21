export const globalNavigationStyle = String.raw`<style id="integral-global-navigation-style">
body:not(.auth-shell)>header{display:flex!important;height:var(--io-topbar-height);min-height:var(--io-topbar-height);box-sizing:border-box;flex-wrap:nowrap}
#global-navigation-tools{display:flex;align-items:center;gap:8px;margin-left:auto}
.global-search{width:min(360px,32vw);min-height:44px;border:1px solid var(--md-sys-color-outline-variant);border-radius:999px;padding:0 16px;background:var(--md-sys-color-surface-container-lowest);color:var(--md-sys-color-on-surface)}
.global-search:focus-visible{outline:3px solid var(--md-sys-color-primary-container);outline-offset:1px}
.global-command,.global-help{min-width:44px;min-height:44px;border:1px solid var(--md-sys-color-outline-variant);border-radius:999px;background:var(--md-sys-color-surface-container-lowest);color:var(--md-sys-color-on-surface)}
#global-breadcrumb{display:flex;align-items:center;gap:8px;min-height:36px;padding:0 0 8px;color:var(--md-sys-color-on-surface-variant);font-size:.9rem}
#global-breadcrumb button{min-width:36px;min-height:36px;padding:0;border:0;border-radius:50%;background:transparent;color:inherit}
#app>main{grid-template-columns:var(--io-sidebar-width) minmax(0,1fr)}
#app>main>nav{box-sizing:border-box;min-width:var(--io-sidebar-width);padding:var(--io-space-4) var(--io-space-3)}
#app>main>div{box-sizing:border-box;padding:var(--io-space-6) var(--io-space-8) var(--io-space-12)}
#app>main>nav .nav-group-buttons{display:grid;gap:var(--io-space-1);padding:0 var(--io-space-1) var(--io-space-3)}
#app>main>nav .nav-group-buttons button{min-height:44px;box-sizing:border-box;align-items:center;gap:var(--io-space-3);padding:var(--io-space-2) var(--io-space-3)}
body:not(.auth-shell) .io-phase1-nav button[data-section]{color:rgba(255,255,255,.82)!important;background:transparent!important}
body:not(.auth-shell) .io-phase1-nav button[data-section].active{color:#fff!important;background:rgba(255,255,255,.16)!important}
body:not(.auth-shell) .io-phase1-nav button[data-section="branding"],body:not(.auth-shell) .io-phase1-nav button[data-section="auditAdmin"]{display:none!important;pointer-events:none!important}
nav [data-favorite-section]{display:none!important;pointer-events:none!important}
@media(max-width:700px){body:not(.auth-shell)>header{padding:0 var(--io-space-4)}#global-navigation-tools{width:auto;margin:0 0 0 auto}.global-search{display:none}#app>main{grid-template-columns:1fr}#app>main>nav{min-width:0;width:min(86vw,310px);padding:var(--io-space-4) var(--io-space-3)}#app>main>div{padding:var(--io-space-4) var(--io-space-4) var(--io-space-8)}#global-breadcrumb{padding-bottom:var(--io-space-2)}}
</style>`;

export const globalNavigationScript = String.raw`<script id="integral-global-navigation-runtime">(()=>{
const labels={account:'Dashboard',leads:'Leads',customers:'Clientes',contracts:'Contratos',lpu:'Catálogo e LPU',serviceOperations:'Serviços contratados',projects:'Projetos e tarefas',agenda:'Agenda e ritos',documents:'Documentos/GED',training:'Treinamentos',trainings:'Treinamentos',allocations:'Alocações',measurements:'Medições e BM',standards:'Modelos de normas',implementations:'Implantações ISO',organization:'Organização',members:'Usuários e acesso',roles:'Perfis e permissões',branding:'Identidade visual',security:'Segurança',auditAdmin:'Auditoria'};
const updateBreadcrumb=section=>{const target=document.getElementById('global-breadcrumb');if(!target)return;const button=document.querySelector('nav button[data-section="'+section+'"]');const label=button?.getAttribute('aria-label')||labels[section]||section;target.querySelector('[data-breadcrumb-current]')?.replaceChildren(document.createTextNode(label));};
const bind=()=>document.querySelectorAll('nav button[data-section]').forEach(button=>{if(button.dataset.globalNavigationBound)return;button.dataset.globalNavigationBound='true';button.addEventListener('click',()=>updateBreadcrumb(button.dataset.section),{passive:true})});
bind();updateBreadcrumb(document.querySelector('nav button[data-section].active')?.dataset.section||'account');new MutationObserver(bind).observe(document.body,{childList:true,subtree:true});
})();</script>`;

export const globalNavigationGeometryScript = String.raw`<script id="integral-navigation-geometry-runtime">(()=>{const style=document.createElement('style');style.textContent='#app>main>nav .nav-group-buttons{display:grid!important;gap:var(--io-space-1)!important}#app>main>nav .nav-group-buttons button{box-sizing:border-box!important;min-height:44px!important;align-items:center!important;gap:var(--io-space-3)!important}#io-lead-results .io-leads-table{min-width:0!important;table-layout:fixed!important}#io-lead-results .io-table-actions{flex-wrap:wrap!important}';document.head.append(style)})();</script>`;
