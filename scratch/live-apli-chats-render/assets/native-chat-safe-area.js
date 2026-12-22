/*! Apli Chat — safe-area nativo: TODOS los chats sin tapar status/nav */
(function () {
  if (window.__apliNativeChatSafeAreaV3) return;
  window.__apliNativeChatSafeAreaV3 = true;

  var STYLE_ID = 'apli-native-chat-safe-area-css';

  function isNative() {
    try {
      var C = window.Capacitor;
      if (C) {
        if (typeof C.isNativePlatform === 'function' && C.isNativePlatform()) return true;
        if (C.isNative === true) return true;
        if (typeof C.getPlatform === 'function' && C.getPlatform() !== 'web') return true;
      }
    } catch (e) {}
    try {
      if (document.documentElement.classList.contains('apli-native')) return true;
    } catch (e2) {}
    var ua = navigator.userAgent || '';
    return /; wv\)/i.test(ua) || /Capacitor/i.test(ua);
  }

  function systemFit() {
    return document.documentElement.getAttribute('data-apli-system-fit') === '1';
  }

  function ensureCss() {
    if (document.getElementById(STYLE_ID)) return;
    var s = document.createElement('style');
    s.id = STYLE_ID;
    s.textContent = [
      'html.apli-native,html.apli-native body{',
      'height:100%!important;max-height:100%!important;margin:0!important;padding:0!important;',
      'overflow:hidden!important;box-sizing:border-box!important;background:#fff}',
      'html.apli-native #root{',
      'display:flex!important;flex-direction:column!important;',
      'height:100%!important;max-height:100%!important;min-height:0!important;',
      'margin:0!important;overflow:hidden!important;box-sizing:border-box!important;background:#fff;',
      'padding-top:48px!important;padding-bottom:56px!important;',
      'padding-top:var(--apli-inset-top,48px)!important;',
      'padding-bottom:var(--apli-inset-bottom,56px)!important}',
      'html.apli-native[data-apli-system-fit="1"] #root{',
      'padding-top:0!important;padding-bottom:0!important;padding-left:0!important;padding-right:0!important}',
      'html.apli-native #root>*{flex:1 1 auto!important;min-height:0!important;max-height:100%!important;box-sizing:border-box!important}',
      'html.apli-native .h-screen,html.apli-native .min-h-screen,html.apli-native .h-dvh,html.apli-native .min-h-dvh{',
      'height:100%!important;min-height:0!important;max-height:100%!important}',
    ].join('');
    document.head.appendChild(s);
  }

  function apply() {
    if (!isNative()) return;
    var d = document.documentElement;
    d.classList.add('apli-native');
    if (document.body) document.body.classList.add('apli-native');
    ensureCss();

    // Solo forzar padding CSS si el shell nativo NO confirmó system-fit.
    if (!systemFit()) {
      if (!String(d.style.getPropertyValue('--apli-inset-top') || '').trim()) {
        d.style.setProperty('--apli-inset-top', '48px');
      }
      if (!String(d.style.getPropertyValue('--apli-inset-bottom') || '').trim()) {
        d.style.setProperty('--apli-inset-bottom', '56px');
      }
    }
  }

  function boot() {
    apply();
    setInterval(apply, 800);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
