/**
 * Unslop by @heydamir — shared form and list density pass.
 * Presentation only: this file does not change data, endpoints or permissions.
 */
export const formListStandardizationStyle = String.raw`<style id="integral-form-list-standardization">
:root{
  --io-form-gap:16px;
  --io-form-field-gap:8px;
  --io-list-cell-y:10px;
  --io-list-cell-x:12px;
  --io-actions-gap:8px;
}

body:not(.auth-shell) #app .form-grid,
body:not(.auth-shell) #app .io-form-grid,
body:not(.auth-shell) #app .io-form-section form{
  gap:var(--io-form-gap);
  align-items:start;
}
body:not(.auth-shell) #app .form-grid > label,
body:not(.auth-shell) #app .io-form-grid > label,
body:not(.auth-shell) #app .io-form-section label{
  min-width:0;
  gap:var(--io-form-field-gap);
  line-height:1.35;
}
body:not(.auth-shell) #app .form-grid > input,
body:not(.auth-shell) #app .form-grid > select,
body:not(.auth-shell) #app .form-grid > textarea,
body:not(.auth-shell) #app .io-form-grid > input,
body:not(.auth-shell) #app .io-form-grid > select,
body:not(.auth-shell) #app .io-form-grid > textarea{width:100%;min-width:0}
body:not(.auth-shell) #app .form-grid > button,
body:not(.auth-shell) #app .io-form-grid > button{align-self:end}
body:not(.auth-shell) #app .form-actions,
body:not(.auth-shell) #app .io-form-actions,
body:not(.auth-shell) #app .io-dialog-actions,
body:not(.auth-shell) #app .agenda-drawer-footer{
  display:flex;
  align-items:center;
  justify-content:flex-end;
  flex-wrap:wrap;
  gap:var(--io-actions-gap);
}
body:not(.auth-shell) #app .row{
  display:flex;
  align-items:center;
  flex-wrap:wrap;
  gap:12px;
  min-width:0;
}
body:not(.auth-shell) #app .row > input:not([type="checkbox"]):not([type="radio"]),
body:not(.auth-shell) #app .row > select{flex:1 1 auto;min-width:min(160px,100%)}
body:not(.auth-shell) #app .row > button,
body:not(.auth-shell) #app .row > a{flex:0 0 auto}

body:not(.auth-shell) #app .table-wrap,
body:not(.auth-shell) #app .io-table,
body:not(.auth-shell) #app .io-leads-table-wrap{
  max-width:100%;
  overflow:auto;
  -webkit-overflow-scrolling:touch;
}
body:not(.auth-shell) #app .table-wrap table,
body:not(.auth-shell) #app .io-table table,
body:not(.auth-shell) #app .io-leads-table-wrap table{min-width:640px}
body:not(.auth-shell) #app .table-wrap th,
body:not(.auth-shell) #app .io-table th,
body:not(.auth-shell) #app .io-leads-table-wrap th{
  padding:var(--io-list-cell-y) var(--io-list-cell-x);
  white-space:nowrap;
  background:var(--io-color-surface-muted,#eef4f7);
  color:var(--io-color-text-muted,#526773);
}
body:not(.auth-shell) #app .table-wrap td,
body:not(.auth-shell) #app .io-table td,
body:not(.auth-shell) #app .io-leads-table-wrap td{
  padding:var(--io-list-cell-y) var(--io-list-cell-x);
  vertical-align:middle;
}
body:not(.auth-shell) #app .table-wrap tbody tr,
body:not(.auth-shell) #app .io-table tbody tr,
body:not(.auth-shell) #app .io-leads-table-wrap tbody tr{min-height:44px}
body:not(.auth-shell) #app .table-wrap tbody tr:hover,
body:not(.auth-shell) #app .io-table tbody tr:hover,
body:not(.auth-shell) #app .io-leads-table-wrap tbody tr:hover{background:var(--io-color-surface-subtle,#f5f8fa)}
body:not(.auth-shell) #app td:last-child:has(button),
body:not(.auth-shell) #app th:last-child{white-space:nowrap}
body:not(.auth-shell) #app td:last-child button{margin:2px 4px 2px 0}
body:not(.auth-shell) #app .table-actions,
body:not(.auth-shell) #app .row-actions,
body:not(.auth-shell) #app [data-actions]{display:flex;align-items:center;flex-wrap:wrap;gap:var(--io-actions-gap)}

body:not(.auth-shell) #app .loading,
body:not(.auth-shell) #app .empty,
body:not(.auth-shell) #app .empty-state,
body:not(.auth-shell) #app .workspace-empty,
body:not(.auth-shell) #app .io-empty,
body:not(.auth-shell) #app .io-loading{
  min-height:96px;
  padding:16px;
  display:grid;
  align-content:center;
  gap:8px;
}
body:not(.auth-shell) #app .error,
body:not(.auth-shell) #app .notice[role="alert"]{line-height:1.45}
body:not(.auth-shell) #app .pagination,
body:not(.auth-shell) #app [data-pagination]{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-top:16px}
body:not(.auth-shell) #app button.primary,
body:not(.auth-shell) #app button[type="submit"]{min-height:40px}
body:not(.auth-shell) #app button.secondary{min-height:40px}
body:not(.auth-shell) #app button.danger{min-height:40px;color:#a61b13}

@media(max-width:860px){
  body:not(.auth-shell) #app .form-grid,
  body:not(.auth-shell) #app .io-form-grid{grid-template-columns:1fr}
  body:not(.auth-shell) #app .form-grid > .wide,
  body:not(.auth-shell) #app .io-form-grid > .wide{grid-column:auto}
}
@media(max-width:620px){
  body:not(.auth-shell) #app .form-actions,
  body:not(.auth-shell) #app .io-form-actions,
  body:not(.auth-shell) #app .io-dialog-actions,
  body:not(.auth-shell) #app .agenda-drawer-footer{display:grid;grid-template-columns:1fr}
  body:not(.auth-shell) #app .form-actions > *,
  body:not(.auth-shell) #app .io-form-actions > *,
  body:not(.auth-shell) #app .io-dialog-actions > *,
  body:not(.auth-shell) #app .agenda-drawer-footer > *{width:100%}
  body:not(.auth-shell) #app .table-wrap table,
  body:not(.auth-shell) #app .io-table table,
  body:not(.auth-shell) #app .io-leads-table-wrap table{min-width:560px}
}
.io-table-scroll{max-width:100%;overflow-x:auto;overflow-y:hidden;-webkit-overflow-scrolling:touch;border:1px solid var(--io-color-border,#d7e2e8);border-radius:var(--io-radius-md,10px);background:var(--io-color-surface,#fff)}
.io-table-scroll>table{margin:0;border:0}
body:not(.auth-shell) #app .io-table-scroll:focus-within{outline:2px solid var(--io-color-brand-600,#0e7490);outline-offset:2px}
body:not(.auth-shell) #app table th[scope="col"]{text-align:left}
body:not(.auth-shell) #app table td[data-numeric="true"],body:not(.auth-shell) #app table th[data-numeric="true"]{text-align:right;font-variant-numeric:tabular-nums}
body:not(.auth-shell) #app table tbody tr:focus-within{background:var(--io-color-surface-muted,#eef4f7)}
body:not(.auth-shell) #app form[data-io-dirty="true"]{position:relative}
/* Operational layout: use intrinsic field widths, not vertical flex bases. */
body.auth-ready #app {--io-form-field-gap:6px;--io-row-hover:#eff8f5;--io-input-line:#9eb6b0}
body.auth-ready #app .io-phase1-content :is(.card,.workspace-card,.io-card){padding:16px!important;border:1px solid var(--io-line);box-shadow:none;background:white;border-radius:8px!important;min-width:0}
body.auth-ready #app .io-phase1-content :is(h2,.workspace-card h2){font-size:18px!important;line-height:24px;font-weight:600;color:var(--io-ink)}
body.auth-ready #app .io-phase1-content :is(.io-page-description,.workspace-help,p.muted){font-size:14px;line-height:1.5;color:var(--io-muted)}
body.auth-ready #app .io-phase1-content :is(input:not([type=checkbox],[type=radio],[type=hidden],[type=color],[type=range]),select,textarea){
 color:var(--io-ink);background-color:#fff;box-shadow:none;border:1px solid var(--io-input-line);border-radius:6px;font:400 14px/20px var(--io-font-family);
 min-width:0;max-width:100%;padding:8px 12px;
}
body.auth-ready #app .io-phase1-content :is(input,select,textarea):focus-visible{outline:2px solid var(--io-color-focus);outline-offset:2px}
body.auth-ready #app .io-phase1-content :is(input,select,textarea)[aria-invalid=true]{border-color:var(--io-color-danger)}
body.auth-ready #app .io-phase1-content :is(input,select,textarea):disabled{background:#edf2f1;color:#50665f;opacity:1}
body.auth-ready #app .io-phase1-content input::placeholder{color:#60756f}
body.auth-ready #app .io-phase1-content :is(form,.io-filter-line,.io-list-tools,.io-leads-toolbar) label{font-size:13px;font-weight:600;line-height:20px;color:var(--io-ink);min-width:0;gap:4px}
body.auth-ready #app :is(.form-grid,.io-form-grid,.standard-create-grid){gap:16px;align-items:start}
#app #orgList .row{justify-content:space-between;padding-block:12px;border-top:1px solid var(--io-line)}
#app #orgList .row span{flex:1 1 200px;overflow-wrap:anywhere}
#app #agenda .agenda-status{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:0;margin:12px 0;border-block:1px solid var(--io-line);background:white}
#app #agenda .agenda-status .card{border:none;padding:8px 12px!important;background:transparent;box-shadow:none;border-radius:0!important;min-height:0}
#app #agenda .agenda-status .card strong{font-size:20px}
#app #agenda .agenda-status .card span{font-size:13px;color:var(--io-muted)}
#app #agenda .agenda-toolbar button.secondary{color:var(--io-color-brand)}
@media(max-width:640px){
 #app #agenda .agenda-status{grid-template-columns:repeat(2,minmax(0,1fr))}
 #app .io-phase1-content .io-list-tools{grid-template-columns:1fr 1fr!important}
 #app .io-phase1-content .io-list-tools :is(label,span){grid-column:1/-1}
 #app .io-phase1-content .io-list-tools span{order:1;padding:0}
 #app .io-phase1-content .io-list-tools button{order:2}
}
body.auth-ready #app .io-phase1-content button.secondary{background:#fff;color:var(--io-color-brand);border:1px solid var(--io-input-line);box-shadow:none;font-size:14px}
body.auth-ready #app .io-phase1-content button.secondary:hover:not(:disabled){background:var(--io-row-hover);border-color:var(--io-color-brand)}
body.auth-ready #app .io-phase1-content button[disabled]{cursor:not-allowed;opacity:.6}
body.auth-ready #app .io-phase1-content :is(.io-filter-line,.standard-list-toolbar,.workspace-toolbar,.allocation-toolbar,.io-leads-toolbar,.io-list-tools){gap:12px;align-items:end;min-width:0}
body.auth-ready #app .io-phase1-content :is(.io-filter-line,.standard-list-toolbar){display:flex!important;flex-flow:row wrap!important;margin:0 0 16px}
body.auth-ready #app .io-phase1-content :is(.io-filter-line,.standard-list-toolbar)>label{display:grid;flex:1 1 160px;min-width:0;gap:4px}
body.auth-ready #app .io-phase1-content :is(.io-filter-line,.standard-list-toolbar)>label:first-child{flex-grow:2}
body.auth-ready #app .io-phase1-content :is(.io-filter-line,.standard-list-toolbar,.io-list-tools) :is(input,select){width:100%;height:40px;flex:none!important;margin:0}
body.auth-ready #app .io-phase1-content :is(.io-filter-line,.standard-list-toolbar)>button{flex:0 0 auto!important;margin:0}
body.auth-ready #app .io-phase1-content .io-entry-panel:not(:has(.io-entry-body:not([hidden]))){border:0;background:none;padding:0!important;box-shadow:none;margin:0 0 16px}
#app .io-entry-bar[hidden],#app .io-entry-body[hidden],#app .io-entry-bar:has([hidden]),#app .io-entry-bar [hidden]{display:none!important}
#app .io-entry-bar{display:flex;justify-content:flex-end}
#app .io-entry-body{max-width:960px;min-width:0}
#app .io-entry-body h2{margin:0 0 16px}
#app .io-entry-body form>button[type=submit],#app .io-entry-body form>button:not([type]){justify-self:start;align-self:end}
#app .io-entry-actions{display:flex;flex-wrap:wrap;gap:8px;align-items:center;grid-column:1/-1;margin-top:12px}
#app .io-entry-actions button{margin:0}
#app #contracts>.io-entry-bar{margin:0 0 16px}
#app #allocations .allocation-view-tabs button{background:transparent;color:var(--io-muted);border:0;border-radius:0;padding:8px}
#app #allocations .allocation-view-tabs button[aria-pressed=true]{color:#075943;background:#e6f4ef;box-shadow:inset 0 -2px var(--io-color-brand)}
#app #allocations .allocation-management{gap:12px}
#app #allocations .allocation-management:not(:has(.io-entry-body:not([hidden]))){background:transparent;border:0;padding:0!important}
#app .io-phase1-content .io-entry-body .io-entry-actions button{margin:0}
#app .io-entry-body form:not(.form-grid)>button:last-child{margin-top:16px}
#app .io-entry-body form label:has(>input[type=hidden]:only-of-type):not(:has(select)){align-self:center}
#app .io-phase1-content .io-records{min-width:0!important;width:100%;border-collapse:collapse}
#app .io-phase1-content .io-records :is(th,td){font-size:14px;line-height:20px;padding:12px!important;border:0;border-bottom:1px solid var(--io-line);vertical-align:middle}
#app .io-phase1-content .io-records th{color:var(--io-muted);background:#edf4f1;padding-block:4px!important}
#app .io-phase1-content .io-records .io-sort{font-weight:600;color:var(--io-ink);min-height:36px;padding:0;background:transparent}
#app .io-phase1-content .io-records .io-sort:hover{text-decoration:underline;text-underline-offset:4px}
#app .io-phase1-content .io-records tr:is(:hover,:focus-within) td{background:var(--io-row-hover)}
#app .io-phase1-content .io-list-tools{padding:0 0 12px;display:flex;flex-wrap:wrap}
#app .io-list-tools [role=status]{padding-block:8px;color:var(--io-muted);font-size:13px;font-variant-numeric:tabular-nums}
#app .io-phase1-content .io-list-tools .io-mobile-order{display:none}
#app .io-list-tools [hidden]{display:none!important}
#app .io-phase1-content :is(.table-wrap,.io-table-scroll):has(.io-records){border:none;box-shadow:none;padding:0;border-radius:0}
#app #customerList .customer-actions-menu{position:relative}
#app #customerList .customer-actions-menu summary{cursor:pointer;min-height:40px;padding:8px;color:var(--io-color-brand);font-weight:600}
#app #customerList .customer-actions-list{display:grid;gap:4px;min-width:0;width:100%}
#app #customerList .customer-actions-list button{white-space:normal;overflow-wrap:anywhere;min-width:0;font-size:14px;text-align:left}
#app #catalogWorkspace .workspace-grid:has(>.io-entry-panel){grid-template-columns:minmax(0,1fr)!important;gap:0}
#app #catalogWorkspace .workspace-kpi{display:grid;grid-template-columns:repeat(3,minmax(0,1fr))!important;gap:0!important;background:white;border-block:1px solid var(--io-line);margin-block:16px}
#app #catalogWorkspace .workspace-kpi>div{padding:12px!important;min-width:0;border:0;border-radius:0;box-shadow:none}
#app #catalogWorkspace .workspace-kpi>div+div{border-left:1px solid var(--io-line)}
#app #catalogWorkspace .workspace-kpi strong{font-size:22px}
#app #catalogWorkspace .workspace-tabs{display:flex;gap:4px;flex-wrap:wrap;margin-bottom:16px}
#app #catalogWorkspace .workspace-tabs button{font:600 14px/20px var(--io-font-family);background:none;color:var(--io-muted);padding:8px;border:none;border-radius:0}
#app #catalogWorkspace .workspace-tabs button:is(.active,[aria-selected=true],[aria-pressed=true]){background:#e3f3ee;color:#075943;box-shadow:inset 0 -2px var(--io-color-brand)}
#app .io-phase1-content :is(.empty,.io-empty,.workspace-empty,.loading){background:transparent;border:0;color:var(--io-muted);padding:20px 12px;font-size:14px;text-align:left;line-height:1.5}
#app .io-phase1-content :is(.notice,.io-save-error,.io-edit-note):empty{display:none}
#app .io-phase1-content .io-save-error:not(:empty){padding:8px 12px;background:#fff3f1;border-left:3px solid var(--io-color-danger)}
@media(max-width:680px){
 body.auth-ready #app .io-phase1-content :is(.io-filter-line,.standard-list-toolbar,.workspace-toolbar,.allocation-toolbar,.io-list-tools,.form-grid,.io-form-grid){display:grid!important;grid-template-columns:minmax(0,1fr)!important;gap:12px}
 body.auth-ready #app .io-phase1-content :is(.io-filter-line,.standard-list-toolbar,.workspace-toolbar,.allocation-toolbar,.io-list-tools)>*{min-width:0!important;width:100%;margin:0}
 body.auth-ready #app .io-phase1-content .io-entry-bar button,body.auth-ready #app .io-entry-body .io-entry-actions button,#app .io-entry-body .io-entry-cancel{width:100%;min-height:44px}
 body.auth-ready #app .io-phase1-content :is(.io-filter-line,.standard-list-toolbar,form,.io-list-tools) :is(input:not([type=hidden],[type=checkbox],[type=radio]),select,textarea){font-size:16px;min-height:44px!important}
 #app #catalogWorkspace .workspace-kpi>div{padding:8px!important;display:flex;flex-direction:column;justify-content:space-between}
 #app #catalogWorkspace .workspace-kpi .muted{font-size:12px;overflow-wrap:anywhere}
 #app #catalogWorkspace .workspace-tabs{display:grid;grid-template-columns:1fr 1fr}
 #app #catalogWorkspace .workspace-tabs button{height:auto;white-space:normal;min-height:44px}
}
@media(max-width:640px){
 #app .io-phase1-content .io-list-tools .io-mobile-order{display:grid}
 #app .io-phase1-content .io-records tr:has(>th){position:absolute;clip-path:inset(50%);width:1px;height:1px;padding:0;overflow:hidden}
 #app .io-phase1-content .io-records .io-sort{display:none}
 #app .io-phase1-content .io-records tr:not([hidden]):has(td){padding:12px 0;border-bottom:1px solid var(--io-line)}
 #app .io-phase1-content .io-records td{align-items:center;padding:6px 0!important;border:none;background:transparent}
 #app .io-phase1-content .io-records td::before{font-size:13px;line-height:20px}
 #app .io-records td select{width:100%;min-width:0}
 #app .io-records td:has(.customer-actions-menu){display:block}
 #app .io-records td:has(.customer-actions-menu)::before{display:none}
}

/* Shared working surfaces and action hierarchy */
body.auth-ready #app .io-phase1-content section:not(#account) :is(.io-page-header,.agenda-head){margin:0 0 16px!important;gap:12px!important}
body.auth-ready #app .io-phase1-content section:not(#account) h1{font-size:clamp(22px,2vw,26px)!important;line-height:1.24!important;margin:0!important}
body.auth-ready #app .io-phase1-content .io-heading-row{display:flex!important;align-items:center;flex-wrap:wrap;gap:8px 12px;margin:0}
body.auth-ready #app .io-phase1-content .io-heading-row :is(.io-entry-bar,.iso-actions),#app .io-heading-row [data-model-shortcut]{margin:0 0 0 auto!important}
#app .io-heading-row [data-model-shortcut]:not([hidden])+.iso-actions{margin-left:0!important}
body.auth-ready #app .io-phase1-content :is(.io-heading-row,.io-page-header,.agenda-head)+p.muted,
body.auth-ready #app .io-phase1-content :is(.agenda-head,.io-page-header) p:not(.eyebrow){font-size:14px;line-height:20px;margin:4px 0 16px!important}
#app .io-phase1-content .io-entry-panel:not(:has(.io-entry-bar)):has(>.io-entry-body[hidden]):not(:has(.error:not(:empty),.notice:not(:empty))){margin:0!important;padding:0!important}
#app #permissions :is(dt,dd)[hidden],#app #permissions p:empty{display:none!important}
body.auth-ready #app .io-phase1-content :is(.io-filter-line,.standard-list-toolbar,.io-leads-toolbar,.workspace-toolbar){
 gap:8px 12px!important;align-items:end;background:transparent!important;border:none!important;box-shadow:none!important;padding:0!important;margin:0 0 12px!important
}
body.auth-ready #app .io-phase1-content :is(.io-filter-line,.io-leads-toolbar,.io-entry-body,.io-form-grid,.form-grid) label{color:var(--io-ink);font-weight:600;font-size:13px}
#app .io-phase1-content :is(.io-entry-body,.io-drawer-body) fieldset{min-width:0}
#app .io-phase1-content :is(.io-entry-body,.io-drawer-body) legend{color:var(--io-ink);font-weight:600}
body.auth-ready #app .io-phase1-content :is(.io-records,.io-leads-table) th{background:#e8f1ef!important;color:var(--io-ink)!important}
body.auth-ready #app .io-phase1-content :is(.io-records,.io-leads-table) tr:hover td{background:#f1f8f6!important}
body.auth-ready #app .io-phase1-content :is(.io-records,.io-leads-table) td{overflow-wrap:anywhere;white-space:normal;font-variant-numeric:tabular-nums}
body.auth-ready #app .io-phase1-content .io-list-tools{padding:4px 0 8px;gap:8px}
@media(min-width:801px){
 #app #io-phase1-nav .io-phase1-nav-group{gap:0;margin-bottom:8px}
 #app #io-phase1-nav .io-phase1-nav-group:has([aria-current=page]) h3{color:#88efc7!important}
 #app #io-phase1-nav .io-phase1-nav-group button[data-section]{min-height:32px!important;padding:6px 8px!important}
 body.auth-ready #app .io-phase1-content{padding-top:16px!important}
 body.auth-ready #app .io-phase1-content :is(.io-records,.io-leads-table) :is(th,td){padding:8px 10px!important;font-size:14px!important;line-height:20px!important}
 body.auth-ready #app .io-phase1-content :is(.io-records,.io-leads-table) :is(.io-sort,summary){min-height:32px!important;padding:4px 0!important}
 body.auth-ready #app .io-phase1-content :is(.io-filter-line,.io-leads-toolbar,.io-page-header,.io-heading-row,.standard-list-toolbar) :is(button,input,select):not(.io-help-button){height:38px!important;min-height:38px!important;padding-block:6px!important}
 body.auth-ready #app .io-phase1-content .io-leads-toolbar{grid-template-columns:2fr repeat(3,minmax(110px,1fr))!important}
 body.auth-ready #app .io-phase1-content .io-leads-toolbar .io-search{grid-column:auto!important}
}
@media(max-width:800px){
 #app .io-heading-row :is(.io-entry-bar,.iso-actions){flex:1 0 100%}
 #app .io-heading-row :is(.io-entry-bar,.iso-actions) button{width:100%}
 #app .io-heading-row [data-model-shortcut]{width:100%;order:2}
 body.auth-ready #app .io-phase1-content .io-leads-toolbar{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important}
 body.auth-ready #app .io-phase1-content .io-leads-toolbar .io-search{grid-column:auto!important}
 body.auth-ready #app .io-phase1-content .io-leads-toolbar :is(input,select){min-width:0;width:100%;font-size:16px}
}

body.auth-ready #app .io-phase1-content :is(.agenda-head,.io-page-header) p.muted{margin:4px 0 0!important}
#app .agenda-head .eyebrow{display:none}
#app .io-phase1-content .agenda-status>.card{display:flex!important;align-items:center;gap:8px;padding:8px!important;min-height:0!important}
#app .io-phase1-content .agenda-status>.card strong{font-size:16px;line-height:20px}
#app .io-phase1-content .agenda-status>.card span{margin:0;font-size:13px}
#app .io-phase1-content .agenda-status{gap:8px!important}
#app .io-phase1-content .agenda-status>.card:has(#agendaOverdueCount:not(:empty)){border-left:2px solid var(--io-line)}
#app .io-heading-row .io-help-button{margin:0!important}
#app .io-phase1-content .io-leads-toolbar .io-search input{padding-inline:8px!important}
</style><script id="integral-form-list-behavior">(()=>{
  const root=()=>document.querySelector('#app');
  const readableName=field=>{const name=String(field.getAttribute('aria-label')||field.getAttribute('placeholder')||field.name||'Campo').trim();const labels={companyName:'Empresa',contactName:'Contato',legalName:'Razão social ou nome',tradeName:'Nome fantasia',taxId:'CNPJ ou documento',email:'E-mail',phone:'Telefone',description:'Descrição',notes:'Observações',search:'Busca',status:'Status'};return labels[field.name]||name.replace(/([a-z])([A-Z])/g,'$1 $2').replace(/^./,value=>value.toUpperCase())};
  let fieldSeq=0;
  const enhanceForms=()=>root()?.querySelectorAll('form').forEach(form=>{
    if(form.dataset.ioEnhanced==='true')return;
    form.dataset.ioEnhanced='true';
    form.querySelectorAll('input,select,textarea').forEach(field=>{
      if(field.type==='hidden'||field.type==='checkbox'||field.type==='radio')return;
      if(!field.labels?.length&&!field.hasAttribute('aria-labelledby')&&!['submit','button','reset','image'].includes(field.type)){
        const title=readableName(field);
        const label=document.createElement('label');
        field.id||='io-control-'+(++fieldSeq);
        label.htmlFor=field.id;
        label.textContent=title+(field.required?' *':'');
        field.before(label);
      }
      if(field.required){
        field.setAttribute('aria-required','true');
        const caption=field.labels?.[0];
        if(caption && !caption.textContent.includes('*')){
          const text=[...caption.childNodes].find(node=>node.nodeType===3&&node.textContent.trim());
          if(text)text.textContent=text.textContent.trimEnd()+' *';
        }
      }
      if(field.type==='email'&&!field.autocomplete)field.autocomplete='email';
      if(field.type==='password'&&!field.autocomplete)field.autocomplete='current-password';
    });
  });
  const enhanceTables=()=>root()?.querySelectorAll('table').forEach(table=>{
    table.querySelectorAll('thead th,tbody > tr:first-child th').forEach(th=>{if(!th.scope)th.scope='col'});
    if(table.closest('.table-wrap,.io-table,.io-leads-table-wrap,.workspace-table,.io-table-scroll'))return;
    const parent=table.parentElement;if(!parent||parent.classList.contains('card')){const wrap=document.createElement('div');wrap.className='io-table-scroll';wrap.tabIndex=0;table.parentNode?.insertBefore(wrap,table);wrap.append(table)}
  });
  const start=()=>{const scan=()=>{enhanceForms();enhanceTables()};scan();new MutationObserver(records=>{if(records.some(record=>Array.from(record.addedNodes).some(node=>node.nodeType===1&&(node.matches('form,table,tr,th')||node.querySelector('form,table,tr,th')))))scan()}).observe(document.body,{childList:true,subtree:true});window.addEventListener('integralone:logout-start',()=>document.querySelectorAll('form[data-io-enhanced]').forEach(form=>form.removeAttribute('data-io-dirty')))};
  if(document.body)start();else window.addEventListener('DOMContentLoaded',start,{once:true});
})();</script>`;
