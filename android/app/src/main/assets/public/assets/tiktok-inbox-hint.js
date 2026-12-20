/*! Apli Chat — aviso inbox TikTok (Login Kit ≠ mensajes) */
(function () {
  if (window.__apliTiktokInboxHint) return;
  window.__apliTiktokInboxHint = true;

  var BANNER_ID = 'apli-tiktok-inbox-hint';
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

  function isTikTok() {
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

  function removeBanner() {
    var el = document.getElementById(BANNER_ID);
    if (el) el.remove();
  }

  function findChatListHost() {
    var h2s = document.querySelectorAll('h2');
    for (var i = 0; i < h2s.length; i++) {
      if (/tiktok/i.test(h2s[i].textContent || '')) {
        var col = h2s[i].closest('.flex.flex-col, [class*="w-"]');
        if (col) return col;
      }
    }
    return null;
  }

  function showBanner(msg) {
    removeBanner();
    var host = findChatListHost();
    if (!host) return;
    var box = document.createElement('div');
    box.id = BANNER_ID;
    box.style.cssText =
      'margin:12px;padding:14px 16px;border-radius:12px;background:#fff7ed;border:1px solid #fdba74;color:#9a3412;font-size:13px;line-height:1.45';
    box.innerHTML =
      '<b style="display:block;margin-bottom:6px">TikTok conectado, pero el inbox no recibe DMs</b>' +
      '<span style="display:block;margin-bottom:10px">' +
      String(msg || '').replace(/</g, '&lt;') +
      '</span>' +
      '<button type="button" id="apli-tt-sync-btn" style="background:#FE2C55;color:#fff;border:0;border-radius:8px;padding:8px 12px;font-weight:700;cursor:pointer;font-size:12px">Intentar sincronizar</button>';
    var filters = host.querySelector('.p-2, [class*="space-y"]');
    if (filters && filters.parentElement) filters.parentElement.insertBefore(box, filters.nextSibling);
    else host.appendChild(box);

    var btn = box.querySelector('#apli-tt-sync-btn');
    if (btn) {
      btn.onclick = function () {
        btn.disabled = true;
        btn.textContent = 'Sincronizando...';
        fetch(API_BASE + '/tiktok/sync-inbox', {
          method: 'POST',
          headers: authHeaders(),
        })
          .then(function (r) {
            return r.json().then(function (d) {
              return { ok: r.ok, d: d };
            });
          })
          .then(function (x) {
            if (!x.ok) {
              window.alert((x.d && x.d.error) || 'No se pudo sincronizar TikTok.');
              btn.disabled = false;
              btn.textContent = 'Intentar sincronizar';
              return;
            }
            window.alert(
              'Sincronizadas ' +
                (x.d.conversations || 0) +
                ' conversaciones (' +
                (x.d.imported || 0) +
                ' nuevas). Recarga el chat.'
            );
            try {
              window.dispatchEvent(new CustomEvent('apli_refresh_conversations'));
            } catch (e) {}
            location.reload();
          })
          .catch(function (e) {
            window.alert((e && e.message) || 'Error de red');
            btn.disabled = false;
            btn.textContent = 'Intentar sincronizar';
          });
      };
    }
  }

  function refresh() {
    if (!isTikTok()) {
      removeBanner();
      return;
    }
    fetch(API_BASE + '/tiktok/status', { headers: authHeaders() })
      .then(function (r) {
        return r.json();
      })
      .then(function (st) {
        if (!isTikTok()) return;
        if (st && st.messagingReady) {
          removeBanner();
          return;
        }
        showBanner(
          (st && st.messagingNote) ||
            'Login Kit autentica la cuenta (Jeam). Los mensajes que ves en TikTok Business Suite solo llegan al CRM con Business Messaging API + Business ID + webhook.'
        );
      })
      .catch(function () {
        if (isTikTok()) {
          showBanner(
            'Login Kit autentica la cuenta. Los DMs del Business Suite requieren Business Messaging API aprobada en developers.tiktok.com.'
          );
        }
      });
  }

  setInterval(refresh, 4000);
  window.addEventListener('active_integration_channel_changed', refresh);
  window.addEventListener('popstate', refresh);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', refresh);
  else refresh();
})();
