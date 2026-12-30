/* Kit Finder - Analytics & cookie consent
   Carga Google Analytics 4 solo si el usuario acepta las cookies. */
(function () {
  var GA_ID = 'G-H0SP8EXB1G';
  var CONSENT_KEY = 'kf_cookie_consent';
  var gaLoaded = false;

  function loadGA() {
    if (gaLoaded) return;
    gaLoaded = true;
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
    document.head.appendChild(s);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', GA_ID);
    loadMetricool();
  }

  // Metricool web tracker (mismo consentimiento que GA4)
  function loadMetricool() {
    var m = document.createElement('script');
    m.async = true;
    m.src = 'https://tracker.metricool.com/resources/be.js';
    m.onload = function () {
      try { window.beTracker.t({ hash: 'a0004ab96c91f3c8565f4a1d92a7d7eb' }); } catch (e) {}
    };
    document.head.appendChild(m);
  }

  // Función global para registrar eventos (solo si hay consentimiento)
  window.kfTrack = function (name, params) {
    if (gaLoaded && window.gtag) {
      try { window.gtag('event', name, params || {}); } catch (e) {}
    }
  };

  function setConsent(v) {
    var before = null;
    try { before = localStorage.getItem(CONSENT_KEY); localStorage.setItem(CONSENT_KEY, v); } catch (e) {}
    var b = document.getElementById('kfCookieBanner');
    if (b) b.style.display = 'none';
    if (v === 'granted') loadGA();
    // Quien había aceptado y ahora rechaza (desde «Cookie settings»): se
    // borran las cookies de Google Analytics y se recarga, porque GA ya
    // estaba cargado en esta página y no se puede descargar.
    if (v === 'denied' && (before === 'granted' || gaLoaded)) {
      clearGaCookies();
      location.reload();
    }
  }

  function clearGaCookies() {
    var host = location.hostname, parts = host.split('.');
    var domains = ['', host, '.' + host];
    if (parts.length > 2) domains.push('.' + parts.slice(-2).join('.'));
    document.cookie.split(';').forEach(function (c) {
      var name = c.split('=')[0].trim();
      if (!/^_ga(_|$)|^_gid$|^_gat/.test(name)) return;
      domains.forEach(function (d) {
        document.cookie = name + '=; Max-Age=0; path=/' + (d ? '; domain=' + d : '');
      });
    });
  }

  // Enlace «Cookie settings» del pie: vuelve a abrir el banner para cambiar
  // la elección (aceptar o rechazar). Funciona en todas las páginas.
  window.kfCookieSettings = function (e) {
    if (e && e.preventDefault) e.preventDefault();
    var b = document.getElementById('kfCookieBanner');
    if (b) b.style.display = 'flex';
    else showBanner();
  };

  // Texto traducido si i18n.js está cargado (data-i18n lo vuelve a traducir cuando llega el idioma)
  function t(key, fallback) { return (typeof kfT === 'function') ? kfT(key, fallback) : fallback; }

  function showBanner() {
    if (document.getElementById('kfCookieBanner')) return;
    var ov = document.createElement('div');
    ov.id = 'kfCookieBanner';
    ov.style.cssText = "position:fixed;inset:0;z-index:100000;background:rgba(0,0,0,.55);backdrop-filter:blur(2px);display:flex;align-items:center;justify-content:center;padding:16px;font-family:'Outfit',sans-serif;";
    ov.innerHTML = '<div style="width:min(440px,94vw);background:#0d1117;border-radius:16px;overflow:hidden;box-shadow:0 24px 70px rgba(0,0,0,.7);">'
      + '<div style="position:relative;height:175px;overflow:hidden;">'
        + '<img src="/images/cookie-hero.jpg" alt="" style="width:100%;height:100%;object-fit:cover;object-position:center 38%;filter:brightness(.72);">'
        + '<div style="position:absolute;inset:0;background:linear-gradient(to bottom,rgba(13,17,23,.05),rgba(13,17,23,.95));"></div>'
        + '<div style="position:absolute;bottom:14px;left:0;right:0;text-align:center;color:#fff;font-size:21px;font-weight:900;letter-spacing:-.5px;" data-i18n="cookie_title">' + t('cookie_title', 'Cookies') + '</div>'
      + '</div>'
      + '<div style="padding:20px 24px 24px;color:#fff;text-align:center;">'
        + '<p style="font-size:14px;line-height:1.55;color:rgba(255,255,255,.8);margin:0 0 18px;" data-i18n="cookie_text">' + t('cookie_text', 'We use cookies to measure traffic and improve Kit Finder. Is that OK?') + '</p>'
        + '<div style="display:flex;gap:10px;justify-content:center;">'
          + '<button id="kfCookieReject" type="button" style="background:transparent;color:#fff;border:1px solid rgba(255,255,255,.3);border-radius:10px;padding:11px 20px;cursor:pointer;font-weight:600;font-size:14px;font-family:inherit;" data-i18n="cookie_reject">' + t('cookie_reject', 'Reject') + '</button>'
          + '<button id="kfCookieAccept" type="button" style="background:#2ecc71;color:#fff;border:0;border-radius:10px;padding:11px 24px;cursor:pointer;font-weight:700;font-size:14px;font-family:inherit;" data-i18n="cookie_accept">' + t('cookie_accept', 'Accept') + '</button>'
        + '</div>'
      + '</div>'
    + '</div>';
    document.body.appendChild(ov);
    document.getElementById('kfCookieAccept').addEventListener('click', function () { setConsent('granted'); });
    document.getElementById('kfCookieReject').addEventListener('click', function () { setConsent('denied'); });
  }

  // Red de seguridad del aviso de afiliados: todas las páginas llevan ya el
  // pie común (footer.css / scripts/gen_footer.py), cuya barra final incluye
  // el aviso, así que esto solo actúa en una página que se haya quedado sin
  // pie (p. ej. /teams regenerado con gen_teams.py sin volver a pasar
  // gen_footer.py): entonces añade una franja al final con el aviso.
  function addAffiliateNotice() {
    if (document.querySelector('.kf-foot, .kf-aff-notice, [data-i18n="footer_copy"]')) return;
    var p = document.createElement('p');
    p.className = 'kf-aff-notice';
    p.innerHTML = '<span data-i18n="footer_aff_notice">Kit Finder may earn a commission if you buy through our links. This doesn’t change the price you pay.</span> '
      + '<a href="/affiliate" data-i18n="footer_affiliate">Affiliate disclosure</a>';
    var footer = document.querySelector('footer');
    if (footer) {
      p.style.cssText = 'margin:8px 0 0;font-size:12px;line-height:1.5;';
      footer.appendChild(p);
      return;
    }
    var strip = document.createElement('div');
    strip.className = 'kf-aff-strip';
    strip.style.cssText = "background:#1e2530;color:rgba(255,255,255,.65);text-align:center;padding:14px 16px;font:12px/1.5 'Outfit',sans-serif;";
    p.style.cssText = 'margin:0 auto;max-width:900px;';
    var a = p.querySelector('a');
    a.style.cssText = 'color:rgba(255,255,255,.85);text-decoration:underline;white-space:nowrap;';
    strip.appendChild(p);
    document.body.appendChild(strip);
  }

  function init() {
    addAffiliateNotice();
    var c = null;
    try { c = localStorage.getItem(CONSENT_KEY); } catch (e) {}
    if (c === 'granted') loadGA();
    else if (c !== 'denied') showBanner();

    // Aviso de «What's my shirt worth?», del 1 de enero al 1 de febrero de 2027 (worth-popup.js).
    // Con #worth-popup al final de la direccion se puede ver antes de tiempo.
    try {
      var n = Date.now(), test = location.hash === '#worth-popup';
      if (test || (n >= Date.UTC(2026, 11, 31, 23) && n < Date.UTC(2027, 0, 31, 23) && !localStorage.getItem('kf_worth_2027') &&
          !/^\/(dashboard|whats-my-shirt-worth|unsubscribe)/.test(location.pathname))) {
        var w = document.createElement('script');
        w.src = '/worth-popup.js?v=2';
        w.async = true;
        document.head.appendChild(w);
      }
    } catch (e) {}

    // Medir clics en "View in store" y en las tarjetas Holy Grails de la portada
    // (a.hg-card, tienda en data-hg-store). Los clics desde Favoritos los manda
    // app.js, porque abren con window.open y no son enlaces.
    document.addEventListener('click', function (e) {
      var a = e.target.closest ? e.target.closest('a.card-btn, a.hg-card') : null;
      if (a) {
        window.kfTrack('store_click', {
          store: a.getAttribute('data-store') || a.getAttribute('data-hg-store') || '',
          link_url: a.href || ''
        });
      }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
