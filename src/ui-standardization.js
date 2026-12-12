export const uiStandardizationPatch = `<style id="integral-ui-standardization">
:root{
  /* Unslop: fonte única de tokens da interface. Mantém a identidade IntegraOne sem gradientes ou efeitos decorativos. */
  --io-primary:#155e75;
  --io-primary-hover:#0f3442;
  --io-primary-soft:#e5f1f4;
  --io-secondary:#4b626b;
  --io-surface:#ffffff;
  --io-surface-muted:#eef4f7;
  --io-text:#12212b;
  --io-text-muted:#526773;
  --io-border:#d7e2e8;
  --io-border-strong:#b7cad4;
  --io-danger:#b42318;
  --io-success:#15803d;
  --io-warning:#b45309;
  --io-space-1:4px;--io-space-2:8px;--io-space-3:12px;--io-space-4:16px;--io-space-5:20px;--io-space-6:24px;--io-space-8:32px;--io-space-10:40px;--io-space-12:48px;--io-space-16:64px;
  --io-radius-sm:8px;--io-radius-md:12px;--io-radius-lg:16px;
  --io-shadow-sm:0 1px 2px rgba(15,52,66,.06);--io-shadow-md:0 8px 24px rgba(15,52,66,.10);--io-shadow-lg:0 18px 48px rgba(15,52,66,.14);
  --io-focus:3px solid #0e7490;
  --io-control-height:44px;
  --io-control-height-compact:40px;
  --io-control-radius:var(--io-radius-sm);
  --io-field-gap:var(--io-space-2);
  --io-table-cell-padding:var(--io-space-3) var(--io-space-4);
}
body:not(.auth-shell) #app input:not([type="checkbox"]):not([type="radio"]):not([type="file"]),
body:not(.auth-shell) #app select,
body:not(.auth-shell) #app textarea,
body.auth-shell #auth input:not([type="checkbox"]):not([type="radio"]){
  box-sizing:border-box;
  min-height:var(--io-control-height);
  border:1px solid var(--io-color-border-strong);
  border-radius:var(--io-control-radius);
  background:var(--io-color-surface);
  color:var(--io-color-text);
  font:400 14px/1.4 var(--io-font-family);
  transition:border-color var(--md-motion-duration-short) ease,box-shadow var(--md-motion-duration-short) ease,background-color var(--md-motion-duration-short) ease;
}
body:not(.auth-shell) #app input:not([type="checkbox"]):not([type="radio"]):not([type="file"]),
body:not(.auth-shell) #app select,
body.auth-shell #auth input:not([type="checkbox"]):not([type="radio"]){padding:0 var(--io-space-3)}
body:not(.auth-shell) #app textarea{min-height:96px;padding:var(--io-space-3);resize:vertical}
body:not(.auth-shell) #app input::placeholder,body:not(.auth-shell) #app textarea::placeholder,body.auth-shell #auth input::placeholder{color:var(--io-color-text-muted);opacity:.82}
body:not(.auth-shell) #app input:focus-visible,body:not(.auth-shell) #app select:focus-visible,body:not(.auth-shell) #app textarea:focus-visible,body.auth-shell #auth input:focus-visible{border-color:var(--io-color-brand-600);box-shadow:0 0 0 3px color-mix(in srgb,var(--io-color-brand-600) 24%,transparent);outline:0}
body:not(.auth-shell) #app input:disabled,body:not(.auth-shell) #app select:disabled,body:not(.auth-shell) #app textarea:disabled{background:var(--io-color-surface-muted);color:var(--io-color-text-muted);cursor:not-allowed;opacity:.72}
body:not(.auth-shell) #app label,body.auth-shell #auth label{display:grid;gap:var(--io-field-gap);color:var(--io-color-text);font-size:13px;font-weight:600;line-height:1.3}
body:not(.auth-shell) #app label small,body:not(.auth-shell) #app .io-field small,body:not(.auth-shell) #app .io-field-error{min-height:18px;color:var(--io-color-text-muted);font-size:12px;line-height:1.4}
body:not(.auth-shell) #app .io-field-error{color:var(--io-color-danger)}
body:not(.auth-shell) #app button,body.auth-shell #auth button{box-sizing:border-box;min-height:var(--io-control-height);border-radius:var(--io-radius-md);font:600 14px/1.2 var(--io-font-family);transition:background-color var(--md-motion-duration-short) ease,border-color var(--md-motion-duration-short) ease,box-shadow var(--md-motion-duration-short) ease,transform var(--md-motion-duration-short) ease}
body:not(.auth-shell) #app button:focus-visible,body.auth-shell #auth button:focus-visible{outline:3px solid color-mix(in srgb,var(--io-color-brand-600) 42%,transparent);outline-offset:2px}
body:not(.auth-shell) #app button:active,body.auth-shell #auth button:active{transform:translateY(1px)}
body:not(.auth-shell) #app button:disabled,body.auth-shell #auth button:disabled{cursor:not-allowed;opacity:.58}
body:not(.auth-shell) #app table{border-collapse:separate;border-spacing:0;overflow:hidden}
body:not(.auth-shell) #app th{height:40px;padding:var(--io-space-2) var(--io-space-4);font-size:11px;line-height:1.2;letter-spacing:0}
body:not(.auth-shell) #app td{min-height:52px;padding:var(--io-table-cell-padding);font-size:14px;line-height:1.35}
body:not(.auth-shell) #app td:nth-child(4):has(.io-badge),body:not(.auth-shell) #app th[aria-label*="Valor"],body:not(.auth-shell) #app .io-leads-table th:nth-child(4),body:not(.auth-shell) #app .io-leads-table td:nth-child(4){text-align:right}
body:not(.auth-shell) #app .io-badge{min-height:28px;padding:0 var(--io-space-3);border-radius:var(--io-radius-pill);font-size:12px;line-height:1;align-items:center}
body:not(.auth-shell) #app .io-table-action{min-height:var(--io-control-height-compact);padding:0 var(--io-space-3);border-radius:var(--io-control-radius);font-size:13px}
body:not(.auth-shell) #app .io-table-action,body:not(.auth-shell) #app .io-help-button{min-width:44px;min-height:44px;display:inline-grid;place-items:center}
body:not(.auth-shell) #app .io-help-button{padding:0;line-height:1}
body:not(.auth-shell) .io-help-button{box-sizing:border-box;min-width:44px !important;min-height:44px !important;width:44px;height:44px;display:inline-grid;place-items:center;padding:0;line-height:1}
body:not(.auth-shell) #app button.io-table-action{min-width:44px !important;min-height:44px !important}
body:not(.auth-shell) #app .card,body:not(.auth-shell) #app .workspace-card{border-radius:var(--io-radius-lg);box-shadow:var(--io-shadow-sm)}
body:not(.auth-shell) #app .form-actions,body:not(.auth-shell) #app .io-dialog-actions{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:var(--io-space-2);align-items:center;margin-top:var(--io-space-6)}
body:not(.auth-shell) #app .io-dialog{border-radius:var(--md-shape-corner-extra-large);padding:var(--io-space-8)}
body:not(.auth-shell) #app .io-drawer{width:min(100%,560px);border-left:1px solid var(--io-color-border);box-shadow:var(--io-shadow-lg)}
body:not(.auth-shell) #app .io-drawer-header{padding:var(--io-space-6);border-bottom:1px solid var(--io-color-border)}
body:not(.auth-shell) #app .io-drawer-body{padding:var(--io-space-6)}
body:not(.auth-shell) #app .io-drawer-footer{gap:var(--io-space-2);padding:var(--io-space-4) var(--io-space-6);border-top:1px solid var(--io-color-border);background:var(--io-color-surface)}
body:not(.auth-shell) #app .workspace-tabs{display:flex;flex-wrap:wrap;gap:var(--io-space-2);margin-bottom:var(--io-space-6)}
body:not(.auth-shell) #app .workspace-tabs button[aria-selected="true"]{background:var(--md-sys-color-primary-container);color:var(--md-sys-color-on-primary-container);border-color:var(--md-sys-color-primary-container)}
@media(max-width:620px){body:not(.auth-shell) #app .form-actions,body:not(.auth-shell) #app .io-dialog-actions{display:grid;grid-template-columns:1fr}body:not(.auth-shell) #app .form-actions button,body:not(.auth-shell) #app .io-dialog-actions button{width:100%}body:not(.auth-shell) #app .io-drawer-header,body:not(.auth-shell) #app .io-drawer-body{padding-left:var(--io-space-4);padding-right:var(--io-space-4)}body:not(.auth-shell) #app .io-drawer-footer{padding:var(--io-space-3) var(--io-space-4)}}
@media(max-width:620px){body:not(.auth-shell) #app #lpu{min-width:0;max-width:100%;overflow-x:hidden}body:not(.auth-shell) #app #lpu .workspace-card,body:not(.auth-shell) #app #lpu .form-grid{box-sizing:border-box;min-width:0;max-width:100%;width:100%}body:not(.auth-shell) #app #lpu .workspace-card>*{max-width:100%}}
/* Comercialização: uma hierarquia única para todas as telas existentes. */
body:not(.auth-shell) #app > main > div{background:var(--io-color-surface-subtle);}
body:not(.auth-shell) #app section{scroll-margin-top:calc(var(--io-topbar-height) + var(--io-space-4));}
body:not(.auth-shell) #app section > h1{margin:0 0 var(--io-space-2);font-size:clamp(24px,2.4vw,32px);line-height:1.2;letter-spacing:-.025em;color:var(--io-color-brand-900);}
body:not(.auth-shell) #app section > h1 + .muted{margin:0 0 var(--io-space-6);max-width:72ch;line-height:var(--io-line-height-relaxed);}
body:not(.auth-shell) #app .card{background:var(--io-color-surface);border:1px solid var(--io-color-border);}
body:not(.auth-shell) #app .card > h2:first-child,body:not(.auth-shell) #app .card > h3:first-child{margin-top:0;color:var(--io-color-brand-900);}
body:not(.auth-shell) #app .row{gap:var(--io-space-3);}
body:not(.auth-shell) #app .form-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--io-space-5) var(--io-space-4);align-items:start;}
body:not(.auth-shell) #app .form-grid > .wide{grid-column:1/-1;}
body:not(.auth-shell) #app .form-grid > label{min-width:0;}
body:not(.auth-shell) #app .table-wrap{overflow:auto;border:1px solid var(--io-color-border);border-radius:var(--io-radius-md);background:var(--io-color-surface);}
body:not(.auth-shell) #app .table-wrap table{margin:0;border:0;}
body:not(.auth-shell) #app .table-wrap tbody tr:hover{background:var(--io-color-surface-subtle);}
body:not(.auth-shell) #app .notice{border:1px solid var(--io-color-border);border-radius:var(--io-radius-md);line-height:1.45;}
body:not(.auth-shell) #app .notice.error,.error{border-color:#f1b8b2;background:var(--io-color-error-bg);color:var(--io-color-danger);}
body:not(.auth-shell) #app .notice.success,.success{border-color:#a9d9b8;background:var(--io-color-success-bg);color:var(--io-color-success);}
body:not(.auth-shell) #app .empty-state,.empty,.loading{padding:var(--io-space-6);border:1px dashed var(--io-color-border-strong);border-radius:var(--io-radius-md);background:var(--io-color-surface-subtle);color:var(--io-color-text-muted);line-height:1.5;}
body:not(.auth-shell) #app .io-process{margin-bottom:var(--io-space-6);}
body:not(.auth-shell) #app .io-process-step{min-height:44px;display:flex;align-items:center;}
body:not(.auth-shell) #app nav button{font-weight:600;}
body:not(.auth-shell) #app nav .nav-group summary,body:not(.auth-shell) #app nav .io-phase1-nav-group h3{letter-spacing:0;text-transform:none}
body.auth-shell .auth-brand-panel{background:var(--io-color-brand-900)}
body:not(.auth-shell) #app .skeleton{background:var(--io-color-surface-muted);background-image:none;animation:none}
body:not(.auth-shell) #app h1,body:not(.auth-shell) #app h2,body:not(.auth-shell) #app h3{font-weight:600}
body:not(.auth-shell) #app button,body:not(.auth-shell) #app label,body:not(.auth-shell) #app th{font-weight:500}
body:not(.auth-shell) #app strong{font-weight:600}
body:not(.auth-shell) #app .io-eyebrow,body:not(.auth-shell) #app .page-eyebrow{letter-spacing:0;text-transform:none;font-weight:500}
body:not(.auth-shell) #app .io-phase1-nav svg,body:not(.auth-shell) #app .material-symbols-outlined{width:18px;height:18px;flex:0 0 18px;font-size:18px;line-height:1;stroke-width:1.8}
body:not(.auth-shell) #app button .material-symbols-outlined{display:inline-grid;place-items:center;margin-inline-end:8px}
body:not(.auth-shell) #app .io-account-card strong,body:not(.auth-shell) #app .workspace-kpi strong,body:not(.auth-shell) #app .agenda-status strong,body:not(.auth-shell) #app [data-metric-value]{font-variant-numeric:tabular-nums}
@media(max-width:860px){body:not(.auth-shell) #app .form-grid{grid-template-columns:1fr;}body:not(.auth-shell) #app .form-grid > .wide{grid-column:auto;}}
@media(max-width:620px){body:not(.auth-shell) #app section{padding:var(--io-space-4) 0;}body:not(.auth-shell) #app section > h1{font-size:24px;}body:not(.auth-shell) #app .card{padding:var(--io-space-4);margin-block:var(--io-space-4);}body:not(.auth-shell) #app .row > button,body:not(.auth-shell) #app .row > a{flex:1 1 100%;}body:not(.auth-shell) #app .table-wrap{border-radius:var(--io-radius-sm);}}
</style><script id="integral-accessibility-labels">(()=>{const apply=()=>{const labels={serviceOperationModel:'Filtrar por modelo de execução',documentStatus:'Filtrar documentos por status'};Object.entries(labels).forEach(([id,label])=>{const node=document.getElementById(id);if(node&&!node.getAttribute('aria-label'))node.setAttribute('aria-label',label)});document.querySelectorAll('img[src*="integral-one-logo"]:not([alt])').forEach(node=>node.setAttribute('alt','Integral One'))};apply();new MutationObserver(apply).observe(document.body,{childList:true,subtree:true})})();</script><script id="integral-microcopy-standardization">(()=>{const setText=(selector,text)=>document.querySelectorAll(selector).forEach(node=>{if(node.dataset.ioCopy===text)return;const icon=[...node.children].find(child=>child.classList.contains('material-symbols-outlined'));if(icon){[...node.childNodes].filter(child=>child.nodeType===Node.TEXT_NODE).forEach(child=>child.remove());node.append(document.createTextNode(text))}else node.textContent=text;node.dataset.ioCopy=text});const apply=()=>{setText('[data-new-lead], [data-empty-new]','Criar lead');setText('#io-lead-drawer-title','Criar lead');setText('#standardCreate button[type="submit"]','Cadastrar norma');setText('#measurementCreate button[type="submit"]','Criar medição');const measurementTitle=document.querySelector('#measurementCreate')?.closest('.card')?.querySelector('h2');if(measurementTitle&&/Nova competência/i.test(measurementTitle.textContent))measurementTitle.textContent='Nova medição'};apply();new MutationObserver(apply).observe(document.body,{childList:true,subtree:true})})();</script>`;
