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
body:not(.auth-shell) #app .row > select{flex:1 1 200px;min-width:160px}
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
</style>`;
