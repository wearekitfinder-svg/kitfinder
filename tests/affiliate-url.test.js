// Run: node --test tests/affiliate-url.test.js
// affiliateUrl (app.js): añade la referencia de afiliado a los enlaces de salida de cada tienda con acuerdo.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const src = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
const i = src.indexOf('function affiliateUrl(a,c)');
assert.ok(i >= 0, 'affiliateUrl not found');
const j = src.indexOf('function buildCard', i);
const affiliateUrl = new Function(src.slice(i, j) + '; return affiliateUrl;')(); // trusted: our own file

test('Football Finery: links get ref=kitfinder (.co.uk, www and .com)', () => {
  for (const u of ['https://www.footballfinery.co.uk/products/x', 'https://footballfinery.co.uk/products/x', 'https://www.footballfinery.com/products/x'])
    assert.strictEqual(new URL(affiliateUrl(u)).searchParams.get('ref'), 'kitfinder', u);
});

test('Football Finery: existing parameters are kept', () => {
  const o = new URL(affiliateUrl('https://www.footballfinery.co.uk/products/x?variant=123'));
  assert.strictEqual(o.searchParams.get('variant'), '123');
  assert.strictEqual(o.searchParams.get('ref'), 'kitfinder');
});

test('other stores are not touched; Classic Football Shirts keeps its own ref', () => {
  assert.strictEqual(affiliateUrl('https://www.otherstore.com/p/1'), 'https://www.otherstore.com/p/1');
  assert.strictEqual(new URL(affiliateUrl('https://www.classicfootballshirts.co.uk/x')).searchParams.get('ref'), 'mjk5njr');
  assert.strictEqual(affiliateUrl('https://notfootballfinery.co.uk/x'), 'https://notfootballfinery.co.uk/x');
});

test('empty or invalid URLs pass through', () => {
  assert.strictEqual(affiliateUrl(''), '');
  assert.strictEqual(affiliateUrl('not a url'), 'not a url');
});

// interleaveByStore (app.js) con la lista de socios real de /partners-data.js.
const dataSrc = fs.readFileSync(path.join(__dirname, '..', 'partners-data.js'), 'utf8');
function loadInterleave() {
  const k = src.indexOf('const PARTNER_STORES=');
  assert.ok(k >= 0, 'PARTNER_STORES not found');
  const e = src.indexOf('function applyFilters', k);
  return new Function('window', dataSrc + '\nwindow.KF_PARTNERS = KF_PARTNERS;\n' + src.slice(k, e) + '; return interleaveByStore;')({}); // trusted: our own files
}
const mk = (store, n, url) => ({ store, n, url: url || 'https://www.example.com/p/' + n });
const names = out => out.map(x => x.store + x.n);

test('PARTNER_STORES comes from partners-data.js: Massilia in, The Soccer Archive out', () => {
  const k = src.indexOf('const PARTNER_STORES=');
  const stores = new Function('window', dataSrc + '\nwindow.KF_PARTNERS = KF_PARTNERS;\n' + src.slice(k, src.indexOf(';', k) + 1) + 'return PARTNER_STORES;')({});
  assert.deepStrictEqual([...stores].sort(), ['42 finds', 'classic football shirts', 'football finery', 'footy sweats', 'kit plug', 'legendary cheetah', 'massilia shirt club', 'retrotrøjer', 'the kitman', 'those days']);
  assert.ok(!/soccer archive/i.test(dataSrc), 'The Soccer Archive is still in partners-data.js');
});

test('default order: partner stores (Football Finery, Classic, Kit Plug, Massilia, any eBay seller) first and alternating, then the rest mixed by store', () => {
  const interleave = loadInterleave();
  const cfs = n => mk('Classic Football Shirts', n), ff = n => mk('Football Finery', n);
  const eb = (seller, n) => mk(seller, n, 'https://www.ebay.co.uk/itm/' + n);
  const out = interleave([cfs(1), cfs(2), cfs(3), mk('Store A', 1), ff(1), mk('Store B', 1), eb('Seller X', 1), eb('Seller Y', 2), mk('Kit Plug', 1), mk('The Soccer Archive', 1), mk('Massilia Shirt Club', 1), mk('Store A', 2)]);
  assert.deepStrictEqual(names(out), [
    'Classic Football Shirts1', 'Football Finery1', 'Seller X1', 'Kit Plug1', 'Massilia Shirt Club1',
    'Classic Football Shirts2', 'Seller Y2', 'Classic Football Shirts3', 'Store A1', 'Store B1', 'The Soccer Archive1', 'Store A2']);
});

test('Marseille searches: Massilia leads each round of the partner rotation, alternating (never a block)', () => {
  const interleave = loadInterleave();
  const list = () => [mk('Store A', 1), mk('Classic Football Shirts', 1), mk('Those Days', 1), mk('Massilia Shirt Club', 1), mk('Massilia Shirt Club', 2), mk('Classic Football Shirts', 2), mk('Those Days', 2), mk('Massilia Shirt Club', 3)];
  const marseille = ['Massilia Shirt Club1', 'Classic Football Shirts1', 'Those Days1', 'Massilia Shirt Club2', 'Classic Football Shirts2', 'Those Days2', 'Massilia Shirt Club3', 'Store A1'];
  for (const q of ['marseille', 'marsella', 'om', 'om 1993', 'olympique marseille', 'olympique de marseille', 'marseille 2005 away'])
    assert.deepStrictEqual(names(interleave(list(), q)), marseille, q);
  const normal = ['Classic Football Shirts1', 'Those Days1', 'Massilia Shirt Club1', 'Classic Football Shirts2', 'Those Days2', 'Massilia Shirt Club2', 'Massilia Shirt Club3', 'Store A1'];
  for (const q of ['arsenal', '', undefined, 'roma', 'tomas brolin', 'lyon'])
    assert.deepStrictEqual(names(interleave(list(), q)), normal, String(q));
});

test('the partner order runs for the default sort ("relevant"), not only for an empty sort value', () => {
  assert.ok(src.includes('if(!u||"relevant"===u){v=interleaveByStore(v,e);}'));
  assert.ok(/<option value="relevant"/.test(fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8')));
});

test('Those Days: links get ref=kitfinder once, other params kept', () => {
  const o = new URL(affiliateUrl('https://thosedays.com/listing/x-td-1?ref=kitfinder&a=1'));
  assert.deepStrictEqual(o.searchParams.getAll('ref'), ['kitfinder']);
  assert.strictEqual(o.searchParams.get('a'), '1');
  assert.strictEqual(affiliateUrl('https://thosedays.com/listing/x-td-1'), 'https://thosedays.com/listing/x-td-1?ref=kitfinder');
});

test('Those Days is a partner store: it joins the partner rotation at the top', () => {
  const interleave = loadInterleave();
  const out = interleave([mk('Store A', 1), mk('Those Days', 1), mk('Classic Football Shirts', 1), mk('Those Days', 2), mk('Store B', 1)]);
  assert.deepStrictEqual(names(out), ['Those Days1', 'Classic Football Shirts1', 'Those Days2', 'Store A1', 'Store B1']);
});

test('index.html loads partners-data.js before app.js', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const d = html.search(/<script src="partners-data\.js\?v=\d+" defer><\/script>/), a = html.search(/<script src="app\.js\?v=\d+" defer><\/script>/);
  assert.ok(d >= 0 && a > d, 'partners-data.js must be loaded (defer) right before app.js');
});

// Retrotrøjer (10 %, prueba de 3 meses): una tienda Shopify con 5 webs por país.
// Siempre dt_id + ref=KITFINDER; country=XX solo para DK, SE, NO, DE y GB (Shopify lleva a la web de ese país).
const RT = 'https://retrotrojer.dk/products/werder-bremen-hjemmebanetroje-1997-98-medium';

test('Retrotrøjer: dt_id + ref=KITFINDER always, also with no country known', () => {
  for (const c of [undefined, null, '', 'XX', 'T1', 'ES', 'US']) {
    const o = new URL(affiliateUrl(RT, c));
    assert.deepStrictEqual(o.searchParams.getAll('ref'), ['KITFINDER'], String(c));
    assert.strictEqual(o.searchParams.has('country'), false, String(c));
  }
  assert.strictEqual(affiliateUrl(RT), RT + '?dt_id=3850050&ref=KITFINDER');
});

test('Retrotrøjer: country=XX for DK, SE, NO, DE and GB', () => {
  for (const c of ['DK', 'SE', 'NO', 'DE', 'GB']) {
    const o = new URL(affiliateUrl(RT, c));
    assert.strictEqual(o.searchParams.get('ref'), 'KITFINDER', c);
    assert.strictEqual(o.searchParams.get('country'), c, c);
  }
  assert.strictEqual(affiliateUrl(RT, 'de'), RT + '?dt_id=3850050&ref=KITFINDER&country=DE');
});

test('Retrotrøjer: ES, US and unknown countries get no country', () => {
  assert.strictEqual(affiliateUrl(RT, 'ES'), RT + '?dt_id=3850050&ref=KITFINDER');
  assert.strictEqual(affiliateUrl(RT, 'US'), RT + '?dt_id=3850050&ref=KITFINDER');
  assert.strictEqual(affiliateUrl(RT, 'ZZ'), RT + '?dt_id=3850050&ref=KITFINDER');
  assert.strictEqual(affiliateUrl(RT + '?country=DE', 'ES'), RT + '?dt_id=3850050&ref=KITFINDER');
});

test('Retrotrøjer: all 5 domains (with and without www), ref never duplicated', () => {
  for (const h of ['retrotrojer.dk', 'www.xn--retrotrjer-6cb.dk', 'www.retrofootballstore.co.uk', 'retrofootballstore.de', 'www.retrofootballstore.se', 'www.retrofootballstore.no']) {
    const o = new URL(affiliateUrl('https://' + h + '/products/x?ref=kitfinder&ref=kitfinder', 'SE'));
    assert.deepStrictEqual(o.searchParams.getAll('ref'), ['KITFINDER'], h);
    assert.strictEqual(o.searchParams.get('country'), 'SE', h);
  }
  assert.strictEqual(affiliateUrl('https://retrofootballstore.com/products/x', 'DE'), 'https://retrofootballstore.com/products/x');
  assert.strictEqual(affiliateUrl('https://notretrotrojer.dk/products/x', 'DE'), 'https://notretrotrojer.dk/products/x');
});

test('Retrotrøjer: the country is read only on click and never stored', () => {
  const k = src.slice(src.indexOf('function _kfVisitorCountry('), src.indexOf('document.addEventListener("click",function(ev){if(ev.defaultPrevented'));
  assert.ok(k.includes('fetch("/cdn-cgi/trace"'), 'country comes from Cloudflare on our own domain');
  assert.ok(k.includes('_kfVisitorCountry(1200)'), 'time limit so the click is never blocked');
  assert.ok(!/localStorage|sessionStorage|document\.cookie|kfTrack/.test(k), 'the country must not be stored or sent');
});

test('The Kitman: links get ref=11976 (approved 2026-12-17)', () => {
  for (const u of ['https://www.thekitman.co.uk/products/x', 'https://thekitman.co.uk/products/x?variant=1'])
    assert.strictEqual(new URL(affiliateUrl(u)).searchParams.get('ref'), '11976', u);
  assert.strictEqual(affiliateUrl('https://notthekitman.co.uk/x'), 'https://notthekitman.co.uk/x');
});

// Footy Sweats (5 %, 3-month trial): Shopify Collabs codes on every product link.
test('Footy Sweats: dt_id + ref=KITFINDER, never duplicated', () => {
  const u = 'https://footysweats.com/products/x';
  assert.strictEqual(affiliateUrl(u), u + '?dt_id=3871100&ref=KITFINDER');
  assert.strictEqual(affiliateUrl(u + '?dt_id=3871100&ref=KITFINDER'), u + '?dt_id=3871100&ref=KITFINDER');
  assert.strictEqual(affiliateUrl('https://notfootysweats.com/x'), 'https://notfootysweats.com/x');
});

// Legendary Cheetah (5 %, 3-month trial): Shopify Collabs codes on every product link.
test('Legendary Cheetah: dt_id + ref=KITFINDER, never duplicated', () => {
  const u = 'https://legendarycheetah.com/products/x';
  assert.strictEqual(affiliateUrl(u), u + '?dt_id=3875797&ref=KITFINDER');
  assert.strictEqual(affiliateUrl(u + '?dt_id=3875797&ref=KITFINDER'), u + '?dt_id=3875797&ref=KITFINDER');
  assert.strictEqual(affiliateUrl('https://notlegendarycheetah.com/x'), 'https://notlegendarycheetah.com/x');
});

// 42 Finds (5 %, 3-month trial): Shopify Collabs codes on every product link.
test('42 Finds: dt_id + ref=KITFINDER, never duplicated', () => {
  const u = 'https://42finds.co.uk/products/x';
  assert.strictEqual(affiliateUrl(u), u + '?dt_id=3876013&ref=KITFINDER');
  assert.strictEqual(affiliateUrl(u + '?dt_id=3876013&ref=KITFINDER'), u + '?dt_id=3876013&ref=KITFINDER');
  assert.strictEqual(affiliateUrl('https://not42finds.co.uk/x'), 'https://not42finds.co.uk/x');
});
