// Run: node --test tests/store-links.test.js
// scStoreUrl (shirt-checker.js): the "View in store" link of the Advanced
// Search. Football Finery links must carry ref=kitfinder (no duplicates);
// every other store stays exactly as it is. shirt-checker.js is a browser
// script, so (like shirt-checker-as-text.test.js) we pull out just the function.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const sc = fs.readFileSync(path.join(__dirname, '..', 'shirt-checker.js'), 'utf8');
const m = sc.match(/function scStoreUrl\([\s\S]*?\r?\n}\r?\n/);
assert.ok(m, 'scStoreUrl not found in shirt-checker.js');
const rh = sc.match(/const SC_RETRO_HOST = .*\r?\n/);
assert.ok(rh, 'SC_RETRO_HOST not found in shirt-checker.js');
const scStoreUrl = new Function(rh[0] + m[0] + '\nreturn scStoreUrl;')(); // trusted: our own file

// affiliateUrl() from app.js, to check both pages treat Football Finery the same.
const app = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
const i = app.indexOf('function affiliateUrl(a,c)');
const j = app.indexOf('function buildCard', i);
assert.ok(i >= 0 && j > i, 'affiliateUrl not found in app.js');
const affiliateUrl = new Function(app.slice(i, j) + '; return affiliateUrl;')(); // trusted: our own file

const refs = (u) => new URL(u).searchParams.getAll('ref');

test('Football Finery link gets ref=kitfinder (.co.uk, www, .com)', () => {
  assert.strictEqual(scStoreUrl('https://www.footballfinery.co.uk/products/x'), 'https://www.footballfinery.co.uk/products/x?ref=kitfinder');
  assert.strictEqual(scStoreUrl('https://footballfinery.co.uk/products/x'), 'https://footballfinery.co.uk/products/x?ref=kitfinder');
  assert.strictEqual(scStoreUrl('https://www.footballfinery.com/products/x'), 'https://www.footballfinery.com/products/x?ref=kitfinder');
});

test('URL with parameters: &ref=kitfinder is added and the other parameters stay', () => {
  const out = scStoreUrl('https://www.footballfinery.co.uk/products/x?variant=123');
  assert.strictEqual(out, 'https://www.footballfinery.co.uk/products/x?variant=123&ref=kitfinder');
});

test('ref is never duplicated', () => {
  const once = scStoreUrl('https://www.footballfinery.co.uk/products/x');
  assert.deepStrictEqual(refs(scStoreUrl(once)), ['kitfinder']);           // applied twice
  assert.deepStrictEqual(refs(scStoreUrl('https://www.footballfinery.co.uk/products/x?ref=kitfinder')), ['kitfinder']);
  assert.deepStrictEqual(refs(scStoreUrl('https://www.footballfinery.co.uk/products/x?ref=kitfinder&ref=kitfinder')), ['kitfinder']);
});

test('other stores do not change (including look-alike domains and CFS)', () => {
  for (const u of [
    'https://www.classicfootballshirts.co.uk/item/1',
    'https://www.tspncalcio.com/p/1?x=1',
    'https://www.ebay.co.uk/itm/123',
    'https://www.otherstore.com/p/1?ref=abc',
    'https://notfootballfinery.co.uk/x',
    'https://footballfinery.co.uk.evil.com/x',
  ]) assert.strictEqual(scStoreUrl(u), u, u);
});

test('empty or invalid URLs pass through', () => {
  assert.strictEqual(scStoreUrl(''), '');
  assert.strictEqual(scStoreUrl(undefined), undefined);
  assert.strictEqual(scStoreUrl('not a url'), 'not a url');
});

test('same Football Finery result as affiliateUrl() in app.js', () => {
  for (const u of [
    'https://www.footballfinery.co.uk/products/x',
    'https://footballfinery.com/products/y?variant=9',
    'https://www.footballfinery.co.uk/products/z?ref=kitfinder',
  ]) assert.strictEqual(scStoreUrl(u), affiliateUrl(u), u);
});

test('the "View in store" button uses scStoreUrl()', () => {
  assert.ok(/href="' \+ escHtml\(scStoreUrl\(p\.url\)\)/.test(sc), 'View in store href does not go through scStoreUrl');
});

// Holy Grails cards on the home page (inline script in index.html) must use the
// same affiliate rule: Football Finery gets ref=kitfinder, never duplicated.
const idx = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const hm = idx.match(/function _hgUrl\(u\)\{[\s\S]*?\n  \}\n/);
assert.ok(hm, '_hgUrl not found in index.html');
const hgUrlWith = new Function('affiliateUrl', hm[0] + '\nreturn _hgUrl;');   // trusted: our own file
const hgUrlNoApp = new Function(hm[0] + '\nreturn _hgUrl;')();                // app.js not loaded yet

test('Holy Grails: Football Finery link gets ref=kitfinder, with or without app.js', () => {
  const ff = 'https://www.footballfinery.co.uk/products/1990-91-juventus-away-football-shirt-l-kappa-ff204364';
  for (const f of [hgUrlWith(affiliateUrl), hgUrlNoApp]) {
    assert.strictEqual(f(ff), ff + '?ref=kitfinder');
    assert.deepStrictEqual(refs(f(ff + '?ref=kitfinder')), ['kitfinder']);
    assert.strictEqual(f('https://www.vintagefootballshirts.com/products/x'), 'https://www.vintagefootballshirts.com/products/x');
  }
});

test('Holy Grails cards build their href through _hgUrl()', () => {
  assert.ok(idx.includes('a.href=_hgUrl(item.url);'));
  assert.ok(idx.includes('card.href=_hgUrl(item.url);'));
  assert.ok(!/\.href=item\.url;/.test(idx), 'a Holy Grails card still uses the raw URL');
});

// store_click must also count Holy Grails cards and Favourites (both send
// visitors to stores but are not a.card-btn links).
test('store_click is sent for Holy Grails cards and Favourites', () => {
  const an = fs.readFileSync(path.join(__dirname, '..', 'analytics.js'), 'utf8');
  assert.ok(an.includes("closest('a.card-btn, a.hg-card')"));
  assert.ok(an.includes("a.getAttribute('data-hg-store')"));
  assert.ok(app.includes('window.kfTrack("store_click",{store:e.store||"",link_url:affiliateUrl(e.url)}),kfOpenStore(affiliateUrl(e.url))'));
});

// Those Days (thosedays.com, 4 EUR per completed sale since 24/11/2026): same
// ?ref=kitfinder rule as Football Finery, on every page that links to them.
test('Those Days: ref=kitfinder on Advanced Search, search cards and Holy Grails, never duplicated', () => {
  const td = 'https://thosedays.com/listing/paris-saint-germain-14-15-away-10-ibrahimovic-td-11923';
  for (const f of [scStoreUrl, affiliateUrl, hgUrlWith(affiliateUrl), hgUrlNoApp]) {
    assert.strictEqual(f(td), td + '?ref=kitfinder');
    assert.strictEqual(f('https://www.thosedays.com/listing/x?utm=1'), 'https://www.thosedays.com/listing/x?utm=1&ref=kitfinder');
    assert.deepStrictEqual(refs(f(td + '?ref=kitfinder')), ['kitfinder']);
    assert.deepStrictEqual(refs(f(f(td))), ['kitfinder']);
    assert.strictEqual(f('https://notthosedays.com/listing/x'), 'https://notthosedays.com/listing/x');
    assert.strictEqual(f('https://thosedays.com.evil.com/x'), 'https://thosedays.com.evil.com/x');
  }
});

// Retrotrøjer: same rule on the Advanced Search page, on Holy Grails cards and in app.js.
// Always dt_id + ref=KITFINDER; country=XX only for DK, SE, NO, DE and GB.
const RT = 'https://retrotrojer.dk/products/werder-bremen-hjemmebanetroje-1997-98-medium';
const COUNTRIES = { DK: 'DK', SE: 'SE', NO: 'NO', DE: 'DE', GB: 'GB', ES: null, US: null, ZZ: null, '': null };

test('Advanced Search: Retrotrøjer link gets dt_id + ref=KITFINDER and country only for DK/SE/NO/DE/GB', () => {
  for (const [c, want] of Object.entries(COUNTRIES)) {
    const o = new URL(scStoreUrl(RT, c));
    assert.deepStrictEqual(o.searchParams.getAll('ref'), ['KITFINDER'], c);
    assert.strictEqual(o.searchParams.get('country'), want, c);
  }
  assert.strictEqual(scStoreUrl(RT), RT + '?dt_id=3850050&ref=KITFINDER');
  assert.strictEqual(scStoreUrl(RT, 'DE'), RT + '?dt_id=3850050&ref=KITFINDER&country=DE');
  assert.strictEqual(scStoreUrl(RT, 'GB'), RT + '?dt_id=3850050&ref=KITFINDER&country=GB');
});

test('Retrotrøjer: shirt-checker.js and app.js give the same link for every country', () => {
  for (const h of ['retrotrojer.dk', 'www.xn--retrotrjer-6cb.dk', 'www.retrofootballstore.co.uk', 'www.retrofootballstore.de', 'www.retrofootballstore.se', 'www.retrofootballstore.no'])
    for (const c of Object.keys(COUNTRIES).concat([undefined]))
      assert.strictEqual(scStoreUrl('https://' + h + '/products/x?dt_id=3850050&ref=KITFINDER', c), affiliateUrl('https://' + h + '/products/x?dt_id=3850050&ref=KITFINDER', c), h + ' ' + c);
});

test('Holy Grails: Retrotrøjer link gets dt_id + ref=KITFINDER, with or without app.js', () => {
  for (const f of [hgUrlWith(affiliateUrl), hgUrlNoApp]) {
    assert.strictEqual(f(RT), RT + '?dt_id=3850050&ref=KITFINDER');
    assert.deepStrictEqual(refs(f(RT + '?dt_id=3850050&ref=KITFINDER')), ['KITFINDER']);
  }
});

test('Advanced Search: country read only on click from Cloudflare, with a time limit, never stored', () => {
  const k = sc.slice(sc.indexOf('function scVisitorCountry('), sc.indexOf('function scDisplaySizes('));
  assert.ok(k.includes("fetch('/cdn-cgi/trace'"));
  assert.ok(k.includes('scVisitorCountry(1200)'));
  assert.ok(!/localStorage|sessionStorage|document\.cookie|kfTrack/.test(k));
});
