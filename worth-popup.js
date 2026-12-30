/* Aviso de «What's my shirt worth?»: mismo estilo que el de cookies.
   Lo carga analytics.js, y solo a quien no lo haya visto todavia.
   - Sale una vez por persona, a los 15 segundos de haber contestado a las cookies.
     No al entrar: Google penaliza los avisos que tapan la pagina nada mas llegar.
   - Espera si la persona esta escribiendo, buscando o tiene otra ventana abierta.
   - Se cierra con la X, "Not now", Escape o pulsando fuera. */
(function () {
  var KEY = 'kf_worth_popup', URL_ = '/whats-my-shirt-worth', WAIT = 15000;
  var ready = 0;

  function get(k) { try { return localStorage.getItem(k); } catch (e) { return 'x'; } }
  function seen() { try { localStorage.setItem(KEY, String(Date.now())); return true; } catch (e) { return false; } }
  function t(k, f) { return (typeof kfT === 'function') ? kfT(k, f) : f; }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
  function track(n) { if (window.kfTrack) window.kfTrack(n, { popup: 'shirt_worth' }); }

  function visible(el) { return !!el && getComputedStyle(el).display !== 'none' && getComputedStyle(el).visibility !== 'hidden'; }
  function busy() {
    var a = document.activeElement;
    if (document.hidden || (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))) return true;
    if (document.body.style.overflow === 'hidden') return true; // carga, filtros o ventana abierta
    return ['loadingScreen', 'kfCookieBanner', 'kfAuthOverlay', 'kfAnalyzingOverlay'].some(function (id) { return visible(document.getElementById(id)); });
  }

  function show() {
    if (document.getElementById('kfWorthPopup') || !seen()) return;
    var back = document.activeElement;
    var ov = document.createElement('div');
    ov.id = 'kfWorthPopup';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.setAttribute('aria-labelledby', 'kfWorthTitle');
    ov.style.cssText = "position:fixed;inset:0;z-index:99990;background:rgba(0,0,0,.55);backdrop-filter:blur(2px);display:flex;align-items:center;justify-content:center;padding:16px;font-family:'Outfit',sans-serif;";
    ov.innerHTML = '<div style="position:relative;width:min(440px,94vw);max-height:94vh;overflow:auto;background:#0d1117;border-radius:16px;box-shadow:0 24px 70px rgba(0,0,0,.7);">'
      + '<div style="position:relative;aspect-ratio:1000/440;overflow:hidden;">'
        + '<img src="/images/worth-popup.jpg?v=1" width="1000" height="440" alt="" style="display:block;width:100%;height:100%;object-fit:cover;">'
        + '<div style="position:absolute;left:0;right:0;bottom:0;height:32%;background:linear-gradient(to bottom,rgba(13,17,23,0),#0d1117);"></div>'
      + '</div>'
      + '<button id="kfWorthX" type="button" aria-label="' + esc(t('worth_pop_close', 'Close')) + '" style="position:absolute;top:8px;right:8px;width:40px;height:40px;border:0;border-radius:50%;background:rgba(13,17,23,.75);color:#fff;font-size:22px;line-height:40px;padding:0;cursor:pointer;font-family:inherit;">&times;</button>'
      + '<div style="padding:4px 24px 24px;color:#fff;text-align:center;">'
        + '<div id="kfWorthTitle" style="font-size:23px;font-weight:900;letter-spacing:-.5px;margin:0 0 8px;" data-i18n="worth_pop_title">' + esc(t('worth_pop_title', "What's my shirt worth?")) + '</div>'
        + '<p style="font-size:14px;line-height:1.55;color:rgba(255,255,255,.8);margin:0 0 18px;" data-i18n="worth_pop_text">' + esc(t('worth_pop_text', 'Got an old football shirt? See the typical price shops are asking for it today. Free, no sign up.')) + '</p>'
        + '<div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">'
          + '<button id="kfWorthNo" type="button" style="background:transparent;color:#fff;border:1px solid rgba(255,255,255,.3);border-radius:10px;padding:11px 20px;cursor:pointer;font-weight:600;font-size:14px;font-family:inherit;" data-i18n="worth_pop_no">' + esc(t('worth_pop_no', 'Not now')) + '</button>'
          + '<a id="kfWorthYes" href="' + URL_ + '" style="background:#2ecc71;color:#fff;border-radius:10px;padding:12px 24px;font-weight:700;font-size:14px;text-decoration:none;" data-i18n="worth_pop_yes">' + esc(t('worth_pop_yes', 'Check my shirt')) + '</a>'
        + '</div>'
      + '</div></div>';
    document.body.appendChild(ov);
    function close() {
      document.removeEventListener('keydown', key);
      ov.remove();
      if (back && back.focus) back.focus();
    }
    function key(e) {
      if (e.key === 'Escape') { close(); track('popup_close'); return; }
      if (e.key !== 'Tab') return;
      var f = ov.querySelectorAll('button,a'), first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
    document.addEventListener('keydown', key);
    ov.addEventListener('click', function (e) {
      if (e.target === ov || e.target.id === 'kfWorthX' || e.target.id === 'kfWorthNo') { close(); track('popup_close'); }
      else if (e.target.id === 'kfWorthYes') track('popup_click');
    });
    document.getElementById('kfWorthYes').focus({ preventScroll: true });
    track('popup_view');
  }

  var timer = setInterval(function () {
    if (get(KEY)) { clearInterval(timer); return; }      // visto en otra pestana
    if (!get('kf_cookie_consent')) { ready = 0; return; } // primero, las cookies
    if (!ready) ready = Date.now() + WAIT;
    if (Date.now() < ready || busy()) return;
    clearInterval(timer);
    // El aviso sale ya con la imagen puesta
    var img = new Image();
    img.onload = show;
    img.src = '/images/worth-popup.jpg?v=1';
  }, 1000);
})();
