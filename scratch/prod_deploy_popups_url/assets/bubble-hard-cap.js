/*! Apli Chat — hard cap bubble width (new filename = force cache miss) */
(function () {
  if (window.__apliBubbleHardCapV1) return;
  window.__apliBubbleHardCapV1 = true;

  var STYLE_ID = 'apli-bubble-hard-cap-css';
  var CSS = [
    '/* HARD CAP: burbujas max 240px */',
    '[class*="rgb(20,77,55)"],',
    '[class*="rgb(36,38,38)"],',
    '[class*="group/msg"] {',
    '  max-width: 240px !important;',
    '  width: -moz-fit-content !important;',
    '  width: fit-content !important;',
    '  min-width: 0 !important;',
    '  box-sizing: border-box !important;',
    '  overflow-wrap: anywhere !important;',
    '  word-break: break-word !important;',
    '}',
    '[class*="rgb(20,77,55)"] *,',
    '[class*="rgb(36,38,38)"] *,',
    '[class*="group/msg"] * {',
    '  max-width: 100% !important;',
    '  overflow-wrap: anywhere !important;',
    '  word-break: break-word !important;',
    '  box-sizing: border-box !important;',
    '}',
    'img.emoji, .emoji {',
    '  width: 1.25em !important; height: 1.25em !important;',
    '  max-width: 1.25em !important; max-height: 1.25em !important;',
    '  display: inline-block !important;',
    '}',
    '.flex.items-end.gap-2 {',
    '  max-width: 100% !important; min-width: 0 !important;',
    '}',
    '.overflow-y-auto, [class*="overflow-y-auto"] {',
    '  overflow-x: hidden !important; max-width: 100% !important; min-width: 0 !important;',
    '}',
  ].join('\n');

  function inject() {
    var s = document.getElementById(STYLE_ID);
    if (!s) {
      s = document.createElement('style');
      s.id = STYLE_ID;
      (document.head || document.documentElement).appendChild(s);
    }
    if (s.textContent !== CSS) s.textContent = CSS;
    // Neutraliza reglas viejas con 85vw si quedaron en caché
    var ig = document.getElementById('apli-ig-chat-bubbles-css');
    if (ig && /85vw|320px|min\(72%/.test(ig.textContent || '')) {
      ig.textContent = (ig.textContent || '')
        .replace(/max-width\s*:\s*min\(\s*85vw\s*,\s*320px\s*\)\s*!important/gi, 'max-width:240px!important')
        .replace(/max-width\s*:\s*min\(\s*72%\s*,\s*260px\s*\)\s*!important/gi, 'max-width:240px!important');
    }
  }

  function clampDom() {
    var all = document.querySelectorAll('div.relative, div[class*="group/msg"]');
    for (var i = 0; i < all.length; i++) {
      var el = all[i];
      var c = el.getAttribute('class') || '';
      if (
        c.indexOf('bg-[rgb(20,77,55)]') === -1 &&
        c.indexOf('bg-[rgb(36,38,38)]') === -1 &&
        c.indexOf('group/msg') === -1
      ) {
        continue;
      }
      if (c.indexOf('w-full') !== -1 && c.indexOf('max-w-full') !== -1) continue;
      el.style.setProperty('max-width', '240px', 'important');
      el.style.setProperty('width', 'fit-content', 'important');
      el.style.setProperty('min-width', '0', 'important');
    }
  }

  function tick() {
    try {
      inject();
      clampDom();
    } catch (e) {}
  }

  tick();
  setInterval(tick, 400);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', tick);
  if (window.MutationObserver) {
    new MutationObserver(tick).observe(document.documentElement, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['style', 'class'],
    });
  }
})();
