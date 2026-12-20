/**
 * V5 — respaldo: si aparece un input de búsqueda sin armar, lo elimina del foco.
 * El arreglo real está en el bundle (botón sin <input>).
 */
(function () {
  if (window.__apliNoAutoKbV5) return;
  window.__apliNoAutoKbV5 = true;

  function isSearch(el) {
    if (!el || el.tagName !== 'INPUT') return false;
    var ph = String(el.getAttribute('placeholder') || '');
    return (
      ph.indexOf('Busca un chat') !== -1 ||
      ph.indexOf('Buscar correo') !== -1 ||
      ph.indexOf('Busca un nombre') !== -1 ||
      ph.indexOf('Buscar un nombre') !== -1
    );
  }

  function kill() {
    var a = document.activeElement;
    if (isSearch(a) && a.getAttribute('data-apli-search-armed') !== '1' && !a.hasAttribute('data-apli-user-armed')) {
      try {
        a.blur();
      } catch (e) {}
    }
  }

  document.addEventListener(
    'focusin',
    function (ev) {
      var el = ev.target;
      if (!isSearch(el)) return;
      // Solo permitir si el usuario acaba de montarlo con autoFocus intencional:
      // marcamos inputs type=search creados tras click (bundle V5 usa type=search).
      if (el.type === 'search' && el.matches(':focus')) {
        // si peKb aún activo no debería existir; blur por si acaso en los primeros ms
        var born = Number(el.getAttribute('data-born') || 0);
        if (!born) {
          el.setAttribute('data-born', String(Date.now()));
          born = Date.now();
        }
      }
    },
    true
  );

  window.addEventListener('apli_channel_changed', kill);
  window.addEventListener('active_integration_channel_changed', kill);
  setInterval(kill, 400);
})();
