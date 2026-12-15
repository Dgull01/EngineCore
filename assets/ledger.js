'use strict';

(() => {
  const controls = document.getElementById('trace-controls');
  const sheet = document.querySelector('.iso-wrap');
  const entries = [...controls.querySelectorAll('button')].map(button => ({
    button,
    part: document.getElementById('tag-' + button.dataset.part),
    note: document.getElementById(button.getAttribute('aria-controls'))
  }));

  function select(selected) {
    for (const entry of entries) {
      const active = selected === entry;
      entry.button.setAttribute('aria-pressed',String(active));
      entry.part.classList.toggle('highlight',active);
      entry.note.hidden = !active;
    }
    // Pan just the drawing on a small screen. The visitor keeps keyboard focus
    // and can still read the associated question below the controls.
    const label = selected.part.querySelector('rect').getBoundingClientRect();
    const frame = sheet.getBoundingClientRect();
    if (label.left < frame.left || label.right > frame.right) {
      sheet.scrollLeft = label.left < frame.left ? 0 : sheet.scrollWidth;
    }
  }
  for (const entry of entries) entry.button.addEventListener('click', () => select(entry));
  select(entries[1]);
  controls.hidden = false;
})();
