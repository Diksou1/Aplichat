/*! Apli Chat — WhatsApp Embedded Signup: botón "Iniciar Asistente Meta" → enlace Meta (sin UI nueva) */
(function () {
  if (window.__apliWaEmbeddedOnboardV2) return;
  window.__apliWaEmbeddedOnboardV2 = true;

  var APP_ID = '1868394237179539';
  var CONFIG_ID = '1083209567507083';
  var REDIRECT = 'https://apli-chats.web.app/';
  var API_BASE = (function () {
    try {
      if (window.API_BASE_URL) return String(window.API_BASE_URL).replace(/\/$/, '');
    } catch (e) {}
    return 'https://iconos-crm-backend-678007643078.southamerica-east1.run.app/api';
  })();

  function authHeaders() {
    try {
      var auth = JSON.parse(localStorage.getItem('crm_auth') || '{}');
      var h = {
        Authorization: 'Bearer ' + (auth.token || ''),
        'Content-Type': 'application/json',
      };
      if (auth.company && auth.company.id) h['x-company-id'] = auth.company.id;
      return h;
    } catch (e) {
      return { 'Content-Type': 'application/json' };
    }
  }

  function buildHostedUrl() {
    var extras = encodeURIComponent(
      JSON.stringify({
        version: 'v4',
        sessionInfoVersion: '3',
        featureType: 'whatsapp_business_app_onboarding',
      })
    );
    return (
      'https://business.facebook.com/messaging/whatsapp/onboard/' +
      '?app_id=' +
      encodeURIComponent(APP_ID) +
      '&config_id=' +
      encodeURIComponent(CONFIG_ID) +
      '&extras=' +
      extras +
      '&redirect_uri=' +
      encodeURIComponent(REDIRECT)
    );
  }

  function openHostedOnboard() {
    try {
      sessionStorage.setItem('apli_wa_embedded_pending', '1');
    } catch (e) {}
    window.location.assign(buildHostedUrl());
  }

  function postSignup(body) {
    return fetch(API_BASE + '/integrations/whatsapp/embedded-signup', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(body || {}),
    }).then(function (r) {
      if (!r.ok) throw new Error('Error al procesar el registro de WhatsApp.');
      return r.json().catch(function () {
        return { success: true };
      });
    });
  }

  function handleCode(code) {
    if (!code || window.__apliWaCodeBusy) return;
    window.__apliWaCodeBusy = true;
    postSignup({ code: code })
      .then(function () {
        window.alert('¡WhatsApp conectado! El canal quedó configurado.');
        try {
          window.dispatchEvent(new CustomEvent('bot_profile_refresh_request'));
        } catch (e) {}
        try {
          var u = new URL(window.location.href);
          u.searchParams.set('integrationSelectedKey', 'whatsapp');
          window.location.assign(u.toString());
        } catch (e2) {
          window.location.reload();
        }
      })
      .catch(function (err) {
        window.alert((err && err.message) || 'No se pudo completar el registro.');
      })
      .finally(function () {
        window.__apliWaCodeBusy = false;
      });
  }

  function consumeRedirectCode() {
    try {
      var u = new URL(window.location.href);
      var code = u.searchParams.get('code');
      if (!code) return;

      var key = (
        u.searchParams.get('integrationSelectedKey') ||
        localStorage.getItem('integrationSelectedKey') ||
        ''
      ).toLowerCase();
      var pending = false;
      try {
        pending = sessionStorage.getItem('apli_wa_embedded_pending') === '1';
      } catch (e) {}

      if (key !== 'whatsapp' && !pending) return;

      try {
        sessionStorage.removeItem('apli_wa_embedded_pending');
      } catch (e2) {}

      u.searchParams.delete('code');
      u.searchParams.delete('state');
      if (!u.searchParams.get('integrationSelectedKey')) {
        u.searchParams.set('integrationSelectedKey', 'whatsapp');
      }
      window.history.replaceState({}, '', u.toString());
      try {
        localStorage.setItem('integrationSelectedKey', 'whatsapp');
      } catch (e3) {}
      handleCode(code);
    } catch (e4) {}
  }

  function isAsistenteButton(el) {
    if (!el || el.nodeType !== 1) return false;
    var btn = el.closest ? el.closest('button') : null;
    if (!btn) return false;
    var t = String(btn.textContent || '')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
    return t.indexOf('iniciar asistente meta') !== -1;
  }

  // Backup: si el bundle no quedó patcheado, el click abre el mismo enlace Meta.
  document.addEventListener(
    'click',
    function (ev) {
      if (!isAsistenteButton(ev.target)) return;
      ev.preventDefault();
      ev.stopPropagation();
      openHostedOnboard();
    },
    true
  );

  // Quitar tarjeta inyectada de la versión anterior si quedó en DOM
  try {
    var old = document.getElementById('apli-wa-embedded-onboard-panel');
    if (old && old.parentNode) old.parentNode.removeChild(old);
  } catch (e) {}

  consumeRedirectCode();
})();
