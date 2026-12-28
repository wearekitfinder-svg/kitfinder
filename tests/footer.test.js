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

test('the 5 social links are in the footer and in both black bars of the home', () => {
  const urls = ['https://www.instagram.com/wearekitfinder/', 'https://www.tiktok.com/@wearekitfinder', 'https://www.youtube.com/@KitFinder', 'https://x.com/wearekitfinder', 'mailto:wearekitfinder@gmail.com'];
  const home = read('index.html');
  const bars = home.match(/<div class="marquee-socials">[\s\S]*?<\/div>/g);
  assert.strictEqual(bars.length, 2);
  for (const t of [...bars, ...pages.flatMap(feet).map(f => f.match(/<div class="kf-foot-soc">[\s\S]*?<\/ul>/)[0])])
    assert.deepStrictEqual([...t.matchAll(/href="([^"]+)"/g)].map(m => m[1]), urls);
});

test('newsletter: new email, email already on the list, and a real error', async () => {
  const win = {}, src = read('footer.js');
  const run = status => {
    const f = async (u, o) => { run.body = JSON.parse(o.body); return { ok: status === 200, status }; };
    new Function('window', 'document', 'localStorage', 'fetch', src)(win, { readyState: 'loading', addEventListener() {} }, { setItem() {} }, f);
    return win.kfSubscribe('a.b@c.com', 'footer');
  };
  assert.strictEqual(await run(200), 'new');
  assert.strictEqual(run.body.writes[0].currentDocument.exists, false);
  assert.match(run.body.writes[0].update.name, /blogSubscribers\/a_b_c_com$/);
  assert.strictEqual(await run(409), 'already');
  await assert.rejects(run(403));
});

test('black bar: real links to pages that exist, and its texts in the 8 languages', () => {
  const runs = read('index.html').match(/<div class="marquee-run">[\s\S]*?<\/div>/g);
  assert.strictEqual(runs.length, 2);
  assert.strictEqual(runs[0], runs[1]);
  const links = [...runs[0].matchAll(/href="([^"]+)"/g)].map(m => m[1]);
  assert.ok(links.length >= 5);
  for (const l of links) assert.ok(fs.existsSync(path.join(ROOT, l, 'index.html')), l);
  assert.ok(runs[0].includes(`${en}+ shirts from ${stores}+ stores`) && !runs[0].includes('—'));
  for (const f of ['i18n.js', ...['de', 'es', 'fr', 'it', 'nl', 'pl', 'pt'].map(l => `lang/${l}.js`)])
    for (const [, k] of runs[0].matchAll(/data-i18n="([^"]+)"/g)) assert.ok(read(f).includes(`"${k}":`), `${f}: ${k}`);
});
