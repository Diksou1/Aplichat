/**
 * V4 — Sin <input> enfocable hasta toque real en el buscador.
 * Cubre el input, lo deshabilita y solo lo arma con click/pointer tras el lock.
 */
(function () {
  if (window.__apliNoAutoKbV4) return;
  window.__apliNoAutoKbV4 = true;

  var lockUntil = 0;
  var armedEl = null;

  function isSearch(el) {
    if (!el || el.tagName !== 'INPUT') return false;
    if (el.getAttribute('data-apli-chat-search') === '1') return true;
    var ph = String(el.getAttribute('placeholder') || '');
    return (
      ph.indexOf('Busca un chat') !== -1 ||
      ph.indexOf('Buscar correo') !== -1 ||
      ph.indexOf('Busca un nombre') !== -1 ||
      ph.indexOf('Buscar un nombre') !== -1
    );
  }

  function isArmed(el) {
    return !!el && (armedEl === el || el.getAttribute('data-apli-search-armed') === '1');
  }

  function lock(ms) {
    lockUntil = Date.now() + (ms || 1200);
    armedEl = null;
    document.querySelectorAll('input').forEach(function (inp) {
      if (!isSearch(inp)) return;
      inp.removeAttribute('data-apli-search-armed');
      disarm(inp);
    });
    killFocus();
  }

  function killFocus() {
    var a = document.activeElement;
    if (a && (isSearch(a) || (a.tagName === 'INPUT' && a.getAttribute('data-apli-chat-search') === '1'))) {
      try {
        a.blur();
      } catch (e) {}
    }
    document.querySelectorAll('input[data-apli-chat-search="1"]').forEach(function (inp) {
      if (armedEl === inp) return;
      try {
        inp.blur();
      } catch (e2) {}
    });
  }

  function ensureWrap(inp) {
    var parent = inp.parentElement;
    if (!parent) return null;
    if (parent.getAttribute('data-apli-search-wrap') === '1') return parent;
    parent.setAttribute('data-apli-search-wrap', '1');
    if (!parent.style.position || parent.style.position === 'static') {
      parent.style.position = 'relative';
    }
    return parent;
  }

  function disarm(inp) {
    if (!inp || !isSearch(inp)) return;
    inp.setAttribute('data-apli-chat-search', '1');
    inp.setAttribute('autocomplete', 'off');
    inp.setAttribute('autocorrect', 'off');
    inp.setAttribute('autocapitalize', 'off');
    inp.setAttribute('spellcheck', 'false');
    inp.readOnly = true;
    try {
      inp.inputMode = 'none';
    } catch (e) {
      inp.setAttribute('inputmode', 'none');
    }
    inp.tabIndex = -1;
    inp.setAttribute('disabled', 'disabled');
    inp.style.caretColor = 'transparent';
    inp.style.pointerEvents = 'none';

    var wrap = ensureWrap(inp);
    if (!wrap) return;

    var cover = wrap.querySelector('[data-apli-search-cover="1"]');
    if (!cover) {
      cover = document.createElement('button');
      cover.type = 'button';
      cover.setAttribute('data-apli-search-cover', '1');
      cover.setAttribute('tabindex', '0');
      cover.style.cssText =
        'position:absolute;inset:0;z-index:5;margin:0;border:0;padding:0;background:transparent;cursor:text;width:100%;height:100%;';
      cover.addEventListener(
        'click',
        function (ev) {
          ev.preventDefault();
          ev.stopPropagation();
          if (Date.now() < lockUntil) return;
          arm(inp, cover);
        },
        true
      );
      wrap.appendChild(cover);
    }
    cover.style.display = 'block';
    cover.setAttribute('aria-label', inp.getAttribute('placeholder') || 'Buscar');
  }

  function arm(inp, cover) {
    if (!inp || Date.now() < lockUntil) return;
    armedEl = inp;
    inp.setAttribute('data-apli-search-armed', '1');
    inp.removeAttribute('disabled');
    inp.readOnly = false;
    inp.tabIndex = 0;
    try {
      inp.inputMode = 'search';
    } catch (e) {
      inp.setAttribute('inputmode', 'search');
    }
    inp.style.caretColor = '';
    inp.style.pointerEvents = 'auto';
    if (cover) cover.style.display = 'none';
    try {
      inp.focus({ preventScroll: true });
    } catch (e2) {
      try {
        inp.focus();
      } catch (e3) {}
    }
  }

  function scan() {
    var list = document.querySelectorAll('input[type="text"], input:not([type]), input[type="search"]');
    for (var i = 0; i < list.length; i++) {
      if (!isSearch(list[i])) continue;
      if (isArmed(list[i]) && Date.now() >= lockUntil) continue;
      disarm(list[i]);
    }
    if (Date.now() < lockUntil) killFocus();
  }

  document.addEventListener(
    'focusin',
    function (ev) {
      var el = ev.target;
      if (!isSearch(el)) return;
      if (isArmed(el) && Date.now() >= lockUntil && !el.disabled) return;
      disarm(el);
      setTimeout(killFocus, 0);
      setTimeout(killFocus, 50);
      setTimeout(killFocus, 150);
    },
    true
  );

  // Cualquier toque fuera del cover armado → si cambia de red / UI, re-lock
  document.addEventListener(
    'pointerdown',
    function (ev) {
      var t = ev.target;
      if (!t || !t.closest) return;
      if (t.closest('[data-apli-search-cover="1"]')) return;
      if (armedEl && (t === armedEl || armedEl.contains(t))) return;

      var btn = t.closest('button, [role="button"], a, h2');
      if (!btn) return;
      var txt = String((btn.textContent || '') + ' ' + (btn.getAttribute('aria-label') || '')).toLowerCase();
      if (
        /whatsapp|instagram|messenger|telegram|tiktok|sms|gmail|email|chatlive|cambiar red|chats|inbox/.test(txt)
      ) {
        lock(1400);
      }
    },
    true
  );

  window.addEventListener('apli_channel_changed', function () {
    lock(1400);
  });
  window.addEventListener('active_integration_channel_changed', function () {
    lock(1400);
  });

  var lastKey = '';
  setInterval(function () {
    try {
      var k =
        new URLSearchParams(location.search).get('integrationSelectedKey') ||
        localStorage.getItem('activeIntegrationKey') ||
        '';
      if (k && k !== lastKey) {
        if (lastKey) lock(1400);
        lastKey = k;
      }
    } catch (e) {}
    if (Date.now() < lockUntil) {
      killFocus();
      scan();
    }
  }, 200);

  var seenSearch = false;
  var obs = new MutationObserver(function () {
    var has = !!document.querySelector('input[data-apli-chat-search="1"], input[placeholder*="Busca un chat"], input[placeholder*="Buscar correo"]');
    if (has && !seenSearch) {
      seenSearch = true;
      lock(1400);
    }
    scan();
  });

  function start() {
    scan();
    lock(1600);
    obs.observe(document.body, { childList: true, subtree: true });
    [80, 200, 400, 800, 1200, 1800].forEach(function (ms) {
      setTimeout(function () {
        scan();
        if (Date.now() < lockUntil) killFocus();
      }, ms);
    });
  }

  if (document.body) start();
  else document.addEventListener('DOMContentLoaded', start);
})();
