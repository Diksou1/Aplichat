/*! Apli Chat — no pedir Descargar APK dentro de la app híbrida Capacitor */
(function () {
  if (window.__apliHideApkGateV1) return;
  window.__apliHideApkGateV1 = true;

  function isNativeApp() {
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
      if (document.body && document.body.classList.contains('apli-native')) return true;
    } catch (e2) {}
    var ua = navigator.userAgent || '';
    if (/; wv\)/i.test(ua)) return true;
    if (/Capacitor/i.test(ua)) return true;
    return false;
  }

  function hideGate() {
    if (!isNativeApp()) return false;
    var buttons = document.querySelectorAll('button');
    for (var i = 0; i < buttons.length; i++) {
      var t = String(buttons[i].textContent || '')
        .replace(/\s+/g, ' ')
        .trim();
      if (t !== 'Descargar APK') continue;
      var el = buttons[i];
      for (var d = 0; d < 14 && el; d++) {
        var cls = el.getAttribute('class') || '';
        if (cls.indexOf('fixed') !== -1 && cls.indexOf('inset-0') !== -1) {
          el.style.setProperty('display', 'none', 'important');
          try {
            el.remove();
          } catch (e3) {}
          return true;
        }
        el = el.parentElement;
      }
    }
    return false;
  }

  function tick() {
    try {
      hideGate();
    } catch (e) {}
  }

  function boot() {
    tick();
    setInterval(tick, 600);
    if (window.MutationObserver) {
      try {
        new MutationObserver(tick).observe(document.documentElement, {
          childList: true,
          subtree: true,
        });
      } catch (e) {}
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
