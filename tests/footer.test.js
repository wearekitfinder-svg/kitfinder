// Pie comun y cifras publicas. Ejecutar: node --test tests/footer.test.js
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const read = (...p) => fs.readFileSync(path.join(ROOT, ...p), 'utf8');

const pages = [];
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    if (e.name.startsWith('.') || e.name === 'node_modules' || e.name === 'dashboard') continue;
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p); else if (e.name === 'index.html') pages.push(p);
  }
})(ROOT);
const feet = f => fs.readFileSync(f, 'utf8').match(/<!-- kf-footer:start -->[\s\S]*?<!-- kf-footer:end -->/g) || [];
const data = JSON.parse(read('scripts', 'price_index.json'));
const shirts = Math.floor(data.rows.all[0] / 10000) * 10000, stores = Math.floor(data.stores / 100) * 100;
const en = shirts.toLocaleString('en');

test('every public page has the footer (home: 2) and Explore has only its 4 links', () => {
  assert.ok(pages.length > 540, `only ${pages.length} pages`);
  for (const f of pages) {
    const ft = feet(f);
    assert.strictEqual(ft.length, path.dirname(f) === ROOT ? 2 : 1, f);
    for (const t of ft) {
      const ul = t.match(/data-i18n="footer_explore">Explore<\/h3><ul>(.*?)<\/ul>/)[1];
      assert.deepStrictEqual([...ul.matchAll(/href="([^"]+)"/g)].map(m => m[1]), ['/clubs', '/national', '/leagues', '/teams'], f);
      assert.ok(!/href="\/(clubs|national|leagues|teams)\//.test(t), `${f}: team or league link in the footer`);
      assert.ok(t.includes(`${en}+ football shirts from ${stores}+ stores`), `${f}: figures`);
      assert.ok(!t.includes('—'), `${f}: long dash`);
    }
  }
});

test('home, languages and /price-index use the same figures as price_index.json', () => {
  assert.ok(read('index.html').includes(`Search over ${en} vintage`));
  assert.ok(read('price-index', 'index.html').includes(`${data.rows.all[0].toLocaleString('en')} shirts for sale in ${data.stores} stores`));
  for (const f of ['index.html', 'i18n.js', 'functions/why.js', ...['de', 'es', 'fr', 'it', 'nl', 'pl', 'pt'].map(l => `lang/${l}.js`)]) {
    const n = [...read(f).matchAll(/\b(\d{3})[.,\u00a0 ]000(?![\d.,]\d)/g)].map(m => m[1] + '000');
    assert.ok(n.length, `${f}: no figure`);
    assert.deepStrictEqual([...new Set(n)], [String(shirts)], f);
  }
});

test('the footer texts exist in the 8 languages', () => {
  const keys = [...new Set([...feet(path.join(ROOT, 'index.html'))[0].matchAll(/data-i18n="([^"]+)"/g)].map(m => m[1]))];
  for (const f of ['i18n.js', ...['de', 'es', 'fr', 'it', 'nl', 'pl', 'pt'].map(l => `lang/${l}.js`)])
    for (const k of keys) assert.ok(read(f).includes(`"${k}":`), `${f}: ${k}`);
});
