import { implementationsPage as rawImplementationsPage } from './implementations-ui-final.js';

// The team enhancement was appended as an inline script and had a syntax error.
// Remove only that optional enhancement from the rendered page so the persisted
// implementation UI and its API-backed workflow remain available.
// Mount the implementation section against the stable application root. The
// previous version depended on #leads being present at script evaluation time,
// which made the menu item exist without its destination section in some boot
// orders.
const normalizedImplementationsPage = rawImplementationsPage
  .replace("const main=document.querySelector('main'),nav=main?.querySelector('nav'),anchor=document.querySelector('#leads');if(!main||!nav||!anchor)return;", "const main=document.querySelector('main'),nav=main?.querySelector('nav');if(!main||!nav)return;const anchor=document.querySelector('#leads')||main;")
  .replace('anchor.parentElement.insertAdjacentHTML', 'main.insertAdjacentHTML')
  .replace("window.addEventListener('integralone:authenticated',boot,{once:true});", '');

// Locate the optional team enhancement after all normalization.  Slicing with
// offsets from rawImplementationsPage corrupts the script when a replacement
// changes the string length, producing invalid HTML such as `const<script>`.
const teamScriptPattern = /<script\s+id=["']integral-implementation-team-ui["'][^>]*>[\s\S]*?<\/script>/i;
export const implementationsPage = normalizedImplementationsPage.replace(teamScriptPattern, '');
