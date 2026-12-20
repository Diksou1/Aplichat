/*! Apli Chat — Twilio SMS form en Integraciones (sin rebuild) */
(function () {
  if (window.__apliTwilioSmsPanelV1) return;
  window.__apliTwilioSmsPanelV1 = true;

  var INJECT_ID = 'apli-twilio-inline-panel';
  var API_BASE = (function () {
    try {
      if (window.API_BASE_URL) return String(window.API_BASE_URL).replace(/\/$/, '');
    } catch (e) {}
    return 'https://iconos-crm-backend-678007643078.southamerica-east1.run.app/api';
  })();
  var PUBLIC_BASE = API_BASE.replace(/\/api\/?$/, '');

  function authHeaders() {
    try {
      var auth = JSON.parse(localStorage.getItem('crm_auth') || '{}');
      var h = {
        Authorization: 'Bearer ' + (auth.token || ''),
        'Content-Type': 'application/json',
        'x-slot-id': localStorage.getItem('activeSlotId') || 'slot-1',
      };
      if (auth.company && auth.company.id) h['x-company-id'] = auth.company.id;
      return h;
    } catch (e) {
      return { 'Content-Type': 'application/json' };
    }
  }

  function isSmsSelected() {
    try {
      var p = new URLSearchParams(window.location.search);
      if ((p.get('integrationSelectedKey') || '').toLowerCase() === 'sms') return true;
    } catch (e) {}
    try {
      var ls = (localStorage.getItem('integrationSelectedKey') || localStorage.getItem('activeIntegrationKey') || '').toLowerCase();
      return ls === 'sms';
    } catch (e2) {
      return false;
    }
  }

  function findHost() {
    var headings = document.querySelectorAll('h1,h2,h3,.text-3xl,.text-2xl,.text-xl');
    for (var i = 0; i < headings.length; i++) {
      var h = headings[i];
      var t = String(h.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase();
      if (
        t.indexOf('conectar sms') !== -1 ||
        t.indexOf('sms gateway') !== -1 ||
        t.indexOf('conectar twilio') !== -1
      ) {
        var root = h.closest('.space-y-8, .space-y-6, .animate-in, section, div');
        if (root && root.parentElement) return root;
      }
    }
    var walk = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT, null);
    var n;
    while ((n = walk.nextNode())) {
      if (!n.childNodes || n.childNodes.length > 12) continue;
      var txt = String(n.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase();
      if (
        txt.indexOf('configuración manual requerida') !== -1 ||
        txt.indexOf('mensajes de texto masivos') !== -1 ||
        txt.indexOf('vía twilio') !== -1
      ) {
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
        t.indexOf('conecta con el crm') !== -1 ||
        t.indexOf('conexión segura vía oauth') !== -1 ||
        t.indexOf('continuar con') !== -1
      ) {
        var card = el.closest('.rounded-2xl, .rounded-xl, .rounded-\\[32px\\], .p-5, .p-10, .grid, .flex');
        if (card && card !== host && !(card.querySelector && card.querySelector('#' + INJECT_ID))) {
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

  function buildHtml(cfg) {
    var connected = !!(cfg && cfg.connected);
    var sid = (cfg && cfg.accountSid) || '';
    var phone = (cfg && cfg.phoneNumber) || '';
    var webhook = PUBLIC_BASE + '/api/webhook/twilio';
    return (
      '<div id="' +
      INJECT_ID +
      '" style="margin-top:12px;max-width:520px">' +
      '<p style="color:#8696a0;font-size:14px;line-height:1.5;margin:0 0 16px">' +
      'Pegá las credenciales de Twilio (Account SID, Auth Token y número). ' +
      'Las encontrás en el dashboard de Twilio y en <b>Phone Numbers → Active numbers</b>.' +
      '</p>' +
      (connected
        ? '<div style="margin-bottom:14px;padding:10px 14px;border-radius:12px;background:#0f2a1a;border:1px solid #00c85355;color:#d1f7d5;font-size:12px;font-weight:700">✓ Twilio conectado' +
          (phone ? ' (' + esc(phone) + ')' : '') +
          '</div>'
        : '') +
      '<label style="display:block;margin-bottom:12px">' +
      '<span style="display:block;font-size:11px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#8696a0;margin-bottom:6px">Account SID</span>' +
      '<input id="apli-tw-sid" type="text" value="' +
      esc(sid) +
      '" placeholder="AC..." style="width:100%;box-sizing:border-box;padding:12px 14px;border-radius:12px;border:1px solid #313d45;background:#111b21;color:#fff;font-size:13px;font-family:ui-monospace,monospace" />' +
      '</label>' +
      '<label style="display:block;margin-bottom:12px">' +
      '<span style="display:block;font-size:11px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#8696a0;margin-bottom:6px">Auth Token</span>' +
      '<input id="apli-tw-token" type="password" value="" placeholder="' +
      (connected ? 'Dejar vacío para no cambiar' : 'Auth Token de Twilio') +
      '" autocomplete="new-password" style="width:100%;box-sizing:border-box;padding:12px 14px;border-radius:12px;border:1px solid #313d45;background:#111b21;color:#fff;font-size:13px" />' +
      '</label>' +
      '<label style="display:block;margin-bottom:16px">' +
      '<span style="display:block;font-size:11px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#8696a0;margin-bottom:6px">Phone Number</span>' +
      '<input id="apli-tw-phone" type="text" value="' +
      esc(phone) +
      '" placeholder="+1..." style="width:100%;box-sizing:border-box;padding:12px 14px;border-radius:12px;border:1px solid #313d45;background:#111b21;color:#fff;font-size:13px" />' +
      '</label>' +
      '<button type="button" id="apli-tw-save" style="background:#F22F46;color:#fff;border:0;border-radius:999px;padding:12px 24px;font-weight:800;font-size:13px;cursor:pointer">Guardar Twilio</button>' +
      '<div style="margin-top:18px;padding:14px;border-radius:14px;border:1px solid #313d45;background:#111b21">' +
      '<div style="font-size:12px;font-weight:800;color:#fff;margin-bottom:6px">Webhook (mensajes entrantes)</div>' +
      '<p style="margin:0 0 8px;font-size:12px;color:#8696a0;line-height:1.4">En Twilio → Active numbers → tu número → Messaging, pegá esta URL:</p>' +
      '<code id="apli-tw-webhook" style="display:block;word-break:break-all;font-size:11px;color:#d1d7db;background:#0a0a0a;padding:10px;border-radius:8px">' +
      esc(webhook) +
      '</code>' +
      '<button type="button" id="apli-tw-copy" style="margin-top:8px;background:transparent;border:1px solid #313d45;color:#d1d7db;border-radius:8px;padding:6px 10px;font-size:11px;cursor:pointer">Copiar URL</button>' +
      '</div>' +
      (connected
        ? '<div style="margin-top:16px;padding:14px;border-radius:14px;border:1px solid #00c85333;background:#111b21">' +
          '<div style="font-size:12px;font-weight:800;color:#fff;margin-bottom:8px">Prueba de envío</div>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
          '<input id="apli-tw-test-to" type="text" placeholder="Destino +51..." style="flex:1;min-width:160px;box-sizing:border-box;padding:10px 12px;border-radius:10px;border:1px solid #313d45;background:#0a0a0a;color:#fff;font-size:13px" />' +
          '<button type="button" id="apli-tw-test" style="background:#F22F46;color:#fff;border:0;border-radius:10px;padding:10px 14px;font-weight:800;font-size:12px;cursor:pointer">Enviar prueba</button>' +
          '</div></div>'
        : '') +
      '</div>'
    );
  }

  function loadConfig() {
    return fetch(API_BASE + '/integrations/twilio/config', { headers: authHeaders() })
      .then(function (r) {
        return r.json().then(function (d) {
          return { ok: r.ok, d: d };
        });
      })
      .then(function (x) {
        var d = x.d || {};
        var data = d.data || d;
        return {
          connected: !!(d.connected || data.connected || (data.accountSid && data.phoneNumber)),
          accountSid: data.accountSid || '',
          phoneNumber: data.phoneNumber || '',
        };
      })
      .catch(function () {
        return { connected: false, accountSid: '', phoneNumber: '' };
      });
  }

  function bind(host, cfg) {
    var box = host.querySelector('#' + INJECT_ID);
    if (!box) return;
    var saveBtn = box.querySelector('#apli-tw-save');
    var copyBtn = box.querySelector('#apli-tw-copy');
    var testBtn = box.querySelector('#apli-tw-test');
    if (copyBtn) {
      copyBtn.onclick = function () {
        var el = box.querySelector('#apli-tw-webhook');
        var text = el ? el.textContent : '';
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(function () {
            copyBtn.textContent = 'Copiado';
            setTimeout(function () {
              copyBtn.textContent = 'Copiar URL';
            }, 1200);
          });
        } else {
          window.prompt('Copiá la URL:', text);
        }
      };
    }
    if (saveBtn) {
      saveBtn.onclick = function () {
        var sid = (box.querySelector('#apli-tw-sid') || {}).value || '';
        var token = (box.querySelector('#apli-tw-token') || {}).value || '';
        var phone = (box.querySelector('#apli-tw-phone') || {}).value || '';
        if (!String(sid).trim()) {
          window.alert('Falta Account SID');
          return;
        }
        if (!String(phone).trim()) {
          window.alert('Falta Phone Number (Active numbers en Twilio)');
          return;
        }
        if (!String(token).trim() && !(cfg && cfg.connected)) {
          window.alert('Falta Auth Token');
          return;
        }
        saveBtn.disabled = true;
        saveBtn.textContent = 'Guardando…';
        fetch(API_BASE + '/integrations/twilio/config', {
          method: 'POST',
          headers: authHeaders(),
          body: JSON.stringify({
            accountSid: String(sid).trim(),
            authToken: String(token).trim(),
            phoneNumber: String(phone).trim(),
          }),
        })
          .then(function (r) {
            return r.json().then(function (d) {
              return { ok: r.ok, d: d };
            });
          })
          .then(function (x) {
            if (!x.ok) throw new Error((x.d && (x.d.error || x.d.message)) || 'No se pudo guardar');
            window.alert('Twilio guardado correctamente');
            try {
              window.dispatchEvent(new CustomEvent('bot_profile_refresh_request'));
            } catch (e) {}
            mount(true);
          })
          .catch(function (e) {
            window.alert((e && e.message) || 'Error al guardar Twilio');
          })
          .finally(function () {
            saveBtn.disabled = false;
            saveBtn.textContent = 'Guardar Twilio';
          });
      };
    }
    if (testBtn) {
      testBtn.onclick = function () {
        var to = ((box.querySelector('#apli-tw-test-to') || {}).value || '').trim();
        if (!to) {
          window.alert('Ingresá un número destino (+51...)');
          return;
        }
        testBtn.disabled = true;
        fetch(API_BASE + '/integrations/twilio/test', {
          method: 'POST',
          headers: authHeaders(),
          body: JSON.stringify({ to: to }),
        })
          .then(function (r) {
            return r.json().then(function (d) {
              return { ok: r.ok, d: d };
            });
          })
          .then(function (x) {
            if (!x.ok) throw new Error((x.d && (x.d.error || x.d.message)) || 'Falló el envío');
            window.alert('SMS de prueba enviado');
          })
          .catch(function (e) {
            window.alert((e && e.message) || 'Error al enviar prueba');
          })
          .finally(function () {
            testBtn.disabled = false;
          });
      };
    }
  }

  var mounting = false;
  function mount(force) {
    if (!isSmsSelected()) {
      var old = document.getElementById(INJECT_ID);
      if (old && old.parentNode) old.parentNode.removeChild(old);
      return;
    }
    if (mounting) return;
    var host = findHost();
    if (!host) return;
    if (!force && host.querySelector('#' + INJECT_ID)) {
      hideLegacyBlocks(host);
      return;
    }
    mounting = true;
    loadConfig()
      .then(function (cfg) {
        hideLegacyBlocks(host);
        var existing = host.querySelector('#' + INJECT_ID);
        if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
        var wrap = document.createElement('div');
        wrap.innerHTML = buildHtml(cfg);
        var panel = wrap.firstChild;
        // Prefer after title / description
        var title = null;
        var hs = host.querySelectorAll('h1,h2,h3');
        for (var i = 0; i < hs.length; i++) {
          var tt = String(hs[i].textContent || '').toLowerCase();
          if (tt.indexOf('sms') !== -1 || tt.indexOf('twilio') !== -1) {
            title = hs[i];
            break;
          }
        }
        if (title && title.parentNode) {
          if (title.nextSibling) title.parentNode.insertBefore(panel, title.nextSibling);
          else title.parentNode.appendChild(panel);
        } else {
          host.insertBefore(panel, host.firstChild);
        }
        hideLegacyBlocks(host);
        bind(host, cfg);
      })
      .finally(function () {
        mounting = false;
      });
  }

  var obs = new MutationObserver(function () {
    if (isSmsSelected()) mount(false);
  });
  try {
    obs.observe(document.documentElement, { childList: true, subtree: true });
  } catch (e) {}

  setInterval(function () {
    if (isSmsSelected()) mount(false);
  }, 1200);

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      mount(true);
    });
  } else {
    mount(true);
  }
})();
