import { implementationsPage as rawImplementationsPage } from './implementations-ui-final.js';

// The team enhancement was appended as an inline script and had a syntax error.
// Remove only that optional enhancement from the rendered page so the persisted
// implementation UI and its API-backed workflow remain available.
const teamScriptMarker = "(()=>{let implementationId=null;const q=s=>document.querySelector(s);";
const teamScriptStart = rawImplementationsPage.indexOf(teamScriptMarker);
const teamScriptTagStart = teamScriptStart >= 0 ? rawImplementationsPage.lastIndexOf('<script', teamScriptStart) : -1;
const teamScriptEnd = teamScriptStart >= 0 ? rawImplementationsPage.indexOf('</script>', teamScriptStart) : -1;

// Mount the implementation section against the stable application root. The
// previous version depended on #leads being present at script evaluation time,
// which made the menu item exist without its destination section in some boot
// orders.
const normalizedImplementationsPage = rawImplementationsPage
  .replace("const main=document.querySelector('main'),nav=main?.querySelector('nav'),anchor=document.querySelector('#leads');if(!main||!nav||!anchor)return;", "const main=document.querySelector('main'),nav=main?.querySelector('nav');if(!main||!nav)return;const anchor=document.querySelector('#leads')||main;")
  .replace('anchor.parentElement.insertAdjacentHTML', 'main.insertAdjacentHTML')
  .replace("window.addEventListener('integralone:authenticated',boot,{once:true});", '');

export const implementationsPage = teamScriptTagStart >= 0 && teamScriptEnd > teamScriptTagStart
  ? normalizedImplementationsPage.slice(0, teamScriptTagStart) + normalizedImplementationsPage.slice(teamScriptEnd + '</script>'.length)
  : normalizedImplementationsPage;
