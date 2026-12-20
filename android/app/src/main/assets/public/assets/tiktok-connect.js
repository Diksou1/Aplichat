/*! Apli Chat — TikTok connect incrustado en Integraciones (no flotante) */
(function () {
  if (window.__apliTiktokConnectV3) return;
  window.__apliTiktokConnectV3 = true;

  var INJECT_ID = 'apli-tiktok-inline-panel';
  var API_BASE = (function () {
    try {
      if (window.API_BASE_URL) return String(window.API_BASE_URL).replace(/\/$/, '');
    } catch (e) {}
    return 'https://iconos-crm-backend-678007643078.southamerica-east1.run.app/api';
  })();

  function authHeaders() {
    try {
      var auth = JSON.parse(localStorage.getItem('crm_auth') || '{}');
      return { Authorization: 'Bearer ' + (auth.token || ''), 'Content-Type': 'application/json' };
    } catch (e) {
      return { 'Content-Type': 'application/json' };
    }
  }

  function isTikTokSelected() {
    try {
      var p = new URLSearchParams(window.location.search);
      if ((p.get('integrationSelectedKey') || '').toLowerCase() === 'tiktok') return true;
    } catch (e) {}
    try {
      return (localStorage.getItem('integrationSelectedKey') || '').toLowerCase() === 'tiktok';
    } catch (e2) {
      return false;
    }
  }

  function startTikTokOAuth() {
    fetch(API_BASE + '/tiktok/oauth/login', { headers: authHeaders() })
      .then(function (r) {
        return r.json().then(function (d) {
          return { ok: r.ok, d: d };
        });
      })
      .then(function (x) {
        if (!x.ok || !x.d || !x.d.url) {
          window.alert((x.d && x.d.error) || 'No se pudo iniciar TikTok.');
          return;
        }
        window.location.href = x.d.url;
      })
      .catch(function (e) {
        window.alert((e && e.message) || 'Error al conectar TikTok');
      });
  }

  window.apliConnectTikTok = startTikTokOAuth;

  function findHost() {
    // 1) Contenedor del panel derecho de Integraciones con el título Conectar TikTok
    var headings = document.querySelectorAll('h1,h2,h3,.text-3xl,.text-2xl,.text-xl');
    for (var i = 0; i < headings.length; i++) {
      var h = headings[i];
      var t = String(h.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase();
      if (t.indexOf('conectar tiktok') !== -1) {
        var root = h.closest('.space-y-8, .space-y-6, .animate-in, section, div');
        if (root && root.parentElement) return root;
      }
    }
    // 2) Texto “Próximamente”
    var walk = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT, null);
    var n;
    while ((n = walk.nextNode())) {
      if (!n.childNodes || n.childNodes.length > 8) continue;
      var txt = String(n.textContent || '').replace(/\s+/g, ' ').trim();
      if (/^pr[oó]ximamente/i.test(txt) || txt.toLowerCase().indexOf('audiencia más joven') !== -1) {
        var box = n.closest('.space-y-8, .space-y-6, .animate-in, section, div');
        if (box) return box;
      }
    }
    return null;
  }

  function hideLegacyBlocks(host) {
    if (!host) return;
    var nodes = host.querySelectorAll('p, div, li, span');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (el.id === INJECT_ID || (el.closest && el.closest('#' + INJECT_ID))) continue;
      var t = String(el.textContent || '').toLowerCase();
      if (
        t.indexOf('próximamente') !== -1 ||
        t.indexOf('proximamente') !== -1 ||
        t.indexOf('audiencia más joven') !== -1 ||
        t.indexOf('configuración manual requerida') !== -1 ||
        t.indexOf('inicia sesión con facebook') !== -1 ||
        t.indexOf('selecciona tu activo') !== -1 ||
        t.indexOf('conecta con el crm') !== -1
      ) {
        // Oculta tarjetas/pasos viejos, no el host entero
        var card = el.closest('.rounded-2xl, .rounded-xl, .p-5, .grid, .flex');
        if (card && card !== host) card.style.display = 'none';
        else if (el !== host) el.style.display = 'none';
      }
    }
  }

  function buildHtml(status) {
    var connected = !!(status && status.connected);
    var name = (status && status.displayName) || '';
    return (
      '<div id="' +
      INJECT_ID +
      '" style="margin-top:8px">' +
      '<p style="color:#8696a0;font-size:14px;line-height:1.5;margin:0 0 16px">' +
      (connected
        ? 'Conectado' +
          (name ? ' como <b style="color:#111">' + name.replace(/</g, '&lt;') + '</b>' : '') +
          '. Puedes publicar videos. <b style="color:#9a3412">Los mensajes del Business Suite NO llegan aun:</b> falta Business Messaging API + Business ID + webhook.'
        : 'Conecta tu cuenta con Login Kit para publicar videos. El inbox (mensajes) requiere Business Messaging aprobado en TikTok Developers.') +
      '</p>' +      '<button type="button" id="apli-tt-inline-connect" style="background:#FE2C55;color:#fff;border:0;border-radius:999px;' +
      'padding:14px 28px;font-weight:800;font-size:14px;cursor:pointer;text-transform:uppercase;letter-spacing:.03em">' +
      (connected ? 'Reconectar TikTok' : 'Conectar TikTok') +
      '</button>' +
      (connected
        ? '<button type="button" id="apli-tt-inline-disc" style="display:block;margin-top:12px;background:transparent;border:0;color:#ef4444;font-size:12px;cursor:pointer;text-decoration:underline">Desconectar</button>'
        : '') +
      '<p style="margin:14px 0 0;font-size:11px;color:#8696a0">Conexión segura vía OAuth 2.0 · Redirect ya configurado en el backend</p>' +
      '</div>'
    );
  }

  function bind(host, status) {
    var existing = document.getElementById(INJECT_ID);
    if (existing) existing.remove();
    // Quitar flotante viejo si quedó
    var floatOld = document.getElementById('apli-tiktok-connect-panel');
    if (floatOld) floatOld.remove();

    hideLegacyBlocks(host);

    var wrap = document.createElement('div');
    wrap.innerHTML = buildHtml(status);
    var panel = wrap.firstChild;

    // Insertar debajo del título / descripción
    var title = null;
    var hs = host.querySelectorAll('h1,h2,h3');
    for (var i = 0; i < hs.length; i++) {
      if (String(hs[i].textContent || '').toLowerCase().indexOf('tiktok') !== -1) {
        title = hs[i];
        break;
      }
    }
    if (title && title.parentElement) {
      title.parentElement.appendChild(panel);
    } else {
      host.appendChild(panel);
    }

    var btn = document.getElementById('apli-tt-inline-connect');
    if (btn) btn.onclick = startTikTokOAuth;
    var disc = document.getElementById('apli-tt-inline-disc');
    if (disc) {
      disc.onclick = function () {
        if (!window.confirm('¿Desconectar TikTok?')) return;
        fetch(API_BASE + '/tiktok/disconnect', { method: 'POST', headers: authHeaders() })
          .then(function () {
            sync();
          })
          .catch(function (e) {
            window.alert((e && e.message) || 'Error');
          });
      };
    }
  }

  var lastHost = null;
  function sync() {
    // limpia flotante siempre
    var floatOld = document.getElementById('apli-tiktok-connect-panel');
    if (floatOld) floatOld.remove();

    if (!isTikTokSelected()) {
      var p = document.getElementById(INJECT_ID);
      if (p) p.remove();
      lastHost = null;
      return;
    }

    var host = findHost();
    if (!host) return;

    fetch(API_BASE + '/tiktok/status', { headers: authHeaders() })
      .then(function (r) {
        return r.json().then(function (d) {
          return { ok: r.ok, d: d };
        });
      })
      .then(function (x) {
        // Re-bind si cambió el host o aún no hay panel
        if (host !== lastHost || !document.getElementById(INJECT_ID)) {
          lastHost = host;
          bind(host, x.ok ? x.d : {});
        } else {
          // refrescar textos de estado
          bind(host, x.ok ? x.d : {});
        }
      })
      .catch(function () {
        if (host !== lastHost || !document.getElementById(INJECT_ID)) {
          lastHost = host;
          bind(host, {});
        }
      });
  }

  try {
    var q = new URLSearchParams(window.location.search);
    if (q.get('tiktok_connected') === '1') {
      q.delete('tiktok_connected');
      var clean =
        window.location.pathname +
        (q.toString() ? '?' + q.toString() : '') +
        (window.location.hash || '');
      window.history.replaceState({}, '', clean);
    }
    if (q.get('tiktok_error') === '1') {
      window.setTimeout(function () {
        window.alert('No se pudo conectar TikTok: ' + (q.get('reason') || 'error'));
      }, 400);
    }
  } catch (e) {}

  document.addEventListener(
    'click',
    function (ev) {
      var t = ev.target;
      if (!t || !t.closest) return;
      var btn = t.closest('button, a');
      if (!btn) return;
      var label = String(btn.textContent || '')
        .replace(/\s+/g, ' ')
        .trim()
        .toLowerCase();
      if (
        label.indexOf('conectar tiktok') !== -1 ||
        label.indexOf('continuar con tiktok') !== -1 ||
        label.indexOf('reconectar tiktok') !== -1
      ) {
        // Si es nuestro botón inline, deja el handler; si es del menú viejo, intercepta
        if (btn.id === 'apli-tt-inline-connect') return;
        ev.preventDefault();
        ev.stopPropagation();
        startTikTokOAuth();
      }
    },
    true
  );

  window.setTimeout(sync, 600);
  window.setInterval(sync, 2000);
  window.addEventListener('popstate', sync);
})();
