// The archive component owns the one action menu per lead, including reloads.
export const geometryRuntimePatch = `<style id="integral-geometry-table-runtime">
#app #io-lead-results .io-leads-table-wrap{container-type:inline-size;overflow:visible}
#app #io-lead-results table.io-leads-table{min-width:0!important;width:100%!important;table-layout:fixed!important}
#app #io-lead-results :is(td,th){overflow-wrap:anywhere;white-space:normal;overflow:visible}
#app #io-lead-results th:first-child{width:19%}
#app #io-lead-results th:nth-child(2){width:20%}
#app #io-lead-results th:nth-child(5){width:114px}
#app #io-lead-results td .io-lead-contact small{overflow-wrap:anywhere;white-space:normal}
#app #io-lead-results td .io-lead-actions-popover [hidden]{display:none!important}
#app #io-lead-results th:last-child{width:112px}
#app #io-lead-results .io-lead-actions-popover .io-table-action{background:white;color:var(--io-ink);border:0}
#app #io-lead-results .io-lead-actions-popover .io-table-action:hover{background:var(--io-paper)}
#app #io-lead-results .io-lead-actions-popover .destructive{color:var(--io-color-danger);order:1}
#app #io-lead-results summary:focus-visible{outline:2px solid var(--io-color-focus);outline-offset:2px}
@container (max-width: 920px){
 #app #io-lead-results :is(table.io-leads-table,tbody){display:block}
 #app #io-lead-results thead{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
 #app #io-lead-results tbody tr{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px 20px;padding:16px;border-bottom:1px solid var(--io-line)}
 #app #io-lead-results tbody tr:last-child{border:0}
 #app #io-lead-results tbody tr td{display:block;min-width:0;width:auto!important;text-align:left!important;padding:0!important;border:0}
 #app #io-lead-results td:not(:first-child,:last-child)::before{content:attr(data-caption);display:block;font:600 12px/20px var(--io-font-family);color:var(--io-muted)}
 #app #io-lead-results td:first-child{grid-column:1/-1;padding-right:84px!important;grid-row:1}
 #app #io-lead-results td:last-child{grid-area:1/2/2/3;justify-self:end;align-self:start}
 #app #io-lead-results :is(.io-lead-contact,.io-lead-company,small){white-space:normal;overflow-wrap:anywhere;overflow:visible}
 #app #io-lead-results .io-lead-actions-menu summary{min-height:44px;display:flex;align-items:center}
}
@container (max-width: 480px){
 #app #io-lead-results tbody tr{gap:12px}
 #app #io-lead-results tbody tr td:nth-child(2){grid-column:1/-1}
}

</style>`;
