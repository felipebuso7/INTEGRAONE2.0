export const authDashboardRedirectScript = String.raw`<script id="integral-auth-dashboard-redirect">
(() => {
  const redirectAfterAuthentication = () => {
    if (!window.__ioSession?.user) return;
    if (location.pathname === '/' || location.pathname === '/login') {
      location.replace('/dashboard');
    }
  };
  window.addEventListener('integralone:authenticated', redirectAfterAuthentication);
})();
</script>`;
