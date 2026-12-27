// Weeks of the internal dashboard: node --test tests/panel-weeks.test.js
const test = require('node:test'), assert = require('node:assert');
const { build, range, monday, lastRead } = require('../dashboard/weeks.js');
const row = (day, store, orders, extra) => Object.assign({ day, store, orders, sales_amount: orders * 10, commission_pending: orders, commission_approved: 0, commission_reversed: 0, currency: 'GBP', source: 'api', updated_at: '2026-12-27T15:00:00Z' }, extra);

test('weeks run from Monday to Sunday and whole weeks are asked for', () => {
  assert.strictEqual(monday('2026-12-27'), '2026-12-21');
  assert.deepStrictEqual(range('2026-12-01', '2026-12-31', '2026-12-27'), { from: '2026-11-30', to: '2026-12-27' });
  assert.strictEqual(range('2027-01-01', '2027-01-31', '2026-12-27'), null);
});
test('sold, looked at with no sales, and not read are three different things', () => {
  const w = build([row('2026-12-20', 'Classic Football Shirts', 2), row('2026-12-15', 'Classic Football Shirts', 0), row('2026-12-18', 'Kit Plug', 0), row('2026-12-12', 'eBay', 1)], '2026-12-01', '2026-12-31', '2026-12-27');
  assert.deepStrictEqual(w.map(x => x.from), ['2026-12-21', '2026-12-14', '2026-12-07', '2026-11-30']);
  assert.deepStrictEqual(Object.keys(w[1].stores), ['Classic Football Shirts']);
  assert.deepStrictEqual(w[1].zero, ['Kit Plug', 'eBay']);
  assert.deepStrictEqual(w[1].unread, ['Retrotrøjer', 'The Kitman']);   // Footy Sweats y Legendary Cheetah aún no eran socias
  assert.deepStrictEqual(Object.keys(w[2].stores), ['eBay']);
});
test('a cancelled sale still shows', () => {
  const w = build([row('2026-12-22', 'Kit Plug', 0, { commission_reversed: 3 })], '2026-12-21', '2026-12-27', '2026-12-27');
  assert.deepStrictEqual(Object.keys(w[0].stores), ['Kit Plug']);
});
test('last read ignores eBay and rows added by hand', () => {
  assert.deepStrictEqual(lastRead([row('2026-12-20', 'eBay', 1), row('2026-12-20', 'Kit Plug', 0), row('2026-12-20', 'Classic Football Shirts', 1, { source: 'manual' })]), { 'Kit Plug': '2026-12-27T15:00:00Z' });
});
