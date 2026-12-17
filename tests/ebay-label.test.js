// Run: node --test tests/ebay-label.test.js
// EPN (2026-12-17) exige que los enlaces de afiliado a eBay esten claramente
// etiquetados: la tarjeta de un vendedor de eBay muestra "Vendedor · eBay" en
// la insignia de tienda y el boton dice "Buy on eBay".
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const app = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');

test('eBay cards are labelled in the store badge', () => {
  assert.ok(app.includes("escHtml(a.store)+(_isEbayItem(a)?' \\u00b7 eBay':'')"),
    'badge-store does not append the eBay label for eBay items');
});

test('eBay cards say Buy on eBay on the outbound button', () => {
  assert.ok(app.includes("(_isEbayItem(a)?'Buy on eBay':kfT('js_view_in_store','View in store'))"),
    'card button does not say Buy on eBay for eBay items');
});

test('eBay items are detected by URL host', () => {
  assert.match(app, /function _isEbayItem\(x\)\{try\{return \/\(\^\|\\\.\)ebay\\\.\/\.test\(new URL\(x\.url\)\.hostname\)/);
});
