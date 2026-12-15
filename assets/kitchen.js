'use strict';

(() => {
  const scene = document.querySelector('#kitchen');
  const switcher = scene.querySelector('.view-switch');
  const views = [...switcher.querySelectorAll('[data-scene]')];
  const next = scene.querySelector('#selected-link');
  const sketch = {
    title: 'E-01 · Equipment sketch',
    caption: 'The original drawing identifies the lineup. The offset shown here illustrates the field note.',
    action: 'Open the source drawing',
    href: 'https://enginecore-cafe-production.up.railway.app/showcase/?view=drawing'
  };

  // Each marker is a plain Café link until the interactive view is ready.
  const items = [...scene.querySelectorAll('a[data-pin]')].map(link => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = link.className;
    button.setAttribute('aria-label', link.getAttribute('aria-label'));
    button.setAttribute('aria-controls', 'selected-tool selected-caption selected-link');
    button.append(...link.childNodes);
    const item = {
      button,
      title: button.getAttribute('aria-label'),
      caption: link.dataset.caption,
      href: link.href,
      action: link.dataset.action,
      name: link.dataset.pin
    };
    button.addEventListener('click', () => {
      selected = item;
      update('today');
    });
    link.replaceWith(button);
    return item;
  });
  let selected = items.find(item => item.name === 'fryer');

  function update(view) {
    const item = view === 'drawing' ? sketch : selected;
    for (const control of views) {
      const active = control.dataset.scene === view;
      control.setAttribute('aria-pressed', String(active));
      document.getElementById(control.dataset.scene).hidden = !active;
    }
    for (const entry of items) {
      entry.button.setAttribute('aria-pressed', String(entry === selected));
    }
    scene.querySelector('#selected-tool').textContent = item.title;
    scene.querySelector('#selected-caption').textContent = item.caption;
    next.querySelector('span').textContent = item.action;
    next.href = item.href;
  }
  views.forEach(button => button.addEventListener('click', () => update(button.dataset.scene)));
  update('today');
  switcher.hidden = false;

  // Keep the six role destinations available as normal articles without JS.
  const picker = document.querySelector('.role-picker');
  const roles = [...picker.querySelectorAll('[data-role-target]')];
  function choose(button) {
    for (const role of roles) {
      role.setAttribute('aria-pressed', String(role === button));
      document.getElementById(role.dataset.roleTarget).hidden = role !== button;
    }
  }
  function fromHash() {
    const button = roles.find(candidate => '#' + candidate.dataset.roleTarget === location.hash);
    if (button) {
      choose(button);
      picker.scrollIntoView({block:'start'});
    }
  }
  for (const button of roles) {
    button.addEventListener('click', () => {
      choose(button);
      history.replaceState(null, '', '#' + button.dataset.roleTarget);
    });
  }
  choose(roles[0]);
  picker.hidden = false;
  fromHash();
  window.addEventListener('hashchange', fromHash);
})();
