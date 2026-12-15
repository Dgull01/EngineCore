'use strict';

(() => {
  // The native disclosure and its CSS work even before this script loads.
  const header = document.querySelector('.ec-head');
  const menu = header.querySelector('.ec-menu');
  const button = menu.querySelector('summary');
  const narrow = window.matchMedia('(max-width: 61rem)');

  function closeMenu() {
    if (menu.open) menu.open = false;
  }
  document.addEventListener('click', event => {
    if (!header.contains(event.target) || event.target.closest('a')) closeMenu();
  });
  header.addEventListener('focusout', event => {
    if (event.relatedTarget && !header.contains(event.relatedTarget)) closeMenu();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.open) {
      closeMenu();
      button.focus();
    }
  });
  narrow.addEventListener('change', closeMenu);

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
