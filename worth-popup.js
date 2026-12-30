/* Aviso de «What's my shirt worth?» (del 1 de enero al 1 de febrero de 2027; las fechas estan en analytics.js).
   - Le sale a todo el mundo, despues de contestar a las cookies. En ordenador, al entrar; en movil, a los
     5 segundos, porque Google penaliza los avisos que tapan la pagina nada mas llegar.
   - Solo se cierra con la X (o Escape). Al cerrarlo o pulsar el boton no vuelve a salir en ese aparato.
   - Espera si la persona esta escribiendo, buscando o tiene otra ventana abierta. */
(function () {
  var KEY = 'kf_worth_2027', TEST = location.hash === '#worth-popup';
  var WAIT = window.matchMedia('(max-width:768px)').matches ? 5000 : 0, ready = 0;

  function get(k) { try { return localStorage.getItem(k); } catch (e) { return 'x'; } }
  function done() { try { localStorage.setItem(KEY, String(Date.now())); } catch (e) {} }
  function t(k, f) { return (typeof kfT === 'function') ? kfT(k, f) : f; }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
  function track(n) { if (window.kfTrack) window.kfTrack(n, { popup: 'shirt_worth' }); }
  function visible(el) { if (!el) return false; var c = getComputedStyle(el); return c.display !== 'none' && c.visibility !== 'hidden'; }
  function busy() {
    var a = document.activeElement;
    if (document.hidden || (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))) return true;
    if (document.body.style.overflow === 'hidden') return true; // cargando, filtros o ventana abierta
    return ['loadingScreen', 'kfCookieBanner', 'kfAuthOverlay', 'kfAnalyzingOverlay'].some(function (id) { return visible(document.getElementById(id)); });
  }

  var CSS = "@font-face{font-family:Anton;font-display:block;src:url(/fonts/anton-latin-400-normal.woff2) format('woff2')}" +
    "@font-face{font-family:Anton;font-display:block;src:url(/fonts/anton-latin-ext-400-normal.woff2) format('woff2');unicode-range:U+0100-02AF,U+1E00-1EFF}" +
    "#kfWorthPopup{position:fixed;inset:0;z-index:99990;background:rgba(0,0,0,.55);-webkit-backdrop-filter:blur(2px);backdrop-filter:blur(2px);display:flex;padding:14px;overflow:auto;font-family:'Outfit',sans-serif}" +
    "#kfWorthPopup *{box-sizing:border-box}" +
    "#kfWorthPopup .kfw{position:relative;margin:auto;width:min(400px,100%);background:#F3ECDC;border-radius:18px;padding:26px 22px 24px;text-align:center;overflow:hidden;box-shadow:0 24px 60px rgba(0,0,0,.45)}" +
    "#kfWorthPopup .kfw-t{font-family:Anton,Impact,sans-serif;font-weight:400;text-transform:uppercase;white-space:nowrap;color:#0D1626;font-size:47px;line-height:1.05;margin:0 20px}" +
    "#kfWorthPopup .kfw-t span{display:inline-block}" +
    "#kfWorthPopup .kfw-b{color:#0A9B48;font-size:115px;line-height:1.08;margin:4px 0 0}" +
    "#kfWorthPopup .kfw-s{position:relative;width:72%;margin:0 auto 16px;left:-3%}" +
    "#kfWorthPopup .kfw-s img{display:block;width:100%;height:auto;filter:drop-shadow(0 14px 16px rgba(0,0,0,.35))}" +
    "#kfWorthPopup .kfw-s svg{position:absolute;overflow:visible;width:44%;right:-19%;bottom:-2%;filter:drop-shadow(0 8px 10px rgba(0,0,0,.35))}" +
    "#kfWorthPopup p{font-size:15px;line-height:1.5;color:#3a4252;margin:0 4px 16px}" +
    "#kfWorthPopup a{display:block;background:#0A9B48;color:#fff;border-radius:12px;font-weight:700;font-size:17px;line-height:50px;text-decoration:none}" +
    "#kfWorthPopup a:hover{background:#087F3B}" +
    "#kfWorthPopup .kfw-x{position:absolute;top:2px;right:2px;width:44px;height:44px;border:0;background:none;color:#0D1626;font:400 30px/44px 'Outfit',sans-serif;padding:0;cursor:pointer;z-index:2}" +
    "#kfWorthPopup a:focus-visible,#kfWorthPopup .kfw-x:focus-visible{outline:3px solid #0D1626;outline-offset:2px;border-radius:12px}";

  // Ajusta el titulo al ancho: cada idioma tiene un largo distinto
  function fit(line, max) {
    var s = line.firstChild, w = line.clientWidth;
    line.style.fontSize = max + 'px';
    if (s.offsetWidth > w) line.style.fontSize = Math.floor(max * w / s.offsetWidth) + 'px';
    return parseFloat(line.style.fontSize);
  }

  function show() {
    if (document.getElementById('kfWorthPopup')) return;
    var st = document.createElement('style');
    st.textContent = CSS;
    document.head.appendChild(st);
    var back = document.activeElement, ov = document.createElement('div');
    ov.id = 'kfWorthPopup';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.setAttribute('aria-label', t('worth_pop_t1', "What's my shirt") + ' ' + t('worth_pop_t2', 'worth?'));
    ov.tabIndex = -1; // recibe el foco sin marcar ningun boton
    ov.style.cssText = 'visibility:hidden;outline:0';
    ov.innerHTML = '<div class="kfw">'
      + '<button class="kfw-x" type="button" aria-label="' + esc(t('worth_pop_close', 'Close')) + '">&times;</button>'
      + '<div class="kfw-t"><span>' + esc(t('worth_pop_t1', "What's my shirt")) + '</span></div>'
      + '<div class="kfw-t kfw-b"><span>' + esc(t('worth_pop_t2', 'worth?')) + '</span></div>'
      + '<div class="kfw-s"><img src="/images/worth-popup-shirt.webp" width="640" height="' + H + '" alt="">'
      + '<svg viewBox="0 0 130 165" aria-hidden="true"><path d="M8 6C40 4 52 20 58 40" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>'
      + '<g transform="translate(60 36) rotate(9)"><path d="M-22 -4L22 -4L42 16L42 108L-42 108L-42 16Z" fill="#fff"/><circle cy="13" r="6" fill="#0D1626"/>'
      + '<text y="36" font-family="Outfit,sans-serif" font-weight="700" font-size="9" letter-spacing=".5" text-anchor="middle" fill="#0D1626">' + esc(t('worth_pop_tag', 'Asking price').toUpperCase()) + '</text>'
      + '<text x="2" y="88" font-family="Anton,Impact,sans-serif" font-size="50" letter-spacing="4" text-anchor="middle" fill="#0A9B48">?€</text></g></svg></div>'
      + '<p>' + esc(t('worth_pop_text', "Got an old football shirt? See the typical price shops are asking for it today. It's free.")) + '</p>'
      + '<a href="/whats-my-shirt-worth">' + esc(t('worth_pop_yes', 'Check my shirt')) + '</a></div>';
    document.body.appendChild(ov);

    var lines = ov.querySelectorAll('.kfw-t'), x = ov.querySelector('.kfw-x'), go = ov.querySelector('a');
    function layout() {
      fit(lines[0], 47);
      ov.querySelector('.kfw-s').style.marginTop = -Math.round(fit(lines[1], 115) * 0.32) + 'px';
    }
    var fonts = document.fonts && document.fonts.load ? Promise.all([document.fonts.load('47px Anton', 'AZ?'), document.fonts.load('47px Anton', 'Ł')]) : Promise.resolve();
    var late = new Promise(function (r) { setTimeout(r, 2500); });
    Promise.race([fonts, late]).catch(function () {}).then(function () {
      layout();
      ov.style.visibility = '';
      ov.focus({ preventScroll: true });
      track('popup_view');
    });
    window.addEventListener('resize', layout);

    function close() {
      done();
      document.removeEventListener('keydown', key);
      window.removeEventListener('resize', layout);
      ov.remove();
      track('popup_close');
      if (back && back.focus) back.focus();
    }
    function key(e) {
      if (e.key === 'Escape') return close();
      if (e.key === 'Tab') { e.preventDefault(); (document.activeElement === go ? x : go).focus(); }
    }
    document.addEventListener('keydown', key);
    x.addEventListener('click', close);
    go.addEventListener('click', function () { done(); track('popup_click'); });
  }

  var H = 0, timer = 0, shown = false, img = new Image();
  img.onload = function () {
    H = Math.round(640 * img.naturalHeight / img.naturalWidth);
    tick();
    if (!shown) timer = setInterval(tick, 500);
  };
  img.src = '/images/worth-popup-shirt.webp';

  function tick() {
    if (!TEST) {
      if (get(KEY)) { clearInterval(timer); return; }       // cerrado en otra pestana
      if (!get('kf_cookie_consent')) { ready = 0; return; } // primero, las cookies
    }
    if (!ready) ready = Date.now() + WAIT;
    if (Date.now() < ready || busy()) return;
    clearInterval(timer);
    shown = true;
    show();
  }
})();
