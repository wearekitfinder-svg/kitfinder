/* Panel KitFinder — afiliados por semana (lunes a domingo).
   Reparte las filas de affiliate_daily en semanas. eBay entra cada día desde
   su API; las demás las lee una tarea semanal en el panel de cada programa y
   guarda una fila por día (con 0 si no hubo ventas). Por eso «0» quiere decir
   «mirado y sin ventas», y una tienda sin filas esa semana queda «sin leer».
   Tests: tests/panel-weeks.test.js (node --test). */
(function (root) {
  var DAY = 864e5;
  // Tiendas que se rellenan solas, con el primer día del que hay datos.
  var AUTO = {
    'eBay': '2026-10-01', 'Classic Football Shirts': '2026-06-08', 'Kit Plug': '2026-12-01',
    'Retrotrøjer': '2026-12-17', 'The Kitman': '2026-12-17', 'Footy Sweats': '2026-12-24', 'Legendary Cheetah': '2026-12-27'
  };
  function ms(s) { return Date.parse(s + 'T00:00:00Z'); }
  function ymd(t) { return new Date(t).toISOString().slice(0, 10); }
  function monday(s) { var t = ms(s); return ymd(t - ((new Date(t).getUTCDay() + 6) % 7) * DAY); }
  function add(s, n) { return ymd(ms(s) + n * DAY); }

  // Semanas completas que tocan [from, to], sin las que aún no han empezado.
  function range(from, to, today) {
    var end = to < today ? to : today;
    return end < from ? null : { from: monday(from), to: add(monday(end), 6) };
  }

  // [{from, to, stores: {tienda: filas}, zero: [tiendas], unread: [tiendas]}], la más reciente primero.
  function build(rows, from, to, today) {
    var r = range(from, to, today), out = [];
    if (!r) return out;
    for (var w = r.from; w <= r.to; w = add(w, 7)) {
      var end = add(w, 6), stores = {}, zero = [], unread = [];
      rows.forEach(function (x) { if (x.day >= w && x.day <= end) (stores[x.store] = stores[x.store] || []).push(x); });
      Object.keys(stores).forEach(function (s) {
        var some = stores[s].some(function (x) {
          return Number(x.orders) || Number(x.sales_amount) || Number(x.commission_pending) || Number(x.commission_approved) || Number(x.commission_reversed);
        });
        if (!some) { zero.push(s); delete stores[s]; }
      });
      Object.keys(AUTO).forEach(function (s) {
        if (stores[s] || zero.indexOf(s) !== -1 || AUTO[s] > end) return;
        (s === 'eBay' ? zero : unread).push(s);   // eBay solo tiene filas los días con ventas
      });
      out.unshift({ from: w, to: end, stores: stores, zero: zero.sort(), unread: unread.sort() });
    }
    return out;
  }

  // Última lectura de cada tienda que lee la tarea semanal: {tienda: 'ISO'}.
  function lastRead(rows) {
    var by = {};
    rows.forEach(function (x) {
      if (x.store === 'eBay' || x.source !== 'api' || !AUTO[x.store] || !x.updated_at) return;
      if (!by[x.store] || x.updated_at > by[x.store]) by[x.store] = x.updated_at;
    });
    return by;
  }

  var api = { AUTO: AUTO, monday: monday, range: range, build: build, lastRead: lastRead };
  root.kfWeeks = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
