'use strict';

// Original trade and topic links still select the corresponding inquiry.
(() => {
  const query = new URLSearchParams(location.search);
  const tradeKey = query.get('trade');
  const trade = {electrical: 'Electrical', plumbing: 'Plumbing', sprinkler: 'Sprinkler'}[tradeKey];
  if (typeof trade === 'string') {
    document.querySelector('#tool-access').open = true;
    document.querySelector('#access-title').textContent = trade + ' tools';
    document.querySelector('#access-copy').textContent = trade + ' is planned. Tell us what your crew needs or explore the other trades.';
  } else if (tradeKey === 'hvac' || tradeKey === 'fire-alarm') {
    location.replace('/' + tradeKey + '.html');
    return;
  }
  const topic = query.get('topic') || tradeKey;
  if (typeof topic === 'string' && [...document.querySelectorAll('#homepage-demo-form option')].some(item => item.value === topic)) {
    document.body.dataset.inquiry = topic;
  }
})();
