'use strict';

(() => {
  const tool = document.getElementById('cost-tool');
  const get = id => document.getElementById(id);
  const controls = [...tool.querySelectorAll('input, select')];
  const mode = get('mode');
  const planning = mode.querySelector('[value=planning]');
  const content = get('result-content');
  const money = new Intl.NumberFormat('en-US', {style:'currency', currency:'USD'});
  const usd = cents => money.format(cents / 100);
  const extraSummary = get('extra-summary');
  const initialSummary = extraSummary.textContent;
  const initialHint = get('scope-hint').textContent;
  const create = (tag, text, className) => {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  };

  function entry(heading, totals, maximum, today) {
    const group = create('div', '', today ? 'result-row today' : 'result-row');
    const title = create('h4', heading);
    const monthly = create('span', ' ' + usd(totals.monthly) + '/mo');
    title.append(monthly);
    const bar = create('div', '', 'track');
    const fill = create('div');
    fill.style.width = (maximum ? totals.monthly / maximum * 100 : 0) + '%';
    bar.setAttribute('aria-hidden', 'true');
    bar.append(fill);
    const line = create('div', usd(totals.annual) + '/year · ' + usd(totals.perEmployee) + '/employee per month', 'annual');
    group.append(title, bar, line);
    if (totals.difference !== null && !today) {
      const difference = Math.abs(totals.difference);
      const label = totals.difference > 0 ? 'Potential savings' : 'EngineCore costs more';
      const text = !difference ? 'Same cost per month and year' :
        label + ' · ' + usd(difference) + '/mo or ' + usd(difference * 12) + '/year';
      group.append(create('div', text, 'difference'));
    }
    return group;
  }

  // Print amounts as text, including any figures inside collapsed controls.
  const sheet = create('div', '', 'print-sheet');
  tool.append(sheet);
  function preparePrint(values, result) {
    const {users, staff, options} = result;
    const table = create('table');
    const add = (label, amounts, total = false) => {
      const row = table.tBodies[0].insertRow();
      const name = create('th', label);
      name.scope = 'row';
      row.append(name);
      for (const amount of amounts) row.insertCell().textContent = amount;
      if (total) row.className = 'print-total';
    };
    const headers = table.createTHead().insertRow();
    const titles = options.length === 2 ? ['EngineCore low', 'EngineCore high'] : ['EngineCore'];
    for (const heading of ['Monthly expenses', 'Today', ...titles]) headers.append(create('th', heading));
    table.createTBody();
    const fee = costModel.cents(values.license);
    add('Licenses · ' + users + ' × ' + usd(fee) + ' today', [usd(users * fee), ...options.map(() => usd(0))]);
    add('Hosting', [usd(costModel.cents(values.hosting)), ...options.map(x => usd(x.hosting))]);
    for (const key of costModel.categories) {
      const label = get('now_' + key).closest('.paired-costs > div').firstElementChild.textContent;
      add(label, [usd(costModel.cents(values['now_' + key])), ...options.map(() => usd(costModel.cents(values['new_' + key])))]);
    }
    for (const [key, title] of [['monthly','Monthly total'], ['annual','Annual total'], ['perEmployee','Per employee / month']]) {
      add(title, [result.current, ...options].map(x => usd(x[key])), true);
    }
    for (const [scale, label] of [[1,'Monthly difference'], [12,'Annual difference']]) {
      add(label, ['Baseline', ...options.map(({difference:d}) => d === 0 ? 'Same cost' :
        usd(Math.abs(d) * scale) + (d > 0 ? ' less' : ' more'))]);
    }
    sheet.replaceChildren(
      create('h2', 'Software cost comparison'),
      create('p', 'Billable users · ' + users + '     /     Employees · ' + staff + '     /     ' +
        (result.custom ? 'Custom hosting assumption' : 'Preliminary managed hosting range')),
      table,
      create('p', 'The difference shows how much less or more EngineCore would cost compared with today. Annual totals assume twelve identical months. Blank charges count as zero. Confirm usage, allowances and service scope before activation.')
    );
  }

  function render() {
    const users = costModel.count(get('users').value);
    const large = users > costModel.planning.users;
    planning.disabled = large;
    if (large) mode.value = 'custom';
    const custom = mode.value === 'custom';
    get('own-price').hidden = !custom;
    get('scope-hint').textContent = large
      ? 'Over 10 users? The early range does not apply. Enter your own monthly estimate or quote. Include management and upkeep.'
      : custom ? 'Use an all-in amount or a low and high estimate. Include management and upkeep, or enter them separately below.'
        : initialHint;
    const values = Object.fromEntries(controls.map(control => [control.id, control.value]));
    const result = costModel.compare(values);
    sheet.replaceChildren();
    const extraKeys = control => /^(now_|new_)/.test(control.id);
    const extras = controls.filter(extraKeys);
    const hasExtras = extras.some(control => control.value.trim());
    const invalidExtra = extras.some(control => result.errors?.[control.id]);
    const amount = prefix => usd(costModel.categories.reduce((sum, key) => sum + costModel.cents(values[prefix + key]), 0));
    extraSummary.textContent = invalidExtra ? 'Check the highlighted expenses.' :
      hasExtras ? 'Today ' + amount('now_') + ' · EngineCore ' + amount('new_') : initialSummary;
    for (const control of controls) {
      const error = result.errors?.[control.id];
      const label = get(control.id + '-error');
      if (!label) continue;
      label.hidden = !error;
      label.textContent = error || '';
      if (error) control.setAttribute('aria-invalid', 'true');
      else control.removeAttribute('aria-invalid');
    }
    get('print-costs').hidden = !!result.errors || !result.hasBill || result.missing;
    const note = get('pricing-note');
    const nodes = [];
    if (result.errors) {
      content.replaceChildren(create('p','Correct the marked amounts above to see your comparison.'));
      note.textContent = '';
      return;
    }
    if (result.hasBill && !result.missing) preparePrint(values, result);
    const maximum = Math.max(result.current?.monthly || 0, ...result.options.map(x => x.monthly));
    if (result.hasBill) nodes.push(entry('Today', result.current, maximum, true));
    else nodes.push(create('p', 'Enter a current expense to compare. If you pay nothing today, type 0.'));
    if (result.missing) nodes.push(create('p', 'Add your monthly hosting estimate to see the EngineCore total.'));
    for (const option of result.options) {
      const label = 'EngineCore · ' + usd(option.hosting).replace(/\.00$/, '') + ' hosting';
      nodes.push(entry(label, option, maximum, false));
    }
    content.replaceChildren(...nodes);
    note.textContent = result.users + (result.users === 1 ? ' user' : ' users') + ' · ' +
      result.staff + (result.staff === 1 ? ' employee' : ' employees') + ' · ' +
      (custom ? 'Your hosting assumption' : 'Preliminary hosting range') +
      ' + ' + usd(result.extras) + ' monthly extras with EngineCore. Planning only.';
  }

  tool.addEventListener('input', render);
  mode.addEventListener('change', render);
  get('reset-costs').addEventListener('click', () => {
    for (const control of controls) control.value = control === mode ? 'planning' : control.defaultValue;
    get('other-expenses').open = false;
    render();
    get('users').focus();
  });
  get('print-costs').addEventListener('click', () => window.print());
  window.addEventListener('pageshow', render);
  render();
  get('calc-fallback').hidden = true;
  tool.hidden = false;
})();
