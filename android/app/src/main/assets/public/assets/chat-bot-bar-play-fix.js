/*! Apli Chat — ocultar barra mensajes instantáneos + bot (default oculto) */
(function () {
  if (window.__apliBotBarPlayFixV6) return;
  window.__apliBotBarPlayFixV6 = true;
  window.__apliBotBarPlayFixV5b = true;
  window.__apliBotBarPlayFixV5 = true;
  window.__apliBotBarPlayFixV4 = true;
  window.__apliBotBarPlayFixV3 = true;
  window.__apliBotBarPlayFixV2 = true;
  window.__apliBotBarPlayFixV1 = true;

  var STYLE_ID = 'apli-bot-bar-play-fix-css';
  var BTN_ID = 'apli-hide-bot-bar-btn';
  var HIDDEN_CLASS = 'apli-bot-bar-hidden';
  var LS_KEY = 'apli_bot_bar_visible';
  var manualPause = false;
  var busy = false;
  var lastPlayAt = 0;

  function userWantsVisible() {
    try {
      return localStorage.getItem(LS_KEY) === '1';
    } catch (e) {
      return false;
    }
  }

  function setUserWantsVisible(visible) {
    try {
      if (visible) localStorage.setItem(LS_KEY, '1');
      else localStorage.removeItem(LS_KEY);
    } catch (e) {}
  }

  /** Por defecto siempre oculta; solo se muestra si el usuario lo pidió a mano. */
  function applyHiddenState() {
    if (userWantsVisible()) {
      document.documentElement.classList.remove(HIDDEN_CLASS);
    } else {
      document.documentElement.classList.add(HIDDEN_CLASS);
    }
  }

  function ensureCss() {
    if (document.getElementById(STYLE_ID)) return;
    var s = document.createElement('style');
    s.id = STYLE_ID;
    s.textContent = [
      'html.theme-light .wa-bg{',
      '  opacity:0.55!important;background-color:#efeae2!important;',
      '  background-image:url("/FONCLARO.png")!important;background-repeat:repeat!important;',
      '  background-size:auto!important;filter:none!important;',
      '}',
      '@media (min-width:768px){',
      '  html.theme-light .wa-bg{',
      '    opacity:1!important;background-color:rgb(255 232 188 / 40%)!important;',
      '    background-image:none!important;filter:none!important;',
      '  }',
      '  html.theme-light [style*="FONCLARO"]{',
      '    background-image:none!important;background-color:rgb(255 232 188 / 40%)!important;',
      '  }',
      '}',
      'html.' + HIDDEN_CLASS + ' [data-apli-bot-bar="1"]{display:none!important;}',
      '#' + BTN_ID + '{',
      '  flex-shrink:0!important;width:42px!important;height:42px!important;min-width:42px!important;',
      '  border-radius:9999px!important;border:1px solid #d1d7db!important;',
      '  background:#fff!important;color:#54656f!important;',
      '  display:inline-flex!important;align-items:center!important;justify-content:center!important;',
      '  cursor:pointer!important;margin:0 6px 0 0!important;padding:0!important;',
      '  position:relative!important;z-index:50!important;',
      '}',
      '#' + BTN_ID + ':hover{color:#25d366!important;background:#f0f2f5!important;}',
      'html.theme-dark #' + BTN_ID + ',html:not(.theme-light) #' + BTN_ID + '{',
      '  background:#1f2c34!important;border-color:#2a3942!important;color:#aebac1!important;',
      '}',
      'html.theme-dark #' + BTN_ID + ':hover,html:not(.theme-light) #' + BTN_ID + ':hover{',
      '  color:#25d366!important;background:#2a3942!important;',
      '}',
    ].join('');
    document.head.appendChild(s);
  }

  function findPill() {
    return (
      document.querySelector('.wa-input-pill') ||
      document.querySelector('[class*="wa-input-pill"]') ||
      null
    );
  }

  function findComposerRow() {
    var pill = findPill();
    if (pill && pill.parentElement) return pill.parentElement;

    var all = document.querySelectorAll('[placeholder], [data-placeholder], [contenteditable="true"]');
    for (var i = 0; i < all.length; i++) {
      var ph = String(
        all[i].getAttribute('placeholder') || all[i].getAttribute('data-placeholder') || ''
      ).toLowerCase();
      if (ph.indexOf('mensaje') === -1) continue;
      var p = all[i].parentElement;
      for (var k = 0; k < 8 && p; k++) {
        var cls = p.getAttribute('class') || '';
        if (cls.indexOf('flex') !== -1 && p.querySelector('.wa-mic-btn, [class*="wa-mic"], button')) {
          if (p.querySelector('.wa-mic-btn, [class*="wa-mic"]') || p.querySelectorAll('button').length >= 2) {
            return p;
          }
        }
        p = p.parentElement;
      }
    }
    return null;
  }

  function findBotBar() {
    var marked = document.querySelector('[data-apli-bot-bar="1"]');
    if (marked) return marked;

    var buttons = document.querySelectorAll('button');
    for (var i = 0; i < buttons.length; i++) {
      var t = String(buttons[i].textContent || '').replace(/\s+/g, ' ').trim().toUpperCase();
      if (t.indexOf('BOT ACTIVO') === -1 && t.indexOf('BOT PAUSADO') === -1) continue;
      var el = buttons[i];
      for (var d = 0; d < 12 && el; d++) {
        var cls = el.getAttribute('class') || '';
        if (cls.indexOf('border-t') !== -1) return el;
        el = el.parentElement;
      }
    }
    var divs = document.querySelectorAll('div');
    for (var j = 0; j < divs.length; j++) {
      var cls2 = divs[j].getAttribute('class') || '';
      if (cls2.indexOf('border-t') === -1) continue;
      var tx = String(divs[j].textContent || '').toUpperCase();
      if (
        (tx.indexOf('AYUDA') !== -1 || tx.indexOf('GRACIAS') !== -1) &&
        (tx.indexOf('BOT ACTIVO') !== -1 || tx.indexOf('BOT PAUSADO') !== -1 || tx.indexOf('+') !== -1)
      ) {
        return divs[j];
      }
    }
    for (var k = 0; k < divs.length; k++) {
      var cls3 = divs[k].getAttribute('class') || '';
      if (cls3.indexOf('border-t') === -1) continue;
      var tx2 = String(divs[k].textContent || '').toUpperCase();
      if (tx2.indexOf('AYUDA') !== -1 || tx2.indexOf('GRACIAS') !== -1) return divs[k];
    }
    return null;
  }

  function chevronSvg(hidden) {
    return (
      '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' +
      (hidden
        ? '<polyline points="18 15 12 9 6 15"></polyline>'
        : '<polyline points="6 9 12 15 18 9"></polyline>') +
      '</svg>'
    );
  }

  function syncBtn(btn) {
    var hidden = document.documentElement.classList.contains(HIDDEN_CLASS);
    btn.title = hidden
      ? 'Mostrar mensajes instantáneos y bot'
      : 'Ocultar mensajes instantáneos y bot';
    btn.setAttribute('aria-label', btn.title);
    btn.setAttribute('aria-expanded', hidden ? 'false' : 'true');
    btn.innerHTML = chevronSvg(hidden);
  }

  function ensureToggle() {
    var row = findComposerRow();
    var pill = findPill();
    if (!row) return;

    var btn = document.getElementById(BTN_ID);
    if (!btn) {
      btn = document.createElement('button');
      btn.id = BTN_ID;
      btn.type = 'button';
      syncBtn(btn);
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        var nextVisible = document.documentElement.classList.contains(HIDDEN_CLASS);
        setUserWantsVisible(nextVisible);
        applyHiddenState();
        syncBtn(btn);
      });
    } else {
      syncBtn(btn);
    }

    var anchor = pill || row.firstChild;
    if (pill && btn.parentElement === row && btn.nextSibling === pill) return;
    if (anchor) row.insertBefore(btn, anchor);
    else row.insertBefore(btn, row.firstChild);
  }

  function markBotBar() {
    var bar = findBotBar();
    if (bar && bar.getAttribute('data-apli-bot-bar') !== '1') {
      bar.setAttribute('data-apli-bot-bar', '1');
    }
  }

  function forcePlay() {
    if (manualPause) return;
    if (Date.now() - lastPlayAt < 4000) return;
    var buttons = document.querySelectorAll('button');
    for (var i = 0; i < buttons.length; i++) {
      var t = String(buttons[i].textContent || '').replace(/\s+/g, ' ').trim().toUpperCase();
      if (t.indexOf('BOT PAUSADO') === -1) continue;
      lastPlayAt = Date.now();
      try {
        buttons[i].click();
      } catch (e) {}
      return;
    }
  }

  document.addEventListener(
    'click',
    function (e) {
      var btn = e.target && e.target.closest ? e.target.closest('button') : null;
      if (!btn || btn.id === BTN_ID) return;
      var t = String(btn.textContent || '').replace(/\s+/g, ' ').trim().toUpperCase();
      if (t.indexOf('BOT ACTIVO') !== -1) manualPause = true;
      else if (t.indexOf('BOT PAUSADO') !== -1) manualPause = false;
    },
    true
  );

  function tick() {
    if (busy) return;
    busy = true;
    try {
      ensureCss();
      applyHiddenState();
      markBotBar();
      ensureToggle();
      forcePlay();
    } catch (e) {
    } finally {
      busy = false;
    }
  }

  function boot() {
    ensureCss();
    applyHiddenState();
    tick();
    setInterval(tick, 800);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
