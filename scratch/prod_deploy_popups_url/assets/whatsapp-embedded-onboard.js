/*! Apli Chat — WhatsApp Embedded Signup (FB.login + sessionInfo → CRM) */
(function () {
  if (window.__apliWaEmbeddedOnboardV3) return;
  window.__apliWaEmbeddedOnboardV3 = true;

  var APP_ID = '1868394237179539';
  var CONFIG_ID = '1083209567507083';
  var API_BASE = (function () {
    try {
      if (window.API_BASE_URL) return String(window.API_BASE_URL).replace(/\/$/, '');
    } catch (e) {}
    return 'https://iconos-crm-backend-678007643078.southamerica-east1.run.app/api';
  })();

  var pending = { code: null, phoneNumberId: null, wabaId: null };
  var submitTimer = null;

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

  function postSignup(body) {
    return fetch(API_BASE + '/integrations/whatsapp/embedded-signup', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(body || {}),
    }).then(function (r) {
      return r.json().catch(function () {
        return {};
      }).then(function (data) {
        if (!r.ok) throw new Error((data && data.error) || 'Error al procesar el registro de WhatsApp.');
        return data;
      });
    });
  }

  function finishOk() {
    window.alert('¡WhatsApp conectado! El canal quedó configurado en tu CRM.');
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
  }

  function trySubmit() {
    if (!pending.code) return;
    if (window.__apliWaCodeBusy) return;
    window.__apliWaCodeBusy = true;
    if (submitTimer) {
      clearTimeout(submitTimer);
      submitTimer = null;
    }
    var body = { code: pending.code };
    if (pending.phoneNumberId) body.phoneNumberId = pending.phoneNumberId;
    if (pending.wabaId) body.wabaId = pending.wabaId;
    postSignup(body)
      .then(function () {
        pending = { code: null, phoneNumberId: null, wabaId: null };
        finishOk();
      })
      .catch(function (err) {
        window.alert((err && err.message) || 'No se pudo completar el registro en el CRM.');
      })
      .finally(function () {
        window.__apliWaCodeBusy = false;
      });
  }

  function scheduleSubmit() {
    if (submitTimer) clearTimeout(submitTimer);
    // Esperar un poco a que llegue sessionInfo (phone/waba) junto al code
    submitTimer = setTimeout(trySubmit, pending.phoneNumberId ? 200 : 1200);
  }

  function onSessionMessage(ev) {
    var origin = String(ev.origin || '');
    if (
      origin.indexOf('facebook.com') === -1 &&
      origin.indexOf('facebook.net') === -1 &&
      origin.indexOf('instagram.com') === -1
    ) {
      return;
    }
    try {
      var raw = ev.data;
      var data = typeof raw === 'string' ? JSON.parse(raw) : raw;
      if (!data || data.type !== 'WA_EMBEDDED_SIGNUP') return;
      var evName = String(data.event || '');
      if (
        evName !== 'FINISH' &&
        evName !== 'FINISH_WHATSAPP_BUSINESS_APP_ONBOARDING' &&
        evName !== 'FINISH_ONLY_WABA'
      ) {
        return;
      }
      var d = data.data || {};
      if (d.phone_number_id) pending.phoneNumberId = String(d.phone_number_id);
      if (d.waba_id) pending.wabaId = String(d.waba_id);
      scheduleSubmit();
    } catch (e) {}
  }

  function ensureFb(cb) {
    var run = function () {
      try {
        window.FB.init({
          appId: APP_ID,
          cookie: true,
          xfbml: true,
          version: 'v21.0',
        });
      } catch (e) {}
      cb();
    };
    if (typeof window.FB === 'undefined') {
      var script = document.createElement('script');
      script.src = 'https://connect.facebook.net/es_LA/sdk.js';
      script.async = true;
      script.defer = true;
      script.onload = run;
      document.body.appendChild(script);
      return;
    }
    run();
  }

  function openEmbeddedSignup() {
    try {
      sessionStorage.setItem('apli_wa_embedded_pending', '1');
    } catch (e) {}
    pending = { code: null, phoneNumberId: null, wabaId: null };
    window.removeEventListener('message', onSessionMessage);
    window.addEventListener('message', onSessionMessage);

    ensureFb(function () {
      window.FB.login(
        function (response) {
          try {
            var code = response && response.authResponse && response.authResponse.code;
            if (!code) {
              // Usuario canceló o flujo sin code
              return;
            }
            pending.code = String(code);
            scheduleSubmit();
          } catch (e) {}
        },
        {
          config_id: CONFIG_ID,
          response_type: 'code',
          override_default_response_type: true,
          extras: {
            setup: {},
            featureType: 'whatsapp_business_app_onboarding',
            sessionInfoVersion: '3',
          },
        }
      );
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
      var wasPending = false;
      try {
        wasPending = sessionStorage.getItem('apli_wa_embedded_pending') === '1';
      } catch (e) {}

      if (key !== 'whatsapp' && !wasPending) return;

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
      pending.code = String(code);
      scheduleSubmit();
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

  document.addEventListener(
    'click',
    function (ev) {
      if (!isAsistenteButton(ev.target)) return;
      ev.preventDefault();
      ev.stopPropagation();
      openEmbeddedSignup();
    },
    true
  );

  try {
    var old = document.getElementById('apli-wa-embedded-onboard-panel');
    if (old && old.parentNode) old.parentNode.removeChild(old);
  } catch (e) {}

  consumeRedirectCode();
})();
