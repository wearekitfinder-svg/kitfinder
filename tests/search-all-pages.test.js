// Las busquedas grandes traen todas las camisetas, no solo las 10.000 primeras.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const src = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
const start = src.indexOf('var _KF_PAGE=10000,');
const end = src.indexOf('async function _workerTermsSearch(');
assert.ok(start > 0 && end > start);

function load(totalByQuery, opts = {}) {
  const calls = [], fails = Object.assign({}, opts.fails), alias = opts.alias || {};
  const fetch = async (url) => {
    const u = new URL(url), q = u.searchParams.get('q');
    const page = +u.searchParams.get('page'), limit = +u.searchParams.get('limit');
    calls.push(q + '#' + page + (limit === 1 ? 'mini' : ''));
    if (fails[q + '#' + page] > 0) { fails[q + '#' + page]--; return { ok: false, status: 500 }; }
    const team = alias[q] || q, total = totalByQuery[team] || 0, from = (page - 1) * limit;
    const n = Math.max(0, Math.min(limit, total - from));
    return { ok: true, json: async () => ({ total, products: Array.from({ length: n }, (_, i) => ({ id: team + (from + i) })) }) };
  };
  const api = new Function('fetch', '_workerProductToCard', src.slice(start, end) + ';return {all:_kfSearchAll,group:_kfSearchGroup};')(fetch, p => p);
  return Object.assign(api, { calls });
}

test('una busqueda pequena hace una sola peticion', async () => {
  const { all, calls } = load({ ajax: 4200 });
  assert.equal((await all('ajax')).length, 4200);
  assert.deepEqual(calls, ['ajax#1']);
});

test('una busqueda grande trae todas las paginas sin repetir', async () => {
  const { all, calls } = load({ mu: 22319 });
  const cards = await all('mu');
  assert.equal(new Set(cards.map(c => c.id)).size, 22319);
  assert.equal(cards.length, 22319);
  assert.equal(calls.length, 3);
});

test('exactamente 10.000 no pide una segunda pagina', async () => {
  const { all, calls } = load({ x: 10000 });
  assert.equal((await all('x')).length, 10000);
  assert.equal(calls.length, 1);
});

test('la misma busqueda lanzada dos veces a la vez se baja una sola', async () => {
  const { all, calls } = load({ mu: 22319 });
  const [a, b] = await Promise.all([all('mu'), all('MU ')]);
  assert.equal(a, b);
  assert.equal(calls.length, 3);
});

test('un alias con la misma lista no se baja; uno con lista distinta si', async () => {
  const m = load({ mu: 22319, otra: 50 }, { alias: { 'man utd': 'mu' } });
  const ids = new Set();
  await m.group(['mu', 'man utd', 'otra', 'nada'], cards => cards.forEach(c => ids.add(c.id)));
  assert.equal(ids.size, 22319 + 50);
  assert.deepEqual(m.calls.filter(c => c.startsWith('man utd')), ['man utd#1mini']);
  assert.ok(m.calls.includes('otra#1'));
  assert.ok(!m.calls.includes('nada#1'));
});

test('si una pagina falla una vez se reintenta; si falla siempre se queda con el resto', async () => {
  const a = load({ mu: 22319 }, { fails: { 'mu#2': 1 } });
  assert.equal((await a.all('mu')).length, 22319);
  const b = load({ mu: 22319 }, { fails: { 'mu#3': 9 } });
  assert.equal((await b.all('mu')).length, 20000);
});

test('si falla el nombre principal, los alias siguen dando resultados', async () => {
  const m = load({ mu: 300 }, { alias: { 'man utd': 'mu' }, fails: { 'mu#1': 9 } });
  let n = 0;
  await m.group(['mu', 'man utd'], cards => { n += cards.length; });
  assert.equal(n, 300);
});

test('no queda ninguna busqueda pidiendo solo la primera pagina', () => {
  assert.equal((src.match(/&page=1&limit=10000/g) || []).length, 0);
});
