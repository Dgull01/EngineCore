const test = require('node:test');
const assert = require('node:assert/strict');
const {compare, cents, count} = require('../assets/cost-model.js');

test('an empty bill gives no verdict and explicit zero can cost less', () => {
  const blank = compare({users: '5'});
  assert.equal(blank.hasBill, false);
  assert.equal(blank.current, null);
  assert.deepEqual(blank.options.map(x => x.difference), [null, null]);
  const zero = compare({users: '5', license: '0'});
  assert.equal(zero.hasBill, true);
  assert.deepEqual(zero.options.map(x => x.difference), [-5000, -15000]);
});

test('both endpoints, exact ties and a mixed result keep their signs', () => {
  for (const [hosting, deltas] of [[50,[0,-10000]],[150,[10000,0]],[100,[5000,-5000]],[210,[16000,6000]]]) {
    const result = compare({users: 10, hosting});
    assert.deepEqual(result.options.map(x => x.difference), deltas);
  }
});

test('seats multiply only the license, headcount divides both totals, cents survive', () => {
  const r = compare({users:3, staff:4, license:'12.34', hosting:'0.02',
    now_software:5, now_forms:6, now_storage:7, now_support:8, now_ai:9, now_other:10,
    new_software:1, new_forms:2, new_storage:3, new_support:4, new_ai:5, new_other:6});
  assert.deepEqual(r.current,{monthly:8204,annual:98448,perEmployee:2051});
  assert.deepEqual(r.options[0], {hosting:5000,monthly:7100,annual:85200,perEmployee:1775,difference:1104});
  assert.equal(r.options[1].annual,205200);
});

test('larger teams need their own assumption, including an explicit zero', () => {
  const missing = compare({users:11,license:'1.50',mode:'planning'});
  assert.deepEqual(missing.options, []);
  assert.equal(missing.missing,true);
  assert.equal(missing.current.monthly,1650);
  const free = compare({users:99,low:0,now_forms:10});
  assert.equal(free.options.length,1);
  assert.equal(free.options[0].difference,1000);
});

test('custom range, single quote and small fractional amounts', () => {
  const r = compare({users:1,staff:3,mode:'custom',low:'.01',high:'.10',now_other:'0.02'});
  assert.deepEqual(r.options.map(x=>x.difference),[1,-8]);
  assert.equal(r.options[0].perEmployee,1/3);
  assert.equal(r.options[0].annual,12);
  assert.equal(compare({users:4,mode:'custom',low:83}).options.length,1);
  assert.ok(compare({users:4,mode:'custom',low:120,high:100}).errors.high);
});

test('reject silent rounding, malformed numbers and impossible headcounts', () => {
  assert.equal(cents('$2,345.67'),234567);
  assert.equal(cents('  .5 '),50);
  for (const text of ['-1','1e5','NaN','Infinity','1.234','1,2.00','$','.','10,000,000.00']) assert.equal(cents(text),null);
  for (const text of ['0','-1','1.2','1e2','','010000','10001']) assert.equal(count(text),null);
  assert.ok(compare({users:'5',new_support:'-100'}).errors.new_support);
  assert.ok(compare({users:5,staff:'0'}).errors.staff);
});

test('maximum annual amount stays within safe integer arithmetic', () => {
  const r = compare({users:10000, license:'9,999,999.99', low:'0'});
  assert.ok(Number.isSafeInteger(r.current.annual));
  assert.equal(r.current.annual, 119999999880000);
});
