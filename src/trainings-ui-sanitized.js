import { trainingUiScript as rawTrainingUiScript } from './trainings-ui.js';

// The training panel can be initialized before the navigation bridge inserts
// its button. Bind only when the button exists; the bridge handles late setup.
export const trainingUiScript = rawTrainingUiScript.replace(
  "nav.querySelector('[data-section=\"training\"]').onclick=",
  "nav.querySelector('[data-section=\"training\"]')?.addEventListener('click',"
).replace(
  "activeSection('training');q('#trainings').hidden=false;fill();list()};",
  "activeSection('training');q('#trainings').hidden=false;fill();list()});"
);
