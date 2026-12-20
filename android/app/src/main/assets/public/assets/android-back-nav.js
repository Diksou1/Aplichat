/**
 * Navegación atrás Android/Chrome:
 * - Cada pestaña / chat abierto = entrada de historial
 * - Atrás = pantalla anterior
 * - En inicio (Chats sin chat) el siguiente atrás sale / reinicia el WebView
 */
(function () {
  if (window.__apliBackNavV1) return;
  window.__apliBackNavV1 = true;

  var TAB_LABEL = {
    chats: 'Chats',
    crm: 'CRM',
    stats: 'Métricas',
    campaign: ['Recordatorios', 'Envío Masivo', 'Mails'],
    settings: 'Ajustes',
  };

  var current = { tab: 'chats', chatOpen: false };
  var seeding = false;

  function setState(tab, chatOpen, mode) {
    current = { tab: tab || 'chats', chatOpen: !!chatOpen };
    var st = { apliNav: 1, tab: current.tab, chatOpen: current.chatOpen };
    try {
      if (mode === 'replace') window.history.replaceState(st, '');
      else window.history.pushState(st, '');
    } catch (e) {}
  }

  function clickTab(tab) {
    var nav = document.querySelector('nav');
    if (!nav) return;
    var want = TAB_LABEL[tab];
    var labels = Array.isArray(want) ? want : [want];
    var nodes = nav.querySelectorAll('button, [class*="cursor-pointer"], div');
    for (var i = 0; i < nodes.length; i++) {
      var t = String(nodes[i].textContent || '').replace(/\s+/g, ' ').trim();
      for (var j = 0; j < labels.length; j++) {
        if (t === labels[j] || t.indexOf(labels[j]) !== -1) {
          try {
            nodes[i].click();
          } catch (e) {}
          return;
        }
      }
    }
  }

  function closeChatUi() {
    try {
      window.dispatchEvent(new CustomEvent('apli_force_close_chat'));
    } catch (e) {}
    var back = document.querySelector('button[title="Cerrar chat"]');
    if (back) {
      try {
        back.click();
      } catch (e2) {}
    }
  }

  function applyNav(tab, chatOpen) {
    seeding = true;
    if (!chatOpen) closeChatUi();
    if (tab) clickTab(tab);
    current = { tab: tab || 'chats', chatOpen: !!chatOpen };
    setTimeout(function () {
      seeding = false;
    }, 50);
  }

  // Estado inicial
  setState('chats', false, 'replace');

  window.addEventListener('popstate', function (ev) {
    var s = ev.state;
    if (s && s.apliNav) {
      applyNav(s.tab || 'chats', !!s.chatOpen);
      return;
    }
    // Salimos del historial de la app → inicio. Otro atrás ya cierra/reinicia.
    applyNav('chats', false);
    setState('chats', false, 'replace');
  });

  // Clicks en bottom/side nav → push historial
  document.addEventListener(
    'click',
    function (ev) {
      if (seeding) return;
      var t = ev.target;
      if (!t || !t.closest) return;
      var nav = t.closest('nav');
      if (!nav) return;
      var item = t.closest('button, [class*="cursor-pointer"]') || t;
      var text = String(item.textContent || '').replace(/\s+/g, ' ').trim();
      var tab = null;
      if (text === 'Chats' || text.indexOf('Chats') === 0) tab = 'chats';
      else if (text === 'CRM' || text.indexOf('CRM') === 0) tab = 'crm';
      else if (text.indexOf('Métrica') === 0) tab = 'stats';
      else if (text.indexOf('Recordatorio') === 0 || text.indexOf('Envío') === 0 || text === 'Mails') tab = 'campaign';
      else if (text.indexOf('Ajuste') === 0) tab = 'settings';
      if (!tab) return;
      if (current.tab === tab && !current.chatOpen) return;
      setState(tab, false, 'push');
    },
    true
  );

  window.addEventListener('chat_open_state_changed', function (ev) {
    if (seeding) return;
    try {
      var open = !!(ev.detail && ev.detail.isOpen);
      if (open) {
        if (!current.chatOpen) setState('chats', true, 'push');
        else current.chatOpen = true;
      } else if (current.chatOpen) {
        current.chatOpen = false;
        setState('chats', false, 'replace');
      }
    } catch (e) {}
  });
})();
