/**
 * Unslop 05/06 — acabamento, estados e motion.
 * Credit: unslop by @heydamir (CC BY 4.0).
 *
 * This is intentionally a shared presentation layer. It does not create
 * data, alter API behavior, or replace real loading/error responses.
 */
export const unslopInteractionsPatch = String.raw`<style id="integral-unslop-interactions">
:root{
  --io-motion-ease:cubic-bezier(.2,.7,.2,1);
  --io-motion-fast:140ms;
  --io-motion-normal:200ms;
  --io-control-radius:8px;
}

body:not(.auth-shell) #app button,
body:not(.auth-shell) #app a,
body:not(.auth-shell) #app input,
body:not(.auth-shell) #app select,
body:not(.auth-shell) #app textarea,
body.auth-shell #auth button,
body.auth-shell #auth a,
body.auth-shell #auth input,
body.auth-shell #auth select,
body.auth-shell #auth textarea{
  transition-property:background-color,border-color,color,box-shadow,opacity,transform;
  transition-duration:var(--io-motion-fast);
  transition-timing-function:var(--io-motion-ease);
}

body:not(.auth-shell) #app button,
body:not(.auth-shell) #app input,
body:not(.auth-shell) #app select,
body:not(.auth-shell) #app textarea,
body.auth-shell #auth button,
body.auth-shell #auth input,
body.auth-shell #auth select,
body.auth-shell #auth textarea{
  border-radius:var(--io-control-radius);
}

body:not(.auth-shell) #app button:focus-visible,
body:not(.auth-shell) #app a:focus-visible,
body:not(.auth-shell) #app input:focus-visible,
body:not(.auth-shell) #app select:focus-visible,
body:not(.auth-shell) #app textarea:focus-visible,
body.auth-shell #auth button:focus-visible,
body.auth-shell #auth a:focus-visible,
body.auth-shell #auth input:focus-visible,
body.auth-shell #auth select:focus-visible,
body.auth-shell #auth textarea:focus-visible{
  outline:3px solid color-mix(in srgb,var(--io-color-brand-600,#0e7490) 46%,transparent);
  outline-offset:2px;
}

/* A loading state preserves the reserved structure without visual noise. */
body:not(.auth-shell) #app .skeleton,
body:not(.auth-shell) #app .io-skeleton,
body:not(.auth-shell) #app .dashboard-profile-loading,
body:not(.auth-shell) #app [aria-busy="true"] .skeleton{
  background:var(--io-color-surface-muted,#eef4f7)!important;
  background-image:none!important;
  animation:none!important;
}

/* Draft/dirty state remains visible, but does not pulse indefinitely. */
body:not(.auth-shell) #app .agenda-a3-draft{
  animation:none!important;
  outline:2px solid var(--io-color-warning,#b45309);
  outline-offset:2px;
}

/* Status surfaces use hierarchy rather than inflated pills. */
body:not(.auth-shell) #app .badge,
body:not(.auth-shell) #app .io-badge,
body:not(.auth-shell) #app .status-badge{
  border-radius:6px;
  box-shadow:none;
}
body:not(.auth-shell) #app .toast,
body:not(.auth-shell) #app .io-toast{
  min-height:44px;
  line-height:1.4;
}
body:not(.auth-shell) #app .empty-state,
body:not(.auth-shell) #app .io-empty,
body:not(.auth-shell) #app .io-error,
body:not(.auth-shell) #app .io-loading{
  min-height:144px;
  padding:24px;
}

/* Avoid accidental scale/bounce treatments on product controls and cards. */
body:not(.auth-shell) #app .dashboard-indicator:hover,
body:not(.auth-shell) #app .dashboard-profile-card:hover,
body:not(.auth-shell) #app .io-account-card:hover{
  transform:none!important;
}
body:not(.auth-shell) #app button:hover,
body:not(.auth-shell) #app a:hover{
  transition-duration:var(--io-motion-fast);
}

@media(prefers-reduced-motion:reduce){
  body:not(.auth-shell) #app *,
  body.auth-shell #auth *{
    animation-duration:1ms!important;
    animation-iteration-count:1!important;
    scroll-behavior:auto!important;
    transition-duration:1ms!important;
  }
}
</style>
<script id="integral-unslop-interactions">
(()=>{
  const syncBusy=()=>{
    document.querySelectorAll('form[data-prevent-double-submit]').forEach(form=>{
      const submitting=form.dataset.ioSubmitting==='true';
      form.setAttribute('aria-busy',String(submitting));
      form.querySelectorAll('button[type="submit"]').forEach(button=>{
        if(submitting){button.dataset.ioSubmitDisabled=button.disabled?'true':'false';button.disabled=true;}
        else if(button.dataset.ioSubmitDisabled==='false'){button.disabled=false;delete button.dataset.ioSubmitDisabled;}
      });
    });
  };
  document.addEventListener('submit',event=>{
    const form=event.target.closest?.('form[data-prevent-double-submit]');
    if(!form)return;
    if(form.dataset.ioSubmitting==='true'){event.preventDefault();event.stopImmediatePropagation();return;}
    form.dataset.ioSubmitting='true';
    syncBusy();
  },true);
  document.addEventListener('io:submit-finished',event=>{
    const form=event.target.closest?.('form[data-prevent-double-submit]');
    if(form){form.dataset.ioSubmitting='false';syncBusy();}
  });
  const observer=new MutationObserver(syncBusy);
  observer.observe(document.body,{childList:true,subtree:true});
  syncBusy();
})();
</script>`;
