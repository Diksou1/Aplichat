/*! Apli Chat — deja visibles Agregar y el texto del carrito, sin recargar */
(function () {
  if (window.__apliCatalogLiveFixV1) return;
  window.__apliCatalogLiveFixV1 = true;

  function isCart(el) {
    return !!(el && el.closest && el.closest('[data-apli-cart-drawer="1"]'));
  }

  function forceAddButtons() {
    var nodes = document.querySelectorAll(
      '.grid button, #catalog-products button, [data-apli-add], .min-h-screen .grid button'
    );
    for (var i = 0; i < nodes.length; i++) {
      var btn = nodes[i];
      if (isCart(btn)) continue;
      var txt = String(btn.textContent || '')
        .toLowerCase()
        .replace(/\s+/g, ' ')
        .trim();
      var looksAdd =
        btn.classList.contains('inline-flex') ||
        txt.indexOf('agregar') !== -1 ||
        txt.indexOf('pedir') !== -1 ||
        txt.indexOf('add') !== -1 ||
        /^\(?\d+\)?$/.test(txt);
      if (!looksAdd) continue;
      btn.style.setProperty('display', 'inline-flex', 'important');
      btn.style.setProperty('visibility', 'visible', 'important');
      btn.style.setProperty('opacity', '1', 'important');
      btn.style.setProperty('pointer-events', 'auto', 'important');
    }
  }

  function forceCartContrast() {
    var drawers = document.querySelectorAll('.fixed.inset-y-0.right-0, .fixed.right-0.top-0, [data-apli-cart-drawer="1"]');
    for (var i = 0; i < drawers.length; i++) {
      var el = drawers[i];
      var t = String(el.textContent || '');
      if (!/Carrito|Total:|Limpiar|Enviar|WhatsApp/i.test(t)) continue;
      el.setAttribute('data-apli-cart-drawer', '1');
      var btns = el.querySelectorAll('button.w-full, a.w-full');
      for (var j = 0; j < btns.length; j++) {
        var btn = btns[j];
        btn.style.setProperty('background', '#111111', 'important');
        btn.style.setProperty('background-color', '#111111', 'important');
        btn.style.setProperty('color', '#ffffff', 'important');
        btn.style.setProperty('-webkit-text-fill-color', '#ffffff', 'important');
        var kids = btn.querySelectorAll('span, div, p, svg, strong, font, b');
        for (var k = 0; k < kids.length; k++) {
          kids[k].style.setProperty('color', '#ffffff', 'important');
          kids[k].style.setProperty('-webkit-text-fill-color', '#ffffff', 'important');
          kids[k].style.setProperty('opacity', '1', 'important');
        }
      }
    }
  }

  function tick() {
    forceAddButtons();
    forceCartContrast();
  }

  tick();
  setInterval(tick, 200);
  document.addEventListener('click', function () { setTimeout(tick, 10); }, true);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', tick);
  try {
    new MutationObserver(tick).observe(document.documentElement, { childList: true, subtree: true });
  } catch (e) {}
})();
