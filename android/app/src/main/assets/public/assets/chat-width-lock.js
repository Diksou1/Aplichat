/*! Apli Chat — tope duro de ancho en burbujas (CSS !important; React no lo pisa) */
(function () {
  if (window.__apliChatWidthLockV6) return;
  window.__apliChatWidthLockV6 = true;
  window.__apliChatWidthLockV5 = true;

  var STYLE_ID = 'apli-chat-width-lock-css';

  function ensureCss() {
    var old = document.getElementById(STYLE_ID);
    if (old && old.getAttribute('data-v') === '6') return;
    if (old) old.remove();
    var s = document.createElement('style');
    s.id = STYLE_ID;
    s.setAttribute('data-v', '6');
    s.textContent = [
      '#root, #root > * { min-width: 0 !important; }',
      '.flex-1.overflow-hidden, .flex-1.min-w-0, .overflow-y-auto.custom-scrollbar,',
      '.overflow-y-auto.no-scrollbar, [class*="overflow-y-auto"] {',
      '  min-width: 0 !important; overflow-x: hidden !important; max-width: 100% !important;',
      '}',
      /* Fila de mensaje: no se sale del chat */
      '.flex.items-end.gap-2 {',
      '  max-width: 100% !important; min-width: 0 !important; box-sizing: border-box !important;',
      '}',
      /* Burbujas: tope fijo 240px (texto largo baja en altura) */
      'div.relative.group\\/msg,',
      'div[class*="group/msg"],',
      'div[class*="bg-[rgb(20,77,55)]"],',
      'div[class*="bg-[rgb(36,38,38)]"] {',
      '  max-width: 240px !important;',
      '  width: fit-content !important;',
      '  min-width: 0 !important;',
      '  box-sizing: border-box !important;',
      '  overflow-wrap: anywhere !important;',
      '  word-break: break-word !important;',
      '}',
      'div[class*="group/msg"] *,',
      'div[class*="bg-[rgb(20,77,55)]"] *,',
      'div[class*="bg-[rgb(36,38,38)]"] * {',
      '  max-width: 100% !important;',
      '  overflow-wrap: anywhere !important;',
      '  word-break: break-word !important;',
      '  box-sizing: border-box !important;',
      '}',
      'img.emoji, .emoji, span img.emoji {',
      '  width: 1.25em !important; height: 1.25em !important;',
      '  max-width: 1.25em !important; max-height: 1.25em !important;',
      '  min-width: 0 !important; display: inline-block !important;',
      '  vertical-align: -0.2em !important; object-fit: contain !important;',
      '}',
      'a[href^="http"], a[href^="https"], a.url-link, a[data-url] {',
      '  overflow-wrap: anywhere !important; word-break: break-all !important;',
      '  max-width: 100% !important;',
      '}',
    ].join('');
    document.head.appendChild(s);
  }

  function boot() {
    ensureCss();
    setInterval(ensureCss, 2000);
    if (window.MutationObserver && document.documentElement) {
      new MutationObserver(ensureCss).observe(document.documentElement, { childList: true, subtree: true });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
