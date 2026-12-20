/**
 * Panel Recordatorios exclusivo Gmail.
 * Monta UNA vez al detectar la vista de campaña; sin bucles MutationObserver.
 */
(function () {
  var API =
    'https://iconos-crm-backend-678007643078.southamerica-east1.run.app/api';
  var ROOT_ID = 'apli-gmail-reminders-root';
  var STYLE_ID = 'apli-gmail-reminders-style-v2';
  var HOST_ATTR = 'data-apli-gr-host';
  var mounted = false;
  var loading = false;
  var checkTimer = null;
  var state = {
    tab: 'lista',
    kind: 'cobro',
    subject: '',
    body: '',
    date: new Date().toISOString().slice(0, 10),
    time: '09:00',
    selected: {},
    search: '',
    contacts: [],
    events: [],
    busy: false,
    error: '',
    ok: '',
  };

  function isEmail() {
    try {
      return (
        String(
          new URLSearchParams(location.search).get('integrationSelectedKey') ||
            localStorage.getItem('activeIntegrationKey') ||
            ''
        ).toLowerCase() === 'email'
      );
    } catch (e) {
      return false;
    }
  }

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

  function ensureStyle() {
    if (document.getElementById(STYLE_ID)) return;
    var legacy = document.getElementById('apli-gmail-reminders-style');
    if (legacy) legacy.remove();
    var s = document.createElement('style');
    s.id = STYLE_ID;
    s.textContent =
      '#' +
      ROOT_ID +
      '{position:absolute;inset:0;z-index:80;display:flex;flex-direction:column;background:#f3f3f3;color:#1b1b1b;font-family:Segoe UI,system-ui,sans-serif;width:100%;max-width:100%;min-width:0;overflow:hidden}' +
      '#' +
      ROOT_ID +
      ',#' +
      ROOT_ID +
      ' *{box-sizing:border-box}' +
      '#' +
      ROOT_ID +
      ' .gr-scroll{scrollbar-width:none;-ms-overflow-style:none}' +
      '#' +
      ROOT_ID +
      ' .gr-scroll::-webkit-scrollbar{display:none;width:0;height:0}' +
      '#' +
      ROOT_ID +
      ' .gr-head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 16px;background:#fff;border-bottom:1px solid #d1d1d1;flex-shrink:0}' +
      '#' +
      ROOT_ID +
      ' .gr-head-actions{display:flex;gap:4px;flex-shrink:0}' +
      '#' +
      ROOT_ID +
      ' .gr-cards{margin:12px;display:flex;flex-direction:column;gap:8px}' +
      '#' +
      ROOT_ID +
      ' .gr-card{background:#fff;border:1px solid #c8c6c4;padding:12px;display:grid;grid-template-columns:1fr auto;gap:6px 10px}' +
      '#' +
      ROOT_ID +
      ' .gr-card-top{display:flex;align-items:center;gap:8px;flex-wrap:wrap;grid-column:1 / -1}' +
      '#' +
      ROOT_ID +
      ' .gr-badge{font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.04em;padding:3px 8px;border:1px solid #c8c6c4;color:#605e5c}' +
      '#' +
      ROOT_ID +
      ' .gr-badge-cobro{border-color:#e37400;background:#fff4e5;color:#8a3700}' +
      '#' +
      ROOT_ID +
      ' .gr-badge-campana{border-color:#0d904f;background:#e6f4ea;color:#0d652d}' +
      '#' +
      ROOT_ID +
      ' .gr-status{font-size:10px;font-weight:700;text-transform:uppercase;color:#605e5c;margin-left:auto}' +
      '#' +
      ROOT_ID +
      ' .gr-card-title{font-size:14px;font-weight:600;line-height:1.3;grid-column:1;min-width:0;word-break:break-word}' +
      '#' +
      ROOT_ID +
      ' .gr-card-meta{font-size:12px;color:#605e5c;grid-column:1;min-width:0}' +
      '#' +
      ROOT_ID +
      ' .gr-card-del{grid-column:2;grid-row:2 / span 2;align-self:center;border:0;background:transparent;color:#a4262c;cursor:pointer;height:36px;width:36px;font-size:16px}' +
      '#' +
      ROOT_ID +
      ' .gr-create{display:flex;flex:1;min-height:0;flex-direction:row}' +
      '#' +
      ROOT_ID +
      ' .gr-create-contacts{width:340px;max-width:100%;display:flex;flex-direction:column;border-right:1px solid #d1d1d1;background:#fff;min-height:0}' +
      '#' +
      ROOT_ID +
      ' .gr-create-form{flex:1;min-width:0;padding:12px;background:#faf9f8;display:flex;flex-direction:column;min-height:0;overflow:auto}' +
      '[' +
      HOST_ATTR +
      ']{position:relative!important;min-width:0!important;width:100%!important;max-width:100%!important}' +
      '[' +
      HOST_ATTR +
      ']>*:not(#' +
      ROOT_ID +
      '){visibility:hidden!important;pointer-events:none!important}' +
      '@media (max-width:767px){' +
      '#' +
      ROOT_ID +
      '{padding-bottom:calc(64px + env(safe-area-inset-bottom,0px))}' +
      '#' +
      ROOT_ID +
      ' .gr-head{flex-direction:column;align-items:stretch;gap:10px;padding:12px}' +
      '#' +
      ROOT_ID +
      ' .gr-head-actions{width:100%}' +
      '#' +
      ROOT_ID +
      ' .gr-head-actions button{flex:1;padding:10px 12px!important;font-size:13px!important;min-height:44px}' +
      '#' +
      ROOT_ID +
      ' .gr-cards{margin:8px;gap:10px;padding-bottom:12px}' +
      '#' +
      ROOT_ID +
      ' .gr-card{padding:14px}' +
      '#' +
      ROOT_ID +
      ' .gr-create{flex-direction:column}' +
      '#' +
      ROOT_ID +
      ' .gr-create-contacts{width:100%;max-height:42vh;border-right:0;border-bottom:1px solid #d1d1d1}' +
      '#' +
      ROOT_ID +
      ' .gr-create-form{padding:10px;padding-bottom:24px}' +
      '#' +
      ROOT_ID +
      ' .gr-create-form input,' +
      '#' +
      ROOT_ID +
      ' .gr-create-form textarea{font-size:16px!important}' +
      '}';
    document.head.appendChild(s);
  }

  /** Label del ítem activo del sidebar (estilo inline backgroundColor). */
  function getActiveNavLabel() {
    var groups = document.querySelectorAll('nav .group, nav [class*="group"]');
    for (var i = 0; i < groups.length; i++) {
      var tip = groups[i].querySelector('span.absolute, span[class*="absolute"]');
      var label = tip && String(tip.textContent || '').trim();
      var btn = groups[i].querySelector('button');
      if (!btn || !label) continue;
      var st = btn.getAttribute('style') || '';
      if (st.indexOf('background') !== -1) return label;
    }
    // Móvil: label visible bajo el icono
    var mobiles = document.querySelectorAll('nav .group span.md\\:hidden, nav span');
    for (var j = 0; j < mobiles.length; j++) {
      var sp = mobiles[j];
      if (!sp || sp.classList.contains('absolute')) continue;
      var st2 = sp.getAttribute('style') || '';
      if (st2.indexOf('color') === -1) continue;
      var t = String(sp.textContent || '').trim();
      if (t) return t === 'Masivo' || t === 'Record.' ? 'Recordatorios' : t;
    }
    return '';
  }

  function isCampaignTabActive() {
    if (!isEmail()) return false;
    var label = getActiveNavLabel();
    return (
      label === 'Recordatorios' ||
      label === 'Envío Masivo' ||
      label === 'Masivo' ||
      label === 'Record.'
    );
  }

  function isCampaignUiVisible() {
    return isCampaignTabActive();
  }

  function findCampaignHost() {
    if (!isCampaignTabActive()) return null;
    var existing = document.querySelector('[' + HOST_ATTR + ']');
    if (existing) return existing;
    var markers = [
      'Selecciona los destinatarios',
      'Creaste un envío masivo',
      'envío masivo comercial',
      'Recordatorios · Gmail',
    ];
    var candidates = document.querySelectorAll('main .flex-1, main > div.flex-1, main > div');
    for (var i = 0; i < candidates.length; i++) {
      var el = candidates[i];
      if (el.id === ROOT_ID) continue;
      var t = el.textContent || '';
      for (var m = 0; m < markers.length; m++) {
        if (t.indexOf(markers[m]) !== -1) {
          return el.classList.contains('flex-1') ? el : el.closest('.flex-1') || el;
        }
      }
    }
    var main = document.querySelector('main');
    if (!main) return null;
    // Solo montar sobre el contenido de campaña, nunca sobre chats Gmail
    if ((main.textContent || '').indexOf('Redactar') !== -1) return null;
    return main.querySelector('.flex-1.overflow-hidden, .flex-1');
  }

  function emailOf(u) {
    var e = String((u && u.email) || '').trim();
    if (e.indexOf('@') !== -1) return e.toLowerCase();
    var p = String((u && u.phone) || '').trim();
    return p.indexOf('@') !== -1 ? p.toLowerCase() : '';
  }

  function loadContacts() {
    return fetch(API + '/conversations?channel=email&limit=100', { headers: authHeaders() })
      .then(function (r) {
        return r.ok ? r.json() : { conversations: [] };
      })
      .then(function (data) {
        state.contacts = (data.conversations || [])
          .map(function (c) {
            return {
              id: String(c.id),
              name: c.name || c.email || c.phone || '',
              email: c.email || (String(c.phone || '').indexOf('@') !== -1 ? c.phone : ''),
            };
          })
          .filter(function (c) {
            return emailOf(c);
          })
          .sort(function (a, b) {
            return String(a.name).localeCompare(String(b.name));
          });
      })
      .catch(function () {
        state.contacts = [];
      });
  }

  function loadEvents() {
    return fetch(API + '/scheduled-events', { headers: authHeaders() })
      .then(function (r) {
        return r.ok ? r.json() : { events: [] };
      })
      .then(function (data) {
        var ids = {};
        state.contacts.forEach(function (c) {
          ids[c.id] = true;
        });
        state.events = (data.events || [])
          .filter(function (e) {
            var c = e.content || {};
            if (c.isGmailReminder) return true;
            return ids[String(e.userId)] && (c.emailSubject || c.reminderType);
          })
          .sort(function (a, b) {
            return (
              Number((a.schedule && a.schedule.timestamp) || 0) -
              Number((b.schedule && b.schedule.timestamp) || 0)
            );
          });
      })
      .catch(function () {});
  }

  function nameById(id) {
    for (var i = 0; i < state.contacts.length; i++) {
      if (String(state.contacts[i].id) === String(id))
        return state.contacts[i].name || emailOf(state.contacts[i]);
    }
    return String(id).slice(0, 8);
  }

  function esc(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function filteredIds() {
    var q = state.search.trim().toLowerCase();
    return state.contacts
      .filter(function (c) {
        if (!q) return true;
        return (
          String(c.name || '')
            .toLowerCase()
            .indexOf(q) !== -1 || emailOf(c).indexOf(q) !== -1
        );
      })
      .map(function (c) {
        return c.id;
      });
  }

  function render() {
    var root = document.getElementById(ROOT_ID);
    if (!root) return;
    var filtered = state.contacts.filter(function (c) {
      var q = state.search.trim().toLowerCase();
      if (!q) return true;
      return (
        String(c.name || '')
          .toLowerCase()
          .indexOf(q) !== -1 || emailOf(c).indexOf(q) !== -1
      );
    });
    var selCount = Object.keys(state.selected).filter(function (k) {
      return state.selected[k];
    }).length;

    var listHtml = '';
    if (state.tab === 'lista') {
      if (!state.events.length) {
        listHtml =
          '<div style="margin:12px;border:1px solid #c8c6c4;background:#fff;padding:24px;text-align:center;font-size:13px;color:#605e5c">No hay recordatorios programados. Crea uno con fecha y destinatarios.</div>';
      } else {
        listHtml = '<div class="gr-cards">';
        state.events.forEach(function (ev) {
          var c = ev.content || {};
          var sch = ev.schedule || {};
          var kind = c.reminderType === 'campana' ? 'campana' : 'cobro';
          listHtml +=
            '<div class="gr-card">' +
            '<div class="gr-card-top">' +
            '<span class="gr-badge gr-badge-' +
            kind +
            '">' +
            (kind === 'campana' ? 'Campaña' : 'Cobro') +
            '</span>' +
            '<span class="gr-status">' +
            esc(ev.status || 'pending') +
            '</span></div>' +
            '<div class="gr-card-title">' +
            esc(c.emailSubject || '(sin asunto)') +
            '</div>' +
            '<button type="button" class="gr-card-del" data-del="' +
            esc(ev.id) +
            '" title="Eliminar">✕</button>' +
            '<div class="gr-card-meta">' +
            esc(nameById(ev.userId)) +
            ' · ' +
            esc(sch.date || '—') +
            ' ' +
            esc(String(sch.time || '').slice(0, 5)) +
            (c.text
              ? '<div style="margin-top:4px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' +
                esc(c.text) +
                '</div>'
              : '') +
            '</div></div>';
        });
        listHtml += '</div>';
      }
    } else {
      var rows = filtered
        .map(function (c) {
          var on = !!state.selected[c.id];
          return (
            '<button type="button" data-toggle="' +
            esc(c.id) +
            '" style="display:flex;width:100%;align-items:center;gap:8px;padding:8px 12px;border:0;border-bottom:1px solid #f3f2f1;text-align:left;cursor:pointer;background:' +
            (on ? '#e8f0fe' : '#fff') +
            '"><span style="width:16px;height:16px;border:1px solid ' +
            (on ? '#1a73e8' : '#8a8886') +
            ';background:' +
            (on ? '#1a73e8' : '#fff') +
            ';color:#fff;font-size:10px;display:flex;align-items:center;justify-content:center">' +
            (on ? '✓' : '') +
            '</span><span style="min-width:0;flex:1"><span style="display:block;font-size:12px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' +
            esc(c.name || emailOf(c)) +
            '</span><span style="display:block;font-size:10px;color:#605e5c;overflow:hidden;text-overflow:ellipsis">' +
            esc(emailOf(c)) +
            '</span></span></button>'
          );
        })
        .join('');

      listHtml =
        '<div class="gr-create">' +
        '<section class="gr-create-contacts">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;padding:8px 12px;border-bottom:1px solid #edebe9;font-size:12px;font-weight:600">Destinatarios <span style="font-weight:400;color:#605e5c">' +
        selCount +
        '/' +
        state.contacts.length +
        '</span> <button type="button" data-selall="1" style="border:0;background:transparent;color:#1a73e8;font-size:11px;font-weight:700;cursor:pointer">Seleccionar visibles</button></div>' +
        '<div style="padding:8px 12px;border-bottom:1px solid #edebe9"><input data-search="1" value="' +
        esc(state.search) +
        '" placeholder="Buscar nombre o correo" style="width:100%;border:1px solid #c8c6c4;padding:6px 8px;font-size:12px;background:#faf9f8;outline:none"/></div>' +
        '<div class="gr-scroll" style="flex:1;overflow:auto">' +
        rows +
        '</div></section>' +
        '<section class="gr-create-form">' +
        '<div style="flex:1;display:flex;flex-direction:column;gap:8px;border:1px solid #c8c6c4;background:#fff;padding:12px">' +
        '<div style="display:flex;gap:4px">' +
        '<button type="button" data-kind="cobro" style="padding:6px 12px;font-size:12px;font-weight:600;border:1px solid ' +
        (state.kind === 'cobro' ? '#e37400' : '#c8c6c4') +
        ';background:' +
        (state.kind === 'cobro' ? '#fff4e5' : '#fff') +
        ';color:' +
        (state.kind === 'cobro' ? '#8a3700' : '#605e5c') +
        ';cursor:pointer">Cobro</button>' +
        '<button type="button" data-kind="campana" style="padding:6px 12px;font-size:12px;font-weight:600;border:1px solid ' +
        (state.kind === 'campana' ? '#0d904f' : '#c8c6c4') +
        ';background:' +
        (state.kind === 'campana' ? '#e6f4ea' : '#fff') +
        ';color:' +
        (state.kind === 'campana' ? '#0d652d' : '#605e5c') +
        ';cursor:pointer">Campaña</button></div>' +
        '<label style="font-size:11px;font-weight:600;color:#605e5c">Asunto<input data-subject="1" value="' +
        esc(state.subject) +
        '" placeholder="' +
        (state.kind === 'cobro' ? 'Ej. Recordatorio de pago pendiente' : 'Ej. Promoción de temporada') +
        '" style="display:block;width:100%;margin-top:4px;border:1px solid #c8c6c4;padding:6px 8px;font-size:13px;outline:none"/></label>' +
        '<label style="font-size:11px;font-weight:600;color:#605e5c;flex:1;display:flex;flex-direction:column">Mensaje<textarea data-body="1" placeholder="Texto del correo…" style="flex:1;min-height:140px;margin-top:4px;border:1px solid #c8c6c4;padding:6px 8px;font-size:13px;resize:none;outline:none;font-weight:400;color:#1b1b1b">' +
        esc(state.body) +
        '</textarea></label>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">' +
        '<label style="font-size:11px;font-weight:600;color:#605e5c">Fecha de envío<input data-date="1" type="date" value="' +
        esc(state.date) +
        '" style="display:block;width:100%;margin-top:4px;border:1px solid #c8c6c4;padding:6px 8px;font-size:13px"/></label>' +
        '<label style="font-size:11px;font-weight:600;color:#605e5c">Hora<input data-time="1" type="time" value="' +
        esc(state.time) +
        '" style="display:block;width:100%;margin-top:4px;border:1px solid #c8c6c4;padding:6px 8px;font-size:13px"/></label></div>' +
        (state.error
          ? '<div style="border:1px solid #a4262c;background:#fde7e9;color:#a4262c;padding:6px 8px;font-size:12px">' +
            esc(state.error) +
            '</div>'
          : '') +
        (state.ok
          ? '<div style="border:1px solid #0d904f;background:#e6f4ea;color:#0d652d;padding:6px 8px;font-size:12px">' +
            esc(state.ok) +
            '</div>'
          : '') +
        '<div style="display:flex;justify-content:space-between;gap:8px;padding-top:4px">' +
        '<button type="button" data-tab="lista" style="border:1px solid #c8c6c4;background:#fff;color:#605e5c;padding:8px 12px;font-size:12px;cursor:pointer">Cancelar</button>' +
        '<button type="button" data-save="1" ' +
        (state.busy ? 'disabled' : '') +
        ' style="border:0;background:#1a73e8;color:#fff;padding:8px 16px;font-size:12px;font-weight:600;cursor:pointer;opacity:' +
        (state.busy ? '0.5' : '1') +
        '">' +
        (state.busy ? 'Programando…' : 'Programar recordatorio') +
        '</button></div></div></section></div>';
    }

    root.innerHTML =
      '<header class="gr-head">' +
      '<div><div style="font-size:15px;font-weight:600">Recordatorios · Gmail</div>' +
      '<div style="font-size:11px;color:#605e5c">Cobros y campañas por fecha — panel exclusivo de Gmail</div></div>' +
      '<div class="gr-head-actions">' +
      '<button type="button" data-tab="lista" style="padding:6px 12px;font-size:12px;font-weight:600;border:1px solid ' +
      (state.tab === 'lista' ? '#1a73e8' : '#c8c6c4') +
      ';background:' +
      (state.tab === 'lista' ? '#e8f0fe' : '#fff') +
      ';color:' +
      (state.tab === 'lista' ? '#1a73e8' : '#605e5c') +
      ';cursor:pointer">Programados</button>' +
      '<button type="button" data-tab="crear" style="padding:6px 12px;font-size:12px;font-weight:600;border:1px solid ' +
      (state.tab === 'crear' ? '#1a73e8' : '#c8c6c4') +
      ';background:' +
      (state.tab === 'crear' ? '#1a73e8' : '#fff') +
      ';color:' +
      (state.tab === 'crear' ? '#fff' : '#605e5c') +
      ';cursor:pointer">+ Nuevo</button></div></header>' +
      '<div class="gr-scroll" style="flex:1;min-height:0;overflow:auto;display:flex;flex-direction:column">' +
      listHtml +
      '</div>';

    bind(root);
  }

  function bind(root) {
    root.onclick = function (ev) {
      var t = ev.target;
      if (!t || !t.closest) return;
      var tabBtn = t.closest('[data-tab]');
      if (tabBtn) {
        state.tab = tabBtn.getAttribute('data-tab');
        state.error = '';
        render();
        return;
      }
      var kindBtn = t.closest('[data-kind]');
      if (kindBtn) {
        state.kind = kindBtn.getAttribute('data-kind');
        render();
        return;
      }
      var tog = t.closest('[data-toggle]');
      if (tog) {
        var id = tog.getAttribute('data-toggle');
        state.selected[id] = !state.selected[id];
        if (!state.selected[id]) delete state.selected[id];
        render();
        return;
      }
      if (t.closest('[data-selall]')) {
        filteredIds().forEach(function (cid) {
          state.selected[cid] = true;
        });
        render();
        return;
      }
      var delBtn = t.closest('[data-del]');
      if (delBtn) {
        var del = delBtn.getAttribute('data-del');
        fetch(API + '/scheduled-events/' + encodeURIComponent(del), {
          method: 'DELETE',
          headers: authHeaders(),
        }).then(function () {
          return loadEvents().then(render);
        });
        return;
      }
      if (t.closest('[data-save]')) void save();
    };

    var search = root.querySelector('[data-search]');
    if (search) {
      search.oninput = function () {
        state.search = search.value;
      };
      search.onkeydown = function (e) {
        if (e.key === 'Enter') {
          state.search = search.value;
          render();
        }
      };
    }
    var sub = root.querySelector('[data-subject]');
    if (sub)
      sub.oninput = function () {
        state.subject = sub.value;
      };
    var body = root.querySelector('[data-body]');
    if (body)
      body.oninput = function () {
        state.body = body.value;
      };
    var date = root.querySelector('[data-date]');
    if (date)
      date.onchange = function () {
        state.date = date.value;
      };
    var time = root.querySelector('[data-time]');
    if (time)
      time.onchange = function () {
        state.time = time.value;
      };
  }

  function save() {
    state.error = '';
    state.ok = '';
    var ids = Object.keys(state.selected).filter(function (k) {
      return state.selected[k];
    });
    if (!state.subject.trim()) {
      state.error = 'Indica el asunto del correo';
      render();
      return;
    }
    if (!state.body.trim()) {
      state.error = 'Escribe el mensaje del recordatorio';
      render();
      return;
    }
    if (!ids.length) {
      state.error = 'Selecciona al menos un destinatario';
      render();
      return;
    }
    var ts = new Date(state.date + 'T' + state.time + ':00');
    if (isNaN(ts.getTime()) || ts.getTime() < Date.now() - 60000) {
      state.error = 'La fecha y hora deben ser válidas (futuro)';
      render();
      return;
    }
    state.busy = true;
    render();
    var timeFull = state.time.length === 5 ? state.time + ':00' : state.time;
    var chain = Promise.resolve();
    ids.forEach(function (userId, idx) {
      var event = {
        id: 'gmail_rem_' + Date.now() + '_' + userId + '_' + idx,
        status: 'pending',
        userId: userId,
        schedule: { date: state.date, time: timeFull, timestamp: ts.getTime() + idx * 500 },
        content: {
          text: state.body.trim(),
          emailSubject: state.subject.trim(),
          reminderType: state.kind,
          isGmailReminder: true,
        },
      };
      chain = chain.then(function () {
        return fetch(API + '/scheduled-events', {
          method: 'POST',
          headers: authHeaders(),
          body: JSON.stringify(event),
        }).then(function (r) {
          if (!r.ok) throw new Error('No se pudo programar');
        });
      });
    });
    chain
      .then(function () {
        state.busy = false;
        state.ok = ids.length + ' recordatorio(s) programado(s)';
        state.subject = '';
        state.body = '';
        state.selected = {};
        state.tab = 'lista';
        return loadEvents().then(render);
      })
      .catch(function (e) {
        state.busy = false;
        state.error = (e && e.message) || 'Error al programar';
        render();
      });
  }

  function mountOnce() {
    if (!isEmail() || !isCampaignTabActive()) {
      unmount();
      return;
    }
    var host = findCampaignHost();
    if (!host) return;

    ensureStyle();
    host.setAttribute(HOST_ATTR, '1');

    var root = document.getElementById(ROOT_ID);
    if (!root) {
      root = document.createElement('div');
      root.id = ROOT_ID;
      host.appendChild(root);
    } else if (root.parentNode !== host) {
      host.appendChild(root);
    }

    if (mounted) {
      render();
      return;
    }
    mounted = true;
    if (loading) return;
    loading = true;
    loadContacts()
      .then(loadEvents)
      .then(function () {
        loading = false;
        render();
      })
      .catch(function () {
        loading = false;
        render();
      });
  }

  function unmount() {
    var root = document.getElementById(ROOT_ID);
    if (root && root.parentNode) root.parentNode.removeChild(root);
    var hosts = document.querySelectorAll('[' + HOST_ATTR + ']');
    for (var i = 0; i < hosts.length; i++) hosts[i].removeAttribute(HOST_ATTR);
    mounted = false;
    loading = false;
  }

  function scheduleCheck() {
    if (checkTimer) return;
    checkTimer = setTimeout(function () {
      checkTimer = null;
      try {
        if (!isEmail() || !isCampaignTabActive()) {
          if (mounted || document.getElementById(ROOT_ID)) unmount();
          return;
        }
        mountOnce();
      } catch (e) {
        console.warn('[gmail-reminders]', e);
      }
    }, 180);
  }

  function boot() {
    if (!document.body) return;
    // Clicks en sidebar: montar SOLO si Recordatorios está activo; si no, desmontar
    document.body.addEventListener(
      'click',
      function (ev) {
        var t = ev.target;
        if (!t || !t.closest) return;
        if (!t.closest('nav')) return;
        setTimeout(scheduleCheck, 120);
        setTimeout(scheduleCheck, 450);
      },
      true
    );
    setInterval(scheduleCheck, 1500);
    scheduleCheck();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
