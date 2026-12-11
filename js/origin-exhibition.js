/* Chapter 01 context selector; no external dependencies. */
(() => {
  'use strict';
  const gallery = document.getElementById('origin-experience');
  if (!gallery) return;
  const states = {
    benin: {
      index: 'CONTEXT 01 / ROYAL HERITAGE',
      title: 'A place of remembrance.',
      description: 'At the royal ancestral altar, brass heads and carved ivory tusks were part of a living tradition of commemoration and royal history.',
      caption: 'Photograph: Cyril Punch, May 1891. Royal altar, Benin City.',
      photoLabel: '1891 / BENIN CITY',
      next: 'SEE THE MUSEUM CONTEXT'
    },
    museums: {
      index: 'CONTEXT 02 / MUSEUM COLLECTIONS',
      title: 'A different kind of display.',
      description: 'In museums, Benin objects are catalogued and interpreted as collection pieces. Their cultural significance, however, extends beyond the display case.',
      caption: 'Modern museum display. Add the institution, photographer, date and image credit before publication.',
      photoLabel: 'IN MUSEUM COLLECTIONS',
      next: 'RETURN TO BENIN CONTEXT'
    }
  };
  let current = 'benin';
  const buttons = [...gallery.querySelectorAll('[data-origin]')];
  const images = [...gallery.querySelectorAll('[data-origin-image]')];
  const label = gallery.querySelector('#origin-image-label');
  const index = gallery.querySelector('#origin-context-index');
  const title = gallery.querySelector('#origin-context-title');
  const description = gallery.querySelector('#origin-context-description');
  const caption = gallery.querySelector('#origin-context-caption');
  const next = gallery.querySelector('#origin-next');
  function setState(name) {
    if (!states[name]) return;
    current = name;
    const state = states[name];
    buttons.forEach(button => {
      const active = button.dataset.origin === name;
      button.classList.toggle('is-active',active);
      button.setAttribute('aria-pressed',String(active));
    });
    images.forEach(image => {
      const active = image.dataset.originImage === name;
      image.classList.toggle('is-active',active);
      image.setAttribute('aria-hidden',String(!active));
    });
    label.textContent = state.photoLabel;
    index.textContent = state.index;
    title.textContent = state.title;
    description.textContent = state.description;
    caption.textContent = state.caption;
    next.firstChild.textContent = state.next + ' ';
  }
  buttons.forEach(button => button.addEventListener('click',()=>setState(button.dataset.origin)));
  next.addEventListener('click',()=>setState(current === 'benin' ? 'museums' : 'benin'));
  const museum = gallery.querySelector('[data-origin-image="museums"]');
  const museumImage = museum.querySelector('img');
  const missing = museum.querySelector('.origin-image-missing');
  museumImage.addEventListener('error',()=>{museumImage.hidden=true;missing.hidden=false;});
  museumImage.addEventListener('load',()=>{museumImage.hidden=false;missing.hidden=true;});
  if (museumImage.complete && !museumImage.naturalWidth) {
    museumImage.hidden=true;missing.hidden=false;
  }
  setState(current);
})();
