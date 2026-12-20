/**
 * V6 — El teclado al abrir un chat lo causa .message-input (contentEditable),
 * no (solo) el buscador. Bloquea foco del compositor hasta toque real.
 */
(function () {
  if (window.__apliNoAutoKbV6) return;
  window.__apliNoAutoKbV6 = true;

  var lockUntil = Date.now() + 1200;
  var msgArmed = false;
  var seenMsg = false;

  function isMsg(el) {
    if (!el) return false;
    if (el.classList && el.classList.contains('message-input')) return true;
    return !!(el.getAttribute && el.getAttribute('contenteditable') === 'true' && el.closest && el.closest('.input-wrapper'));
  }

  function isSearch(el) {
    if (!el || el.tagName !== 'INPUT') return false;
    var ph = String(el.getAttribute('placeholder') || '');
    return /Busca un chat|Buscar correo|Busca un nombre|Buscar un nombre/.test(ph);
  }

  function lock(ms) {
    lockUntil = Date.now() + (ms || 1000);
    msgArmed = false;
    document.querySelectorAll('[data-apli-msg-cover="1"]').forEach(function (c) {
      c.style.display = 'block';
    });
    kill();
    coverAll();
  }

  function kill() {
    var a = document.activeElement;
    if (isSearch(a) || (isMsg(a) && !msgArmed)) {
      try {
        a.blur();
      } catch (e) {}
    }
  }

  function coverAll() {
    document.querySelectorAll('.message-input').forEach(function (el) {
      var wrap = el.closest('.input-wrapper') || el.parentElement;
      if (!wrap) return;
      if (!wrap.style.position || wrap.style.position === 'static') wrap.style.position = 'relative';
      var cover = wrap.querySelector('[data-apli-msg-cover="1"]');
      if (!cover) {
        cover = document.createElement('button');
        cover.type = 'button';
        cover.setAttribute('data-apli-msg-cover', '1');
        cover.setAttribute('aria-label', 'Escribir mensaje');
        cover.style.cssText =
          'position:absolute;inset:0;z-index:6;border:0;padding:0;margin:0;background:transparent;cursor:text;width:100%;height:100%;';
        (function (target, btn) {
          btn.addEventListener(
            'click',
            function (ev) {
              ev.preventDefault();
              ev.stopPropagation();
              if (Date.now() < lockUntil) return;
              msgArmed = true;
              btn.style.display = 'none';
              try {
                target.focus();
              } catch (e) {}
            },
            true
          );
        })(el, cover);
        wrap.appendChild(cover);
      }
      if (!msgArmed) cover.style.display = 'block';
    });
  }

  document.addEventListener(
    'focusin',
    function (ev) {
      var el = ev.target;
      if (isSearch(el)) {
        try {
          el.blur();
        } catch (e) {}
        return;
      }
      if (!isMsg(el)) return;
      if (msgArmed && Date.now() >= lockUntil) return;
      try {
        el.blur();
      } catch (e2) {}
      coverAll();
      setTimeout(kill, 0);
      setTimeout(kill, 100);
    },
    true
  );

  window.addEventListener('chat_open_state_changed', function (ev) {
    try {
      if (ev.detail && ev.detail.isOpen) lock(1100);
      else {
        msgArmed = false;
      }
    } catch (e) {}
  });

  window.addEventListener('apli_channel_changed', function () {
    lock(1100);
  });
  window.addEventListener('active_integration_channel_changed', function () {
    lock(1100);
  });

  var obs = new MutationObserver(function () {
    var has = !!document.querySelector('.message-input');
    if (has && !seenMsg) {
      seenMsg = true;
      lock(1100);
    }
    if (!has) seenMsg = false;
    coverAll();
    if (Date.now() < lockUntil) kill();
  });

  function start() {
    coverAll();
    lock(1200);
    obs.observe(document.body, { childList: true, subtree: true });
    setInterval(function () {
      if (Date.now() < lockUntil) {
        kill();
        coverAll();
      }
    }, 180);
  }

  if (document.body) start();
  else document.addEventListener('DOMContentLoaded', start);
})();
