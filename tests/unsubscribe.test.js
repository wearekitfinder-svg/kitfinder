// Enlace de baja de los avisos de favoritos: functions/unsubscribe.js
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const T = 'a'.repeat(32);
const load = () => import(path.join(__dirname, '..', 'functions', 'unsubscribe.js'));
const req = (q) => ({ request: new Request('https://wearekitfinder.com/unsubscribe' + q) });

test('abrir el enlace no da de baja: solo ensena el boton', async () => {
  const m = await load(); let calls = 0; globalThis.fetch = async () => { calls++; };
  const r = await m.onRequestGet(req('?t=' + T));
  assert.equal(r.status, 200); assert.equal(calls, 0);
  assert.match(await r.text(), /method="post" action="\/unsubscribe\?t=a{32}"/);
});
test('un codigo raro se rechaza y no se copia en la pagina', async () => {
  const m = await load();
  for (const q of ['', '?t=123', '?t="><script>alert(1)</script>']) {
    const r = await m.onRequestGet(req(q)); assert.equal(r.status, 400);
    assert.doesNotMatch(await r.text(), /alert\(1\)/);
    assert.equal((await m.onRequestPost(req(q))).status, 400);
  }
});
test('el POST da de baja, se puede deshacer y avisa si falla', async () => {
  const m = await load(); const urls = [];
  globalThis.fetch = async (u, o) => { urls.push(o.method + ' ' + u); return Response.json({ ok: true }); };
  assert.match(await (await m.onRequestPost(req('?t=' + T))).text(), /You are unsubscribed/);
  assert.match(await (await m.onRequestPost(req('?t=' + T + '&undo=1'))).text(), /back on/);
  assert.ok(urls[0].endsWith('/email-optout?t=' + T)); assert.ok(urls[1].endsWith('&undo=1'));
  globalThis.fetch = async () => new Response('x', { status: 500 });
  assert.equal((await m.onRequestPost(req('?t=' + T))).status, 502);
});
