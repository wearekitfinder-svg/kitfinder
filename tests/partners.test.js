// Run: node --test tests/partners.test.js
// Pagina /partners/ (socios: intercambios de enlaces acordados). Sustituye al enlace suelto de Those Days del pie.
// - Cada pagina del sitemap lleva en su pie UN enlace a /partners (scripts/gen_footer.py) y ninguno a thosedays.com.
// - La pagina la genera scripts/gen_partners.py desde la lista PARTNERS (una linea por socio).
// - Enlaces a los socios sin nofollow ni sponsored, en pestana nueva.
// /why y /long-sleeve-kits los sirve una funcion de Cloudflare a partir de index.html.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const SPA_ROUTES = new Set(['/why', '/long-sleeve-kits']); // functions/*.js -> index.html
const PARTNERS = [
  ['massilia', 'Massilia Shirt Club', 'https://massiliashirtclub.fr'],
  ['thosedays', 'Those Days', 'https://thosedays.com'],
  ['kitcomps', 'KitComps', 'https://kitcomps.com'],
];

function fileFor(urlPath) {
  if (urlPath === '/' || SPA_ROUTES.has(urlPath)) return path.join(ROOT, 'index.html');
  return path.join(ROOT, ...urlPath.split('/').filter(Boolean), 'index.html');
}
const read = (...p) => fs.readFileSync(path.join(ROOT, ...p), 'utf8');

const sitemap = read('sitemap.xml');
const paths = [...sitemap.matchAll(/<loc>https:\/\/wearekitfinder\.com([^<]*)<\/loc>/g)].map(m => m[1] || '/');
const partnersHtml = read('partners', 'index.html');

test('the sitemap has pages to check, /partners included', () => {
  assert.ok(paths.length > 150, `only ${paths.length} URLs in sitemap.xml`);
  assert.ok(paths.includes('/partners'), '/partners missing from sitemap.xml');
  assert.ok(read('gen_sitemap.py').includes('"/partners"'), 'gen_sitemap.py does not mention /partners');
});

test('every sitemap page links to /partners once per footer, and no footer links to Those Days directly', () => {
  const problems = [];
  for (const p of paths) {
    const f = fileFor(p);
    if (!fs.existsSync(f)) { problems.push(`${p}: no file ${path.relative(ROOT, f)}`); continue; }
    const html = fs.readFileSync(f, 'utf8');
    const footers = [...html.matchAll(/<!-- kf-footer:start -->([\s\S]*?)<!-- kf-footer:end -->/g)].map(m => m[1]);
    if (!footers.length) { problems.push(`${p}: no kf-footer block`); continue; }
    footers.forEach((ft, i) => {
      const links = ft.match(/<a href="\/partners" data-i18n="footer_partners">Partners<\/a>/g) || [];
      if (links.length !== 1) problems.push(`${p} footer ${i + 1}: ${links.length} /partners links`);
      if (/thosedays\.com/.test(ft)) problems.push(`${p} footer ${i + 1}: still links to thosedays.com`);
      if (ft.includes('footer_partner_td')) problems.push(`${p} footer ${i + 1}: old footer_partner_td key`);
    });
  }
  assert.deepStrictEqual(problems, []);
});

test('the Partners link sits in the Help column, after Contact', () => {
  const html = read('clubs', 'arsenal', 'index.html');
  assert.match(html, /data-i18n="footer_help">Help<\/h3>\s*<ul>.*data-i18n="footer_contact">Contact<\/a><\/li><li><a href="\/partners" data-i18n="footer_partners">Partners<\/a><\/li><\/ul>/);
});

test('the main menu (desktop and mobile) links to /partners', () => {
  const html = read('index.html');
  assert.ok(html.includes('<a class="nav-link nav-link-xl" href="/partners" data-i18n="footer_partners">Partners</a>'), 'desktop nav');
  assert.ok(html.includes('<a class="mob-direct-link" href="/partners" data-i18n="footer_partners">Partners</a>'), 'mobile nav');
});

test('the partners page has one card per partner, with a followed link in a new tab', () => {
  assert.match(partnersHtml, /<link rel="canonical" href="https:\/\/wearekitfinder\.com\/partners"\/>/);
  assert.match(partnersHtml, /<!-- kf-footer:start -->/);
  const cards = partnersHtml.match(/<article class="kf-pt-card">/g) || [];
  assert.strictEqual(cards.length, PARTNERS.length);
  for (const [slug, name, url] of PARTNERS) {
    assert.ok(partnersHtml.includes(name), `${name} missing`);
    assert.ok(partnersHtml.includes(`data-i18n="partner_${slug}_desc"`), `${slug}: no i18n key`);
    const links = [...partnersHtml.matchAll(new RegExp(`<a [^>]*href="${url.replace(/[.]/g, '\.')}"[^>]*>`, 'g'))].map(m => m[0]);
    assert.ok(links.length >= 1, `${name}: no link to ${url}`);
    for (const a of links) {
      assert.ok(a.includes('target="_blank"'), `${name}: not in a new tab`);
      assert.ok(!/nofollow|sponsored|ugc/.test(a), `${name}: link must not be nofollow/sponsored (${a})`);
    }
  }
});

test('partners come from a data array in gen_partners.py (one line each), not hand-written HTML', () => {
  const gen = read('scripts', 'gen_partners.py');
  for (const [slug, name, url] of PARTNERS) {
    assert.match(gen, new RegExp(`^ +\{"slug": "${slug}", "name": "${name}", "url": "${url.replace(/[.]/g, '\.')}", "desc": "[^"]+"\},$`, 'm'));
  }
  assert.ok(!read('scripts', 'gen_footer.py').includes('thosedays'), 'gen_footer.py still has the Those Days link');
});

test('the new texts are translated in every language file and the old Those Days key is gone', () => {
  const keys = ['footer_partners', 'partners_title', 'partners_intro', 'partners_visit',
    ...PARTNERS.map(([slug]) => `partner_${slug}_desc`)];
  const files = ['i18n.js', ...fs.readdirSync(path.join(ROOT, 'lang')).filter(f => /^[a-z]{2}\.js$/.test(f)).map(f => `lang/${f}`)];
  assert.strictEqual(files.length, 8);
  for (const f of files) {
    const src = read(f);
    for (const k of keys) assert.match(src, new RegExp(`"${k}": "[^"]+"`), `${f}: missing ${k}`);
    assert.ok(!src.includes('footer_partner_td'), `${f}: old footer_partner_td still there`);
  }
});
