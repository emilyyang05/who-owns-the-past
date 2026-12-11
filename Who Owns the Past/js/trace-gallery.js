/* Progressive disclosure for the Trace exhibition — no duplicate case-study section. */
(() => {
  'use strict';
  const buttons = [...document.querySelectorAll('.trace-object[data-artifact]')];
  const drawer = document.getElementById('trace-reveal');
  const picker = document.getElementById('benin-artifact-picker');
  const title = document.getElementById('trace-selected-title');
  const close = document.getElementById('trace-close-journey');
  if (!drawer || !picker || !buttons.length) return;
  const names = {
    plaques:'Warrior Chief & Junior Court Official',
    okukor:'Okukor - Bronze Cockerel',
    head:'Commemorative Head of a King'
  };
  function selectCase(caseId) {
    if (!names[caseId]) return;
    drawer.hidden = false;
    picker.value = caseId;
    title.textContent = names[caseId];
    buttons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.artifact === caseId)));
    picker.dispatchEvent(new Event('change', { bubbles: true }));
    window.dispatchEvent(new Event('benin:journey-open'));
    drawer.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});
  }
  buttons.forEach(btn => btn.addEventListener('click', () => selectCase(btn.dataset.artifact)));
  close?.addEventListener('click', () => {
    drawer.hidden = true;
    buttons.forEach(b => b.setAttribute('aria-pressed','false'));
    document.getElementById('journeys')?.scrollIntoView({block:'start'});
  });
  // Map country filter and the comparison country filter should describe the same selection.
  window.addEventListener('benin:map-selection', event => {
    const top = document.getElementById('benin-top-country');
    if (!top || !event.detail) return;
    const choice = [...top.options].some(x => x.value === event.detail.country) ? event.detail.country : 'all';
    if (top.value !== choice) { top.value = choice; top.dispatchEvent(new Event('change')); }
  });
})();
