'use strict';

(() => {
  const header = document.querySelector('.ec-head');
  const button = header.querySelector('.ec-toggle');
  const nav = header.querySelector('#main-nav');
  const narrow = window.matchMedia('(max-width: 61rem)');

  function toggle(open) {
    button.setAttribute('aria-expanded', String(open));
    button.querySelector('span').textContent = open ? 'Close' : 'Menu';
    nav.hidden = narrow.matches && !open;
    button.hidden = !narrow.matches;
  }

  toggle(false);
  button.addEventListener('click', () => toggle(nav.hidden));
  document.addEventListener('click', event => {
    if (!header.contains(event.target) || event.target.closest('a')) toggle(false);
  });
  header.addEventListener('focusout', event => {
    if (event.relatedTarget && !header.contains(event.relatedTarget)) toggle(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && narrow.matches && !nav.hidden) {
      toggle(false);
      button.focus();
    }
  });
  narrow.addEventListener('change', () => toggle(false));

  // Preserve deep links into expandable sections, including back/forward.
  function revealAnchor() {
    const target = document.getElementById(location.hash.slice(1));
    const details = target?.closest('details');
    if (details && !details.open) {
      details.open = true;
      target.scrollIntoView();
    }
  }
  window.addEventListener('hashchange', revealAnchor);
  revealAnchor();
})();
