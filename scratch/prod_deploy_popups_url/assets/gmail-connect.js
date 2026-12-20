/*! Apli Chat — Gmail connect + credenciales en Integraciones (sin rebuild) */
(function () {
  if (window.__apliGmailConnectV2) return;
  window.__apliGmailConnectV2 = true;

  var INJECT_ID = 'apli-gmail-inline-panel';
  var API_BASE = (function () {
    try {
      if (window.API_BASE_URL) return String(window.API_BASE_URL).replace(/\/$/, '');
    } catch (e) {}
    return 'https://iconos-crm-backend-678007643078.southamerica-east1.run.app/api';
  })();
  var DEFAULT_REDIRECT =
    'https://iconos-crm-backend-678007643078.southamerica-east1.run.app/api/public/gmail/oauth/callback';
  var DEFAULT_SCOPES =
    'https://www.googleapis.com/auth/gmail.readonly https://www.googleapis.com/auth/gmail.send https://www.googleapis.com/auth/gmail.modify';

  function authHeaders() {
    try {
      var auth = JSON.parse(localStorage.getItem('crm_auth') || '{}');
      var h = { Authorization: 'Bearer ' + (auth.token || ''), 'Content-Type': 'application/json' };
      if (auth.company && auth.company.id) h['x-company-id'] = auth.company.id;
      return h;
    } catch (e) {
      return { 'Content-Type': 'application/json' };
    }
  }

  function getToken() {
    try {
      var auth = JSON.parse(localStorage.getItem('crm_auth') || '{}');
      return auth.token || '';
    } catch (e) {
      return '';
    }
  }

  function isEmailSelected() {
    try {
      var p = new URLSearchParams(window.location.search);
      var k = (p.get('integrationSelectedKey') || '').toLowerCase();
      if (k === 'email' || k === 'gmail') return true;
    } catch (e) {}
    try {
      var ls = (localStorage.getItem('integrationSelectedKey') || '').toLowerCase();
      return ls === 'email' || ls === 'gmail';
    } catch (e2) {
      return false;
    }
  }

  function startGmailOAuth() {
    var token = getToken();
    var slot = 'slot-1';
    try {
      slot = localStorage.getItem('activeSlotId') || 'slot-1';
    } catch (e) {}
    if (!token) {
      window.alert('Sesión no encontrada. Vuelve a iniciar sesión.');
      return;
    }
    window.location.href =
      API_BASE +
      '/gmail/oauth/login?token=' +
      encodeURIComponent(token) +
      '&slotId=' +
      encodeURIComponent(slot);
  }

  window.apliConnectGmail = startGmailOAuth;

  function findHost() {
    var headings = document.querySelectorAll('h1,h2,h3,.text-3xl,.text-2xl,.text-xl');
    for (var i = 0; i < headings.length; i++) {
      var h = headings[i];
      var t = String(h.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase();
      if (t.indexOf('conectar gmail') !== -1 || t.indexOf('gmail / email') !== -1) {
        var root = h.closest('.space-y-8, .space-y-6, .animate-in, section, div');
        if (root && root.parentElement) return root;
      }
    }
    var walk = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT, null);
    var n;
    while ((n = walk.nextNode())) {
      if (!n.childNodes || n.childNodes.length > 12) continue;
      var txt = String(n.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase();
      if (txt.indexOf('configuración manual requerida para este canal') !== -1) {
        var box = n.closest('.space-y-8, .space-y-6, .animate-in, section, div');
        if (box) return box;
      }
    }
    return null;
  }

  function hideLegacyBlocks(host) {
    if (!host) return;
    var nodes = host.querySelectorAll('p, div, li, span, button');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (el.id === INJECT_ID || (el.closest && el.closest('#' + INJECT_ID))) continue;
      var t = String(el.textContent || '').toLowerCase();
      if (
        t.indexOf('configuración manual requerida') !== -1 ||
        t.indexOf('inicia sesión con facebook') !== -1 ||
        t.indexOf('selecciona tu activo') !== -1 ||
        t.indexOf('conecta con el crm') !== -1
      ) {
        var card = el.closest('.rounded-2xl, .rounded-xl, .p-5, .grid, .flex');
        if (card && card !== host && !card.querySelector('#' + INJECT_ID)) {
          var ht = String(card.textContent || '').toLowerCase();
          if (ht.indexOf('conectar gmail') !== -1 && ht.indexOf('paso') === -1) continue;
          card.style.display = 'none';
        } else if (el !== host) {
          el.style.display = 'none';
        }
      }
    }
  }

  function esc(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/"/g, '&quot;');
  }

  function buildHtml(status) {
    var connected = !!(status && (status.connected || status.hasRefreshToken));
    var configured = !!(status && status.configured);
    var clientId = (status && status.clientId) || '';
    var redirectUri = (status && status.redirectUri) || DEFAULT_REDIRECT;
    var scopes = (status && status.scopes) || DEFAULT_SCOPES;
    var secretPh = status && status.hasClientSecret ? 'Dejar vacío para no cambiar' : 'GOCSPX-...';

    return (
      '<div id="' +
      INJECT_ID +
      '" style="margin-top:12px;max-width:560px">' +
      '<p style="color:#8696a0;font-size:14px;line-height:1.5;margin:0 0 14px">' +
      (connected
        ? 'Gmail ya está vinculado. Puedes guardar credenciales o reconectar.'
        : configured
          ? 'Credenciales listas. Pulsa Conectar Gmail para autorizar con Google.'
          : 'Primero pega el <b>Client ID</b> y <b>Client Secret</b> de Google Cloud (APIs → Gmail API + OAuth). Luego Guarda y Conecta.') +
      '</p>' +
      '<label style="display:block;margin:0 0 10px;font-size:11px;font-weight:700;color:#8696a0;text-transform:uppercase">Gmail Client ID</label>' +
      '<input id="apli-gmail-client-id" type="text" value="' +
      esc(clientId) +
      '" placeholder="xxxxxxxx.apps.googleusercontent.com" style="width:100%;box-sizing:border-box;margin:0 0 12px;padding:10px 12px;border-radius:10px;border:1px solid #d1d5db;background:#fff;font-size:13px">' +
      '<label style="display:block;margin:0 0 10px;font-size:11px;font-weight:700;color:#8696a0;text-transform:uppercase">Gmail Client Secret</label>' +
      '<input id="apli-gmail-client-secret" type="password" value="" placeholder="' +
      esc(secretPh) +
      '" autocomplete="new-password" style="width:100%;box-sizing:border-box;margin:0 0 12px;padding:10px 12px;border-radius:10px;border:1px solid #d1d5db;background:#fff;font-size:13px">' +
      '<label style="display:block;margin:0 0 10px;font-size:11px;font-weight:700;color:#8696a0;text-transform:uppercase">Redirect URI</label>' +
      '<input id="apli-gmail-redirect" type="text" value="' +
      esc(redirectUri) +
      '" style="width:100%;box-sizing:border-box;margin:0 0 12px;padding:10px 12px;border-radius:10px;border:1px solid #d1d5db;background:#fff;font-size:12px">' +
      '<textarea id="apli-gmail-scopes" style="display:none">' +
      esc(scopes) +
      '</textarea>' +
      '<div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-top:4px">' +
      '<button type="button" id="apli-gmail-save" style="background:#111;color:#fff;border:0;border-radius:999px;padding:12px 22px;font-weight:800;font-size:13px;cursor:pointer">Guardar Gmail</button>' +
      '<button type="button" id="apli-gmail-inline-connect" style="background:#EA4335;color:#fff;border:0;border-radius:999px;padding:12px 22px;font-weight:800;font-size:13px;cursor:pointer;box-shadow:0 8px 24px rgba(234,67,53,.28)">' +
      (connected ? 'Reconectar Gmail' : 'Conectar Gmail') +
      '</button>' +
      '</div>' +
      '<p style="margin:12px 0 0;font-size:11px;color:#8696a0">En Google Cloud → Credenciales OAuth, añade exactamente esta Redirect URI.<br>Conexión segura vía OAuth 2.0</p>' +
      '</div>'
    );
  }

  function saveConfig(thenConnect) {
    var clientId = (document.getElementById('apli-gmail-client-id') || {}).value || '';
    var clientSecret = (document.getElementById('apli-gmail-client-secret') || {}).value || '';
    var redirectUri = (document.getElementById('apli-gmail-redirect') || {}).value || DEFAULT_REDIRECT;
    var scopes = (document.getElementById('apli-gmail-scopes') || {}).value || DEFAULT_SCOPES;
    clientId = String(clientId).trim();
    if (!clientId) {
      window.alert('Pega el Gmail Client ID de Google Cloud.');
      return;
    }
    var btn = document.getElementById('apli-gmail-save');
    if (btn) {
      btn.disabled = true;
      btn.textContent = 'Guardando...';
    }
    fetch(API_BASE + '/integrations/gmail/config', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({
        clientId: clientId,
        clientSecret: String(clientSecret).trim(),
        redirectUri: String(redirectUri).trim() || DEFAULT_REDIRECT,
        scopes: String(scopes).trim() || DEFAULT_SCOPES,
      }),
    })
      .then(function (r) {
        return r.json().then(function (d) {
          return { ok: r.ok, d: d };
        });
      })
      .then(function (x) {
        if (!x.ok) {
          window.alert((x.d && (x.d.error || x.d.message)) || 'No se pudo guardar Gmail.');
          return;
        }
        if (thenConnect) startGmailOAuth();
        else {
          window.alert('Gmail guardado. Ahora pulsa Conectar Gmail.');
          sync(true);
        }
      })
      .catch(function (e) {
        window.alert((e && e.message) || 'Error al guardar');
      })
      .finally(function () {
        if (btn) {
          btn.disabled = false;
          btn.textContent = 'Guardar Gmail';
        }
      });
  }

  function bind(host, status) {
    var existing = document.getElementById(INJECT_ID);
    if (existing) existing.remove();
    hideLegacyBlocks(host);

    var wrap = document.createElement('div');
    wrap.innerHTML = buildHtml(status);
    var panel = wrap.firstChild;

    var title = null;
    var hs = host.querySelectorAll('h1,h2,h3');
    for (var i = 0; i < hs.length; i++) {
      var tt = String(hs[i].textContent || '').toLowerCase();
      if (tt.indexOf('gmail') !== -1 || tt.indexOf('email') !== -1) {
        title = hs[i];
        break;
      }
    }
    if (title && title.parentElement) {
      var parent = title.parentElement;
      if (parent.parentElement && parent.parentElement !== host) {
        parent.parentElement.insertBefore(panel, parent.nextSibling);
      } else {
        parent.appendChild(panel);
      }
    } else {
      host.appendChild(panel);
    }

    var saveBtn = document.getElementById('apli-gmail-save');
    if (saveBtn) saveBtn.onclick = function () { saveConfig(false); };
    var conn = document.getElementById('apli-gmail-inline-connect');
    if (conn) {
      conn.onclick = function () {
        var configured = !!(status && status.configured);
        var hasSecret = !!(status && status.hasClientSecret);
        var secretVal = ((document.getElementById('apli-gmail-client-secret') || {}).value || '').trim();
        var idVal = ((document.getElementById('apli-gmail-client-id') || {}).value || '').trim();
        if (!configured || !idVal) {
          if (!idVal || (!hasSecret && !secretVal)) {
            window.alert('Primero guarda Client ID y Client Secret.');
            return;
          }
          saveConfig(true);
          return;
        }
        // Si cambió el ID o hay secret nuevo, guarda antes
        if ((status.clientId || '') !== idVal || secretVal) {
          saveConfig(true);
          return;
        }
        startGmailOAuth();
      };
    }
  }

  var lastHost = null;
  var lastFingerprint = '';
  function sync(force) {
    if (!isEmailSelected()) {
      var p = document.getElementById(INJECT_ID);
      if (p) p.remove();
      lastHost = null;
      lastFingerprint = '';
      return;
    }

    var host = findHost();
    if (!host) return;

    fetch(API_BASE + '/integrations/gmail/config', { headers: authHeaders() })
      .then(function (r) {
        return r.json().then(function (d) {
          return { ok: r.ok, d: d };
        });
      })
      .then(function (x) {
        var raw = x.ok ? x.d : {};
        var data = raw && raw.data && typeof raw.data === 'object' ? raw.data : raw;
        var fp =
          String(!!data.configured) +
          '|' +
          String(!!data.connected) +
          '|' +
          String(data.clientId || '') +
          '|' +
          String(data.redirectUri || '');
        if (!force && host === lastHost && document.getElementById(INJECT_ID) && fp === lastFingerprint) {
          return;
        }
        // No pisar mientras el usuario escribe
        var active = document.activeElement;
        if (
          !force &&
          active &&
          active.id &&
          String(active.id).indexOf('apli-gmail-') === 0
        ) {
          return;
        }
        lastHost = host;
        lastFingerprint = fp;
        bind(host, data || {});
      })
      .catch(function () {
        if (force || host !== lastHost || !document.getElementById(INJECT_ID)) {
          lastHost = host;
          bind(host, {});
        }
      });
  }

  try {
    var q = new URLSearchParams(window.location.search);
    var gmailOk = q.get('gmail_connected') === '1';
    var gmailErr = q.get('gmail_error') === '1';
    var gmailReason = q.get('reason') || q.get('detail') || 'error';
    if (gmailOk || gmailErr) {
      // Quitar params de la URL para que un F5 no vuelva a disparar el flujo OAuth.
      q.delete('gmail_connected');
      q.delete('gmail_error');
      q.delete('reason');
      q.delete('detail');
      var clean = window.location.pathname + (q.toString() ? '?' + q.toString() : '') + (window.location.hash || '');
      try {
        window.history.replaceState({}, '', clean);
      } catch (e2) {}
    }
    // No alert de éxito: el banner "Gmail conectado" en Integraciones ya basta.
    if (gmailErr) {
      window.setTimeout(function () {
        var reason = gmailReason;
        var msg = 'No se pudo conectar Gmail: ' + reason;
        if (reason === 'missing_client_id') {
          msg =
            'Falta el Client ID de Gmail.\n\nEn Integraciones → Gmail / Email pega Client ID y Client Secret de Google Cloud, pulsa Guardar Gmail y luego Conectar Gmail.';
        }
        window.alert(msg);
      }, 400);
    }
  } catch (e) {}

  window.setTimeout(function () { sync(true); }, 500);
  window.setInterval(function () { sync(false); }, 2500);
  window.addEventListener('popstate', function () { sync(true); });
})();
