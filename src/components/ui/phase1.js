export const phase1FontLinks = `
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet" media="print" onload="this.media='all'">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:FILL@0..1&display=swap" rel="stylesheet" media="print" onload="this.media='all'">
`;

export const phase1TokensStyle = `<style id="io-phase1-tokens">
:root {
  --io-font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  --io-color-brand-900: #0f3442;
  --io-color-brand-800: #164e63;
  --io-color-brand-700: #155e75;
  --io-color-brand-600: #0e7490;
  --io-color-accent-600: #159957;
  --io-color-accent-500: #1eaa63;
  --io-color-surface: #ffffff;
  --io-color-surface-subtle: #f7fafc;
  --io-color-surface-muted: #eef4f7;
  --io-color-border: #d7e2e8;
  --io-color-border-strong: #b7cad4;
  --io-color-text: #12212b;
  --io-color-text-muted: #526773;
  --io-color-text-inverse: #ffffff;
  --io-color-success: #15803d;
  --io-color-warning: #b45309;
  --io-color-danger: #b42318;
  --io-color-info: #1769aa;
  --md-sys-color-primary: #155e75;
  --md-sys-color-on-primary: #ffffff;
  --md-sys-color-primary-container: #b9ebff;
  --md-sys-color-on-primary-container: #001f29;
  --md-sys-color-secondary: #4b626b;
  --md-sys-color-on-secondary: #ffffff;
  --md-sys-color-secondary-container: #cee6ef;
  --md-sys-color-on-secondary-container: #061f27;
  --md-sys-color-tertiary: #5a5f89;
  --md-sys-color-on-tertiary: #ffffff;
  --md-sys-color-tertiary-container: #e0e0ff;
  --md-sys-color-on-tertiary-container: #17183a;
  --md-sys-color-surface: #f7fafc;
  --md-sys-color-surface-container-lowest: #ffffff;
  --md-sys-color-surface-container-low: #f1f5f7;
  --md-sys-color-surface-container: #ebf1f3;
  --md-sys-color-surface-container-high: #e5ebed;
  --md-sys-color-surface-container-highest: #dfe5e7;
  --md-sys-color-on-surface: #12212b;
  --md-sys-color-on-surface-variant: #526773;
  --md-sys-color-outline: #6f838b;
  --md-sys-color-outline-variant: #c0cdd2;
  --md-sys-color-error: #ba1a1a;
  --md-sys-color-on-error: #ffffff;
  --md-sys-color-error-container: #ffdad6;
  --md-sys-color-on-error-container: #410002;
  --md-motion-duration-short: 150ms;
  --md-motion-duration-medium: 250ms;
  --md-shape-corner-extra-large: 28px;
  --io-space-1: 4px; --io-space-2: 8px; --io-space-3: 12px; --io-space-4: 16px;
  --io-space-5: 20px; --io-space-6: 24px; --io-space-8: 32px; --io-space-10: 40px;
  --io-space-12: 48px; --io-space-16: 64px;
  --io-radius-sm: 6px; --io-radius-md: 10px; --io-radius-lg: 16px; --io-radius-pill: 999px;
  --io-shadow-sm: 0 1px 2px rgba(15, 52, 66, .06);
  --io-shadow-md: 0 8px 24px rgba(15, 52, 66, .10);
  --io-shadow-lg: 0 18px 48px rgba(15, 52, 66, .14);
  --io-control-height: 40px; --io-control-height-sm: 36px; --io-control-height-lg: 44px;
  --io-font-size-xs: 12px; --io-font-size-sm: 13px; --io-font-size-md: 14px;
  --io-font-size-lg: 18px; --io-font-size-xl: 32px;
  --io-line-height-tight: 1.2; --io-line-height-normal: 1.45; --io-line-height-relaxed: 1.6;
  --io-space-field: 16px; --io-space-section: 24px; --io-border-width: 1px;
  --io-focus-ring: 0 0 0 3px rgba(14, 116, 144, .22);
  --io-color-disabled: #8a9aa2; --io-color-disabled-bg: #eef3f5;
  --io-color-alert-bg: #fff8e8; --io-color-error-bg: #fff3f1; --io-color-success-bg: #edf9f1;
  --io-z-sidebar: 30; --io-z-topbar: 40; --io-z-drawer: 60; --io-z-toast: 80;
  --io-sidebar-width: 240px; --io-topbar-height: 56px; --io-content-max: 1440px;
}
*, *::before, *::after { box-sizing: border-box; }
html { font-family: var(--io-font-family); color: var(--io-color-text); background: var(--io-color-surface-subtle); }
body { font-family: var(--io-font-family); color: var(--io-color-text); }
button, input, select, textarea { font: inherit; }
button, a { -webkit-tap-highlight-color: transparent; }
:focus-visible { outline: 3px solid rgba(14, 116, 144, .38); outline-offset: 2px; }
.sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0,0,0,0); white-space: nowrap; border: 0; }
@media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation-duration: .01ms !important; transition-duration: .01ms !important; scroll-behavior: auto !important; } }
</style>`;

export const phase1LoginStyle = `<style id="io-phase1-login">
body.auth-shell { min-height: 100dvh; margin: 0; background: var(--io-color-surface-subtle); }
body.auth-shell #login { min-height: 100dvh; display: grid; grid-template-columns: minmax(360px, 42%) minmax(0, 58%); overflow: hidden; }
body.auth-shell .auth-brand-panel { min-height: 100dvh; display: flex; flex-direction: column; justify-content: center; padding: clamp(32px, 7vw, 96px); background: linear-gradient(145deg, var(--io-color-brand-900), var(--io-color-brand-800) 58%, #126b56); color: var(--io-color-text-inverse); }
body.auth-shell .auth-brand-panel img { width: min(300px, 100%); height: auto; margin-bottom: var(--io-space-12); object-fit: contain; object-position: left center; }
body.auth-shell .auth-brand-panel h2 { max-width: 500px; margin: 0 0 var(--io-space-4); font-size: clamp(28px, 3.2vw, 42px); line-height: 1.1; letter-spacing: -.025em; }
body.auth-shell .auth-brand-panel p { max-width: 520px; margin: 0; color: rgba(255,255,255,.78); font-size: 16px; line-height: 1.6; }
body.auth-shell .auth-form-panel { display: flex; align-items: center; justify-content: center; min-width: 0; padding: clamp(24px, 6vw, 96px); background: var(--io-color-surface); }
body.auth-shell .auth-card { width: min(100%, 460px); padding: clamp(28px, 4vw, 44px); border: 1px solid var(--io-color-border); border-radius: var(--io-radius-lg); background: var(--io-color-surface); box-shadow: var(--io-shadow-lg); }
body.auth-shell .phase1-auth-heading { margin: 0 0 var(--io-space-2); font-size: clamp(28px, 3vw, 34px); line-height: 1.15; letter-spacing: -.025em; }
body.auth-shell .phase1-auth-description { margin: 0 0 var(--io-space-8); color: var(--io-color-text-muted); font-size: 15px; line-height: 1.5; }
body.auth-shell .auth-card form > label, body.auth-shell .auth-card form .field-label { display: block; margin: 0 0 var(--io-space-2); color: var(--io-color-text); font-size: 14px; font-weight: 600; }
body.auth-shell .auth-card input { width: 100%; min-height: 48px; border: 1px solid var(--io-color-border-strong); border-radius: var(--io-radius-md); background: var(--io-color-surface); color: var(--io-color-text); padding: 0 14px; transition: border-color .18s ease, box-shadow .18s ease, background-color .18s ease; }
body.auth-shell .auth-card input::placeholder { color: #78909c; }
body.auth-shell .auth-card input:focus { border-color: var(--io-color-brand-600); box-shadow: 0 0 0 4px rgba(14,116,144,.13); outline: none; }
body.auth-shell .auth-card input:-webkit-autofill { -webkit-box-shadow: 0 0 0 1000px #fff inset; -webkit-text-fill-color: var(--io-color-text); }
body.auth-shell .auth-card .password-wrap { position: relative; }
body.auth-shell .auth-card .password-wrap input { padding-right: 50px; }
body.auth-shell .auth-card .password-toggle { position: absolute; top: 50%; right: 8px; display: grid; width: 36px; height: 36px; transform: translateY(-50%); place-items: center; border: 0; border-radius: var(--io-radius-sm); background: transparent; color: var(--io-color-text-muted); cursor: pointer; }
body.auth-shell .auth-card .password-toggle:hover { background: var(--io-color-surface-muted); color: var(--io-color-brand-800); }
body.auth-shell .auth-card .password-toggle svg { width: 19px; height: 19px; }
body.auth-shell .auth-card .auth-submit { width: 100%; min-height: 48px; margin-top: var(--io-space-6); border: 0; border-radius: var(--io-radius-md); background: var(--io-color-brand-800); color: #fff; font-weight: 600; cursor: pointer; transition: background-color .18s ease, transform .18s ease, box-shadow .18s ease; }
body.auth-shell .auth-card .auth-submit:hover { background: var(--io-color-brand-900); box-shadow: var(--io-shadow-sm); }
body.auth-shell .auth-card .auth-submit:active { transform: translateY(1px); }
body.auth-shell .auth-card .auth-submit:disabled { cursor: wait; opacity: .7; }
body.auth-shell .auth-card .auth-error { margin: var(--io-space-4) 0 0; padding: 12px 14px; border: 1px solid #f4c7c3; border-radius: var(--io-radius-md); background: #fff5f4; color: var(--io-color-danger); font-size: 14px; line-height: 1.45; }
body.auth-shell .auth-card .auth-recovery-link { display: inline-flex; margin-top: var(--io-space-5); color: var(--io-color-brand-700); font-size: 14px; font-weight: 500; text-decoration: underline; text-underline-offset: 3px; }
body.auth-shell .auth-card .auth-recovery-link:hover { color: var(--io-color-brand-900); }
body.auth-shell .auth-card .auth-loading { display: inline-flex; align-items: center; justify-content: center; gap: 8px; }
body.auth-shell .auth-card .auth-loading::before { content: ""; width: 16px; height: 16px; border: 2px solid rgba(255,255,255,.45); border-top-color: #fff; border-radius: 50%; animation: io-spin .7s linear infinite; }
@keyframes io-spin { to { transform: rotate(360deg); } }
@media (max-width: 820px) { body.auth-shell #login { grid-template-columns: 1fr; overflow: auto; } body.auth-shell .auth-brand-panel { min-height: auto; padding: 32px 24px; } body.auth-shell .auth-brand-panel img { width: 220px; margin-bottom: 24px; } body.auth-shell .auth-brand-panel h2 { font-size: 28px; } body.auth-shell .auth-brand-panel p { font-size: 14px; } body.auth-shell .auth-form-panel { min-height: calc(100dvh - 265px); padding: 32px 20px 48px; align-items: flex-start; } }
@media (max-width: 430px) { body.auth-shell .auth-brand-panel { padding: 24px 20px; } body.auth-shell .auth-brand-panel h2 { font-size: 25px; } body.auth-shell .auth-form-panel { padding: 24px 16px 40px; } body.auth-shell .auth-card { padding: 24px 20px; box-shadow: var(--io-shadow-md); } }
</style>`;

export const phase1ShellStyle = `<style id="io-phase1-shell">
body:not(.auth-shell) { background: var(--io-color-surface-subtle); } body:not(.auth-shell)>header { display:none !important; }
body:not(.auth-shell) #app { min-height: 100dvh; }
body:not(.auth-shell) .io-phase1-topbar { position: sticky; top: 0; z-index: var(--io-z-topbar); display: flex; align-items: center; height: var(--io-topbar-height); padding: 0 var(--io-space-6); border-bottom: 1px solid var(--io-color-border); background: rgba(255,255,255,.94); backdrop-filter: blur(12px); }
body:not(.auth-shell) .io-phase1-topbar { display: flex !important; }
body:not(.auth-shell) .io-phase1-topbar .topbar-brand { display: none !important; }
body:not(.auth-shell) .io-phase1-topbar .topbar-brand { display: inline-flex; min-height: 44px; align-items: center; min-width: 0; gap: 10px; color: var(--io-color-brand-900); font-weight: 700; text-decoration: none; }
body:not(.auth-shell) .io-phase1-topbar .topbar-brand img { width: 112px; max-height: 34px; object-fit: contain; }
body:not(.auth-shell) .io-phase1-topbar .topbar-spacer { flex: 1; }
body:not(.auth-shell) .io-phase1-user { position: relative; display: flex; align-items: center; gap: 10px; }
body:not(.auth-shell) .io-phase1-user-trigger { display: inline-flex; align-items: center; gap: 10px; padding: 6px 8px; border: 1px solid transparent; border-radius: var(--io-radius-md); background: transparent; color: var(--io-color-text); cursor: pointer; }
body:not(.auth-shell) .io-phase1-user-trigger:hover, body:not(.auth-shell) .io-phase1-user-trigger[aria-expanded="true"] { border-color: var(--io-color-border); background: var(--io-color-surface-muted); }
body:not(.auth-shell) .io-phase1-avatar { display: grid; width: 32px; height: 32px; place-items: center; border-radius: 50%; background: var(--io-color-brand-800); color: #fff; font-size: 13px; font-weight: 700; }
body:not(.auth-shell) .io-phase1-user-meta { display: grid; gap: 1px; text-align: left; }
body:not(.auth-shell) .io-phase1-user-meta strong { max-width: 190px; overflow: hidden; font-size: 13px; text-overflow: ellipsis; white-space: nowrap; }
body:not(.auth-shell) .io-phase1-user-meta span { color: var(--io-color-text-muted); font-size: 12px; }
body:not(.auth-shell) .io-phase1-user-menu { position: absolute; top: calc(100% + 8px); right: 0; z-index: var(--io-z-drawer); display: none; min-width: 220px; padding: 8px; border: 1px solid var(--io-color-border); border-radius: var(--io-radius-md); background: #fff; box-shadow: var(--io-shadow-md); }
body:not(.auth-shell) .io-phase1-user-menu[data-open="true"] { display: grid; }
body:not(.auth-shell) .io-phase1-user-menu a, body:not(.auth-shell) .io-phase1-user-menu button { display: flex; width: 100%; align-items: center; padding: 10px 12px; border: 0; border-radius: var(--io-radius-sm); background: transparent; color: var(--io-color-text); font-size: 14px; text-align: left; text-decoration: none; cursor: pointer; }
body:not(.auth-shell) .io-phase1-user-menu a:hover, body:not(.auth-shell) .io-phase1-user-menu button:hover { background: var(--io-color-surface-muted); }
body:not(.auth-shell) .io-tenant-switcher { position: relative; display: flex; align-items: center; margin-right: 12px; }
body:not(.auth-shell) .io-tenant-trigger { display: grid; min-width: 190px; gap: 2px; padding: 7px 12px; border: 1px solid var(--io-color-border); border-radius: var(--io-radius-md); background: var(--io-color-surface); color: var(--io-color-text); text-align: left; cursor: pointer; }
body:not(.auth-shell) .io-tenant-trigger:hover, body:not(.auth-shell) .io-tenant-trigger[aria-expanded="true"] { border-color: var(--io-color-brand-600); background: var(--io-color-surface-muted); }
body:not(.auth-shell) .io-tenant-trigger small { color: var(--io-color-text-muted); font-size: 11px; }
body:not(.auth-shell) .io-tenant-trigger strong { overflow: hidden; font-size: 13px; text-overflow: ellipsis; white-space: nowrap; }
body:not(.auth-shell) .io-tenant-menu { position: absolute; top: calc(100% + 8px); right: 0; z-index: var(--io-z-drawer); display: none; width: min(320px, calc(100vw - 32px)); padding: 10px; border: 1px solid var(--io-color-border); border-radius: var(--io-radius-md); background: var(--io-color-surface); box-shadow: var(--io-shadow-md); }
body:not(.auth-shell) .io-tenant-menu[data-open="true"] { display: grid; gap: 8px; }
body:not(.auth-shell) .io-tenant-menu input { width: 100%; box-sizing: border-box; }
body:not(.auth-shell) .io-tenant-option { display: grid; gap: 2px; width: 100%; padding: 10px; border: 1px solid transparent; border-radius: var(--io-radius-sm); background: transparent; color: var(--io-color-text); text-align: left; cursor: pointer; }
body:not(.auth-shell) .io-tenant-option:hover, body:not(.auth-shell) .io-tenant-option[data-active="true"] { border-color: var(--io-color-brand-600); background: var(--io-color-surface-muted); }
body:not(.auth-shell) .io-tenant-option small { color: var(--io-color-text-muted); }
body:not(.auth-shell)[data-tenant-switching="true"] .io-phase1-main, body:not(.auth-shell)[data-tenant-switching="true"] .io-phase1-sidebar { pointer-events: none; user-select: none; }
body:not(.auth-shell)[data-tenant-switching="true"] .io-phase1-content { opacity: .55; }
body:not(.auth-shell) .io-phase1-sidebar { position: fixed; inset: 0 auto 0 0; z-index: var(--io-z-sidebar); display: flex; width: var(--io-sidebar-width); flex-direction: column; padding: var(--io-space-5) var(--io-space-3); border-right: 1px solid rgba(255,255,255,.12); background: var(--io-color-brand-900); color: #fff; }
body:not(.auth-shell) .io-phase1-sidebar .sidebar-logo { display: flex; align-items: center; justify-content: center; padding: 4px 8px 20px; }
body:not(.auth-shell) .io-phase1-sidebar .sidebar-logo img { width: 176px; max-height: 46px; object-fit: contain; }
body:not(.auth-shell) .io-phase1-nav { flex: 1; overflow-y: auto; scrollbar-width: thin; background: transparent !important; color: inherit !important; }
body:not(.auth-shell) .io-phase1-nav .nav-group-label { display: none !important; }
body:not(.auth-shell) .io-phase1-nav-group { margin: 0 0 20px; }
body:not(.auth-shell) .io-phase1-nav-group h3 { margin: 0 10px 6px; color: rgba(255,255,255,.58); font-size: 11px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; }
body:not(.auth-shell) .io-phase1-nav-group button { display: flex; width: 100%; min-height: 36px; align-items: center; gap: 10px; padding: 8px 11px; border: 0; border-radius: var(--io-radius-sm); background: transparent; color: rgba(255,255,255,.82); font-size: 14px; text-align: left; cursor: pointer; }
body:not(.auth-shell) .io-phase1-nav-group button:hover { background: rgba(255,255,255,.10); color: #fff; }
body:not(.auth-shell) .io-phase1-nav-group button.active { background: rgba(255,255,255,.16); color: #fff; box-shadow: inset 3px 0 0 var(--io-color-accent-500); }
body:not(.auth-shell) .io-phase1-nav-group button svg { flex: 0 0 18px; width: 18px; height: 18px; }
body:not(.auth-shell) .io-phase1-mobile-toggle svg { width: 20px; height: 20px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; }
body:not(.auth-shell) .io-phase1-main { min-height: 100dvh; min-width: 0; width: calc(100% - var(--io-sidebar-width)); margin-left: var(--io-sidebar-width); transition: margin-left .2s ease; }
body:not(.auth-shell) .io-phase1-main { transition: none; }
body:not(.auth-shell) .io-phase1-content { width: min(100% - 48px, var(--io-content-max)); margin: 0 auto; padding: var(--io-space-8) 0 var(--io-space-16); }
body:not(.auth-shell) .io-phase1-content main > div { min-width: 0; width: 0; flex: 1 1 auto; }
body:not(.auth-shell) .io-phase1-mobile-toggle, body:not(.auth-shell) .io-phase1-backdrop { display: none; }
body:not(.auth-shell) .io-phase1-breadcrumbs { display: flex; gap: 8px; margin: 0 0 12px; color: var(--io-color-text-muted); font-size: 13px; }
@media (max-width: 800px) { body:not(.auth-shell) .io-phase1-topbar { padding: 0 16px; } body:not(.auth-shell) .io-phase1-mobile-toggle { display: inline-grid; width: 44px; height: 44px; margin-right: 8px; place-items: center; border: 0; border-radius: 8px; background: transparent; color: var(--io-color-brand-900); cursor: pointer; } body:not(.auth-shell) .io-phase1-sidebar { transform: translateX(-100%); box-shadow: var(--io-shadow-lg); } body:not(.auth-shell) .io-phase1-sidebar[data-open="true"] { transform: translateX(0); } body:not(.auth-shell) .io-phase1-backdrop { position: fixed; inset: 0; z-index: calc(var(--io-z-sidebar) - 1); background: rgba(15,52,66,.42); } body:not(.auth-shell) .io-phase1-backdrop[data-open="true"] { display: block; } body:not(.auth-shell) .io-phase1-main { width: 100%; margin-left: 0; } body:not(.auth-shell) .io-phase1-content { width: min(100% - 32px, var(--io-content-max)); padding-top: 24px; } body:not(.auth-shell) .io-phase1-content main > div { width: 100%; } body:not(.auth-shell) .io-phase1-user-meta { display: none; } }
</style>`;

export const iconPaths = {
  down: 'M6 9l6 6 6-6', next: 'M9 6l6 6-6 6', arrow: 'M4 12h16m-6-6 6 6-6 6',
  grid: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z', funnel: 'M3 5h18l-7 8v5l-4 2v-7z', building: 'M4 21V5l8-2 8 2v16M8 8h2m4 0h2m-8 4h2m4 0h2m-8 4h2m4 0h2', file: 'M6 3h9l3 3v15H6zM14 3v4h4M9 12h6m-6 4h6', box: 'M4 7l8-4 8 4-8 4zM4 7v10l8 4 8-4V7M12 11v10', settings: 'M12 8a4 4 0 100 8 4 4 0 000-8zM4 12h2m12 0h2M12 4v2m0 12v2M6.3 6.3l1.4 1.4m8.6 8.6l1.4 1.4m0-11.4l-1.4 1.4m-8.6 8.6l-1.4 1.4', layers: 'M12 3l9 5-9 5-9-5zM3 12l9 5 9-5M3 16l9 5 9-5', calendar: 'M5 4h14v16H5zM8 2v4m8-4v4M5 9h14', folder: 'M3 6h7l2 2h9v10H3z', book: 'M4 5a3 3 0 013-3h13v17H7a3 3 0 01-3-3zM7 2v17', users: 'M16 20v-1a4 4 0 00-4-4H7a4 4 0 00-4 4v1m6-9a4 4 0 100-8 4 4 0 000 8zm7-4a3 3 0 110 6m4 7v-1a4 4 0 00-3-4', chart: 'M4 19V5m0 14h17M8 15l3-4 3 2 5-7', check: 'M5 12l4 4L19 6', flag: 'M5 21V4m0 0c6-3 8 3 14 0v9c-6 3-8-3-14 0', shield: 'M12 3l8 3v5c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6z', lock: 'M6 10h12v10H6zM8 10V7a4 4 0 018 0v3', palette: 'M12 3a9 9 0 100 18h1a2 2 0 100-4h-1a2 2 0 010-4h5a4 4 0 004-4 9 9 0 00-9-6z', history: 'M3 12a9 9 0 109-9M3 5v7h7'
};

export const phase1LoginScript = `<script>
(() => {
  const form = document.querySelector('form#login');
  if (!form) return;
  if (!form.querySelector('.phase1-auth-heading')) {
    form.insertAdjacentHTML('afterbegin', '<h1 class="phase1-auth-heading">Entrar no Integral One</h1><p class="phase1-auth-description">Acesse sua organização e acompanhe suas operações em um só lugar.</p>');
  }
  const toggle = form.querySelector('.auth-password-toggle');
  if (toggle) { toggle.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12z"></path><circle cx="12" cy="12" r="2.5"></circle></svg>'; toggle.setAttribute('aria-label', 'Mostrar senha'); toggle.setAttribute('title', 'Mostrar senha'); }
  window.addEventListener('integralone:authenticated', () => { const auth = document.querySelector('#auth'); if (auth) { auth.hidden = true; auth.style.setProperty('display', 'none', 'important'); } });
})();
</script>`;

export const phase1TopbarLogoStyle = '<style id="integral-topbar-logo-size">body:not(.auth-shell)>header .brand-mark img{width:168px;max-height:48px}body:not(.auth-shell) .io-phase1-sidebar .sidebar-logo img{width:188px;max-height:50px}@media(max-width:700px){body:not(.auth-shell)>header .brand-mark img{width:140px;max-height:42px}body:not(.auth-shell) .io-phase1-sidebar .sidebar-logo img{width:188px;max-height:50px}}</style>';

export const phase1LoginRepairStyle = `<style id="io-phase1-login-repair">
#auth[hidden]{display:none!important}
body.auth-shell #auth.auth-screen{display:grid!important;grid-template-columns:minmax(360px,42%) minmax(0,58%);grid-template-rows:1fr auto;width:100%;min-height:100dvh;margin:0;padding:0;border:0;border-radius:0;box-shadow:none;background:#fff;overflow:hidden}
body.auth-shell #auth .auth-brand{grid-column:1;grid-row:1;display:flex;align-items:flex-start;justify-content:flex-start;margin:0;padding:clamp(36px,7vw,96px) clamp(28px,7vw,96px) 24px;background:var(--io-color-brand-800)}
body.auth-shell #auth .auth-brand img{display:block;width:min(300px,100%);height:auto;max-height:80px;object-fit:contain;object-position:left center}
body.auth-shell #auth .auth-copy{grid-column:1;grid-row:2;margin:0;padding:0 clamp(28px,7vw,96px) clamp(36px,7vw,84px);background:var(--io-color-brand-800);color:#fff;text-align:left}
body.auth-shell #auth .auth-copy h1{max-width:14ch;margin:0 0 16px;color:#fff;font-size:clamp(28px,3.3vw,42px);line-height:1.1;letter-spacing:-.025em}
body.auth-shell #auth .auth-copy p:not(.eyebrow){max-width:520px;margin:0;color:rgba(255,255,255,.8);font-size:16px;line-height:1.6}
body.auth-shell #auth>form#login,body.auth-shell #auth>.auth-recovery-view{grid-column:2;grid-row:1;align-self:center;justify-self:center;width:min(calc(100% - 64px),460px);margin:0;padding:40px;border:1px solid var(--io-color-border);border-radius:var(--io-radius-lg);background:#fff;box-shadow:var(--io-shadow-lg)}
body.auth-shell #auth>.auth-invite{grid-column:2;grid-row:2;align-self:end;width:min(calc(100% - 64px),460px);margin:0 auto;padding:0 0 28px;color:var(--io-color-text-muted);font-size:13px;text-align:center}
body.auth-shell #auth>form#login .auth-field{display:grid;gap:6px;margin-bottom:18px}.auth-field label{font-size:14px;font-weight:600}.auth-field input{width:100%;min-height:48px;box-sizing:border-box;padding:0 14px;border:1px solid var(--io-color-border-strong);border-radius:var(--io-radius-md)}
body.auth-shell #auth>form#login .auth-submit{display:flex;width:100%;min-height:48px;align-items:center;justify-content:center;margin-top:24px}.auth-password{display:flex;position:relative}.auth-password input{padding-right:52px!important}.auth-password-toggle{position:absolute;right:6px;top:50%;display:grid;width:36px;height:36px;transform:translateY(-50%);place-items:center;border:0;border-radius:6px;background:transparent;color:var(--io-color-text-muted);cursor:pointer}.auth-password-toggle:hover{background:var(--io-color-surface-muted);color:var(--io-color-brand-800)}
body.auth-shell #auth>.auth-recovery-view:not([hidden]){display:block!important}.auth-recovery-view h2{margin:0 0 8px;color:var(--io-color-brand-900);font-size:24px}.auth-recovery-view>p{margin:0 0 20px;color:var(--io-color-text-muted);line-height:1.5}
@media(max-width:820px){body.auth-shell #auth.auth-screen{display:flex!important;flex-direction:column;overflow:auto}.auth-screen .auth-brand{padding:28px 24px 14px;justify-content:center}.auth-screen .auth-brand img{width:220px;max-height:58px}.auth-screen .auth-copy{padding:12px 24px 28px;text-align:center}.auth-screen .auth-copy h1{max-width:none;font-size:28px}.auth-screen .auth-copy p:not(.eyebrow){margin-inline:auto;font-size:14px}.auth-screen>form#login,.auth-screen>.auth-recovery-view{width:min(calc(100% - 40px),460px);margin:24px auto 12px;padding:28px 24px}.auth-screen>.auth-invite{width:min(calc(100% - 40px),460px);padding:0 20px 24px}}
body.auth-shell #auth.auth-screen{grid-template-rows:1fr!important}
body.auth-shell #auth .auth-brand{grid-row:1!important}
body.auth-shell #auth .auth-copy{grid-row:1!important;align-self:end!important}
body.auth-shell #auth>.auth-invite{display:none!important}
body.auth-shell #auth>form#login:not([hidden]){display:flex!important;flex-direction:column!important;gap:0!important;box-sizing:border-box!important;min-width:0!important;}
body.auth-shell #auth>form#login[hidden],body.auth-shell #auth>#passwordResetView[hidden]{display:none!important}
body.auth-shell #auth>form#login .auth-field{display:grid!important;width:100%!important;grid-template-columns:1fr!important;}
body.auth-shell #auth>form#login .auth-field input{display:block!important;width:100%!important;min-width:0!important;box-sizing:border-box!important;}
body.auth-shell #auth>form#login .auth-password{display:flex!important;width:100%!important;}
body.auth-shell #auth>form#login .auth-submit{display:flex!important;width:100%!important;min-width:0!important;}
body.auth-shell #auth>form#login .phase1-auth-heading{margin:0 0 8px!important;color:var(--io-color-brand-900)!important;font-size:28px!important;line-height:1.15!important;letter-spacing:-.02em!important}
body.auth-shell #auth>form#login .phase1-auth-description{margin:0 0 28px!important;color:var(--io-color-text-muted)!important;font-size:14px!important;line-height:1.5!important}
body.auth-shell #auth>form#login #showRecovery{display:inline-flex!important;align-self:center!important;width:auto!important;margin:16px 0 0!important;padding:8px 10px!important;background:transparent!important;color:var(--io-color-brand-700)!important;font-size:13px!important;font-weight:600!important;}
</style>`;

export const phase1LoginBugFixStyle = `<style id="io-phase1-login-bugfix">
body.auth-shell #auth.auth-screen { min-height: 100dvh; height: 100dvh; grid-template-rows: 1fr; overflow: hidden; }
body.auth-shell #auth .auth-brand { grid-column: 1; grid-row: 1; min-height: 0; }
body.auth-shell #auth .auth-copy { grid-column: 1; grid-row: 1; align-self: end; }
body.auth-shell #auth > form#login { grid-column: 2; grid-row: 1; align-self: center; justify-self: center; height: auto; min-height: 0; flex: 0 0 auto; }
body.auth-shell #auth > .auth-invite { grid-column: 2; grid-row: 1; align-self: end; }
body.auth-shell:not(.auth-ready) #auth { visibility: hidden; }
body.route-protected.auth-shell #auth { visibility: hidden; }
body.route-protected.auth-shell:not([data-auth-state="checking-session"])::after, body.auth-shell:not([data-auth-state="checking-session"])::after { content: none; }
#io-auth-gate { position: fixed; inset: 0; z-index: var(--io-z-drawer); display: grid; place-items: center; gap: var(--io-space-3); align-content: center; background: var(--io-color-surface-subtle); color: var(--io-color-text-muted); font: 500 14px/1.4 var(--io-font-family); }
.io-auth-gate-spinner { display: inline-block; width: 20px; height: 20px; border: 2px solid var(--io-color-border); border-top-color: var(--io-color-brand-700); border-radius: 50%; animation: io-spin .7s linear infinite; }
@media (prefers-reduced-motion: reduce) { .io-auth-gate-spinner { animation: none; } }
body.auth-shell #auth .auth-card, body.auth-shell #auth > form#login { box-sizing: border-box; }
@media (max-width: 800px) {
  body.auth-shell #auth.auth-screen { height: auto; min-height: 100dvh; overflow: auto; }
  body.auth-shell #auth .auth-brand, body.auth-shell #auth .auth-copy { grid-column: auto; grid-row: auto; }
  body.auth-shell #auth > form#login { grid-column: auto; grid-row: auto; align-self: center; flex: 0 0 auto; }
  body.auth-shell #auth > .auth-invite { grid-column: auto; grid-row: auto; align-self: auto; }
}
</style>`;

export const phase1NavigationBugFixStyle = `<style id="io-phase1-navigation-bugfix">
body:not(.auth-shell) .io-phase1-nav-group { display: flex; flex-direction: column; gap: var(--io-space-1); }
body:not(.auth-shell) .io-phase1-nav { display: flex; flex-direction: column; gap: var(--io-space-2); grid-template-columns: none; }
body:not(.auth-shell) .io-phase1-nav-group { width: 100%; }
body:not(.auth-shell) .io-nav-item { position: relative; display: flex; min-height: 44px; }
body:not(.auth-shell) .io-phase1-nav-group button { min-height: 44px; border: 0; border-radius: var(--io-radius-md); padding: var(--io-space-2) var(--io-space-3); }
body:not(.auth-shell) .io-phase1-nav-group button:focus-visible { outline: 2px solid var(--md-sys-color-primary-container); outline-offset: 2px; }
body:not(.auth-shell) .io-phase1-nav-group button.active { box-shadow: inset 3px 0 0 var(--io-color-accent-500); }
body:not(.auth-shell) .io-phase1-nav-group h3 { margin-top: var(--io-space-4); margin-bottom: var(--io-space-2); }
body:not(.auth-shell) .nav-group-label { color: var(--md-sys-color-on-primary) !important; opacity: .78; }
</style>`;

export const phase1AuthTransitionScript = `<script>
(() => {
  const isProtectedRoute = location.pathname !== '/' && location.pathname !== '/ajuda';
  const auth = document.querySelector('#auth');
  const app = document.querySelector('#app');
  let state = isProtectedRoute ? 'checking-session' : 'unauthenticated';
  const gate = () => {
    let element = document.querySelector('#io-auth-gate');
    if (!element) {
      element = document.createElement('div');
      element.id = 'io-auth-gate';
      element.setAttribute('role', 'status');
      element.setAttribute('aria-live', 'polite');
      element.innerHTML = '<span class="io-auth-gate-spinner" aria-hidden="true"></span><span>Carregando sua sessão…</span>';
      document.body.append(element);
    }
    return element;
  };
  const setState = next => {
    if (state === next && document.body.dataset.authState === next) return;
    state = next;
    document.body.dataset.authState = state;
    const authenticated = state === 'authenticated' || state === 'loading-profile' || state === 'loading-tenant' || state === 'authorized';
    const checking = state === 'checking-session';
    if (authenticated) {
      document.body.classList.remove('auth-shell', 'route-protected');
      document.body.classList.add('auth-ready');
      if (auth) { auth.hidden = true; auth.style.setProperty('display', 'none', 'important'); }
      if (app) { app.hidden = false; app.style.setProperty('display', 'block', 'important'); }
      document.querySelector('#io-auth-gate')?.remove();
    } else if (checking) {
      document.body.classList.add('auth-shell', 'route-protected');
      document.body.classList.remove('auth-ready');
      if (auth) { auth.hidden = true; auth.style.setProperty('display', 'none', 'important'); }
      if (app) { app.hidden = true; app.style.setProperty('display', 'none', 'important'); }
      gate();
    } else {
      document.body.classList.add('auth-shell', 'auth-ready');
      document.body.classList.remove('route-protected');
      if (auth) { auth.hidden = false; auth.style.removeProperty('display'); }
      if (app) { app.hidden = true; app.style.setProperty('display', 'none', 'important'); }
      document.querySelector('#io-auth-gate')?.remove();
    }
  };
  setState(isProtectedRoute ? 'checking-session' : 'unauthenticated');
  if (document.documentElement.hasAttribute('data-public-login')) {
    window.addEventListener('DOMContentLoaded', () => {
      if (document.activeElement === document.body && window.matchMedia('(pointer:fine)').matches) {
        document.querySelector('#io-login-email')?.focus({ preventScroll: true });
      }
    }, { once: true });
  }
  window.addEventListener('integralone:bootstrap-start', () => setState('checking-session'));
  window.addEventListener('integralone:authenticated', () => setState('authenticated'));
  window.addEventListener('integralone:unauthenticated', () => setState('unauthenticated'));
  window.addEventListener('integralone:bootstrap-error', () => setState('bootstrap-error'));
  if (document.body.dataset.authState === 'bootstrap-error') setState('bootstrap-error');
  window.addEventListener('integralone:logout-start', () => setState('checking-session'));
  // Nunca deixe o formulário preso em "Entrando…" se o bootstrap pós-login
  // falhar antes de emitir um estado terminal. A API mantém seus próprios
  // timeouts; este watchdog trata somente a camada de interface.
  let loginWatchdog;
  const clearLoginWatchdog = () => { if (loginWatchdog) { clearTimeout(loginWatchdog); loginWatchdog = null; } };
  const armLoginWatchdog = () => {
    const button = document.querySelector('#login button[type="submit"]');
    if (!button || !button.disabled || !String(button.textContent || '').includes('Entrando')) return;
    clearLoginWatchdog();
    loginWatchdog = setTimeout(() => {
      if (window.__ioBootstrapReady || !button.disabled) return;
      button.disabled = false;
      button.textContent = 'Entrar';
      const message = document.querySelector('#authMessage');
      if (message && !message.textContent.trim()) {
        message.textContent = 'O acesso demorou mais que o esperado. Tente novamente.';
        message.className = 'auth-message notice error';
        message.setAttribute('role', 'alert');
      }
    }, 15000);
  };
  document.querySelector('#login')?.addEventListener('submit', () => { armLoginWatchdog(); });
  window.addEventListener('integralone:authenticated', clearLoginWatchdog);
  window.addEventListener('integralone:bootstrap-error', clearLoginWatchdog);
  window.addEventListener('integralone:unauthenticated', clearLoginWatchdog);
})();
</script>`;

export const phase1ShellScript = `<script>
(() => {
  const roleLabels = { organization_admin: 'Administrador da organização', master_admin: 'Administrador Master', admin: 'Administrador', manager: 'Gestor', commercial: 'Comercial', finance: 'Financeiro', consultant: 'Consultor', auditor: 'Auditor', project_manager: 'Gestor de Projetos', operational: 'Operacional', client_viewer: 'Cliente', viewer: 'Visualizador' };
  const paths = ${JSON.stringify(iconPaths)};
  const groups = [
    ['Início', [['Dashboard', 'account', 'grid']]],
    ['Comercial', [['Leads', 'leads', 'funnel'],
    ['Clientes', 'customers', 'building'], ['Contratos', 'contracts', 'file'], ['Portal do cliente', 'portal', 'shield']]],
    ['Serviços e catálogo', [['Catálogo e LPU', 'lpu', 'box'], ['Serviços contratados', 'serviceOperations', 'layers']]],
    ['Operação', [['Projetos e tarefas', 'projects', 'folder'], ['Agenda e ritos', 'agenda', 'calendar'], ['Documentos/GED', 'documents', 'folder'], ['Treinamentos', 'trainings', 'book'], ['Alocações', 'allocations', 'users']]],
    ['Gestão ISO', [['Modelos de normas', 'standards', 'book'], ['Implantações ISO', 'implementations', 'layers']]],
    ['Financeiro', [['Medições e BM', 'measurements', 'chart']]],
    ['Administração', [['Organização', 'organization', 'building'], ['Usuários', 'members', 'users'], ['Perfis e permissões', 'roles', 'lock'], ['Identidade visual', 'branding', 'palette'], ['Segurança', 'security', 'shield'], ['Auditoria', 'auditAdmin', 'history']]]
  ];
  const icon = (name) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + (paths[name] || paths.grid) + '"></path></svg>';
  const label = (key, fallback) => ({ account: 'Dashboard', leads: 'Leads', customers: 'Clientes', contracts: 'Contratos', lpu: 'Catálogo e LPU', serviceOperations: 'Serviços contratados', projects: 'Projetos e tarefas', agenda: 'Agenda e ritos', documents: 'Documentos', training: 'Treinamentos', trainings: 'Treinamentos', allocations: 'Alocações', measurements: 'Medições e BM', standards: 'Modelos de normas', implementations: 'Implantações ISO', portal: 'Portal do cliente', organization: 'Ambiente da empresa', members: 'Usuários e acesso', roles: 'Perfis e permissões', branding: 'Identidade visual', security: 'Segurança', auditAdmin: 'Auditoria' }[key] || fallback);
  const boot = async () => {
    const app = document.querySelector('#app');
    const nav = document.querySelector('#nav, nav');
    if (!app || !nav || !window.__ioBootstrapReady || window.__ioShellReady || (document.body.classList.contains('auth-shell') && !window.__ioBootstrapReady)) return;
    window.__ioShellBuilding = true;
    const auth = document.querySelector('#auth'); if (auth) { auth.hidden = true; auth.style.setProperty('display', 'none', 'important'); }
    // O shell atual não possui recolhimento desktop. Limpe resíduos de versões
    // antigas para que o controle não permaneça no DOM nem altere o layout.
    document.querySelectorAll('.shell-menu-toggle').forEach(element => element.remove());
    document.body.classList.remove('nav-collapsed');
    try { localStorage.removeItem('integralone.navCollapsed'); } catch (error) { void error; }
    // The bootstrap coordinator already loaded and authorized this session. Reusing it
    // keeps shell construction synchronous and prevents a second session race.
    const session = window.__ioSession || null;
    const user = session?.user || {};
    const role = session?.organization?.role || user.role || user.profile || document.body.dataset.role || '';
    const permissions = new Set(session?.permissions || []);
    const sectionPermissions = { account: null, leads: 'crm.leads.read', customers: 'crm.customers.read', contracts: 'contracts.read', lpu: 'catalog.services.read', serviceOperations: 'service_operations.read', projects: 'projects.read', agenda: 'agenda.read', documents: 'documents.read', training: 'training.read', trainings: 'training.read', allocations: 'allocation.read', measurements: 'measurements.read', standards: 'standards.read', implementations: 'implementations.read', portal: null, organization: 'organization.read', members: 'members.manage', roles: 'roles.manage', branding: 'organization.update', security: 'organization.read', auditAdmin: 'organization.read' };
    const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, character => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[character]));
    let memberLoadGeneration = 0;
    const loadMemberSection = async () => {
      const generation = ++memberLoadGeneration;
      const list = document.querySelector('#membersList'); if (!list) return;
      list.innerHTML = '<p class="loading">Carregando usuários…</p>';
      try {
        const response = await fetch('/api/admin/members', { credentials: 'same-origin' });
        const data = await response.json().catch(() => ({}));
        if (generation !== memberLoadGeneration) return;
        if (!response.ok) throw new Error(data.error?.message || 'Não foi possível carregar os usuários.');
        const members = Array.isArray(data.members) ? data.members : [];
        const roleLabels = { master_admin:'Administrador Master', organization_admin:'Administrador da organização', admin:'Administrador', commercial:'Comercial', finance:'Financeiro', consultant:'Consultor', auditor:'Auditor', project_manager:'Gestor de Projetos', operational:'Operacional', client_viewer:'Cliente/Visualizador', viewer:'Visualizador' };
        const roleOptions = Object.entries(roleLabels).map(([key, text]) => '<option value="'+key+'">'+text+'</option>').join('');
        const safeName = member => /^[0-9a-f]{8}-[0-9a-f-]{27,}$/i.test(String(member.name || '')) ? 'Usuário' : (member.name || 'Usuário');
        list.innerHTML = members.length ? '<div class="table-wrap"><table><thead><tr><th>Nome</th><th>Perfil</th><th>Status</th><th>Ação</th></tr></thead><tbody>'+members.map(member => '<tr><td>'+escapeHtml(safeName(member))+'</td><td><select aria-label="Perfil de usuário" data-role="'+escapeHtml(member.id)+'">'+roleOptions.replace('value="'+escapeHtml(member.role)+'"', 'value="'+escapeHtml(member.role)+'" selected')+'</select></td><td><select aria-label="Status do usuário" data-status="'+escapeHtml(member.id)+'"><option value="active" '+(member.status==='active'?'selected':'')+'>Ativo</option><option value="inactive" '+(member.status==='inactive'?'selected':'')+'>Inativo</option></select></td><td><button type="button" class="secondary" data-member="'+escapeHtml(member.id)+'">Salvar</button></td></tr>').join('')+'</tbody></table></div>' : '<p class="muted">Nenhum usuário associado a esta organização.</p>';
        list.querySelectorAll('[data-member]').forEach(button => button.addEventListener('click', async () => {
          const id = button.dataset.member; const status = list.querySelector('[data-status="'+CSS.escape(id)+'"]')?.value; const role = list.querySelector('[data-role="'+CSS.escape(id)+'"]')?.value;
          if (status === 'inactive' && !window.confirm('Desativar este usuário?')) return;
          if(button.disabled)return;
          button.disabled = true;
          button.textContent='Salvando...';
          list.querySelector('[data-member-feedback]')?.remove();
          try { const result = await fetch('/api/admin/members/'+encodeURIComponent(id), { method:'PATCH', credentials:'same-origin', headers:{'content-type':'application/json'}, body:JSON.stringify({ role, status }) }); if (!result.ok) throw new Error(); if(generation!==memberLoadGeneration)return;
            const saved=memberLoadGeneration;
            await loadMemberSection();
            if(memberLoadGeneration===saved+1&&!list.querySelector('.error'))list.insertAdjacentHTML('afterbegin','<p data-member-feedback role="status">Alterações salvas.</p>');
          } catch { if(generation===memberLoadGeneration)list.insertAdjacentHTML('afterbegin','<p data-member-feedback class="error" role="alert">Não foi possível salvar. Confira seu acesso e tente novamente.</p>'); }
          finally { button.disabled=false;button.textContent='Salvar'; }
        }));
      } catch (error) { list.innerHTML = '<p class="error" role="alert">'+escapeHtml(error.message || 'Não foi possível carregar os usuários.')+'</p>'; }
    };
    const roleText = roleLabels[role] || 'Usuário';
    nav.innerHTML = groups.map(([heading, items]) => { const allowed = items.filter(([, key]) => key === 'account' || (key === 'portal' && ['client_viewer', 'viewer', 'client'].includes(role)) || (sectionPermissions[key] && permissions.has(sectionPermissions[key]))); return allowed.length ? '<div class="io-phase1-nav-group"><h3>' + heading + '</h3><div class="nav-group-buttons">' + allowed.map(([text, key, glyph]) => { const visibleLabel = label(key, text); return '<button type="button" data-section="' + key + '" aria-label="' + visibleLabel + '">' + icon(glyph) + '<span>' + visibleLabel + '</span></button>'; }).join('') + '</div></div>' : ''; }).join('');
    nav.classList.add('io-phase1-nav');
    nav.querySelectorAll('.nav-group-label').forEach(labelNode => labelNode.remove());
    nav.querySelectorAll('[data-section]').forEach(button => { button.hidden = false; button.setAttribute('aria-hidden', 'false'); });
    const current = new URL(window.location.href).pathname;
    const sectionKey = id => id === 'catalogWorkspace' ? 'lpu' : id === 'training' ? 'trainings' : id;
    const allowedSections = new Set([...nav.querySelectorAll('button[data-section]')].map(item => item.dataset.section));
    let closeDrawer = () => {};
    let navigationGeneration = 0;
    window.ioShowSection = id => {
      const key = sectionKey(id);
      if (!allowedSections.has(key)) return;
      if (key === 'portal') { location.assign('/portal'); return; }
      const item = document.querySelector('#io-phase1-nav button[data-section="'+key+'"]');
      for (const link of nav.querySelectorAll('button[data-section]')) {
        link.classList.toggle('active', link === item);
        if (link === item) link.setAttribute('aria-current','page');
        else link.removeAttribute('aria-current');
      }
      const path = document.querySelector('.io-path');
      if (path && item) {
        path.querySelector('[data-area]').textContent = item.closest('.io-phase1-nav-group')?.querySelector('h3')?.textContent || 'Início';
        path.querySelector('strong').textContent = item.getAttribute('aria-label') || item.textContent;
      }
      window.activeSection(key);
      window.dispatchEvent(new CustomEvent('integralone:section-open', { detail: key }));
      if (key === 'account' && window.__ioShellReady) window.dispatchEvent(new Event('integralone:dashboard-open'));
      if (key === 'security') void window.loadSecurity();
    };
    // The shell owns menu navigation. Other module scripts may decorate the same
    // buttons, but they must not compete with section activation or reselect a
    // previous section after the user's click.
    document.addEventListener('click', event => {
      const button = event.target.closest?.('.io-phase1-nav button[data-section]');
      if (!button || button.hidden) return;
      event.preventDefault();
      const requested = button.dataset.section;
      const generation = ++navigationGeneration;
      closeDrawer();
      if (requested === 'portal') {
        event.stopImmediatePropagation();
        window.ioShowSection(requested);
        return;
      }
    // Catálogo, treinamentos e alocações são montados por scripts de domínio
    // depois do shell. Deixe os bridges desses módulos receberem o clique
    // quando ainda não houver uma seção montada; bloquear aqui causava
    // navegação para a seção anterior ou uma tela vazia.
    const sectionSelector = requested === 'lpu'
      ? '#catalogWorkspace'
      : (['training', 'trainings'].includes(requested) ? '#trainings' : '#allocations');
    const deferredSection = ['lpu', 'training', 'trainings', 'allocations'].includes(requested)
      && !document.querySelector(sectionSelector);
    if (deferredSection) {
      // The domain script may still be mounting the section. Do not activate a
      // nonexistent section, but complete the navigation as soon as it exists.
      [0, 100, 300, 700].forEach(delay => window.setTimeout(() => {
        if (generation === navigationGeneration && window.__ioPhaseSection !== requested && document.querySelector(sectionSelector)) {
          const mountedTarget = requested === 'lpu' ? 'catalogWorkspace' : (['training', 'trainings'].includes(requested) ? 'trainings' : requested);
          window.ioShowSection(mountedTarget);
        }
      }, delay));
      return;
    }
    event.stopImmediatePropagation();
      const target = requested === 'lpu' && document.querySelector('#catalogWorkspace')
        ? 'catalogWorkspace'
        : (['training', 'trainings'].includes(requested) && document.querySelector('#trainings') ? 'trainings' : requested);
      window.ioShowSection(target);
      if (requested === 'members') loadMemberSection();
      if (requested === 'roles') window.loadPermissions?.();
    }, true);
    const oldSidebar = document.querySelector('.io-phase1-sidebar');
    if (!oldSidebar) {
      const sidebar = document.createElement('aside'); sidebar.className = 'io-phase1-sidebar'; sidebar.innerHTML = '<div class="sidebar-logo"><img src="/assets/brand/integral-one-logo-white.png" alt="Integral One"></div>' + nav.outerHTML; const sidebarNav = sidebar.querySelector('.io-phase1-nav'); if (sidebarNav) sidebarNav.id = 'io-phase1-nav'; document.body.prepend(sidebar); nav.remove();
      const main = document.createElement('div'); main.className = 'io-phase1-main'; while (app.firstChild) main.appendChild(app.firstChild); app.appendChild(main);
      const content = document.createElement('div'); content.className = 'io-phase1-content'; while (main.firstChild) content.appendChild(main.firstChild); main.appendChild(content);
      const topbar = document.createElement('header'); topbar.className = 'io-phase1-topbar'; topbar.innerHTML = '<button class="io-phase1-mobile-toggle" type="button" aria-label="Abrir menu" aria-controls="io-phase1-sidebar" aria-expanded="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"></path></svg></button><div class="io-path" aria-label="Caminho de navegação"><span data-area></span>' + icon('next') + '<strong aria-current="page"></strong></div><div class="io-tenant-switcher"><button class="io-tenant-trigger" type="button" aria-haspopup="dialog" aria-expanded="false">'+icon('building')+'<strong data-tenant-active>Carregando…</strong>'+icon('down')+'</button><div class="io-tenant-menu" data-open="false" role="dialog" aria-label="Trocar ambiente"><input type="search" data-tenant-search placeholder="Pesquisar ambiente" aria-label="Pesquisar ambiente"><div data-tenant-options></div><p class="muted" data-tenant-status role="status"></p></div></div><div class="io-phase1-user"><button class="io-phase1-user-trigger" type="button" aria-expanded="false"><span class="io-phase1-avatar">U</span><span class="io-phase1-user-meta"><strong>Usuário</strong><span>' + roleText + '</span></span>'+icon('down')+'</button><div class="io-phase1-user-menu" data-open="false"><a href="#" data-user-account>Minha conta</a><a href="#" data-user-organization>Organização</a><button type="button" data-user-logout>Sair</button></div></div>';
      main.prepend(topbar);
      const backdrop = document.createElement('div'); backdrop.className = 'io-phase1-backdrop'; backdrop.dataset.open = 'false'; document.body.appendChild(backdrop);
      const sidebarRef = sidebar;
      sidebarRef.id = 'io-phase1-sidebar';
      const toggle = topbar.querySelector('.io-phase1-mobile-toggle');
      const mobile = window.matchMedia('(max-width: 800px)');
      let lastFocusedBeforeMenu = null;
      const setDrawer = open => {
        const hidden = mobile.matches && !open;
        sidebarRef.inert = hidden;
        sidebarRef.setAttribute('aria-hidden', String(hidden));
        sidebarRef.dataset.open = String(open);
        backdrop.dataset.open = String(open);
        toggle.setAttribute('aria-expanded', String(open));
        app.inert = open;
      };
      closeDrawer = () => {
        const restore = sidebarRef.dataset.open === 'true' || sidebarRef.contains(document.activeElement);
        app.inert = false;
        if (mobile.matches && restore) (lastFocusedBeforeMenu || toggle).focus();
        setDrawer(false);
        lastFocusedBeforeMenu = null;
      };
      setDrawer(false);
      mobile.addEventListener('change', closeDrawer);
      toggle.addEventListener('click', () => {
        if (!mobile.matches) return;
        lastFocusedBeforeMenu = toggle;
        setDrawer(true);
        sidebarRef.querySelector('button[data-section]:not([hidden])')?.focus();
      });
      backdrop.addEventListener('click', closeDrawer);
      sidebarRef.addEventListener('keydown', event => {
        if (sidebarRef.dataset.open !== 'true') return;
        if (event.key === 'Escape') {
          event.preventDefault();
          closeDrawer();
        } else if (event.key === 'Tab') {
          const buttons = [...sidebarRef.querySelectorAll('button[data-section]:not([hidden]):enabled')];
          const first = buttons[0], last = buttons.at(-1);
          if (event.target === (event.shiftKey ? first : last)) {
            event.preventDefault();
            (event.shiftKey ? last : first)?.focus();
          }
        }
      });
      const trigger = topbar.querySelector('.io-phase1-user-trigger'); const menu = topbar.querySelector('.io-phase1-user-menu'); trigger.addEventListener('click', () => { const open = menu.dataset.open !== 'true'; menu.dataset.open = String(open); trigger.setAttribute('aria-expanded', String(open)); });
      const closeUser = () => { menu.dataset.open = 'false'; trigger.setAttribute('aria-expanded', 'false'); };
      document.addEventListener('click', event => { if (!event.target.closest?.('.io-phase1-user')) closeUser(); });
      document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && menu.dataset.open === 'true') { closeUser(); trigger.focus(); }
      });
      topbar.querySelector('[data-user-organization]').hidden = !allowedSections.has('organization');
      const tenantTrigger = topbar.querySelector('.io-tenant-trigger'); const tenantMenu = topbar.querySelector('.io-tenant-menu'); const tenantSearch = topbar.querySelector('[data-tenant-search]'); const tenantOptions = topbar.querySelector('[data-tenant-options]'); const tenantStatus = topbar.querySelector('[data-tenant-status]'); let tenantBusy = false;
      const closeTenantMenu = () => { tenantMenu.dataset.open = 'false'; tenantTrigger.setAttribute('aria-expanded', 'false'); };
      const renderTenants = () => { const organizations = Array.isArray(window.__ioOrganizations) ? window.__ioOrganizations : []; const activeId = window.__ioActiveOrganizationId || window.__ioSession?.organization?.id; const term = String(tenantSearch.value || '').trim().toLowerCase(); const activeName = organizations.find(org => org.id === activeId)?.name || window.__ioSession?.organization?.name || 'Ambiente não selecionado'; const filtered = organizations.filter(org => !term || escapeHtml(org.name || '').toLowerCase().includes(term) || String(org.slug || '').toLowerCase().includes(term)); topbar.querySelector('[data-tenant-active]').textContent = activeName; tenantTrigger.setAttribute('aria-label','Trocar ambiente, atual ' + activeName); tenantOptions.innerHTML = filtered.map(org => '<button type="button" class="io-tenant-option" data-tenant-option="' + escapeHtml(org.id) + '" data-active="' + String(org.id === activeId) + '"><strong>' + escapeHtml(org.name || 'Organização') + '</strong><small>' + escapeHtml(roleLabels[org.role] || 'Usuário autorizado') + (org.id === activeId ? ' · ativo' : '') + '</small></button>').join('') || '<p class="muted">Nenhum ambiente autorizado encontrado.</p>'; tenantOptions.querySelectorAll('[data-tenant-option]').forEach(option => option.disabled = tenantBusy); };
      tenantTrigger.addEventListener('click', () => { const open = tenantMenu.dataset.open !== 'true'; tenantMenu.dataset.open = String(open); tenantTrigger.setAttribute('aria-expanded', String(open)); if (open) { renderTenants(); tenantSearch.focus(); } }); tenantSearch.addEventListener('input', renderTenants);
      tenantOptions.addEventListener('click', async event => { const option = event.target.closest?.('[data-tenant-option]'); if (!option || tenantBusy || option.dataset.active === 'true') return; const targetId = option.dataset.tenantOption; const target = (window.__ioOrganizations || []).find(org => org.id === targetId); if (!target) return; if (document.querySelector('form[data-tenant-dirty="true"]') && !window.confirm('Há uma edição em andamento. Trocar de ambiente e descartá-la?')) return; tenantBusy = true; document.body.dataset.tenantSwitching = 'true'; tenantStatus.textContent = 'Trocando de ambiente…'; renderTenants(); try { const response = await fetch('/api/organizations/active', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ organizationId: targetId }) }); const body = await response.json().catch(() => ({})); if (!response.ok || body.ok !== true || body.organizationId !== targetId) throw new Error(body.error?.message || 'Não foi possível confirmar a troca de ambiente.'); window.__ioActiveOrganizationId = targetId; window.__ioTenantCache = new Map(); closeTenantMenu(); window.__ioReloadTenant(); return; } catch (error) { tenantStatus.textContent = error.message || 'Não foi possível trocar de ambiente.'; tenantBusy = false; document.body.dataset.tenantSwitching = 'false'; renderTenants(); } });
      document.addEventListener('click', event => { if (!event.target.closest?.('.io-tenant-switcher') && tenantMenu.dataset.open === 'true') closeTenantMenu(); }); document.addEventListener('keydown', event => { if (event.key === 'Escape' && tenantMenu.dataset.open === 'true') { closeTenantMenu(); tenantTrigger.focus(); } }); window.__ioTenantSelectorRefresh = renderTenants;
      topbar.querySelector('[data-user-account]').addEventListener('click', e => { e.preventDefault(); window.ioShowSection('account'); closeUser(); });
      topbar.querySelector('[data-user-organization]').addEventListener('click', e => { e.preventDefault(); window.ioShowSection('organization'); closeUser(); });
      topbar.querySelector('[data-user-logout]').addEventListener('click', () => { document.querySelector('#logout')?.click(); });
      const looksLikeUuid = value => /^[0-9a-f]{8}-[0-9a-f-]{27,}$/i.test(String(value || '').trim()); const name = [user.name, user.display_name, user.email?.split('@')[0]].map(value=>String(value||'').trim()).find(value=>value && !looksLikeUuid(value)) || 'Usuário';
      trigger.setAttribute('aria-label', 'Menu de ' + name + ', ' + roleText);
      topbar.querySelector('.io-phase1-user-meta strong').textContent = name; topbar.querySelector('.io-phase1-user-meta span').textContent = roleText; topbar.querySelector('.io-phase1-avatar').textContent = name.trim().charAt(0).toUpperCase();
    }
    window.__ioTenantSelectorRefresh?.();
    const routeSections = {'/':'account','/dashboard':'account','/catalogo-lpu':'lpu','/leads':'leads','/clientes':'customers','/contratos':'contracts','/servicos':'lpu','/servicos-contratados':'serviceOperations','/projetos':'projects','/tarefas':'projects','/agenda':'agenda','/documentos':'documents','/treinamentos':'training','/alocacoes':'allocations','/normas':'standards','/implantacoes':'implementations','/medicoes':'measurements','/boletins':'measurements','/usuarios':'members','/perfis':'roles','/identidade-visual':'branding','/seguranca':'security','/auditoria':'auditAdmin'};
    const requestedSection = sectionKey(routeSections[current] || window.__ioPhaseSection);
    const initialSection = allowedSections.has(requestedSection) ? requestedSection : 'account';
    window.ioShowSection(initialSection);
    if (initialSection === 'members') void loadMemberSection();
    const tidyNavigation = () => document.querySelectorAll('.io-phase1-nav .nav-group-label').forEach(labelNode => labelNode.remove());
    tidyNavigation();
    document.querySelectorAll('.io-phase1-nav [data-section]').forEach(button => { button.classList.toggle('active', button.dataset.section === initialSection); });
    document.querySelector('.io-phase1-nav')?.setAttribute('data-shell-state', 'ready');
    window.__ioShellReady = true; window.__ioShellBuilding = false; document.body.dataset.shellState = 'ready'; window.dispatchEvent(new Event('integralone:shell-ready'));
  };
  window.addEventListener('integralone:authenticated', () => boot().catch(error => { console.error('phase1-shell', error); window.dispatchEvent(new CustomEvent('integralone:shell-error', { detail: error })); }));
  if (window.__ioBootstrapReady) boot().catch(error => console.error('phase1-shell', error));
})();
</script>`;
