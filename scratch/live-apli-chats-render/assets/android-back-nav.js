/**
 * Botón atrás del celular:
 * cierra lo que está encima (foto, panel, chat, pestaña)
 * y solo en la pantalla principal cierra la app.
 */
(function () {
  if (window.__apliBackNavV2) return;
  window.__apliBackNavV2 = true;

  var TAB_LABEL = {
    chats: 'Chats',
    crm: 'CRM',
    stats: 'Métricas',
    campaign: ['Recordatorios', 'Envío Masivo', 'Mails'],
    settings: 'Ajustes',
  };
  var stack = ['chats'];
  var seeding = false;

  function visible(el) {
    if (!el || !el.getBoundingClientRect) return false;
    var r = el.getBoundingClientRect();
    if (r.width < 8 || r.height < 8) return false;
    if (r.bottom < 0 || r.right < 0) return false;
    if (r.top > window.innerHeight || r.left > window.innerWidth) return false;
    var st = window.getComputedStyle(el);
    if (st.display === 'none' || st.visibility === 'hidden') return false;
    if (parseFloat(st.opacity) < 0.05) return false;
    return true;
  }

  function ownZ(el) {
    var z = parseInt(window.getComputedStyle(el).zIndex, 10);
    return isNaN(z) ? 0 : z;
  }

  function coversScreen(el) {
    var r = el.getBoundingClientRect();
    if (r.width < window.innerWidth * 0.72) return false;
    if (r.height < window.innerHeight * 0.55) return false;
    if (r.left > 24) return false;
    if (r.top > 80) return false;
    return visible(el);
  }

  function clickTab(tab) {
    var nav = document.querySelector('nav');
    if (!nav) return false;
    var want = TAB_LABEL[tab];
    var labels = Array.isArray(want) ? want : [want];
    var nodes = nav.querySelectorAll('button, [class*="cursor-pointer"], div');
    for (var i = 0; i < nodes.length; i++) {
      var text = String(nodes[i].textContent || '').replace(/\s+/g, ' ').trim();
      for (var j = 0; j < labels.length; j++) {
        if (text === labels[j] || text.indexOf(labels[j]) === 0) {
          seeding = true;
          try { nodes[i].click(); } catch (e) {}
          setTimeout(function () { seeding = false; }, 80);
          return true;
        }
      }
    }
    return false;
  }

  function closeFullscreen() {
    var fs = document.querySelector('[data-apli-avatar-fs]');
    if (fs && visible(fs)) {
      fs.click();
      if (document.querySelector('[data-apli-avatar-fs]')) fs.remove();
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(function () {});
      }
      return true;
    }
    return false;
  }

  function closeMenus() {
    var open = document.querySelector('[data-apli-ig-ext-menu][data-open="1"]');
    if (open) {
      open.removeAttribute('data-open');
      var pop = open.querySelector('[data-apli-ig-ext-pop]');
      if (pop) pop.style.display = 'none';
      return true;
    }
    return false;
  }

  function closeTopOverlay() {
    var nodes = document.querySelectorAll('div, section, aside');
    var best = null;
    var bestZ = 39;
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      var pos = window.getComputedStyle(el).position;
      if (pos !== 'absolute' && pos !== 'fixed') continue;
      var z = ownZ(el);
      if (z < 40 || z < bestZ) continue;
      if (!coversScreen(el)) continue;
      best = el;
      bestZ = z;
    }
    if (!best) return false;
    var clickables = best.querySelectorAll('button, [class*="cursor-pointer"]');
    for (var c = 0; c < clickables.length; c++) {
      var btn = clickables[c];
      if (!visible(btn)) continue;
      var r = btn.getBoundingClientRect();
      if (r.top > 130 || r.height < 10) continue;
      btn.click();
      return true;
    }
    return false;
  }

  function closeChat() {
    var buttons = document.querySelectorAll('button[title="Cerrar chat"]');
    for (var i = 0; i < buttons.length; i++) {
      if (!visible(buttons[i])) continue;
      buttons[i].click();
      return true;
    }
    return false;
  }

  function popTab() {
    if (stack.length <= 1) return false;
    stack.pop();
    var prev = stack[stack.length - 1] || 'chats';
    return clickTab(prev);
  }

  window.__apliAndroidBack = function () {
    if (closeFullscreen()) return true;
    if (closeMenus()) return true;
    if (closeTopOverlay()) return true;
    if (closeChat()) return true;
    if (popTab()) return true;
    return false;
  };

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
      var top = stack[stack.length - 1];
      if (top === tab) return;
      if (tab === 'chats') stack = ['chats'];
      else stack.push(tab);
    },
    true
  );
})();
