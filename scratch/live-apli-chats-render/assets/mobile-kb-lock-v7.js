/**
 * V7 — al armar mensaje/búsqueda llama __apliArmKb; al lock, __apliDisarmKb.
 */
(function () {
  if (window.__apliNoAutoKbV7) return;
  window.__apliNoAutoKbV7 = true;

  var lockUntil = Date.now() + 1200;
  var msgArmed = false;
  var seenMsg = false;

  function armKb() {
    try {
      window.__apliArmKb && window.__apliArmKb();
    } catch (e) {}
  }
  function disarmKb() {
    try {
      window.__apliDisarmKb && window.__apliDisarmKb();
    } catch (e) {}
  }

  function isMsg(el) {
    if (!el) return false;
    if (el.classList && el.classList.contains('message-input')) return true;
    return !!(el.getAttribute && el.getAttribute('contenteditable') === 'true' && el.closest && el.closest('.input-wrapper'));
  }

  function lock(ms) {
    lockUntil = Date.now() + (ms || 1000);
    msgArmed = false;
    disarmKb();
    document.querySelectorAll('[data-apli-msg-cover="1"]').forEach(function (c) {
      c.style.display = 'block';
    });
    kill();
    coverAll();
  }

  function isSearch(el) {
    if (!el || el.tagName !== 'INPUT') return false;
    var ph = String(el.getAttribute('placeholder') || '');
    return /Busca un chat|Buscar correo|Busca un nombre|Buscar un nombre/i.test(ph);
  }

  function isExempt(el) {
    if (!el || !el.tagName) return false;
    var type = String(el.getAttribute && el.getAttribute('type') || '').toLowerCase();
    if (type === 'date' || type === 'time' || type === 'datetime-local' || type === 'file') return true;
    if (el.id && String(el.id).indexOf('asp-') === 0) return true;
    if (el.id === 'apli-setup-id') return true;
    try {
      if (el.closest && (el.closest('#apli-social-publish-root') || el.closest('.asp-panel') || el.closest('.asp-body'))) return true;
    } catch (e) {}
    return false;
  }

  function armIfSearch(ev) {
    var t = ev && ev.target;
    if (!t) return;
    try {
      var inp = t.tagName === 'INPUT' ? t : (t.closest ? t.closest('input') : null);
      if (isSearch(inp)) armKb();
    } catch (e) {}
  }

  function kill() {
    var a = document.activeElement;
    if (!window.__apliAllowKb && a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.isContentEditable)) {
      if (isExempt(a)) return;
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
              armKb();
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

  document.addEventListener('pointerdown', armIfSearch, true);
  document.addEventListener('mousedown', armIfSearch, true);
  document.addEventListener('touchstart', armIfSearch, true);

  document.addEventListener(
    'focusin',
    function (ev) {
      if (window.__apliAllowKb) return;
      var el = ev.target;
      if (!el) return;
      if (isExempt(el)) return;
      if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable) {
        try {
          el.blur();
        } catch (e) {}
        setTimeout(kill, 0);
      }
    },
    true
  );

  window.addEventListener('chat_open_state_changed', function (ev) {
    try {
      if (ev.detail && ev.detail.isOpen) lock(1100);
      else {
        msgArmed = false;
        disarmKb();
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
      if (Date.now() < lockUntil || !window.__apliAllowKb) {
        kill();
        coverAll();
      }
    }, 180);
  }

  if (document.body) start();
  else document.addEventListener('DOMContentLoaded', start);
})();
