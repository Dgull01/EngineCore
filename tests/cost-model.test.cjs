const test = require('node:test');
const assert = require('node:assert/strict');
const {compare, cents, count} = require('../assets/cost-model.js');

test('no price, zero, or savings inferred without a quote or bill', () => {
  for (const users of [1,3,10,11,15,10000]) {
    const blank = compare({users, license:'0'});
    assert.equal(blank.missing,true);
    assert.deepEqual(blank.options,[]);
    assert.equal(blank.current.monthly,0);
    const onlyQuote = compare({users,quote:88});
    assert.equal(onlyQuote.current,null);
    assert.equal(onlyQuote.options[0].difference,null);
    assert.equal(onlyQuote.options[0].monthly,8800);
  }
});

test('user-entered quotes preserve higher, equal and lower costs', () => {
  for(const [hosting,delta] of [[0,-12000],[120,0],[140,2000]]) {
    assert.equal(compare({users:5,hosting,quote:120}).options[0].difference,delta);
  }
});

test('seats multiply only the license, headcount divides both totals, cents survive', () => {
  const r = compare({users:3, staff:4, quote:50, license:'12.34', hosting:'0.02',
    now_software:5, now_forms:6, now_storage:7, now_support:8, now_ai:9, now_other:10,
    new_software:1, new_forms:2, new_storage:3, new_support:4, new_ai:5, new_other:6});
  assert.deepEqual(r.current,{monthly:8204,annual:98448,perEmployee:2051});
  assert.deepEqual(r.options[0], {hosting:5000,monthly:7100,annual:85200,perEmployee:1775,difference:1104});
  assert.equal(r.options.length,1);
});

test('zero is explicit, malformed prices are rejected and pennies survive', () => {
  assert.equal(compare({users:4,quote:0,now_forms:10}).options[0].difference,1000);
  const r=compare({users:1,staff:3,quote:'.01',now_other:'.02'});
  assert.equal(r.options[0].perEmployee,1/3);
  assert.equal(r.options[0].difference,1);
  assert.ok(compare({users:4,quote:'-10'}).errors.quote);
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
  const r = compare({users:10000, license:'9,999,999.99', quote:'0'});
  assert.ok(Number.isSafeInteger(r.current.annual));
  assert.equal(r.current.annual, 119999999880000);
});
