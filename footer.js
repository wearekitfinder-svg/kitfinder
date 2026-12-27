/* Kit Finder — pie de pagina comun (scripts/gen_footer.py lo pone en cada pagina).
   Newsletter del pie: la MISMA lista que La Grada (Firestore, coleccion
   blogSubscribers, mismos campos: email, subscribedAt, source), con
   source 'footer' para saber de donde viene el alta. Firebase solo se carga
   cuando alguien pulsa Subscribe (en la portada y el blog ya esta cargado y
   se reutiliza). No depende del banner de cookies: no usa cookies.
   Cookie settings vive en analytics.js (window.kfCookieSettings). */
(function () {
  var FB_BASE = 'https://www.gstatic.com/firebasejs/';
  var FB_VER = '10.12.0'; // misma version que /auth.js
  var CONFIG = { // config publica de Firebase, la misma que /auth.js
    apiKey: 'AIzaSyBGrY_Az2x7O9sszMOsz550FGSNS5r3VPY',
    authDomain: 'kit-finder-82298.firebaseapp.com',
    projectId: 'kit-finder-82298',
    storageBucket: 'kit-finder-82298.firebasestorage.app',
    messagingSenderId: '729482193363',
    appId: '1:729482193363:web:8650b9a981e349e5baa726'
  };

  function t(key, fallback) { return (typeof kfT === 'function') ? kfT(key, fallback) : fallback; }

  function loadScript(src) {
    return new Promise(function (ok, ko) {
      var s = document.createElement('script');
      s.src = src; s.onload = ok; s.onerror = function () { ko(new Error('load ' + src)); };
      document.head.appendChild(s);
    });
  }

  // Firestore listo: reutiliza el Firebase de la pagina si existe (misma
  // version para no mezclar), si no lo carga.
  function firestore() {
    var fb = window.firebase;
    var ver = (fb && fb.SDK_VERSION) || FB_VER;
    var chain = Promise.resolve();
    if (!fb) chain = chain.then(function () { return loadScript(FB_BASE + ver + '/firebase-app-compat.js'); });
    chain = chain.then(function () {
      if (!window.firebase.firestore) return loadScript(FB_BASE + ver + '/firebase-firestore-compat.js');
    });
    return chain.then(function () {
      if (!window.firebase.apps.length) window.firebase.initializeApp(CONFIG);
      return window.firebase.firestore();
    });
  }

  function subscribe(form) {
    var input = form.querySelector('input[type=email]');
    var btn = form.querySelector('button');
    var msg = form.parentNode.querySelector('.kf-foot-msg');
    var say = function (txt, err) { msg.textContent = txt; msg.classList.toggle('err', !!err); msg.hidden = !txt; };
    var email = (input.value || '').trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return say(t('js_valid_email', 'Please enter a valid email.'), true);
    btn.disabled = true;
    say(t('js_subscribing', 'Subscribing…'));
    firestore()
      .then(function (db) {
        return db.collection('blogSubscribers').doc(email.replace(/[^a-zA-Z0-9]/g, '_'))
          .set({ email: email, subscribedAt: Date.now(), source: 'footer' }, { merge: true });
      })
      .then(function () {
        try { localStorage.setItem('kf_blog_subscribed', '1'); } catch (e) {}
        form.hidden = true;
        say(t('js_subscribed', '✅ Subscribed! We\'ll email you when new articles go live.'));
      }, function () {
        btn.disabled = false;
        say(t('js_something_wrong', 'Something went wrong. Try again.'), true);
      });
  }

  // ── Logo con el que se juega ──────────────────────────────────────────────
  // Letras: el raton (o el dedo) es un cuchillo. Al cruzar una letra se corta por
  // la linea que ha seguido; los trozos se separan y al rato se vuelven a unir.
  // Pelota: gira al pasar por encima, sigue mientras estes en ella y luego frena.
  // Con "reducir movimiento" activado en el sistema, el logo se queda quieto.
  var NS = 'http://www.w3.org/2000/svg', TOP = 78, BOTTOM = 222, HEAL = 700, MAX = 8, uid = 0;

  function logo(svg) {
    if (!window.PointerEvent || !window.requestAnimationFrame) return;
    if (window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    var ballEl = svg.querySelector('.kf-ball'), hit = svg.querySelector('.kf-ball-hit');
    var ball = { a: 0, w: 0, over: false, dir: 1 }, last = null, lastT = 0, raf = 0;
    var letters = [].map.call(svg.querySelectorAll('.kf-l'), function (el) {
      var x = el.getAttribute('data-x').split(' ').map(Number);
      return { el: el, x0: x[0], x1: x[1], pieces: null, from: null, healAt: 0 };
    });
    function add(tag, attrs, parent) {
      var e = document.createElementNS(NS, tag);
      for (var k in attrs) e.setAttribute(k, attrs[k]);
      return parent.appendChild(e);
    }
    function center(poly) {
      var x = 0, y = 0;
      poly.forEach(function (p) { x += p[0]; y += p[1]; });
      return [x / poly.length, y / poly.length];
    }
    // Trozo: un poligono (la zona de la letra que se ve) que se mueve con un muelle
    function piece(L, poly, from) {
      var id = 'kf-cut-' + (++uid), g = add('g', {}, L.group);
      add('polygon', { points: poly.map(function (p) { return p[0].toFixed(2) + ',' + p[1].toFixed(2); }).join(' ') }, add('clipPath', { id: id }, g));
      add('use', { href: L.el.getAttribute('href') }, add('g', { 'clip-path': 'url(#' + id + ')' }, g));
      var f = from || { x: 0, y: 0, r: 0, tx: 0, ty: 0, tr: 0 };
      return { g: g, poly: poly, c: center(poly), x: f.x, y: f.y, r: f.r, tx: f.tx, ty: f.ty, tr: f.tr, vx: 0, vy: 0, vr: 0 };
    }
    // Lado de un poligono convexo a un lado de la recta (n·p = d)
    function half(poly, nx, ny, d, sign) {
      var out = [];
      poly.forEach(function (p, i) {
        var q = poly[(i + 1) % poly.length];
        var a = sign * (p[0] * nx + p[1] * ny - d), b = sign * (q[0] * nx + q[1] * ny - d);
        if (a >= 0) out.push(p);
        if (a * b < 0) { var t = a / (a - b); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
      });
      return out;
    }
    function area(poly) {
      var s = 0;
      poly.forEach(function (p, i) { var q = poly[(i + 1) % poly.length]; s += p[0] * q[1] - q[0] * p[1]; });
      return Math.abs(s / 2);
    }
    function cut(L, a, b) {
      var dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
      if (len < 9) return;                       // solo la ha rozado
      var nx = -dy / len, ny = dx / len;
      if (!L.pieces) {
        L.group = add('g', {}, svg);
        svg.insertBefore(L.group, hit.parentNode);
        L.pieces = [piece(L, [[L.x0 - 2, TOP - 2], [L.x1 + 2, TOP - 2], [L.x1 + 2, BOTTOM + 2], [L.x0 - 2, BOTTOM + 2]])];
        L.el.style.display = 'none';
      }
      var next = [];
      L.pieces.forEach(function (p) {
        // la recta vista desde el trozo, que puede estar ya movido
        var d = (a[0] - p.x) * nx + (a[1] - p.y) * ny;
        var A = half(p.poly, nx, ny, d, 1), B = half(p.poly, nx, ny, d, -1);
        var split = L.pieces.length + next.length < MAX * 2 && next.length < MAX && A.length > 2 && B.length > 2 && area(A) > 60 && area(B) > 60;
        (split ? [[A, 1], [B, -1]] : [[p.poly, 0]]).forEach(function (h) {
          var q = split ? piece(L, h[0], p) : p;
          if (h[1]) {
            q.tx += nx * 11 * h[1] + dx / len * 3 * h[1];
            q.ty += ny * 11 * h[1] + dy / len * 3 * h[1];
            q.tr += (6 + Math.random() * 7) * h[1];
          }
          next.push(q);
        });
        if (split) p.g.remove();
      });
      L.pieces = next;
      L.healAt = performance.now() + HEAL;
      var s = add('line', { x1: a[0] - dx * .12, y1: a[1] - dy * .12, x2: b[0] + dx * .12, y2: b[1] + dy * .12 }, svg);
      if (s.animate) s.animate([{ opacity: .95 }, { opacity: 0 }], { duration: 260, easing: 'ease-out' }).onfinish = function () { s.remove(); };
      else s.remove();
      wake();
    }
    // Tramo del raton de p a q: por donde entra y sale de la caja de cada letra
    function sweep(p, q) {
      letters.forEach(function (L) {
        var t0 = 0, t1 = 1, d = [q[0] - p[0], q[1] - p[1]], lo = [L.x0, TOP], hi = [L.x1, BOTTOM], ok = true;
        for (var i = 0; i < 2; i++) {
          if (Math.abs(d[i]) < 1e-6) { if (p[i] < lo[i] || p[i] > hi[i]) ok = false; continue; }
          var u = (lo[i] - p[i]) / d[i], v = (hi[i] - p[i]) / d[i];
          t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v));
        }
        if (!ok || t0 > t1) { L.from = null; return; }
        var at = function (t) { return [p[0] + d[0] * t, p[1] + d[1] * t]; };
        if (!L.from) L.from = at(t0);
        if (t1 < 1) { cut(L, L.from, at(t1)); L.from = null; }
      });
    }
    function point(e) {
      var r = svg.getBoundingClientRect();
      return [(e.clientX - r.left) * 800 / r.width, (e.clientY - r.top) * 425 / r.height];
    }
    function spin(dir, speed) {
      ball.dir = dir < 0 ? -1 : 1;
      ball.w = ball.dir * Math.max(Math.abs(ball.w), speed);
      wake();
    }
    function move(e) {
      if (document.hidden) return;
      var evs = (e.getCoalescedEvents && e.getCoalescedEvents()) || [];
      (evs.length ? evs : [e]).forEach(function (ev) {
        var q = point(ev);
        if (last) sweep(last, q);
        last = q;
      });
      var over = Math.hypot(last[0] - 133, last[1] - 129) < 112;
      if (over && !ball.over) spin(e.movementX || 1, 900);
      ball.over = over;
    }
    function leave() { last = null; ball.over = false; letters.forEach(function (L) { L.from = null; }); }

    function wake() { if (!raf) { lastT = performance.now(); raf = requestAnimationFrame(frame); } }
    function frame(now) {
      var dt = Math.min(.032, Math.max(.001, (now - lastT) / 1000)), busy = false;
      lastT = now;
      if (ball.over && Math.abs(ball.w) < 420) ball.w = ball.dir * 420;
      if (ball.w) {
        ball.a = (ball.a + ball.w * dt) % 360;
        ball.w *= Math.exp(-1.5 * dt);
        if (Math.abs(ball.w) < 6) ball.w = 0; else busy = true;
        ballEl.setAttribute('transform', 'rotate(' + ball.a.toFixed(2) + ')');
      }
      letters.forEach(function (L) {
        if (!L.pieces) return;
        busy = true;
        var healing = now > L.healAt, still = healing;
        L.pieces.forEach(function (p) {
          if (healing) p.tx = p.ty = p.tr = 0;
          ['x', 'y', 'r'].forEach(function (k) {
            var v = 'v' + k;
            p[v] += ((p['t' + k] - p[k]) * 240 - p[v] * 21) * dt;
            p[k] += p[v] * dt;
            if (Math.abs(p[k]) > .15 || Math.abs(p[v]) > 2) still = false;
          });
          p.g.setAttribute('transform', 'translate(' + p.x.toFixed(2) + ' ' + p.y.toFixed(2) + ') rotate(' + p.r.toFixed(2) + ' ' + p.c[0].toFixed(1) + ' ' + p.c[1].toFixed(1) + ')');
        });
        if (still) { L.group.remove(); L.pieces = L.group = null; L.el.style.display = ''; }
      });
      raf = busy ? requestAnimationFrame(frame) : 0;
    }

    svg.addEventListener('pointermove', move);
    svg.addEventListener('pointerleave', leave);
    svg.addEventListener('pointercancel', leave);
    // Tactil: un toque corta la letra tocada o hace girar la pelota; arrastrar el dedo corta como el raton
    svg.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse') { last = point(e); } });
    svg.addEventListener('click', function (e) {
      if (e.pointerType === 'mouse') return;
      var q = point(e);
      if (Math.hypot(q[0] - 133, q[1] - 129) < 112) return spin(1, 1100);
      letters.forEach(function (L) {
        if (q[0] >= L.x0 - 5 && q[0] <= L.x1 + 5 && q[1] > 62 && q[1] < 240) cut(L, [L.x0 - 4, q[1] + 18], [L.x1 + 4, q[1] - 18]);
      });
    });
    // En tactil no hay raton que ensene el juego: una vez, al entrar en pantalla, un corte de lado a lado
    if (window.matchMedia && !matchMedia('(hover:hover) and (pointer:fine)').matches && 'IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) {
        if (!es.some(function (x) { return x.isIntersecting; })) return;
        io.disconnect();
        spin(1, 900);
        letters.forEach(function (L, i) {
          setTimeout(function () { cut(L, [L.x0, 185 - (L.x0 - 262) * .14], [L.x1, 185 - (L.x1 - 262) * .14]); }, 250 + i * 45);
        });
      }, { threshold: .9 });
      io.observe(svg);
    }
  }

  function init() {
    document.querySelectorAll('.kf-foot-logo').forEach(logo);
    document.querySelectorAll('.kf-foot-year').forEach(function (el) { el.textContent = new Date().getFullYear(); });
    document.querySelectorAll('.kf-foot-nl form').forEach(function (form) {
      form.addEventListener('submit', function (e) { e.preventDefault(); subscribe(form); });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
