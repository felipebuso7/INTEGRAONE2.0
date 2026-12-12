/**
 * Unslop consolidation — shared visual source of truth.
 * Credit: unslop by @heydamir (CC BY 4.0).
 * Presentation-only: no data, endpoints, authorization, or business rules.
 */
export const unslopConsolidationPatch = String.raw`<style id="integral-unslop-consolidation">
:root{
  --io-consolidated-page-gap:24px;
  --io-consolidated-section-gap:32px;
  --io-consolidated-control-height:44px;
  --io-consolidated-control-radius:8px;
  --io-consolidated-surface:#fff;
  --io-consolidated-border:#d7e2e8;
  --io-consolidated-muted:#526773;
  --io-consolidated-brand:#155e75;
}

body:not(.auth-shell) #app,
body:not(.auth-shell) #app *{box-sizing:border-box}
body:not(.auth-shell) #app{min-width:0;overflow-x:hidden}
body:not(.auth-shell) #app>main>div{min-width:0}
body:not(.auth-shell) #app section{min-width:0}

/* One rhythm for page headers, fields, actions and panels. */
body:not(.auth-shell) #app .io-page-header,
body:not(.auth-shell) #app .page-header,
body:not(.auth-shell) #app .workspace-header{
  display:flex;
  align-items:flex-start;
  justify-content:space-between;
  gap:16px;
  margin:0 0 24px;
}
body:not(.auth-shell) #app .io-page-header h1,
body:not(.auth-shell) #app .page-header h1,
body:not(.auth-shell) #app .workspace-header h1{margin:0;line-height:1.2;font-size:clamp(24px,2.4vw,32px);font-weight:600;letter-spacing:-.02em}
body:not(.auth-shell) #app .io-page-header p,
body:not(.auth-shell) #app .page-header p,
body:not(.auth-shell) #app .workspace-header p{margin:8px 0 0;line-height:1.5;color:var(--io-consolidated-muted)}
body:not(.auth-shell) #app details.io-shell-nav-group>summary{cursor:pointer;list-style:none}
body:not(.auth-shell) #app details.io-shell-nav-group>summary::-webkit-details-marker{display:none}
body:not(.auth-shell) #app details.io-shell-nav-group>summary::after{content:'›';float:right;font-size:16px;line-height:1;transition:transform 140ms var(--io-motion-ease)}
body:not(.auth-shell) #app details.io-shell-nav-group[open]>summary::after{transform:rotate(90deg)}
body:not(.auth-shell) #app .form-grid,
body:not(.auth-shell) #app .io-form-grid,
body:not(.auth-shell) #app .workspace-grid{gap:16px}
body:not(.auth-shell) #app .form-actions,
body:not(.auth-shell) #app .io-dialog-actions,
body:not(.auth-shell) #app .io-drawer-footer{gap:8px}

body:not(.auth-shell) #app button,
body:not(.auth-shell) #app .button,
body:not(.auth-shell) #app .io-button,
body:not(.auth-shell) #app input:not([type="checkbox"]):not([type="radio"]):not([type="file"]),
body:not(.auth-shell) #app select,
body:not(.auth-shell) #app textarea{
  min-height:var(--io-consolidated-control-height);
  border-radius:var(--io-consolidated-control-radius);
}
body:not(.auth-shell) #app button,
body:not(.auth-shell) #app .button,
body:not(.auth-shell) #app .io-button{font-weight:600}
body:not(.auth-shell) #app button:focus-visible,
body:not(.auth-shell) #app a:focus-visible,
body:not(.auth-shell) #app input:focus-visible,
body:not(.auth-shell) #app select:focus-visible,
body:not(.auth-shell) #app textarea:focus-visible{outline:3px solid color-mix(in srgb,var(--io-consolidated-brand) 44%,transparent);outline-offset:2px}

/* Same surface treatment across CRM, ISO, operations and finance. */
body:not(.auth-shell) #app .card,
body:not(.auth-shell) #app .workspace-card,
body:not(.auth-shell) #app .io-account-panel,
body:not(.auth-shell) #app .dashboard-panel,
body:not(.auth-shell) #app .table-wrap,
body:not(.auth-shell) #app .io-leads-table-wrap{
  background:var(--io-consolidated-surface);
  border:1px solid var(--io-consolidated-border);
  box-shadow:var(--io-shadow-sm,0 1px 2px rgba(15,52,66,.06));
}
body:not(.auth-shell) #app .card,
body:not(.auth-shell) #app .workspace-card,
body:not(.auth-shell) #app .io-account-panel,
body:not(.auth-shell) #app .dashboard-panel{border-radius:12px}
body:not(.auth-shell) #app .card>h2:first-child,
body:not(.auth-shell) #app .card>h3:first-child,
body:not(.auth-shell) #app .workspace-card>h2:first-child,
body:not(.auth-shell) #app .workspace-card>h3:first-child{margin-top:0}

body:not(.auth-shell) #app table{width:100%;font-variant-numeric:tabular-nums}
body:not(.auth-shell) #app .table-wrap,
body:not(.auth-shell) #app .io-leads-table-wrap{overflow:auto}
body:not(.auth-shell) #app th{font-weight:600;letter-spacing:0;text-transform:none}
body:not(.auth-shell) #app td,body:not(.auth-shell) #app th{line-height:1.35}

body:not(.auth-shell) #app .loading,
body:not(.auth-shell) #app .empty,
body:not(.auth-shell) #app .empty-state,
body:not(.auth-shell) #app .workspace-empty,
body:not(.auth-shell) #app .io-empty,
body:not(.auth-shell) #app .io-loading,
body:not(.auth-shell) #app .io-error{
  min-height:144px;
  padding:24px;
  border-radius:12px;
  line-height:1.5;
}
body:not(.auth-shell) #app .notice.error,
body:not(.auth-shell) #app .error{line-height:1.5}
body:not(.auth-shell) #app .toast,
body:not(.auth-shell) #app .io-toast{max-width:min(380px,calc(100vw - 32px));line-height:1.4}

/* Keep one icon scale and remove visual competition from old glyph styles. */
body:not(.auth-shell) #app svg,
body:not(.auth-shell) #app .material-symbols-outlined{flex:0 0 18px;width:18px;height:18px;font-size:18px;line-height:1;stroke-width:1.8}

@media(max-width:700px){
  body:not(.auth-shell) #app .io-page-header,
  body:not(.auth-shell) #app .page-header,
  body:not(.auth-shell) #app .workspace-header{display:grid;gap:12px;margin-bottom:16px}
  body:not(.auth-shell) #app .io-page-header>button,
  body:not(.auth-shell) #app .page-header>button,
  body:not(.auth-shell) #app .workspace-header>button{width:100%}
  body:not(.auth-shell) #app .form-actions,
  body:not(.auth-shell) #app .io-dialog-actions{display:grid;grid-template-columns:1fr}
  body:not(.auth-shell) #app .form-actions>* ,
  body:not(.auth-shell) #app .io-dialog-actions>*{width:100%}
  body:not(.auth-shell) #app .card,
  body:not(.auth-shell) #app .workspace-card,
  body:not(.auth-shell) #app .io-account-panel,
  body:not(.auth-shell) #app .dashboard-panel{border-radius:8px}
}
@media(prefers-reduced-motion:reduce){body:not(.auth-shell) #app *,body.auth-shell #auth *{transition-duration:1ms!important;animation-duration:1ms!important;animation-iteration-count:1!important}}
</style>`;
