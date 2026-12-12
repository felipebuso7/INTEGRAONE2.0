export const unslopShellPatch = String.raw`<style id="integral-unslop-shell">
body:not(.auth-shell) .io-phase1-sidebar,
body:not(.auth-shell) #app>main>nav{
  background:var(--io-color-brand-900);
  color:#fff;
}
body:not(.auth-shell) .io-phase1-sidebar{
  width:256px;
  padding:20px 12px 16px;
  border-right:1px solid rgba(255,255,255,.14);
  box-shadow:4px 0 18px rgba(15,52,66,.08);
}
body:not(.auth-shell) .io-phase1-sidebar .sidebar-logo{
  min-height:56px;
  align-items:center;
  justify-content:space-between;
  gap:8px;
  padding:0 8px 20px;
  border-bottom:1px solid rgba(255,255,255,.14);
}
body:not(.auth-shell) .io-phase1-sidebar .sidebar-logo img{width:188px;max-height:50px}
body:not(.auth-shell) .io-phase1-nav{padding-top:20px}
body:not(.auth-shell) .io-phase1-nav-group,
body:not(.auth-shell) .io-shell-nav-group,
body:not(.auth-shell) .iso-nav-group{margin:0 0 20px}
body:not(.auth-shell) .io-phase1-nav-group h3,
body:not(.auth-shell) .io-shell-nav-group-title,
body:not(.auth-shell) .iso-nav-group-title,
body:not(.auth-shell) #app>main>nav .nav-group summary{
  margin:0 10px 8px;
  padding:0;
  color:rgba(255,255,255,.62);
  font-size:11px;
  font-weight:500;
  letter-spacing:0;
  line-height:16px;
  text-transform:none;
}
body:not(.auth-shell) .io-phase1-nav-group .nav-group-buttons,
body:not(.auth-shell) .io-shell-nav-group .nav-group-buttons,
body:not(.auth-shell) .iso-nav-group-items{gap:4px}
body:not(.auth-shell) .io-phase1-nav-group button,
body:not(.auth-shell) .io-shell-nav-group .nav-group-buttons>button,
body:not(.auth-shell) .iso-nav-group-items>button{
  min-height:44px;
  padding:8px 12px;
  border-radius:8px;
  font-weight:500;
}
body:not(.auth-shell) .io-phase1-nav-group button:hover,
body:not(.auth-shell) .io-shell-nav-group .nav-group-buttons>button:hover,
body:not(.auth-shell) .iso-nav-group-items>button:hover{background:rgba(255,255,255,.10)!important}
body:not(.auth-shell) .io-phase1-nav-group button.active,
body:not(.auth-shell) .io-shell-nav-group .nav-group-buttons>button.active,
body:not(.auth-shell) .iso-nav-group-items>button.active{background:rgba(255,255,255,.16)!important;box-shadow:inset 3px 0 0 var(--io-color-accent-500)!important}
body:not(.auth-shell) .io-phase1-nav svg{width:18px;height:18px;flex:0 0 18px;stroke-width:1.8}
body:not(.auth-shell) .io-phase1-collapse{
  display:inline-grid;
  width:44px;
  height:44px;
  flex:0 0 44px;
  place-items:center;
  padding:0;
  border:1px solid rgba(255,255,255,.22);
  border-radius:8px;
  background:transparent;
  color:#fff;
  cursor:pointer;
}
body:not(.auth-shell) .io-phase1-collapse:hover{background:rgba(255,255,255,.12)}
body:not(.auth-shell) .io-phase1-collapse:focus-visible{outline:3px solid var(--io-color-accent-500);outline-offset:2px}
body:not(.auth-shell) .io-phase1-collapse svg{width:16px;height:16px;transition:transform .18s ease}
body.nav-collapsed:not(.auth-shell) .io-phase1-sidebar .sidebar-logo{flex-direction:column;padding-inline:0}
body.nav-collapsed:not(.auth-shell) .io-phase1-sidebar .sidebar-logo img{width:42px;max-height:42px}
body.nav-collapsed:not(.auth-shell) .io-phase1-collapse svg{transform:rotate(180deg)}
body:not(.auth-shell) .io-phase1-main{background:var(--io-color-surface-subtle)}
body:not(.auth-shell) .io-phase1-topbar{background:var(--io-color-surface);backdrop-filter:none;box-shadow:0 1px 0 var(--io-color-border)}
body:not(.auth-shell) .io-phase1-topbar{height:64px;padding:0 24px}
body:not(.auth-shell) .io-topbar-context{display:grid;gap:2px;min-width:0;color:var(--io-color-text)}
body:not(.auth-shell) .io-topbar-context span{color:var(--io-color-text-muted);font-size:11px;line-height:16px}
body:not(.auth-shell) .io-topbar-context strong{max-width:360px;overflow:hidden;font-size:14px;font-weight:600;text-overflow:ellipsis;white-space:nowrap}
body:not(.auth-shell) .io-phase1-topbar .topbar-brand{display:none!important}
body:not(.auth-shell) .io-phase1-content{padding-top:32px}
body:not(.auth-shell) .io-phase1-breadcrumbs{min-height:24px;margin-bottom:16px;font-size:13px}
body:not(.auth-shell) .io-phase1-mobile-toggle{font-size:0}
body:not(.auth-shell) .io-phase1-mobile-toggle svg{width:20px;height:20px}
body:not(.auth-shell) .dashboard-profile-hero{background:var(--io-color-brand-900)!important;box-shadow:var(--io-shadow-sm);border-radius:var(--io-radius-lg)}
body:not(.auth-shell) .io-account-hero{background:var(--io-color-brand-900)!important;box-shadow:var(--io-shadow-sm);border-radius:var(--io-radius-lg)}
body:not(.auth-shell) .dashboard-profile-kicker{text-transform:none;letter-spacing:0;font-weight:500}
body:not(.auth-shell) .dashboard-profile-grid{gap:12px}
body:not(.auth-shell) .dashboard-profile-card{min-height:112px;padding:16px;border-radius:12px;box-shadow:var(--io-shadow-sm)}
body:not(.auth-shell) .dashboard-profile-card strong{font-variant-numeric:tabular-nums;font-weight:600}
body:not(.auth-shell) .io-account-grid{gap:12px}
body:not(.auth-shell) .io-account-grid{grid-template-columns:repeat(4,minmax(0,1fr));align-items:stretch;margin-bottom:24px}
body:not(.auth-shell) .io-account-card{min-height:112px;padding:16px;border-radius:12px;background:var(--io-color-surface)!important;color:var(--io-color-text)!important;box-shadow:var(--io-shadow-sm)}
body:not(.auth-shell) .io-account-card strong,body:not(.auth-shell) .io-account-card span{color:var(--io-color-text)!important}
body:not(.auth-shell) .io-account-card small{color:var(--io-color-brand-700)!important}
body:not(.auth-shell) .io-account-hero{margin-bottom:24px;padding:24px;border-radius:12px;background:var(--io-color-brand-900)!important;box-shadow:var(--io-shadow-sm)!important}
body:not(.auth-shell) .io-account-hero h2{font-size:24px;line-height:1.2}
body:not(.auth-shell) .io-account-hero-empty{background:var(--io-color-surface)!important;color:var(--io-color-text);border:1px solid var(--io-color-border)}
body:not(.auth-shell) .io-account-hero-empty h2{color:var(--io-color-brand-900)}
body:not(.auth-shell) .io-account-hero-empty p{color:var(--io-color-text-muted)}
body:not(.auth-shell) .io-account-secondary{display:grid;gap:12px;margin:0 0 24px;padding:20px 0;border-top:1px solid var(--io-color-border)}
body:not(.auth-shell) .io-account-secondary h2{margin:0;color:var(--io-color-brand-900);font-size:18px}
body:not(.auth-shell) .io-account-secondary p{margin:4px 0 0;color:var(--io-color-text-muted);font-size:14px}
body:not(.auth-shell) .io-account-secondary-list{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
body:not(.auth-shell) .io-account-secondary-item{display:flex;min-height:44px;align-items:center;justify-content:space-between;gap:12px;padding:10px 12px;border:1px solid var(--io-color-border);border-radius:8px;background:var(--io-color-surface);color:var(--io-color-text);text-align:left;cursor:pointer}
body:not(.auth-shell) .io-account-secondary-item:hover{border-color:var(--io-color-brand-500);background:var(--io-color-surface-muted)}
body:not(.auth-shell) .io-account-secondary-item strong{font-variant-numeric:tabular-nums;color:var(--io-color-brand-900)}
body:not(.auth-shell) .io-eyebrow{text-transform:none;letter-spacing:0;font-weight:600}
@media(max-width:1100px){body:not(.auth-shell) .io-account-grid{grid-template-columns:repeat(2,minmax(0,1fr))}body:not(.auth-shell) .io-account-secondary-list{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:800px){
  body:not(.auth-shell) .io-phase1-sidebar{width:min(86vw,320px);padding:16px 12px}
  body:not(.auth-shell) .io-phase1-collapse{display:none}
  body:not(.auth-shell) .io-phase1-content{width:min(calc(100% - 32px),var(--io-content-max));padding-top:24px}
  body:not(.auth-shell) .io-phase1-topbar{padding:0 16px}
  body:not(.auth-shell) .io-topbar-context{display:none}
  body:not(.auth-shell) .io-account-grid{grid-template-columns:1fr}
  body:not(.auth-shell) .io-account-secondary-list{grid-template-columns:1fr}
}
</style><script id="integral-unslop-shell-runtime">(()=>{
  const icon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 5l-7 7 7 7M7 12h14"></path></svg>';
  const menuIcon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"></path></svg>';
  const init=()=>{
    if(document.querySelector('#account .io-account-hero')){
      document.querySelectorAll('#dashboardWorkspace,.dashboard-profile-hero,#overviewContext,.overview-hero').forEach(node=>node.remove());
    }
    const sidebar=document.querySelector('.io-phase1-sidebar');
    if(sidebar){
      sidebar.id='io-phase1-sidebar';
      const logo=sidebar.querySelector('.sidebar-logo');
      if(logo&&!logo.querySelector('.io-phase1-collapse')){
        const button=document.createElement('button');
        button.type='button';button.className='io-phase1-collapse';button.setAttribute('aria-label','Recolher menu');button.setAttribute('title','Recolher menu');button.setAttribute('aria-expanded',String(!document.body.classList.contains('nav-collapsed')));button.innerHTML=icon;
        button.addEventListener('click',()=>{const collapsed=document.body.classList.toggle('nav-collapsed');button.setAttribute('aria-expanded',String(!collapsed));button.setAttribute('aria-label',collapsed?'Expandir menu':'Recolher menu');button.setAttribute('title',collapsed?'Expandir menu':'Recolher menu');});
        logo.append(button);
      }
    }
    const mobile=document.querySelector('.io-phase1-mobile-toggle');
    if(mobile&&!mobile.dataset.ioIconReady){mobile.dataset.ioIconReady='true';mobile.setAttribute('aria-controls','io-phase1-sidebar');mobile.innerHTML=menuIcon;}
    document.querySelectorAll('.io-phase1-nav h3,.io-shell-nav-group-title,.iso-nav-group-title').forEach(node=>{node.style.textTransform='none';node.style.letterSpacing='0';});
    const dashboardHeading=document.querySelector('.dashboard-profile-hero h2');
    if(dashboardHeading&&/^Olá,/i.test(dashboardHeading.textContent.trim()))dashboardHeading.textContent='Trabalho autorizado do seu perfil';
    const account=document.querySelector('#account');
    if(account){
      const helpButtons=[...account.querySelectorAll('.io-help-button')];
      if(helpButtons.length>1){
        helpButtons.slice(1).forEach(node=>node.remove());
        account.dataset.helpReady='true';
        account.dataset.helpFix='true';
      }
      requestAnimationFrame(()=>account.querySelectorAll('.io-help-button').forEach((node,index)=>{if(index>0)node.remove()}));
    }
    if(account?.querySelector('.io-account-hero')){
      account.querySelector('#dashboardWorkspace')?.remove();
      account.querySelector('#overviewContext')?.remove();
      account.querySelectorAll('.dashboard-profile-hero').forEach(node=>node.closest('#dashboardWorkspace')?.remove()||node.remove());
      const pageHeading=account.querySelector('.io-page-header h1');
      if(pageHeading&&/^Olá,/i.test(pageHeading.textContent.trim()))pageHeading.textContent='Dashboard';
    }
  };
  init();
  new MutationObserver(init).observe(document.body,{childList:true,subtree:true});
  window.addEventListener('integralone:shell-ready',init);
  window.addEventListener('integralone:authenticated',()=>setTimeout(init,0));
})();</script>`;
