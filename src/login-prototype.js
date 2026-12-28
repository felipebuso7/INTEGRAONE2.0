export const loginPrototypeStyle = `<style id="integraone-login-prototype">
body.auth-shell:has(#auth.auth-screen:not([hidden])) { margin:0; background:#faf8f6; }
body.auth-shell #auth.auth-screen.auth-prototype {
  position:relative; isolation:isolate; display:grid!important; grid-template-columns:minmax(0,43.8%) minmax(0,1fr)!important;
  grid-template-rows:1fr!important; width:100%!important; max-width:none!important; height:auto!important;
  min-height:100dvh!important; margin:0!important; padding:0!important; overflow:visible!important; background:#faf8f6!important;
  --login-inset:clamp(28px,3.75vw,68px); --login-field:clamp(48px,3.37vw,61px);
}
body.auth-shell #auth.auth-screen.auth-prototype[hidden] { display:none!important; }
body.auth-shell #auth.auth-screen.auth-prototype::before {
  content:''; grid-area:1/1; background:#063c33 url('/assets/brand/login-infinity.png') center top / 100% auto no-repeat;
  z-index:-1;
}
body.auth-shell #auth.auth-screen.auth-prototype>.auth-brand,
body.auth-shell #auth.auth-screen.auth-prototype>.auth-copy { grid-area:1/1!important; background:none!important; margin:0!important; }
body.auth-shell #auth.auth-screen.auth-prototype>.auth-brand {
  align-self:start!important; justify-content:flex-start!important;
  padding:clamp(28px,5.7vh,50px) var(--login-inset) 0!important;
}
body.auth-shell #auth.auth-screen.auth-prototype>.auth-brand img {
  width:clamp(210px,15vw,276px)!important; max-width:100%; height:auto; max-height:none!important; object-fit:contain; object-position:left; transform:translate(-4%,-14%);
}
body.auth-shell #auth.auth-screen.auth-prototype>.auth-copy {
  display:block!important; align-self:end!important; padding:120px var(--login-inset) clamp(36px,9.8vh,86px)!important; text-align:left!important;
}
body.auth-shell #auth.auth-screen.auth-prototype>.auth-copy h1 {
  max-width:none!important; margin:0 0 12px!important; color:#fff!important;
  font-size:clamp(24px,2.9vw,54px)!important; line-height:1.18!important; letter-spacing:-.025em!important; font-weight:750!important;
}
body.auth-shell #auth.auth-screen.auth-prototype>.auth-copy p:not(.eyebrow) {
  max-width:none!important; margin:0!important; color:#fff!important; font-size:clamp(14px,1.4vw,25px)!important; line-height:1.4!important;
}
body.auth-shell #auth.auth-screen.auth-prototype>form#login, body.auth-shell #auth.auth-screen.auth-prototype>#passwordResetView {
  grid-area:1/2!important; place-self:center!important; transform:translateY(-12px);
  width:min(560px,calc(100% - 2 * var(--login-inset)))!important; max-width:none!important; margin:0!important; padding:0!important;
  border:0!important; border-radius:0!important; box-shadow:none!important; background:transparent!important;
}
body.auth-shell #auth.auth-screen.auth-prototype>form#login .phase1-auth-heading {
  margin:0 0 9px!important; text-align:center; color:#093d33!important; font-size:clamp(26px,2.37vw,43px)!important;
  line-height:1.16!important; font-weight:750!important; letter-spacing:-.025em!important;
}
body.auth-shell #auth.auth-screen.auth-prototype>form#login .phase1-auth-description {
  margin:0 0 clamp(24px,2.55vw,46px)!important; text-align:center; color:#3e4a5d!important;
  font-size:clamp(15px,1.42vw,26px)!important; line-height:1.38!important;
}
body.auth-shell #auth.auth-screen.auth-prototype>form#login .auth-field { gap:8px!important; margin-bottom:clamp(14px,1.25vw,23px)!important; }
body.auth-shell #auth.auth-screen.auth-prototype>form#login .auth-field label {
  color:#09352d!important; font-size:clamp(15px,1.23vw,22px)!important; font-weight:650!important;
}
body.auth-shell #auth.auth-screen.auth-prototype>form#login .auth-field input {
  min-height:var(--login-field)!important; border:1px solid #8ca9a2!important; border-radius:12px!important;
  background:#faf8f6!important; color:#17362f!important; font-size:clamp(16px,1.21vw,22px)!important; padding-inline-start:clamp(14px,1.3vw,24px)!important;
}
body.auth-shell #auth.auth-screen.auth-prototype>form#login input::placeholder { color:#586477; opacity:1; }
body.auth-shell #auth.auth-screen.auth-prototype>form#login .auth-submit {
  min-height:calc(var(--login-field) + 4px)!important; margin-top:clamp(8px,.84vw,15px)!important;
  border-radius:12px!important; background:#045746!important; font-size:clamp(17px,1.38vw,25px)!important; font-weight:700!important;
}
body.auth-shell #auth.auth-screen.auth-prototype>form#login .auth-submit:hover { background:#06483d!important; }
body.auth-shell #auth.auth-screen.auth-prototype>form#login #showRecovery {
  margin-top:clamp(16px,1.55vw,28px)!important; color:#005745!important; font-weight:650!important;
  font-size:clamp(15px,1.22vw,22px)!important; text-decoration:underline; text-underline-offset:4px;
}
body.auth-shell #auth.auth-screen.auth-prototype .auth-password-toggle { right:12px!important; color:#4d596c!important; min-width:44px; min-height:44px; }
body.auth-shell #auth.auth-screen.auth-prototype .auth-password-toggle svg { width:25px!important; height:25px!important; }
body.auth-shell #auth.auth-screen.auth-prototype :is(button,input):focus-visible { outline:2px solid #087464!important; outline-offset:3px; }
body.auth-shell #auth.auth-screen.auth-prototype>form#login[hidden],body.auth-shell #auth.auth-screen.auth-prototype>#passwordResetView[hidden] { display:none!important; }
body.auth-shell #auth.auth-screen.auth-prototype>.auth-invite {
  display:block!important; position:absolute; right:var(--login-inset); bottom:clamp(18px,6.6vh,58px);
  width:auto!important; margin:0!important; padding:0!important; color:#3e4a5d!important; font-size:clamp(12px,.99vw,18px)!important;
}
@media(max-width:760px) {
  body.auth-shell #auth.auth-screen.auth-prototype { grid-template-columns:minmax(0,1fr)!important; grid-template-rows:auto auto 1fr!important; align-content:start; }
  body.auth-shell #auth.auth-screen.auth-prototype::before { grid-area:1 / 1 / 3 / 2; background-position:center 24%; background-size:cover; }
  body.auth-shell #auth.auth-screen.auth-prototype>.auth-brand { grid-area:1/1!important; padding:24px 24px 14px!important; }
  body.auth-shell #auth.auth-screen.auth-prototype>.auth-copy { grid-area:2/1!important; width:100%; padding:10px 24px 24px!important; }
  body.auth-shell #auth.auth-screen.auth-prototype>form#login,body.auth-shell #auth.auth-screen.auth-prototype>#passwordResetView {
    grid-area:3/1!important; width:min(100% - 48px,480px)!important; margin:32px auto 24px!important; transform:none;
  }
  body.auth-shell #auth.auth-screen.auth-prototype>.auth-invite { position:static; grid-area:4/1!important; padding:0 24px 22px!important; text-align:center; justify-self:center; }
}
@media(min-width:761px) and (max-height:640px) {
  body.auth-shell #auth.auth-screen.auth-prototype>form#login,body.auth-shell #auth.auth-screen.auth-prototype>#passwordResetView { margin-block:36px 70px!important; transform:none; }
}
</style>`;
