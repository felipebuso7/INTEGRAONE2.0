export const globalSearchRuntimePatch = `<script>
(() => {
  const style = document.createElement('style');
  style.id = 'integral-global-search-runtime';
  style.textContent = '#global-command-palette{top:calc(var(--io-topbar-height) + 8px)!important;right:112px!important;left:auto!important;inset-block-end:auto!important;transform:none!important;width:min(520px,calc(100vw - 32px))!important;border-radius:16px!important;padding:8px!important}' +
    '#global-command-palette.global-search-results-mode .global-command-input{display:none!important}' +
    '@media(max-width:700px){#global-command-palette{top:calc(var(--io-topbar-height) + 8px)!important;right:16px!important;left:16px!important;width:auto!important;max-height:calc(100vh - var(--io-topbar-height) - 24px)!important}}';
  document.head.append(style);

  const bind = () => {
    const topSearch = document.querySelector('#global-search');
    const palette = document.querySelector('#global-command-palette');
    const command = document.querySelector('#global-command');
    if (!topSearch || !palette || topSearch.dataset.searchRuntimeBound === 'true') return;
    topSearch.dataset.searchRuntimeBound = 'true';
    const align = () => {
      const rect = topSearch.getBoundingClientRect();
      palette.style.setProperty('left', String(Math.round(rect.left)) + 'px', 'important');
      palette.style.setProperty('right', 'auto', 'important');
      palette.style.setProperty('width', String(Math.round(rect.width)) + 'px', 'important');
    };
    topSearch.addEventListener('input', () => {
      palette.classList.add('global-search-results-mode');
      window.setTimeout(align, 0);
    });
    window.addEventListener('resize', align, { passive: true });
    topSearch.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        palette.hidden = true;
        palette.classList.remove('global-search-results-mode');
        topSearch.value = '';
      }
    });
    command?.addEventListener('click', () => {
      palette.classList.remove('global-search-results-mode');
      align();
    });
    palette.addEventListener('click', (event) => {
      if (event.target === palette) palette.classList.remove('global-search-results-mode');
    });
  };
  bind();
  const observer = new MutationObserver(bind);
  observer.observe(document.body, { childList: true, subtree: true });
  const timer = window.setInterval(bind, 250);
  setTimeout(() => {
    observer.disconnect();
    window.clearInterval(timer);
  }, 15000);
})();
</script>`;
