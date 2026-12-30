export const catalogWorkspaceStyles = `<style>
body.auth-ready #app #catalogWorkspace.lpu24 .lpu-heading,body.auth-ready #app #catalogWorkspace.lpu24 .lpu-list-head,body.auth-ready #app #catalogWorkspace.lpu24 #catalogPager{display:flex;align-items:center;justify-content:space-between;gap:12px}
body.auth-ready #app #catalogWorkspace.lpu24 .workspace-kpi{display:grid!important;grid-template-columns:repeat(4,minmax(0,1fr))!important;gap:12px}
body.auth-ready #app #catalogWorkspace.lpu24 .workspace-tabs{display:flex;flex-wrap:wrap!important;padding:6px!important;border:1px solid #d6e4dc;border-radius:9px;background:#fff}
body.auth-ready #app #catalogWorkspace.lpu24 .workspace-tabs button{border:0!important;border-radius:6px!important}
body.auth-ready #app #catalogWorkspace.lpu24 .workspace-tabs button[aria-selected=true]{background:#e2f1e8!important;color:#115f4c!important}
body.auth-ready #app #catalogWorkspace.lpu24 .lpu-filters{display:grid;grid-template-columns:2fr repeat(3,minmax(0,1fr)) auto;gap:9px;margin:14px 0}
body.auth-ready #app #catalogWorkspace.lpu24 .lpu-filters :is(input,select){width:100%;min-width:0;margin:0}
body.auth-ready #app #catalogWorkspace.lpu24 #catalogServiceList table{width:100%;table-layout:auto;border-collapse:collapse;margin:0}
body.auth-ready #app #catalogWorkspace.lpu24 #catalogServiceList :is(td,th){padding:10px 8px;border-bottom:1px solid #d6e4dc;text-align:start;overflow-wrap:normal;word-break:normal;vertical-align:middle}
body.auth-ready #app #catalogWorkspace.lpu24 #catalogServiceList th{background:#ebf4ef;color:#3b6052;font-size:.82rem}
body.auth-ready #app #catalogWorkspace.lpu24 #catalogServiceList td:first-child{min-width:13%;overflow-wrap:anywhere}
body.auth-ready #app #catalogWorkspace.lpu24 #catalogServiceList small{display:block;color:#526d64;margin-top:2px}
body.auth-ready #app #catalogWorkspace.lpu24 .lpu-money{white-space:nowrap;font-variant-numeric:tabular-nums}
body.auth-ready #app #catalogWorkspace.lpu24 .lpu-status{display:inline-flex;border-radius:5px;background:#edf1ee;color:#435e53;font-weight:650;padding:3px 8px;white-space:nowrap}
body.auth-ready #app #catalogWorkspace.lpu24 .lpu-status[data-state=active]{background:#e2f1e8;color:#11624e}
body.auth-ready #app #catalogWorkspace.lpu24 .lpu-row-actions{display:flex;align-items:start;gap:4px}
body.auth-ready #app #catalogWorkspace.lpu24 .lpu-row-actions button{min-width:34px;min-height:34px;padding:5px}
body.auth-ready #app #catalogWorkspace.lpu24 .lpu-row-actions details{position:relative}
body.auth-ready #app #catalogWorkspace.lpu24 .lpu-row-actions summary{cursor:pointer;list-style:none;padding:6px;border:1px solid #d6e4dc;border-radius:6px;min-width:32px;text-align:center}
body.auth-ready #app #catalogWorkspace.lpu24 .lpu-row-actions details>div{display:grid;gap:3px;position:absolute;z-index:4;inset-inline-end:0;min-width:145px;background:white;border:1px solid #d6e4dc;padding:5px;border-radius:6px}
body.auth-ready #app #catalogWorkspace.lpu24 #catalogPager{padding-top:12px;color:#526d64;font-size:.86rem}
body.auth-ready #app #catalogWorkspace.lpu24 #catalogEditor{padding:0;border:1px solid #d6e4dc;border-radius:12px;width:min(980px,calc(100vw - 28px));max-width:none;max-height:calc(100dvh - 28px);color:#193a30;background:#fff;overflow:hidden}
body.auth-ready #app #catalogWorkspace.lpu24 #catalogEditor::backdrop{background:#183e346b}
body.auth-ready #app #catalogWorkspace.lpu24 #catalogEditor[open]{animation:lpu-enter .18s ease-out}
@keyframes lpu-enter{from{transform:translateX(26px);opacity:.7}}
body.auth-ready #app #catalogWorkspace.lpu24 #catalogEditor form{display:flex;flex-direction:column;gap:0;margin:0;padding:0;max-width:none;width:100%;max-height:calc(100dvh - 32px)}
body.auth-ready #app #catalogWorkspace.lpu24 :is(.lpu-editor-head,.lpu-editor-foot){display:flex;align-items:center;gap:12px;padding:14px 22px;flex:none;background:#fff}
body.auth-ready #app #catalogWorkspace.lpu24 .lpu-editor-head{border-bottom:1px solid #d6e4dc}
body.auth-ready #app #catalogWorkspace.lpu24 .lpu-editor-head div,body.auth-ready #app #catalogWorkspace.lpu24 .lpu-editor-foot span{margin-inline-end:auto}
body.auth-ready #app #catalogWorkspace.lpu24 .lpu-editor-head h2{font-size:1.55rem;margin:0}
body.auth-ready #app #catalogWorkspace.lpu24 .lpu-editor-head p{margin:2px 0 0;color:#526d64}
body.auth-ready #app #catalogWorkspace.lpu24 .lpu-editor-body{overflow:auto;min-height:0;padding:10px 22px 14px}
body.auth-ready #app #catalogWorkspace.lpu24 .lpu-editor-body fieldset{min-width:0;border:0;border-bottom:1px solid #d6e4dc;padding:4px 0 12px;margin:9px 0 12px}
body.auth-ready #app #catalogWorkspace.lpu24 .lpu-editor-body legend{padding:0;font-weight:700;font-size:1.02rem}
body.auth-ready #app #catalogWorkspace.lpu24 .lpu-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px 16px;align-items:start}
body.auth-ready #app #catalogWorkspace.lpu24 .lpu-fields label{display:grid;gap:3px;font-weight:620;font-size:.86rem}
body.auth-ready #app #catalogWorkspace.lpu24 .lpu-fields :is(input,select,textarea){width:100%;min-width:0;margin:0}
body.auth-ready #app #catalogWorkspace.lpu24 .lpu-fields .lpu-wide{grid-column:1/-1}
body.auth-ready #app #catalogWorkspace.lpu24 .lpu-price-note{background:#edf6f0;border:1px solid #d6e4dc;border-radius:7px;padding:8px 12px;display:grid;font-size:.85rem}
body.auth-ready #app #catalogWorkspace.lpu24 .lpu-editor-foot{border-top:1px solid #d6e4dc}
body.auth-ready #app #catalogWorkspace.lpu24 [hidden]{display:none!important}
body.auth-ready #app #catalogWorkspace.lpu24 .lpu-standard-options{list-style:none;margin:4px 0;padding:3px;border:1px solid #d6e4dc;border-radius:7px;max-height:150px;overflow:auto}
body.auth-ready #app #catalogWorkspace.lpu24 .lpu-standard-options li{cursor:pointer;padding:6px 8px;border-radius:4px}
body.auth-ready #app #catalogWorkspace.lpu24 .lpu-standard-options li[aria-selected=true]{background:#e2f1e8}
body.auth-ready #app #catalogWorkspace.lpu24 .lpu-standard-options small{display:block;color:#526d64}
body.auth-ready #app #catalogWorkspace.lpu24 .lpu-standard label + p,body.auth-ready #app #catalogWorkspace.lpu24 .lpu-standard p{font-size:.8rem;margin:3px 0}
body.auth-ready #app #catalogWorkspace.lpu24 .lpu-standard-clear{min-height:32px;padding:3px 7px;margin-top:4px}
@media(max-width:1050px){body.auth-ready #app #catalogWorkspace.lpu24 .lpu-filters{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:850px){
body.auth-ready #app #catalogWorkspace.lpu24 .workspace-kpi{grid-template-columns:repeat(2,minmax(0,1fr))!important}
body.auth-ready #app #catalogWorkspace.lpu24 #catalogServiceList :is(table,tbody){display:block;min-width:0}
body.auth-ready #app #catalogWorkspace.lpu24 #catalogServiceList thead{position:absolute;width:1px;height:1px;clip-path:inset(50%);overflow:hidden}
body.auth-ready #app #catalogWorkspace.lpu24 #catalogServiceList tr{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));border-bottom:1px solid #d6e4dc}
body.auth-ready #app #catalogWorkspace.lpu24 #catalogServiceList td{border:0;padding:5px;white-space:normal;overflow-wrap:anywhere}
body.auth-ready #app #catalogWorkspace.lpu24 #catalogServiceList td:first-child{grid-column:1/-1}
body.auth-ready #app #catalogWorkspace.lpu24 #catalogServiceList td:not(:first-child)::before{content:attr(data-label);display:block;font-size:.73rem;color:#526d64}
}
@media(max-width:520px){
body.auth-ready #app #catalogWorkspace.lpu24 .lpu-fields{grid-template-columns:minmax(0,1fr)}
body.auth-ready #app #catalogWorkspace.lpu24 :is(.lpu-editor-head,.lpu-editor-foot,.lpu-editor-body){padding-inline:10px}
body.auth-ready #app #catalogWorkspace.lpu24 .lpu-editor-foot span{display:none}
body.auth-ready #app #catalogWorkspace.lpu24 .lpu-editor-foot{justify-content:flex-end}
}
@media(prefers-reduced-motion:reduce){body.auth-ready #app #catalogWorkspace.lpu24 #catalogEditor[open]{animation:none}}
#catalogWorkspace.lpu24 .lpu-heading #catalogNew{width:auto!important;white-space:nowrap;flex:none;padding-inline:16px}
body.auth-ready #app #catalogWorkspace.lpu24 .workspace-kpi>div{border:1px solid #d6e4dc!important;border-radius:9px!important;padding:12px 14px!important;background:#fff!important;min-height:76px}
body.auth-ready #app #catalogWorkspace.lpu24 .workspace-panel{padding:0!important}
body.auth-ready #app #catalogWorkspace.lpu24 .lpu-list-head p{margin:3px 0 0}
body.auth-ready #app #catalogWorkspace.lpu24 .lpu-execution .lpu-standard{grid-column:2;grid-row:1 / span 2}
body.auth-ready #app #catalogWorkspace.lpu24 .lpu-standard label{display:block}
body.auth-ready #app #catalogWorkspace.lpu24 .lpu-standard label input{display:block;margin-top:3px}
body.auth-ready #app #catalogWorkspace.lpu24 .lpu-editor-body textarea{min-height:52px}
@media(max-width:520px){body.auth-ready #app #catalogWorkspace.lpu24 .lpu-execution .lpu-standard{grid-column:auto;grid-row:auto}}
body.auth-ready #app #catalogWorkspace.lpu24 .lpu-standard-code{white-space:nowrap}
@media(max-width:1130px){body.auth-ready #app #catalogWorkspace.lpu24 .lpu-standard-code{white-space:normal}}
</style>`;
