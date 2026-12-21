// Visual system consolidated with unslop by @heydamir.
export const canonicalDesignSystem = `<style id="integral-design-system-canonical">
:root{--io-font-family:Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;--io-color-bg:#f6f8f9;--io-color-surface:#fff;--io-color-surface-subtle:#eef3f5;--io-color-border:#d6e0e4;--io-color-border-strong:#b4c5cc;--io-color-text:#122b35;--io-color-text-muted:#536b74;--io-color-text-subtle:#71858c;--io-color-brand:#155e75;--io-color-brand-hover:#0f4f62;--io-color-accent:#159957;--io-color-focus:#0e7490;--io-color-danger:#a52219;--io-radius-control:8px;--io-radius-card:12px;--io-radius-panel:16px;--io-control-height:40px;--io-sidebar-width:240px;--io-topbar-height:56px;--io-content-max:1440px;--io-shadow-card:0 1px 2px rgba(18,43,53,.06);--io-focus-ring:0 0 0 3px rgba(14,116,144,.22)}
*,*::before,*::after{box-sizing:border-box}body:not(.auth-shell){font-family:var(--io-font-family);background:var(--io-color-bg);color:var(--io-color-text)}body:not(.auth-shell) button,body:not(.auth-shell) input,body:not(.auth-shell) select,body:not(.auth-shell) textarea{font:inherit}body:not(.auth-shell) h1,body:not(.auth-shell) h2,body:not(.auth-shell) h3{color:var(--io-color-text);font-weight:600;letter-spacing:normal}body:not(.auth-shell) h1{font-size:clamp(28px,3vw,36px);line-height:1.2}body:not(.auth-shell) h2{font-size:22px;line-height:1.3}body:not(.auth-shell) h3{font-size:16px;line-height:1.4}body:not(.auth-shell) .muted{color:var(--io-color-text-muted)}
body:not(.auth-shell) button,body:not(.auth-shell) .btn{min-height:40px;border-radius:var(--io-radius-control);font-weight:600;transition:background-color .16s ease,border-color .16s ease,color .16s ease,box-shadow .16s ease}body:not(.auth-shell) button:not(.secondary):not(.danger):not(.btn-secondary):not(.btn-danger):where(:not([data-account-section],.io-phase1-topbar button,.io-phase1-nav button)){background:var(--io-color-brand);border-color:var(--io-color-brand);color:#fff}body:not(.auth-shell) button:not(:disabled):hover,body:not(.auth-shell) .btn:not(:disabled):hover{background:var(--io-color-brand-hover);border-color:var(--io-color-brand-hover)}body:not(.auth-shell) button.secondary,body:not(.auth-shell) .btn-secondary{background:var(--io-color-surface);border:1px solid var(--io-color-border-strong);color:var(--io-color-brand)}body:not(.auth-shell) button.secondary:not(:disabled):hover,body:not(.auth-shell) .btn-secondary:not(:disabled):hover{background:var(--io-color-surface-subtle);border-color:var(--io-color-brand)}body:not(.auth-shell) button.danger,body:not(.auth-shell) .btn-danger{background:var(--io-color-danger);border-color:var(--io-color-danger);color:#fff}
body:not(.auth-shell) button:focus-visible,body:not(.auth-shell) a:focus-visible,body:not(.auth-shell) input:focus-visible,body:not(.auth-shell) select:focus-visible,body:not(.auth-shell) textarea:focus-visible{outline:2px solid var(--io-color-focus);outline-offset:2px;box-shadow:var(--io-focus-ring)}body:not(.auth-shell) button:disabled{opacity:.55;cursor:not-allowed}body:not(.auth-shell) input,body:not(.auth-shell) select,body:not(.auth-shell) textarea{min-height:40px;border:1px solid var(--io-color-border-strong);border-radius:var(--io-radius-control);background:var(--io-color-surface);color:var(--io-color-text);padding:8px 12px}body:not(.auth-shell) textarea{min-height:96px;line-height:1.45;resize:vertical}body:not(.auth-shell) input::placeholder,body:not(.auth-shell) textarea::placeholder{color:var(--io-color-text-subtle)}
body:not(.auth-shell) .card,body:not(.auth-shell) .workspace-card,body:not(.auth-shell) .table-wrap{border:1px solid var(--io-color-border);border-radius:var(--io-radius-card);background:var(--io-color-surface);box-shadow:var(--io-shadow-card)}body:not(.auth-shell) .card{padding:24px}body:not(.auth-shell) table{width:100%;border-collapse:collapse;background:var(--io-color-surface)}body:not(.auth-shell) th,body:not(.auth-shell) td{padding:12px 16px;border-bottom:1px solid var(--io-color-border);text-align:left;vertical-align:middle}body:not(.auth-shell) th{color:var(--io-color-text-muted);font-size:12px;font-weight:600;white-space:nowrap}body:not(.auth-shell) td{font-size:14px}body:not(.auth-shell) .badge,body:not(.auth-shell) .io-status{min-height:24px;padding:2px 8px;border-radius:6px;font-size:12px;font-weight:600}body:not(.auth-shell) .tabs{gap:4px;border-bottom:1px solid var(--io-color-border)}body:not(.auth-shell) .tabs button{min-height:40px;border:0;border-bottom:2px solid transparent;border-radius:0;background:transparent;color:var(--io-color-text-muted)}body:not(.auth-shell) .tabs button.active,body:not(.auth-shell) .tabs button[aria-selected="true"]{background:transparent;color:var(--io-color-brand);border-bottom-color:var(--io-color-brand)}body:not(.auth-shell) .empty-state{min-height:128px;padding:24px;border:1px dashed var(--io-color-border-strong);border-radius:var(--io-radius-card);background:var(--io-color-surface-subtle);color:var(--io-color-text-muted)}body:not(.auth-shell) .skeleton{background:var(--io-color-surface-subtle);animation:none}body:not(.auth-shell) .modal,body:not(.auth-shell) .drawer{background:rgba(18,43,53,.38)}body:not(.auth-shell) .modal>*,body:not(.auth-shell) .drawer>*{border-radius:var(--io-radius-panel);box-shadow:0 12px 32px rgba(18,43,53,.16)}body:not(.auth-shell) .toast{border-radius:var(--io-radius-control);box-shadow:0 8px 24px rgba(18,43,53,.16)}
body:not(.auth-shell) .io-phase1-sidebar{width:var(--io-sidebar-width);background:var(--io-color-text)}body:not(.auth-shell) .io-phase1-sidebar .sidebar-logo{padding:16px 8px 24px}body:not(.auth-shell) .io-phase1-nav-group button{min-height:36px;padding:8px 10px;border-radius:var(--io-radius-control);font-size:14px}body:not(.auth-shell) .io-phase1-nav-group h3,body:not(.auth-shell) .io-shell-nav-group-title{font-size:11px;letter-spacing:.04em}body:not(.auth-shell) .io-phase1-main{width:calc(100% - var(--io-sidebar-width));margin-left:var(--io-sidebar-width);min-width:0}body:not(.auth-shell) .io-phase1-topbar{height:var(--io-topbar-height);padding:0 24px;background:var(--io-color-surface);backdrop-filter:none}body:not(.auth-shell) .io-phase1-content{width:min(calc(100% - 48px),var(--io-content-max));padding:32px 0 48px;min-width:0}body:not(.auth-shell) .io-phase1-content>*,body:not(.auth-shell) .io-phase1-content section,body:not(.auth-shell) .io-phase1-content .card,body:not(.auth-shell) .io-phase1-content .workspace-card{min-width:0;max-width:100%}body:not(.auth-shell) .modal>*,body:not(.auth-shell) .drawer>*{width:min(100%,720px);max-width:calc(100vw - 32px);max-height:calc(100dvh - 32px);overflow:auto}body:not(.auth-shell) .drawer>*{max-width:min(560px,calc(100vw - 16px))}
@media(max-width:800px){body:not(.auth-shell) .io-phase1-content{width:min(calc(100% - 32px),var(--io-content-max));padding-top:24px}body:not(.auth-shell) .io-phase1-topbar{padding-inline:16px}body:not(.auth-shell) .io-tenant-switcher{min-width:0;max-width:46vw}body:not(.auth-shell) .io-tenant-trigger{min-width:0;width:100%}body:not(.auth-shell) .card{padding:16px}body:not(.auth-shell) th,body:not(.auth-shell) td{padding:10px 12px}}
@media(max-width:520px){body:not(.auth-shell) .io-phase1-content{width:calc(100% - 24px);padding-top:16px;padding-bottom:32px}body:not(.auth-shell) .io-phase1-topbar{padding-inline:12px}body:not(.auth-shell) .io-tenant-switcher{max-width:48vw;margin-right:4px}body:not(.auth-shell) .io-tenant-trigger{padding-inline:8px}body:not(.auth-shell) .io-tenant-trigger small{font-size:10px}body:not(.auth-shell) .io-phase1-content h1{font-size:24px;overflow-wrap:anywhere}body:not(.auth-shell) .io-phase1-content .row{align-items:stretch}body:not(.auth-shell) .io-phase1-content .row>*{min-width:0;max-width:100%}body:not(.auth-shell) .modal>*,body:not(.auth-shell) .drawer>*{max-width:calc(100vw - 16px);max-height:calc(100dvh - 16px)}}
@media(prefers-reduced-motion:reduce){body:not(.auth-shell) *,body:not(.auth-shell) *::before,body:not(.auth-shell) *::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}}
/* Shared layout for the shell, legacy modules and customer portal. */
:root{--io-radius-card:8px;--io-radius-panel:12px;--io-shadow-card:none;--io-color-text-subtle:#536b74}
body{font-family:var(--io-font-family);line-height:1.5}
body.auth-ready #app .io-phase1-content section.active:not([hidden]){
  width:100%!important;min-width:0;margin:0 auto!important;padding:0 0 24px!important;
}
body.auth-ready #app .io-phase1-content h1{font-size:28px!important;line-height:1.25;font-weight:600;letter-spacing:-.02em;color:var(--io-ink);margin:0}
#app .io-heading-row{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin:0 0 8px}
body #app .io-heading-row .io-help-button{width:auto!important;height:auto!important;min-height:36px!important;padding:4px 8px!important;border:0!important;background:transparent!important;box-shadow:none!important;color:#155e75!important;text-decoration:underline;text-underline-offset:4px;margin:0}
#app .io-phase1-content .io-page-description{max-width:72ch;margin:4px 0 20px!important;padding:0!important;border:none!important;background:none!important;color:var(--io-color-text-muted)}
body #app .io-process{display:flex;flex-wrap:wrap;gap:4px 16px;margin:0 0 20px}
body #app .io-process .io-process-step{border:0;background:none;padding:0;min-height:24px;font-size:14px;color:#415f6b}
body #app .io-phase1-content :is(.card,.workspace-card,.table-wrap),body .card{border-radius:8px!important;box-shadow:none!important}
body #app .io-phase1-nav-group h3{font-size:12px!important;font-weight:600;text-transform:none!important;letter-spacing:normal!important;color:#c3d6db!important;margin:16px 8px 4px!important}
body #app .io-phase1-nav-group button{gap:8px!important;line-height:20px;min-height:36px!important;padding:8px!important;border-radius:6px!important}
body #app .io-phase1-nav-group button svg{width:16px;height:16px;flex:none}
body #app .io-phase1-content :is(.table-wrap,.form-grid,.row,form,fieldset){max-width:100%;min-width:0}
body #app .io-phase1-content .table-wrap{overflow-x:auto;overscroll-behavior-inline:contain}
body #app .io-phase1-content :is(td,th){text-align:start;line-height:1.45;overflow-wrap:anywhere;font-size:14px;font-variant-numeric:tabular-nums}
body #app .io-phase1-content th{background:#eff4f6;color:#294b57;text-transform:none;letter-spacing:normal}
body #app .io-phase1-content :is(label,form button,.notice,.error,.empty,.loading){font-size:14px;line-height:1.5;overflow-wrap:anywhere}
body #app .io-phase1-content :is(input:not([type=checkbox],[type=radio]),textarea,select){min-width:0;max-width:100%;border-radius:6px!important;font:inherit}
body #app .io-phase1-content :is(.notice,.error,.loading,.empty):not(:empty){padding:12px 16px!important;border-radius:6px!important;min-height:0!important;font-style:normal}
body #app .io-phase1-content .notice:empty{margin:0!important;padding:0!important;min-height:0!important;border:none!important}
body :is(dialog,.drawer,.modal){max-width:100vw;max-height:100dvh;overflow:auto;overscroll-behavior:contain}
body :is(button,input,select,textarea,a,[tabindex]):focus-visible{outline:2px solid #08718b!important;outline-offset:2px!important;box-shadow:0 0 0 2px white!important}
body button:disabled{cursor:not-allowed}
body #app #permissions dl{display:grid;grid-template-columns:minmax(110px,1fr) 3fr;margin:0;white-space:normal;font:400 14px/1.5 var(--io-font-family)}
#permissions :is(dt,dd){margin:0;padding:12px 4px;border-bottom:1px solid var(--io-color-border);overflow-wrap:anywhere}
#permissions dt{font-weight:600}
body #app #account .io-account-hero{background:#103746!important;border-radius:8px!important;padding:16px 20px!important;box-shadow:none!important}
body #app #agenda .agenda-main{width:100%;min-width:0;grid-column:-2/-1}
body #app #agenda .agenda-sidebar{width:100%;min-width:0}
body #app #agenda .agenda-toolbar{display:flex!important;flex-wrap:wrap;gap:8px!important;align-items:end}
body #app #agenda .agenda-toolbar label{flex:1 1 136px;min-width:0;max-width:100%}
body #app #agenda .agenda-toolbar .period-nav{flex:1 0 100%;display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:start}
body #app #agenda .period-title{flex:1 1 140px;min-width:0}
body #app #agenda .agenda-toolbar :is(input,select){width:100%}
body #app #agenda .agenda-toolbar :is(#agendaMobileSidebarButton,#agendaA4HelpButton){width:auto;min-width:max-content;padding:8px 12px}
body #app #agenda .agenda-status .card{margin:0!important;padding:8px 12px!important;display:flex;flex-direction:column;align-items:start;min-height:0!important}
body #app #agenda .agenda-status strong{font-size:20px}
body #app #agenda .agenda-status span{font-size:14px}
body #app #agenda .agenda-board{min-width:0;max-width:100%;overflow:auto}
@media(max-width:1100px){body #app #agenda .agenda-status{grid-template-columns:repeat(2,minmax(0,1fr))!important}}
@media(max-width:900px){
 body #app #agenda .agenda-layout{display:flex!important;flex-direction:column}
 body #app #agenda .agenda-sidebar.agenda-mobile-open{position:static!important;display:block!important;height:auto!important;box-shadow:none}
 body #app #agenda .agenda-toolbar .agenda-views{display:none!important}
}
@media(max-width:600px){
 body #app .io-phase1-content .form-grid{grid-template-columns:minmax(0,1fr)!important}
 body #app .io-phase1-content .form-grid>*{grid-column:1!important}
 body #app .io-phase1-content :is(input,textarea,select){font-size:16px!important}
 body #app .io-phase1-content .card{padding:16px!important}
 body #app #permissions dl{grid-template-columns:1fr}
 #permissions dt{border:none;padding-bottom:0}
 #permissions dd{padding-top:4px}
}
body #app #account .io-account-hero :is(h2,p){color:white!important}
body #app #agenda #agendaMiniCalendar{table-layout:fixed!important;min-width:0!important;width:100%!important}
body #app #agenda #agendaMiniCalendar :is(td,th,button){padding:0!important;text-align:center!important;min-width:0!important;width:auto!important;font-size:12px!important;line-height:24px!important;height:28px!important;min-height:24px!important;white-space:nowrap}
body #app #agenda #agendaMiniCalendar button{width:100%!important}
body #app #agenda .agenda-sidebar .table-wrap{padding:0!important;min-width:0!important}
body #app #agenda #agendaSidebarCreate{display:none!important}
body #app #agenda .agenda-toolbar #agendaA4HelpButton{display:inline-flex!important;width:auto!important}
body #app #agenda .agenda-toolbar .agenda-views{display:none!important}
body #app #agenda .agenda-sidebar .agenda-calendar-filter{display:flex!important;align-items:center;gap:8px}
body #app #agenda .agenda-sidebar input[type=checkbox]{width:18px!important;min-width:18px!important;height:18px!important;min-height:18px!important;margin:0;accent-color:var(--io-color-brand)}
body #app #security details{padding:8px 0;border-bottom:1px solid var(--io-color-border)}
body #app #security summary{cursor:pointer;overflow-wrap:anywhere}
body #app #security pre{white-space:pre-wrap;overflow-wrap:anywhere}
body #app #agenda .agenda-toolbar #agendaMobileSidebarButton[hidden]{display:none!important}
@media(max-width:600px){
 body.auth-shell .phase1-auth-heading{font-size:24px!important}
 body.auth-shell :is(input,select){font-size:16px!important}
 body #app .io-heading-row{flex-wrap:nowrap;justify-content:space-between}
 body #app .io-heading-row h1{min-width:0;overflow-wrap:anywhere}
}
body #app #agenda #agendaBoard .agenda-day-head.today > strong{color:#fff!important;background:#15566a!important}
/* As colunas seguem os dias renderizados, inclusive após redimensionar a janela. */
#app #agenda #agendaBoard:has(.agenda-time-shell){overflow:auto}
#app #agenda #agendaBoard .agenda-time-shell{--io-days:1;min-width:0!important}
#app #agenda #agendaBoard .agenda-time-shell:has(.agenda-time-header>.agenda-day-head:nth-child(4)){--io-days:3;min-width:350px!important}
#app #agenda #agendaBoard .agenda-time-shell:has(.agenda-time-header>.agenda-day-head:nth-child(8)){--io-days:7;min-width:750px!important}
#app #agenda #agendaBoard .agenda-time-shell :is(.agenda-time-header,.agenda-all-day,.agenda-time-body){grid-template-columns:60px repeat(var(--io-days),minmax(0,1fr))!important}
body #app #agenda #agendaBoard:focus-visible{outline:2px solid #12556a;outline-offset:-2px}
/* Navigation and workspace share one gutter, control scale and icon family. */
body.auth-ready{--io-sidebar-width:220px;--io-gutter:28px;--io-color-brand:#096550;--io-color-brand-hover:#074e40;--io-color-focus:#08705c;--io-radius-control:6px;--io-line:#dbe5e3;--io-ink:#15352f;--io-muted:#506861;--io-paper:#f5f8f7;--io-content-max:1360px;background:var(--io-paper);font-size:14px}
body.auth-ready #app,body.auth-ready .io-phase1-main{background:var(--io-paper)}
:root{--io-brand-panel:#103831}
body.auth-shell #auth{--io-color-brand-800:var(--io-brand-panel);--io-color-brand-700:#096550}
body.auth-ready #io-phase1-sidebar{background:var(--io-brand-panel);box-shadow:none;border:0;padding:0 8px 12px!important}
#io-phase1-sidebar .sidebar-logo{height:56px;flex:none;justify-content:center;overflow:hidden;padding:0!important;margin:0;border-bottom:1px solid #30544c}
#io-phase1-sidebar .sidebar-logo img{width:160px;max-width:100%;max-height:52px;height:auto;flex:none;object-fit:contain}
#io-phase1-nav.io-phase1-nav{display:block;width:100%!important;max-width:100%;min-width:0;border:0;margin:0;padding:12px 0;gap:0;scrollbar-width:thin;scrollbar-color:#487068 transparent}
#io-phase1-nav .io-phase1-nav-group{width:100%;min-width:0;margin:0 0 12px;padding:0;border:0}
#io-phase1-nav .io-phase1-nav-group h3{margin:0 8px 4px!important;font:600 12px/20px var(--io-font-family);letter-spacing:normal;color:#a5c9bf}
#io-phase1-nav .nav-group-buttons{display:grid;grid-template-columns:minmax(0,1fr);width:100%;min-width:0;gap:2px;padding:0}
#io-phase1-nav button[data-section]{width:100%;display:flex;align-items:center;gap:8px;padding:8px;min-height:36px;border:none;border-radius:6px;font-size:14px;font-weight:400;line-height:20px;background:transparent;color:#eef6f4;box-shadow:none}
#io-phase1-nav button[data-section] svg{width:18px;height:18px;flex:none;color:#b8d9d1}
#io-phase1-nav button[data-section]:hover{background:#204b43}
#io-phase1-nav button[data-section].active{background:#29594e;color:white;font-weight:600;box-shadow:inset 3px 0 #55dcac}
#io-phase1-nav button.active svg{color:#75efc3}
#io-phase1-nav button:focus-visible{outline:2px solid white;outline-offset:-2px}
body.auth-ready #app .io-phase1-content{width:min(calc(100% - 2 * var(--io-gutter)),var(--io-content-max))!important;margin-inline:auto;padding:24px 0 40px!important}

body.auth-ready .io-phase1-topbar{display:flex;gap:16px;align-items:center;padding-inline:max(var(--io-gutter),calc((100% - var(--io-content-max))/2))!important;background:white;border-bottom:1px solid var(--io-line);box-shadow:none}
#app .io-phase1-topbar button:is(.io-tenant-trigger,.io-phase1-mobile-toggle,.io-phase1-user-trigger,.io-tenant-option,[data-user-logout]){background:transparent;color:var(--io-ink);border:none;box-shadow:none;border-radius:6px}
#app .io-phase1-topbar button:is(:hover,[aria-expanded=true],[data-active=true]){background:#e5f3ef;color:#075943}
#app .io-phase1-topbar svg,#account [data-account-section] svg{width:18px;height:18px;flex:none;stroke:currentColor;fill:none}
.io-path{display:flex;align-items:center;gap:8px;flex:1;min-width:0;color:var(--io-muted);font-size:13px}
.io-path strong{color:var(--io-ink);font-weight:600}
.io-path :is(span,strong){overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.io-path svg{color:#729088}
#app .io-tenant-switcher{margin:0;min-width:0;max-width:36%}
#app .io-tenant-trigger{display:flex;align-items:center;gap:8px;width:100%;min-width:0;padding:8px!important}
#app .io-tenant-trigger strong{min-width:0;font:600 14px/20px var(--io-font-family)}
#app .io-phase1-avatar{background:#daf0e9;color:#105747;font-size:14px}
#app .io-phase1-user{padding-left:16px;border-left:1px solid var(--io-line)}
#app .io-phase1-user-meta span{color:var(--io-muted)}
#app .io-tenant-option{min-height:44px;text-align:left;overflow-wrap:anywhere}
#app .io-tenant-option small{color:var(--io-muted)}
#app #account .io-page-header{margin:0 0 20px;gap:4px}
#app #account .io-page-header p{margin:4px 0 0;font-size:14px;color:var(--io-muted)}
#app #account .io-account-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,132px),1fr));gap:0;margin:0 0 24px;padding:0;background:white;border-block:1px solid var(--io-line);border-radius:0}
#app #account button:is(.io-account-card,.io-account-secondary-item){display:grid;grid-template-columns:20px 1fr auto;align-items:center;gap:8px 12px;min-width:0;margin:0;padding:16px 20px;border:0;border-radius:0;background:transparent;color:var(--io-ink);box-shadow:none;font:400 14px/20px var(--io-font-family);text-align:left;min-height:0}
#app #account button.io-account-card+button{border-left:1px solid var(--io-line)}
#app #account button[data-account-section] svg:first-child{color:var(--io-color-brand)}
#app #account button[data-account-section] svg:last-child{color:#58766e;grid-row:1;grid-column:-2}
#app #account button.io-account-card strong{grid-column:1/-1;font:600 30px/36px var(--io-font-family);font-variant-numeric:tabular-nums;color:var(--io-ink)}
#app #account .io-overview{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,1fr);gap:32px}
#app #account .io-overview>section:only-child{grid-column:1/-1}
#app #account .io-overview section{background:none;display:block;border:0;box-shadow:none;padding:0;margin:0}
#app #account .io-overview h2{font-size:18px!important;line-height:24px;margin:0;padding:0 0 12px;border-bottom:1px solid var(--io-line);color:var(--io-ink)}
#app #account .io-account-secondary-list{display:block}
#app #account button.io-account-secondary-item{grid-template-columns:20px 1fr auto 16px;min-height:52px;width:100%;border-bottom:1px solid var(--io-line);padding:12px 4px}
#app #account [data-account-section]:is(.io-account-card,.io-account-secondary-item):hover{background:#e1f1eb;color:#075943}
#app #account .io-schedule ul{padding:0;margin:0;list-style:none}
#app #account .io-schedule li{display:flex;align-items:center;gap:16px;min-height:52px;padding:12px 0;border-bottom:1px solid var(--io-line);overflow-wrap:anywhere}
#app #account .io-schedule time{color:var(--io-muted);font-size:13px;white-space:nowrap;font-variant-numeric:tabular-nums}
#app #account .io-schedule p{margin:16px 0 8px;color:var(--io-muted)}
#app #account .io-schedule button{display:inline-flex;align-items:center;gap:8px;background:none;border:0;padding:0;margin:8px 0;color:var(--io-color-brand);font-size:14px}
#app #account .io-schedule button:hover{text-decoration:underline}
@media(max-width:1100px){body.auth-ready{--io-gutter:20px;--io-sidebar-width:208px}#app #account button.io-account-card{padding:16px 12px;gap:8px}.io-path svg,.io-path strong{display:none}}
@media(max-width:800px){body.auth-ready{--io-gutter:16px}#io-phase1-nav button[data-section]{min-height:44px}#app .io-phase1-topbar{gap:8px}.io-path{display:none}#app .io-tenant-switcher{margin-right:auto;max-width:54%}#app .io-phase1-user{padding:0;border:0}#app .io-tenant-menu{position:fixed;top:56px;left:12px;right:12px;width:auto;max-width:none}#app .io-phase1-mobile-toggle{padding:8px;width:40px;flex:none}}
@media(min-width:801px) and (max-width:900px){#app #account .io-overview{grid-template-columns:1fr}}
@media(max-width:720px){#app #account .io-overview{grid-template-columns:1fr;gap:20px}#app #account .io-account-grid{grid-template-columns:repeat(2,minmax(0,1fr))}#app #account button.io-account-card:nth-child(odd){border-left:0}#app #account button.io-account-card:nth-child(n+3){border-top:1px solid var(--io-line)}#app #account button.io-account-card:last-child:nth-child(odd){grid-column:1/-1}#app #account button.io-account-card strong{font-size:24px;line-height:28px}#app #account button.io-account-card{padding:12px;gap:4px 8px;font-size:13px}#app #account .io-schedule li{display:grid;gap:4px}#app .io-phase1-user-meta{display:none}#app .io-tenant-switcher{max-width:unset;flex:1}#app .io-phase1-user-trigger{gap:0;padding:4px!important}#app .io-phase1-user-trigger svg,#app .io-tenant-trigger svg:first-child{display:none}#app .io-tenant-trigger strong{font-size:13px}body.auth-ready #app .io-phase1-content h1{font-size:24px!important}}
/* Client portal uses the same spacing, action and evidence controls. */
#portalApp,#portalLogin{--io-color-brand:#096550;--io-color-brand-hover:#074e40;--io-color-focus:#08705c;--io-radius-control:6px}
#portalApp .card,#portalLogin.card{box-shadow:none;border:1px solid #dbe5e3;border-radius:8px;padding:20px}
#portalApp h2,#portalLogin h2{font-size:18px;line-height:24px}
#portalApp form,#portalLogin form{display:grid;gap:16px}
#portalApp label,#portalLogin label{display:grid;gap:4px;font-size:13px;font-weight:600}
:is(#portalApp,#portalLogin) :is(input:not([type=checkbox],[type=radio]),textarea,select){width:100%;min-width:0;min-height:40px;font-size:16px;box-shadow:none;border:1px solid #9eb6b0;border-radius:6px;padding:8px}
#portalApp table{width:100%;min-width:0;table-layout:fixed}
#portalApp :is(td,th){white-space:normal;overflow-wrap:anywhere;text-align:left;padding:12px 8px}
#portalApp td button{max-width:100%;white-space:normal;overflow-wrap:anywhere}
@media(max-width:640px){#portalApp .card{padding:12px}#portalApp :is(td,th){padding:8px 4px;font-size:13px}#portalApp button{min-height:44px}}

/* Shared density and readable state surfaces */
body.auth-ready #io-phase1-sidebar #io-phase1-nav .io-phase1-nav-group{margin-bottom:10px!important;gap:2px!important}
body.auth-ready #io-phase1-sidebar #io-phase1-nav .io-phase1-nav-group h3{margin:0 8px 2px!important;font-size:12px!important;line-height:18px!important;color:#b5d6cd!important}
body.auth-ready #io-phase1-sidebar #io-phase1-nav .nav-group-buttons{gap:0!important}
body.auth-ready #io-phase1-sidebar #io-phase1-nav button[aria-current=page]{background:#d7f4e9!important;color:#094638!important;box-shadow:none!important}
body.auth-ready #io-phase1-sidebar #io-phase1-nav button[aria-current=page] svg{color:inherit}
body.auth-ready #io-phase1-sidebar #io-phase1-nav button[aria-current=page]:focus-visible{outline-color:#075943}
body.auth-ready #app .io-phase1-content section.active :is(.empty,.empty-state,.workspace-empty,.io-empty,.loading,[id$="List"]>p.muted:only-child){place-items:center start!important;
 min-height:0!important;padding:16px!important;background:#f4f8f7!important;border:0!important;border-radius:6px!important;text-align:left!important;color:#425d58!important;font-size:14px;line-height:21px
}
body.auth-ready #app .io-phase1-content section.active :is(.card,.workspace-card):not(.agenda-status>*){border-radius:8px!important;box-shadow:none!important}
body.auth-ready #app #account .io-page-header{margin:0 0 16px!important}
body.auth-ready #app #account .io-page-header p{margin-bottom:0!important}
body.auth-ready #app #account .io-account-grid{margin:0 0 20px!important;border:1px solid var(--io-line);border-radius:8px}
body.auth-ready #app #account button.io-account-card{padding:12px 16px!important;gap:4px 8px!important;min-height:0!important}
body.auth-ready #app #account button.io-account-card strong{font-size:24px!important;line-height:28px}
body.auth-ready #app #account .io-overview>section{background:white;border:1px solid var(--io-line);border-radius:8px;padding:16px;min-width:0}
body.auth-ready #app #account .io-overview{gap:16px;align-items:start}
body.auth-ready #app #account .io-overview h2{font-size:17px;margin-bottom:8px}
body.auth-ready #app :is(input,textarea)::placeholder,body.auth-shell #auth input::placeholder{color:#566e68!important;opacity:1}
body.auth-ready #app .io-phase1-content :is(button,summary,select,input,a):focus-visible{outline:2px solid #106755;outline-offset:2px}
body:has(#portalLogin) header{border-bottom:1px solid #ccdcd7;padding:20px}
body:has(#portalLogin) header h1{font-size:24px;line-height:30px}
body #portalLogin{max-width:440px;margin-inline:auto;padding:24px}
body #portalLogin input::placeholder{color:#526960}
@media(min-width:801px){
 body.auth-ready #io-phase1-sidebar #io-phase1-nav button[data-section]{height:auto!important;padding:6px 8px!important;min-height:32px!important}
 body.auth-ready #app .io-phase1-content section.active :is(.io-records,.io-leads-table) th{font-size:13px!important;font-weight:600}
}
@media(max-width:800px){
 body.auth-shell #auth.auth-screen .auth-copy{display:none!important}
 body.auth-shell #auth.auth-screen .auth-brand{padding:16px!important;min-height:72px!important;justify-content:center!important}
 body.auth-shell #auth.auth-screen form#login{box-shadow:none!important;padding:20px!important;margin-top:20px!important}
 body.auth-shell #auth.auth-screen form#login .phase1-auth-heading{font-size:22px!important;line-height:28px!important}
 body.auth-ready #app .io-phase1-content .io-heading-row:has(.iso-actions,.io-entry-bar){margin-bottom:12px}
 body.auth-ready #app #account .io-overview>section{padding:12px}
 body.auth-ready #app #account .io-schedule li{overflow-wrap:anywhere}
}
</style>`;
