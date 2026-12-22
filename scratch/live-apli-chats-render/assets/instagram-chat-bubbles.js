/*! Apli Chat — Instagram DM bubbles + menú ⋮ hacia adentro */
(function () {
  if (window.__apliIgBubblesV14) return;
  window.__apliIgBubblesV14 = true;
  window.__apliIgBubblesV13 = true;
  window.__apliIgBubblesV12 = true;

  var STYLE_ID = 'apli-ig-chat-bubbles-css';
  var OUT_BG = '#3b3eff';
  var OUT_FG = '#f9fbff';
  var IN_BG = '#EFEFEF';
  var IN_FG = '#111111';
  var SEND_BG = '#3423e7';
  var SEND_HOVER = '#2a1cc0';

  function currentChannel() {
    try {
      var p = new URLSearchParams(window.location.search);
      var u = (p.get('integrationSelectedKey') || '').toLowerCase();
      if (u) return u;
    } catch (e) {}
    try {
      var ls = (
        localStorage.getItem('integrationSelectedKey') ||
        localStorage.getItem('activeIntegrationKey') ||
        ''
      ).toLowerCase();
      if (ls) return ls;
    } catch (e2) {}
    return '';
  }

  function isOutBubble(el) {
    var c = el.getAttribute('class') || '';
    return c.indexOf('bg-[rgb(20,77,55)]') !== -1;
  }

  function isInBubble(el) {
    var c = el.getAttribute('class') || '';
    return c.indexOf('bg-[rgb(36,38,38)]') !== -1;
  }

  /** true = burbuja del cliente (izquierda) → menú a la DERECHA (hacia adentro) */
  function isIncoming(bubble, row) {
    var rc = (row && row.className) || '';
    if (/\bjustify-start\b/.test(rc)) return true;
    if (/\bjustify-end\b/.test(rc)) return false;
    if (isInBubble(bubble)) return true;
    if (isOutBubble(bubble)) return false;
    try {
      var rr = row.getBoundingClientRect();
      var br = bubble.getBoundingClientRect();
      var mid = rr.left + rr.width / 2;
      return br.left + br.width / 2 < mid;
    } catch (e) {
      return true;
    }
  }

  function findBubbles(root) {
    var out = [];
    (root || document).querySelectorAll('div.relative').forEach(function (el) {
      if (isOutBubble(el) || isInBubble(el)) out.push(el);
    });
    return out;
  }

  function findNativeMenuWrap(bubble) {
    var nodes = bubble.querySelectorAll(':scope > div.absolute, :scope div.absolute');
    for (var i = 0; i < nodes.length; i++) {
      var c = nodes[i].getAttribute('class') || '';
      if (c.indexOf('top-1.5') !== -1 && c.indexOf('right-1.5') !== -1) return nodes[i];
    }
    return null;
  }

  function ensureCss() {
    var old = document.getElementById(STYLE_ID);
    if (old) old.remove();
    var style = document.createElement('style');
    style.id = STYLE_ID;
    var out = 'html[data-apli-channel="instagram"] .bg-\\[rgb\\(20\\,77\\,55\\)\\]';
    var inn = 'html[data-apli-channel="instagram"] .bg-\\[rgb\\(36\\,38\\,38\\)\\]';
    var outL = 'html.theme-light[data-apli-channel="instagram"] .bg-\\[rgb\\(20\\,77\\,55\\)\\]';
    var innL = 'html.theme-light[data-apli-channel="instagram"] .bg-\\[rgb\\(36\\,38\\,38\\)\\]';

    style.textContent = [
      out + ',' + outL + '{background-color:' + OUT_BG + ' !important;color:' + OUT_FG + ' !important;border-color:transparent !important;border-radius:1.25rem !important;overflow:hidden !important;max-width:240px!important;width:fit-content!important;min-width:0!important;box-sizing:border-box!important;overflow-wrap:anywhere!important;word-break:break-word!important;}',
      out + ' *,' + outL + ' *{color:' + OUT_FG + ' !important;-webkit-text-fill-color:' + OUT_FG + ' !important;}',
      out + ' img.emoji,' + outL + ' img.emoji,' + inn + ' img.emoji,' + innL + ' img.emoji{' +
        'width:1.25em!important;height:1.25em!important;max-width:1.25em!important;max-height:1.25em!important;' +
        'display:inline-block!important;vertical-align:-0.2em!important;object-fit:contain!important;margin:0 .05em!important;}',
      'html[data-apli-channel="instagram"] [data-apli-ig-ext-menu],' +
        'html[data-apli-channel="instagram"] [data-apli-ig-ext-menu] *,' +
        'html[data-apli-channel="instagram"] [data-apli-ig-ext-pop],' +
        'html[data-apli-channel="instagram"] [data-apli-ig-ext-pop] *{color:#111b21 !important;-webkit-text-fill-color:#111b21 !important;}' +
        'html[data-apli-channel="instagram"] [data-apli-ig-ext-menu] > button.apli-ig-dots{color:#8e8e8e !important;-webkit-text-fill-color:#8e8e8e !important;}',
      inn + ',' + innL + '{background-color:' + IN_BG + ' !important;color:' + IN_FG + ' !important;border-color:transparent !important;border-radius:1.25rem !important;overflow:hidden !important;max-width:240px!important;width:fit-content!important;min-width:0!important;box-sizing:border-box!important;overflow-wrap:anywhere!important;word-break:break-word!important;}',
      'html[data-apli-channel="instagram"] .bg-\\[rgb\\(20\\,77\\,55\\)\\] img:not(.emoji),' +
        'html[data-apli-channel="instagram"] .bg-\\[rgb\\(36\\,38\\,38\\)\\] img:not(.emoji),' +
        'html[data-apli-channel="instagram"] .bg-\\[rgb\\(20\\,77\\,55\\)\\] video,' +
        'html[data-apli-channel="instagram"] .bg-\\[rgb\\(36\\,38\\,38\\)\\] video{' +
        'max-width:100%!important;width:100%!important;height:auto!important;max-height:min(55vh,372px)!important;object-fit:contain!important;display:block!important;}',
      'html[data-apli-channel="instagram"] .bg-\\[rgb\\(20\\,77\\,55\\)\\] a,' +
        'html[data-apli-channel="instagram"] .bg-\\[rgb\\(36\\,38\\,38\\)\\] a{' +
        'overflow-wrap:anywhere!important;word-break:break-all!important;max-width:100%!important;}',
      out + ' > .absolute.top-0,' + inn + ' > .absolute.top-0{display:none !important;}',
      out + ' .text-\\[\\#8696a0\\],' + out + ' .text-\\[\\#00e676\\],' + out + ' .text-\\[\\#53bdeb\\]{color:rgba(249,251,255,.85) !important;-webkit-text-fill-color:rgba(249,251,255,.85) !important;background:transparent !important;}',
      inn + ' .text-\\[\\#8696a0\\]{color:#8e8e8e !important;-webkit-text-fill-color:#8e8e8e !important;background:transparent !important;}',

      'html[data-apli-channel="instagram"] .bg-\\[rgb\\(20\\,77\\,55\\)\\] .absolute.top-1\\.5.right-1\\.5,' +
        'html[data-apli-channel="instagram"] .bg-\\[rgb\\(36\\,38\\,38\\)\\] .absolute.top-1\\.5.right-1\\.5{' +
        'opacity:0 !important;pointer-events:none !important;width:0 !important;height:0 !important;overflow:hidden !important;position:absolute !important;left:-9999px !important;}',

      'html[data-apli-channel="instagram"] .fixed.inset-0.z-\\[1001\\]{background:transparent !important;}',

      'html[data-apli-channel="instagram"] .flex.items-end.gap-2{position:relative!important;width:fit-content!important;max-width:100%!important;min-width:0!important;overflow:visible!important;}',
      'html[data-apli-channel="instagram"] .flex.items-end.gap-2.justify-end{margin-left:auto!important;margin-right:0!important;}',
      'html[data-apli-channel="instagram"] .flex.items-end.gap-2.justify-start{margin-left:0!important;margin-right:auto!important;}',

      'html[data-apli-channel="instagram"] [data-apli-ig-ext-menu]{position:absolute!important;top:50%!important;transform:translateY(-50%)!important;display:flex!important;align-items:center!important;gap:2px!important;width:28px!important;height:28px!important;opacity:0;transition:opacity .15s;z-index:30!important;pointer-events:auto!important;}',
      /* Cliente (izquierda): opciones a la DERECHA → hacia adentro */
      'html[data-apli-channel="instagram"] [data-apli-ig-ext-menu][data-inward="in"]{left:100%!important;right:auto!important;margin-left:4px!important;margin-right:0!important;}',
      /* Agente (derecha): opciones a la IZQUIERDA → hacia adentro */
      'html[data-apli-channel="instagram"] [data-apli-ig-ext-menu][data-inward="out"]{right:100%!important;left:auto!important;margin-right:4px!important;margin-left:0!important;}',
      'html[data-apli-channel="instagram"] .flex.items-end.gap-2:hover > [data-apli-ig-ext-menu],' +
        'html[data-apli-channel="instagram"] [data-apli-ig-ext-menu][data-open="1"]{opacity:1 !important;}',
      'html[data-apli-channel="instagram"] [data-apli-ig-ext-menu] > button.apli-ig-dots{' +
        'width:28px;height:28px;border:0;border-radius:999px;background:transparent;color:#8e8e8e;cursor:pointer;' +
        'display:inline-flex;align-items:center;justify-content:center;padding:0;}',
      'html[data-apli-channel="instagram"] [data-apli-ig-ext-menu] > button.apli-ig-dots:hover{background:rgba(0,0,0,.06);color:#111;}',
      'html[data-apli-channel="instagram"] [data-apli-ig-ext-pop]{' +
        'position:absolute;top:110%;z-index:1002;min-width:148px;background:#fff;border:1px solid #e5e7eb;' +
        'border-radius:12px;box-shadow:0 10px 28px rgba(0,0,0,.18);overflow:hidden;padding:4px 0;}',
      /* Popup anclado hacia el centro del chat */
      'html[data-apli-channel="instagram"] [data-apli-ig-ext-menu][data-inward="in"] [data-apli-ig-ext-pop]{left:0;right:auto;}',
      'html[data-apli-channel="instagram"] [data-apli-ig-ext-menu][data-inward="out"] [data-apli-ig-ext-pop]{right:0;left:auto;}',
      'html[data-apli-channel="instagram"] [data-apli-ig-ext-pop] button{' +
        'width:100%;border:0;background:#fff;color:#111b21;text-align:left;padding:10px 14px;font:600 13px/1.2 system-ui;cursor:pointer;display:block;}',
      'html[data-apli-channel="instagram"] [data-apli-ig-ext-pop] button:hover{background:#f3f4f6;}',

      'html[data-apli-channel="instagram"] .wa-mic-btn,html.theme-light[data-apli-channel="instagram"] .wa-mic-btn{background-color:' +
        SEND_BG +
        ' !important;color:#fff !important;}',
      'html[data-apli-channel="instagram"] .wa-mic-btn:hover{background-color:' + SEND_HOVER + ' !important;}',
    ].join('');
    document.head.appendChild(style);
  }

  function closeAllExtMenus() {
    document.querySelectorAll('[data-apli-ig-ext-menu]').forEach(function (el) {
      el.setAttribute('data-open', '0');
      var pop = el.querySelector('[data-apli-ig-ext-pop]');
      if (pop) pop.remove();
    });
  }

  function extractBubbleText(bubble) {
    var clone = bubble.cloneNode(true);
    clone.querySelectorAll('button, svg, [data-apli-ig-ext-menu], .absolute.top-1\\.5').forEach(function (n) {
      n.remove();
    });
    return String(clone.innerText || '')
      .replace(/\s+\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  function clickNativeAction(bubble, label) {
    var wrap = findNativeMenuWrap(bubble);
    if (!wrap) return false;
    var trigger = wrap.querySelector('button');
    if (!trigger) return false;
    wrap.style.cssText =
      'position:fixed !important;left:0;top:0;width:1px;height:1px;opacity:0.01;pointer-events:auto;overflow:visible;z-index:2147483000;';
    trigger.click();
    setTimeout(function () {
      var btns = document.querySelectorAll('button');
      for (var i = 0; i < btns.length; i++) {
        var t = String(btns[i].textContent || '')
          .replace(/\s+/g, ' ')
          .trim();
        if (t === label || t.indexOf(label) === 0) {
          btns[i].click();
          break;
        }
      }
      setTimeout(function () {
        wrap.style.cssText = '';
        closeAllExtMenus();
      }, 80);
    }, 40);
    return true;
  }

  function buildExtMenu(bubble, incoming) {
    var host = document.createElement('div');
    host.setAttribute('data-apli-ig-ext-menu', '1');
    host.setAttribute('data-open', '0');
    host.setAttribute('data-inward', incoming ? 'in' : 'out');

    var dots = document.createElement('button');
    dots.type = 'button';
    dots.className = 'apli-ig-dots';
    dots.title = 'Más opciones';
    dots.setAttribute('aria-label', 'Más opciones');
    dots.innerHTML =
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' +
      '<circle cx="12" cy="5" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="12" cy="19" r="1.8"/>' +
      '</svg>';

    dots.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      var open = host.getAttribute('data-open') === '1';
      closeAllExtMenus();
      if (open) return;
      host.setAttribute('data-open', '1');
      var pop = document.createElement('div');
      pop.setAttribute('data-apli-ig-ext-pop', '1');

      function addItem(label, fn) {
        var b = document.createElement('button');
        b.type = 'button';
        b.textContent = label;
        b.addEventListener('click', function (ev) {
          ev.preventDefault();
          ev.stopPropagation();
          fn();
        });
        pop.appendChild(b);
      }

      addItem('Copiar', function () {
        if (!clickNativeAction(bubble, 'Copiar')) {
          var text = extractBubbleText(bubble);
          if (text && navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).catch(function () {});
          }
        }
        closeAllExtMenus();
      });
      addItem('Reenviar', function () {
        clickNativeAction(bubble, 'Reenviar');
      });

      host.appendChild(pop);
    });

    host.appendChild(dots);
    return host;
  }

  function placeExtMenu(host, bubble, incoming) {
    var row = bubble.parentElement;
    if (!row) return;
    host.setAttribute('data-inward', incoming ? 'in' : 'out');
    /* Limpia estilos viejos que forzaban el lado incorrecto */
    host.style.removeProperty('left');
    host.style.removeProperty('right');
    host.style.removeProperty('margin-left');
    host.style.removeProperty('margin-right');

    if (incoming) {
      /* Derecha de la burbuja (hacia el centro) */
      if (host.previousSibling !== bubble) {
        if (bubble.nextSibling) row.insertBefore(host, bubble.nextSibling);
        else row.appendChild(host);
      }
      host.style.setProperty('left', '100%', 'important');
      host.style.setProperty('right', 'auto', 'important');
      host.style.setProperty('margin-left', '4px', 'important');
      host.style.setProperty('margin-right', '0', 'important');
    } else {
      /* Izquierda de la burbuja (hacia el centro) */
      if (host.nextSibling !== bubble) row.insertBefore(host, bubble);
      host.style.setProperty('right', '100%', 'important');
      host.style.setProperty('left', 'auto', 'important');
      host.style.setProperty('margin-right', '4px', 'important');
      host.style.setProperty('margin-left', '0', 'important');
    }
  }

  function syncExtMenus() {
    if (currentChannel() !== 'instagram') {
      document.querySelectorAll('[data-apli-ig-ext-menu]').forEach(function (el) {
        el.remove();
      });
      return;
    }
    findBubbles(document).forEach(function (bubble) {
      var row = bubble.parentElement;
      if (!row || !(row.className || '').includes('items-end')) return;
      if (!findNativeMenuWrap(bubble)) return;

      var incoming = isIncoming(bubble, row);
      var host = row.querySelector(':scope > [data-apli-ig-ext-menu]');
      if (!host) {
        host = buildExtMenu(bubble, incoming);
        placeExtMenu(host, bubble, incoming);
      } else {
        placeExtMenu(host, bubble, incoming);
      }
    });
  }

  function syncChannelAttr() {
    ensureCss();
    var ch = currentChannel();
    if (ch === 'instagram') {
      document.documentElement.setAttribute('data-apli-channel', 'instagram');
    } else if (document.documentElement.getAttribute('data-apli-channel') === 'instagram') {
      document.documentElement.removeAttribute('data-apli-channel');
    }
    syncExtMenus();
  }

  document.addEventListener(
    'click',
    function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      if (t.closest('[data-apli-ig-ext-menu]')) return;
      closeAllExtMenus();
    },
    true
  );

  ensureCss();
  syncChannelAttr();
  setInterval(syncChannelAttr, 900);
  window.addEventListener('popstate', syncChannelAttr);
  window.addEventListener('active_integration_channel_changed', syncChannelAttr);
})();
