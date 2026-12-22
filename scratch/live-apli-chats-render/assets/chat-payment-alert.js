/*! Apli Chat — Alerta método de pago (informativa). Con el anuncio el bot queda en PLAY. */
(function () {
  if (window.__apliChatPaymentAlertV3) return;
  window.__apliChatPaymentAlertV3 = true;

  var BANNER_ID = 'apli-chat-payment-alert';
  var STYLE_ID = 'apli-chat-payment-alert-style';
  var COBROS_URL = 'https://apli-app.com/crm/bolsa-cobros';
  var API_BASE = (function () {
    try {
      if (window.API_BASE_URL) return String(window.API_BASE_URL).replace(/\/$/, '');
    } catch (e) {}
    var h = window.location.hostname;
    if (h === 'localhost' || h === '127.0.0.1') return '/api';
    return 'https://apli-iqi1.onrender.com/api';
  })();

  var paymentReady = null;
  var lastPlayKey = '';
  var statusFetchedAt = 0;

  function authHeaders() {
    try {
      var auth = JSON.parse(localStorage.getItem('crm_auth') || '{}');
      var h = {
        Authorization: 'Bearer ' + (auth.token || ''),
        'Content-Type': 'application/json',
      };
      if (auth.company && auth.company.id) h['x-company-id'] = auth.company.id;
      h['x-slot-id'] = localStorage.getItem('activeSlotId') || 'slot-1';
      return h;
    } catch (e) {
      return { 'Content-Type': 'application/json' };
    }
  }

  function ensureStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var s = document.createElement('style');
    s.id = STYLE_ID;
    s.textContent =
      '#' +
      BANNER_ID +
      '{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;' +
      'padding:10px 14px;background:#fff7ed;border-bottom:1px solid #fed7aa;z-index:9;' +
      'font-family:system-ui,-apple-system,Segoe UI,sans-serif}' +
      '#' +
      BANNER_ID +
      ' .apli-pay-alert-msg{flex:1;min-width:180px;font-size:12px;font-weight:700;line-height:1.35;color:#9a3412;letter-spacing:.01em}' +
      '#' +
      BANNER_ID +
      ' .apli-pay-alert-actions{display:flex;flex-wrap:wrap;gap:8px;align-items:center}' +
      '#' +
      BANNER_ID +
      ' .apli-pay-alert-btn{flex-shrink:0;display:inline-flex;align-items:center;justify-content:center;' +
      'padding:8px 14px;border-radius:999px;background:#ea580c;color:#fff;font-size:11px;font-weight:800;' +
      'text-decoration:none;border:0;cursor:pointer;text-transform:uppercase;letter-spacing:.04em;white-space:nowrap}' +
      '#' +
      BANNER_ID +
      ' .apli-pay-alert-btn:hover{background:#c2410c}' +
      '#' +
      BANNER_ID +
      ' .apli-pay-alert-btn.secondary{background:#fff;color:#9a3412;border:1px solid #fdba74}' +
      '#' +
      BANNER_ID +
      ' .apli-pay-alert-btn.secondary:hover{background:#ffedd5}';
    document.head.appendChild(s);
  }

  function findChatHeader() {
    var headers = document.querySelectorAll('div.h-\\[60px\\], div[class*="h-[60px]"]');
    for (var i = 0; i < headers.length; i++) {
      var h = headers[i];
      var t = String(h.textContent || '').toLowerCase();
      if (
        t.indexOf('en línea') !== -1 ||
        t.indexOf('en linea') !== -1 ||
        t.indexOf('escribiendo') !== -1 ||
        t.indexOf('bloqueado') !== -1
      ) {
        return h;
      }
    }
    var paras = document.querySelectorAll('p');
    for (var j = 0; j < paras.length; j++) {
      var pt = String(paras[j].textContent || '')
        .replace(/\s+/g, ' ')
        .trim()
        .toLowerCase();
      if (pt === 'en línea' || pt === 'en linea' || pt === 'escribiendo...' || pt === 'bloqueado') {
        var row = paras[j].closest('div.h-\\[60px\\], div[class*="h-[60px]"]');
        if (row) return row;
      }
    }
    return null;
  }

  function fetchStatus(force) {
    var now = Date.now();
    var maxAge = paymentReady === true ? 600000 : 60000;
    if (!force && paymentReady !== null && (document.hidden || now - statusFetchedAt < maxAge)) {
      return Promise.resolve(paymentReady);
    }
    return fetch(API_BASE + '/integrations/payment-method' + (force ? '?refresh=true' : ''), {
      headers: authHeaders(),
    })
      .then(function (r) {
        return r.json().catch(function () {
          return {};
        });
      })
      .then(function (j) {
        paymentReady = Boolean(j && j.ready);
        statusFetchedAt = Date.now();
        return paymentReady;
      })
      .catch(function () {
        if (paymentReady === null) paymentReady = false;
        statusFetchedAt = Date.now();
        return paymentReady;
      });
  }

  function verifyErp() {
    return fetch(API_BASE + '/integrations/payment-method', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({}),
    })
      .then(function (r) {
        return r.json().then(function (j) {
          return { ok: r.ok, j: j || {} };
        });
      })
      .then(function (res) {
        paymentReady = Boolean(res.j && res.j.ready);
        statusFetchedAt = Date.now();
        if (!paymentReady) {
          throw new Error(
            (res.j && res.j.message) ||
              'El ERP aún no tiene un Met-pago. Genera la bolsa de cobro y vuelve a verificar.'
          );
        }
        var bar = document.getElementById(BANNER_ID);
        if (bar) bar.remove();
        var ids = Array.isArray(res.j.methods)
          ? res.j.methods
              .map(function (m) {
                return m && m.id;
              })
              .filter(Boolean)
              .join(', ')
          : 'Met-pago';
        window.alert('Método(s) encontrados en el ERP: ' + ids);
        try {
          window.dispatchEvent(new CustomEvent('bot_profile_refresh_request'));
        } catch (e) {}
      });
  }

  /** Con el anuncio visible el bot debe quedar en PLAY (no pausa). */
  function forcePlayUiBot() {
    var buttons = document.querySelectorAll('button');
    for (var i = 0; i < buttons.length; i++) {
      var t = String(buttons[i].textContent || '')
        .replace(/\s+/g, ' ')
        .trim()
        .toUpperCase();
      // Solo reactivar si está pausado
      if (t.indexOf('BOT PAUSADO') === -1) continue;
      if (lastPlayKey === 'ui-bot-play') return;
      lastPlayKey = 'ui-bot-play';
      try {
        buttons[i].click();
      } catch (e) {}
      setTimeout(function () {
        lastPlayKey = '';
      }, 2500);
      return;
    }
  }

  function mountBanner() {
    ensureStyles();
    var header = findChatHeader();
    var existing = document.getElementById(BANNER_ID);

    if (paymentReady === true) {
      if (existing) existing.remove();
      return;
    }

    if (!header || !header.parentNode) {
      if (existing) existing.remove();
      return;
    }

    // Anuncio presente → bot en PLAY
    forcePlayUiBot();

    if (existing && existing.previousElementSibling === header) return;
    if (existing) existing.remove();

    var bar = document.createElement('div');
    bar.id = BANNER_ID;
    bar.setAttribute('role', 'alert');
    bar.innerHTML =
      '<div class="apli-pay-alert-msg">EL BOT NO PUEDE PROCEDER VENTA HASTA QUE CREES UN METODO DE PAGO</div>' +
      '<div class="apli-pay-alert-actions">' +
      '<a class="apli-pay-alert-btn" href="' +
      COBROS_URL +
      '" target="_blank" rel="noopener noreferrer">IR COBROS</a>' +
      '<button type="button" class="apli-pay-alert-btn secondary" id="apli-pay-ready-btn">VERIFICAR ERP</button>' +
      '</div>';

    if (header.nextSibling) header.parentNode.insertBefore(bar, header.nextSibling);
    else header.parentNode.appendChild(bar);

    var readyBtn = bar.querySelector('#apli-pay-ready-btn');
    if (readyBtn) {
      readyBtn.addEventListener('click', function () {
        readyBtn.disabled = true;
        readyBtn.textContent = '…';
        verifyErp().catch(function (err) {
          window.alert((err && err.message) || 'No se encontró Met-pago en el ERP.');
          readyBtn.disabled = false;
          readyBtn.textContent = 'VERIFICAR ERP';
        });
      });
    }
  }

  function tick() {
    fetchStatus(false).then(function () {
      mountBanner();
    });
  }

  fetchStatus(true).then(function () {
    mountBanner();
  });
  setInterval(tick, 1200);
  try {
    window.addEventListener('focus', function () {
      fetchStatus(true).then(mountBanner);
    });
  } catch (e) {}
})();
