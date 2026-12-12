export const geometryRuntimePatch = `<script>
(() => {
  const style = document.createElement('style');
  style.id = 'integral-geometry-table-runtime';
  style.textContent = '#io-lead-results .io-leads-table{min-width:1040px!important;table-layout:auto!important}' +
    '#io-lead-results .io-table-actions{flex-wrap:nowrap!important;white-space:nowrap!important}' +
    '#io-lead-results .io-table-actions>details{position:relative}' +
    '#io-lead-results .io-table-actions>details>summary{min-height:36px;padding:0 10px;border:1px solid var(--io-color-border);border-radius:var(--io-radius-sm);background:#fff;color:var(--io-color-brand-800);font-size:13px;font-weight:600;line-height:36px;cursor:pointer;list-style:none}' +
    '#io-lead-results .io-table-actions>details>summary::-webkit-details-marker{display:none}' +
    '#io-lead-results .io-table-actions>details>div{position:absolute;right:0;top:calc(100% + 4px);z-index:2;display:grid;min-width:150px;gap:4px;padding:6px;border:1px solid var(--io-color-border);border-radius:var(--io-radius-sm);background:#fff;box-shadow:var(--io-shadow-md)}';
  document.head.append(style);

  const compact = () => {
    document.querySelectorAll('#io-lead-results .io-table-actions').forEach((actions) => {
      if (actions.dataset.compact === 'true') return;
      const children = [...actions.children];
      if (children.length < 3) return;
      const details = document.createElement('details');
      details.dataset.testid = 'lead-actions-menu';
      const summary = document.createElement('summary');
      summary.textContent = 'Ações';
      summary.setAttribute('aria-label', 'Ações do lead');
      const menu = document.createElement('div');
      children.forEach((child) => menu.append(child));
      details.append(summary, menu);
      actions.replaceChildren(details);
      actions.dataset.compact = 'true';
    });
  };

  compact();
  const observer = new MutationObserver(compact);
  observer.observe(document.body, { childList: true, subtree: true });
  [300, 900, 1800, 3000, 6000, 10000].forEach((delay) => setTimeout(compact, delay));
  setTimeout(() => observer.disconnect(), 12000);
})();
</script>`;
