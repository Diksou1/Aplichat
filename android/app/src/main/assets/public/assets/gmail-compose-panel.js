/**
 * Redactar correo Gmail — ventana estilo "Nuevo mensaje".
 * Evento: open_gmail_compose
 * detail opcional: { toEmail, name, userId, subject }
 */
(function () {
  if (window.__apliGmailComposeV1) return;
  window.__apliGmailComposeV1 = true;

  var API =
    'https://iconos-crm-backend-678007643078.southamerica-east1.run.app/api';
  var ROOT_ID = 'apli-gmail-compose-root';
  var STYLE_ID = 'apli-gmail-compose-style';

  var state = {
    open: false,
    toEmail: '',
    toName: '',
    userId: '',
    subject: '',
    body: '',
    busy: false,
    error: '',
    ok: '',
    contacts: [],
    showSuggest: false,
    expanded: false,
  };

  function authHeaders() {
    var h = { 'Content-Type': 'application/json' };
    try {
      var auth = JSON.parse(localStorage.getItem('crm_auth') || 'null');
      if (auth && auth.token) h.Authorization = 'Bearer ' + auth.token;
      if (auth && auth.company && auth.company.id) h['x-company-id'] = String(auth.company.id);
    } catch (e) {}
    h['x-slot-id'] = localStorage.getItem('activeSlotId') || 'slot-1';
    return h;
  }

  function isEmailChannel() {
    try {
      var k = (
        new URLSearchParams(location.search).get('integrationSelectedKey') ||
        localStorage.getItem('activeIntegrationKey') ||
        ''
      ).toLowerCase();
      return k === 'email' || k === 'gmail';
    } catch (e) {
      return false;
    }
  }

  function esc(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function ensureStyle() {
    if (document.getElementById(STYLE_ID)) return;
    var st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent =
      '#' +
      ROOT_ID +
      '{position:fixed;inset:0;z-index:220;pointer-events:none}' +
      '#' +
      ROOT_ID +
      ' .gc-backdrop{position:absolute;inset:0;background:rgba(32,33,36,.32);pointer-events:auto}' +
      '#' +
      ROOT_ID +
      ' .gc-win{pointer-events:auto;position:absolute;right:16px;bottom:16px;width:min(560px,calc(100vw - 24px));height:min(560px,calc(100vh - 80px));background:#fff;border-radius:8px 8px 0 0;box-shadow:0 8px 10px 1px rgba(0,0,0,.14),0 3px 14px 2px rgba(0,0,0,.12),0 5px 5px -3px rgba(0,0,0,.2);display:flex;flex-direction:column;overflow:hidden;font-family:Roboto,Segoe UI,Arial,sans-serif;color:#202124}' +
      '#' +
      ROOT_ID +
      ' .gc-win.gc-full{inset:0;right:0;bottom:0;width:100%;height:100%;border-radius:0;max-width:none}' +
      '#' +
      ROOT_ID +
      ' .gc-head{background:#404040;color:#fff;padding:10px 12px;display:flex;align-items:center;justify-content:space-between;cursor:default;user-select:none}' +
      '#' +
      ROOT_ID +
      ' .gc-head button{background:transparent;border:0;color:#fff;opacity:.9;cursor:pointer;padding:4px 6px;font-size:16px;line-height:1}' +
      '#' +
      ROOT_ID +
      ' .gc-row{display:flex;align-items:center;gap:8px;padding:6px 14px;border-bottom:1px solid #e8eaed;position:relative}' +
      '#' +
      ROOT_ID +
      ' .gc-row label{font-size:13px;color:#5f6368;min-width:42px}' +
      '#' +
      ROOT_ID +
      ' .gc-row input{flex:1;border:0;outline:none;font-size:14px;padding:6px 0;background:transparent;color:#202124}' +
      '#' +
      ROOT_ID +
      ' .gc-body{flex:1;min-height:0;padding:10px 14px;display:flex}' +
      '#' +
      ROOT_ID +
      ' .gc-body textarea{flex:1;width:100%;border:0;outline:none;resize:none;font-size:14px;line-height:1.5;font-family:inherit}' +
      '#' +
      ROOT_ID +
      ' .gc-foot{display:flex;align-items:center;gap:10px;padding:10px 12px 12px;border-top:1px solid #f1f3f4}' +
      '#' +
      ROOT_ID +
      ' .gc-send{background:#0b57d0;color:#fff;border:0;border-radius:24px;padding:10px 22px;font-weight:600;font-size:14px;cursor:pointer}' +
      '#' +
      ROOT_ID +
      ' .gc-send:disabled{opacity:.55;cursor:not-allowed}' +
      '#' +
      ROOT_ID +
      ' .gc-err{color:#b3261e;font-size:12px;margin-left:4px}' +
      '#' +
      ROOT_ID +
      ' .gc-ok{color:#137333;font-size:12px;margin-left:4px}' +
      '#' +
      ROOT_ID +
      ' .gc-suggest{position:absolute;left:14px;right:14px;top:100%;z-index:5;background:#fff;border:1px solid #dadce0;border-radius:8px;max-height:180px;overflow:auto;box-shadow:0 2px 6px rgba(0,0,0,.15)}' +
      '#' +
      ROOT_ID +
      ' .gc-suggest button{display:block;width:100%;text-align:left;border:0;background:#fff;padding:10px 12px;cursor:pointer;font-size:13px}' +
      '#' +
      ROOT_ID +
      ' .gc-suggest button:hover{background:#f1f3f4}' +
      '#' +
      ROOT_ID +
      ' .gc-discard{margin-left:auto;background:transparent;border:0;color:#5f6368;cursor:pointer;font-size:18px;padding:6px}' +
      '@media (max-width:767px){#' +
      ROOT_ID +
      ' .gc-win{inset:0!important;right:0!important;bottom:0!important;width:100%!important;height:100%!important;border-radius:0!important;max-width:none!important}#' +
      ROOT_ID +
      ' .gc-backdrop{display:none}}';
    document.head.appendChild(st);
  }

  function contactEmail(c) {
    var e = String((c && (c.email || c.phone)) || '')
      .replace(/^email:/i, '')
      .trim();
    return e;
  }

  function loadContacts() {
    fetch(API + '/conversations?channel=email&limit=80', { headers: authHeaders() })
      .then(function (r) {
        return r.json();
      })
      .then(function (data) {
        state.contacts = Array.isArray(data.conversations) ? data.conversations : [];
        render();
      })
      .catch(function () {});
  }

  function filteredSuggest() {
    var q = String(state.toEmail || '')
      .trim()
      .toLowerCase();
    if (!q || q.length < 1) return state.contacts.slice(0, 8);
    return state.contacts
      .filter(function (c) {
        var em = contactEmail(c).toLowerCase();
        var nm = String(c.name || '').toLowerCase();
        return em.indexOf(q) >= 0 || nm.indexOf(q) >= 0;
      })
      .slice(0, 8);
  }

  function close() {
    state.open = false;
    state.error = '';
    state.ok = '';
    state.showSuggest = false;
    render();
  }

  function resetForm(prefill) {
    state.toEmail = (prefill && prefill.toEmail) || '';
    state.toName = (prefill && prefill.name) || '';
    state.userId = (prefill && prefill.userId) || '';
    state.subject = (prefill && prefill.subject) || '';
    state.body = (prefill && prefill.body) || '';
    state.error = '';
    state.ok = '';
    state.busy = false;
    state.showSuggest = false;
    state.expanded = true;
  }

  function send() {
    if (state.busy) return;
    var to = String(state.toEmail || '')
      .trim()
      .toLowerCase();
    var body = String(state.body || '').trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
      state.error = 'Escribe un correo válido en Para';
      render();
      return;
    }
    if (!body) {
      state.error = 'Escribe el mensaje';
      render();
      return;
    }
    state.busy = true;
    state.error = '';
    state.ok = '';
    render();
    fetch(API + '/gmail/compose', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({
        toEmail: to,
        subject: state.subject,
        bodyText: body,
        name: state.toName || undefined,
        userId: state.userId || undefined,
      }),
    })
      .then(function (r) {
        return r.json().then(function (j) {
          return { ok: r.ok, j: j };
        });
      })
      .then(function (res) {
        state.busy = false;
        if (!res.ok) {
          state.error = (res.j && res.j.error) || 'No se pudo enviar';
          render();
          return;
        }
        state.ok = 'Enviado';
        render();
        try {
          window.dispatchEvent(
            new CustomEvent('gmail_compose_sent', {
              detail: { userId: res.j.userId, gmailMessageId: res.j.gmailMessageId },
            })
          );
        } catch (e) {}
        setTimeout(function () {
          close();
          resetForm({});
        }, 700);
      })
      .catch(function () {
        state.busy = false;
        state.error = 'Error de red al enviar';
        render();
      });
  }

  function render() {
    ensureStyle();
    var root = document.getElementById(ROOT_ID);
    if (!state.open) {
      if (root) root.remove();
      return;
    }
    if (!root) {
      root = document.createElement('div');
      root.id = ROOT_ID;
      document.body.appendChild(root);
    }

    var suggestions = state.showSuggest ? filteredSuggest() : [];
    var suggestHtml = '';
    if (suggestions.length) {
      suggestHtml =
        '<div class="gc-suggest">' +
        suggestions
          .map(function (c) {
            var em = esc(contactEmail(c));
            var nm = esc(c.name || em);
            return (
              '<button type="button" data-pick="' +
              esc(contactEmail(c)) +
              '" data-uid="' +
              esc(c.id || '') +
              '" data-name="' +
              nm +
              '"><strong>' +
              nm +
              '</strong><div style="color:#5f6368;font-size:12px">' +
              em +
              '</div></button>'
            );
          })
          .join('') +
        '</div>';
    }

    root.innerHTML =
      '<div class="gc-backdrop" data-act="close"></div>' +
      '<div class="gc-win ' +
      (state.expanded ? 'gc-full' : '') +
      '">' +
      '<div class="gc-head">' +
      '<div style="font-size:14px;font-weight:500">Nuevo mensaje</div>' +
      '<div style="display:flex;gap:2px">' +
      '<button type="button" data-act="toggle" title="Pantalla completa">⤢</button>' +
      '<button type="button" data-act="close" title="Cerrar">✕</button>' +
      '</div></div>' +
      '<div class="gc-row">' +
      '<label>Para</label>' +
      '<input type="email" data-field="to" placeholder="destinatario@correo.com" value="' +
      esc(state.toEmail) +
      '" autocomplete="off" />' +
      suggestHtml +
      '</div>' +
      '<div class="gc-row">' +
      '<label>Asunto</label>' +
      '<input type="text" data-field="subject" placeholder="Asunto" value="' +
      esc(state.subject) +
      '" />' +
      '</div>' +
      '<div class="gc-body"><textarea data-field="body" placeholder="Escribe tu mensaje…">' +
      esc(state.body) +
      '</textarea></div>' +
      '<div class="gc-foot">' +
      '<button type="button" class="gc-send" data-act="send"' +
      (state.busy ? ' disabled' : '') +
      '>' +
      (state.busy ? 'Enviando…' : 'Enviar') +
      '</button>' +
      (state.error ? '<span class="gc-err">' + esc(state.error) + '</span>' : '') +
      (state.ok ? '<span class="gc-ok">' + esc(state.ok) + '</span>' : '') +
      '<button type="button" class="gc-discard" data-act="close" title="Descartar">Descartar</button>' +
      '</div></div>';

    root.querySelectorAll('[data-act]').forEach(function (el) {
      el.addEventListener('click', function (ev) {
        ev.preventDefault();
        var act = el.getAttribute('data-act');
        if (act === 'close') close();
        else if (act === 'send') send();
        else if (act === 'toggle') {
          state.expanded = !state.expanded;
          render();
        }
      });
    });

    root.querySelectorAll('[data-field]').forEach(function (el) {
      el.addEventListener('input', function () {
        var f = el.getAttribute('data-field');
        if (f === 'to') {
          state.toEmail = el.value;
          state.userId = '';
          state.showSuggest = true;
          render();
          var inp = document.querySelector('#' + ROOT_ID + ' input[data-field="to"]');
          if (inp) {
            inp.focus();
            try {
              inp.setSelectionRange(inp.value.length, inp.value.length);
            } catch (e) {}
          }
        } else if (f === 'subject') state.subject = el.value;
        else if (f === 'body') state.body = el.value;
      });
      el.addEventListener('focus', function () {
        if (el.getAttribute('data-field') === 'to') {
          state.showSuggest = true;
          render();
          var inp = document.querySelector('#' + ROOT_ID + ' input[data-field="to"]');
          if (inp) inp.focus();
        }
      });
    });

    root.querySelectorAll('[data-pick]').forEach(function (btn) {
      btn.addEventListener('click', function (ev) {
        ev.preventDefault();
        state.toEmail = btn.getAttribute('data-pick') || '';
        state.userId = btn.getAttribute('data-uid') || '';
        state.toName = btn.getAttribute('data-name') || '';
        state.showSuggest = false;
        render();
      });
    });
  }

  function openCompose(detail) {
    if (!isEmailChannel()) return;
    resetForm(detail || {});
    state.open = true;
    loadContacts();
    render();
  }

  window.addEventListener('open_gmail_compose', function (ev) {
    openCompose((ev && ev.detail) || {});
  });

  // Exponer helper
  window.apliOpenGmailCompose = openCompose;
})();
