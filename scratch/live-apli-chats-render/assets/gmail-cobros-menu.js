/**
 * Gmail: abrir pestaña Recordatorios desde el menú ⋮ (evento open_campaign).
 * Sin MutationObserver (evita congelar la UI).
 */
(function () {
  window.addEventListener('open_campaign', function () {
    var groups = document.querySelectorAll('nav .group, nav [class*="group"]');
    for (var i = 0; i < groups.length; i++) {
      var tip = groups[i].querySelector('span.absolute, span[class*="absolute"]');
      var txt = tip && (tip.textContent || '').trim();
      if (txt === 'Envío Masivo' || txt === 'Recordatorios') {
        var btn = groups[i].querySelector('button');
        if (btn) {
          btn.click();
          return;
        }
      }
    }
    var mobiles = document.querySelectorAll('nav button, nav span');
    for (var j = 0; j < mobiles.length; j++) {
      var t = (mobiles[j].textContent || '').trim();
      if (t === 'Masivo' || t === 'Record.' || t === 'Recordatorios') {
        var wrap = mobiles[j].closest('div');
        var b = wrap && wrap.querySelector('button');
        if (b) {
          b.click();
          return;
        }
        if (mobiles[j].tagName === 'BUTTON') {
          mobiles[j].click();
          return;
        }
      }
    }
  });
})();
