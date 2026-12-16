'use strict';

// Money is in integer USD cents through every addition and comparison.
// The only fractional-cent result is the displayed monthly cost per employee.
const costModel = (() => {
  const categories = ['software', 'forms', 'storage', 'support', 'ai', 'other'];

  function cents(raw, required = false) {
    const text = String(raw ?? '').trim();
    if (text === '' && !required) return 0;
    const match = /^\$?(\d{1,7}|\d{1,3}(?:,\d{3}){1,2})?(?:\.(\d{0,2}))?$/.exec(text);
    if (!match || (!match[1] && !match[2])) return null;
    const amount = Number((match[1] || '0').replaceAll(',', '')) * 100 + Number((match[2] || '').padEnd(2,'0'));
    return amount <= 999999999 ? amount : null;
  }

  function count(raw) {
    const value = String(raw ?? '').trim();
    return /^\d{1,5}$/.test(value) && +value >= 1 && +value <= 10000 ? +value : null;
  }

  function compare(values) {
    const errors = {};
    const users = count(values.users);
    const staff = String(values.staff ?? '').trim() ? count(values.staff) : users;
    const countError = 'Enter a whole number from 1 to 10,000.';
    if (!users) errors.users = countError;
    if (users && !staff) errors.staff = countError;

    const read = (key, required = false) => {
      const amount = cents(values[key], required);
      if (amount === null) errors[key] = 'Enter $0 to $9,999,999.99, with at most two decimal places.';
      return amount ?? 0;
    };
    const currentKeys = ['license', 'hosting', ...categories.map(key => 'now_' + key)];
    const hasBill = currentKeys.some(key => String(values[key] ?? '').trim() !== '');
    const current = users * read('license') + read('hosting')
      + categories.reduce((total, key) => total + read('now_' + key), 0);
    const extras = categories.reduce((total, key) => total + read('new_' + key), 0);
    const missing = !String(values.quote ?? '').trim();
    const quote = read('quote');
    if (Object.keys(errors).length) return {errors};
    const totals = monthly => ({monthly, annual: monthly * 12, perEmployee: monthly / staff});
    const scenario = hosting => {
      const total = totals(hosting + extras);
      const difference = hasBill ? current - total.monthly : null;
      return {hosting, ...total, difference};
    };
    return {
      users, staff, missing, hasBill, extras,
      current: hasBill ? totals(current) : null,
      options: missing ? [] : [scenario(quote)]
    };
  }
  return {categories, cents, count, compare};
})();
if (typeof module !== 'undefined') module.exports = costModel;
