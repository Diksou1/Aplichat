/*! Apli Chat — URLs largas: no ensanchan el chat (V4) + tarjetas cobro */
(function () {
  if (window.__apliChatPayUrlFixV4) return;
  window.__apliChatPayUrlFixV4 = true;
  window.__apliChatPayUrlFixV3 = true;
  window.__apliChatPayUrlFixV2 = true;
  window.__apliChatPayUrlFixV1 = true;

  var STYLE_ID = 'apli-chat-pay-url-fix-css';
  var MARK = 'data-apli-pay-card';
  var SHORT = 'data-apli-url-short';

  function ensureCss() {
    var old = document.getElementById(STYLE_ID);
    if (old) old.remove();
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = [
      /* URLs / texto largo: partir dentro de la burbuja, sin estirar el chat */
      'a[href^="http"], a[href^="https"], a.url-link {',
      '  overflow-wrap:anywhere!important;word-break:break-all!important;',
      '  max-width:100%!important;box-sizing:border-box!important;',
      '}',
      '.message, span.message, span.whitespace-pre-wrap {',
      '  overflow-wrap:anywhere!important;word-break:break-word!important;',
      '  max-width:100%!important;min-width:0!important;',
      '}',
      /* Solo tarjeta de pago */
      '[' + MARK + ']{display:block;width:min(100%,280px);max-width:280px;min-width:0;padding:4px 2px 2px;box-sizing:border-box;}',
      '[' + MARK + '] .apli-pay-card-title{font-size:15px;font-weight:600;line-height:1.25;margin:0 0 8px;color:inherit;word-break:normal;overflow-wrap:break-word;}',
      '[' + MARK + '] .apli-pay-card-btn{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;margin:0;padding:11px 12px;border:0;border-top:1px solid rgba(255,255,255,.12);background:transparent;cursor:pointer;font:600 15px/1.2 system-ui,sans-serif;color:#00e676;text-decoration:none;box-sizing:border-box;word-break:normal;}',
      'html.theme-light [' + MARK + '] .apli-pay-card-btn{color:#258145;border-top-color:rgba(0,0,0,.08);}',
      '[' + MARK + '] .apli-pay-card-btn:hover{background:rgba(0,0,0,.06);}',
    ].join('');
    document.head.appendChild(style);
  }

  /** Acorta el texto visible de URLs largas (el href se mantiene). */
  function shortenLongLinks() {
    var links = document.querySelectorAll('a[href^="http"], a[href^="https"]');
    for (var i = 0; i < links.length; i++) {
      var a = links[i];
      if (!a || a.getAttribute(SHORT) === '1') continue;
      if (a.closest('[' + MARK + ']')) continue;
      var href = a.getAttribute('href') || '';
      var text = String(a.textContent || '').trim();
      if (text.length < 42) continue;
      if (!/^https?:\/\//i.test(text) && text.indexOf('/') === -1) continue;
      var short = text;
      try {
        var u = new URL(href);
        short = u.hostname.replace(/^www\./, '') + '/…';
      } catch (e) {
        short = text.slice(0, 28) + '…';
      }
      a.textContent = short;
      a.setAttribute('title', href);
      a.setAttribute(SHORT, '1');
    }
  }

  function extractPay(text) {
    var raw = String(text || '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
    if (!raw || raw.length < 50) return null;
    var hasCobros = /sistema-cobros/i.test(raw) || /\/api\/public\/pay\//i.test(raw) || /\?d=[A-Za-z0-9_-]{80,}/.test(raw);
    var hasPagar = /Pagar\s+en\s+/i.test(raw);
    if (!hasCobros && !(hasPagar && raw.length > 200)) return null;
    var urlMatch = raw.match(/https?:\/\/[^\s<>"']+/i);
    if (!urlMatch) return null;
    var url = urlMatch[0].replace(/[.,;:!?)]+$/, '');
    if (url.length < 80 && !/sistema-cobros|\/api\/public\/pay\//i.test(url)) return null;
    var titleMatch = raw.match(/Pagar\s+en\s+([^:\n]+)/i);
    var title = titleMatch ? ('Pagar en ' + titleMatch[1].trim()) : 'Pagar';
    return { title: title.slice(0, 40), url: url };
  }

  function isMsgBubble(el) {
    if (!el || el.nodeType !== 1) return false;
    var c = el.getAttribute('class') || '';
    return (
      c.indexOf('bg-[rgb(20,77,55)]') !== -1 ||
      c.indexOf('bg-[rgb(36,38,38)]') !== -1 ||
      c.indexOf('bg-[#144d37]') !== -1
    );
  }

  function findBubble(from) {
    var el = from;
    for (var i = 0; i < 8 && el; i++) {
      if (isMsgBubble(el)) return el;
      el = el.parentElement;
    }
    return null;
  }

  function buildCard(info) {
    var wrap = document.createElement('div');
    wrap.setAttribute(MARK, '1');
    wrap.innerHTML =
      '<div class="apli-pay-card-title"></div>' +
      '<a class="apli-pay-card-btn" target="_blank" rel="noopener noreferrer"><span></span></a>';
    wrap.querySelector('.apli-pay-card-title').textContent = info.title;
    var a = wrap.querySelector('a');
    a.href = info.url;
    a.querySelector('span').textContent = info.title.slice(0, 20);
    a.addEventListener('click', function (e) {
      e.stopPropagation();
    });
    return wrap;
  }

  function convertBubble(bubble) {
    if (!bubble || bubble.getAttribute(MARK + '-done') === '1') return;
    if (bubble.querySelector('[' + MARK + ']')) {
      bubble.setAttribute(MARK + '-done', '1');
      return;
    }
    var text = String(bubble.innerText || bubble.textContent || '');
    var info = extractPay(text);
    if (!info) {
      var a = bubble.querySelector('a[href*="sistema-cobros"],a[data-url*="sistema-cobros"],a[href*="public/pay"]');
      if (a) {
        info = {
          title: 'Pagar',
          url: a.getAttribute('data-url') || a.getAttribute('href'),
        };
        var tm = text.match(/Pagar\s+en\s+[^\n:]+/i);
        if (tm) info.title = tm[0].trim().slice(0, 40);
      }
    }
    if (!info || !info.url) return;

    var host =
      bubble.querySelector('.message') ||
      bubble.querySelector('span.whitespace-pre-wrap') ||
      bubble.querySelector('[class*="leading"]') ||
      bubble;
    try {
      host.innerHTML = '';
      host.appendChild(buildCard(info));
    } catch (e) {
      return;
    }
    bubble.setAttribute(MARK + '-done', '1');
  }

  function scan() {
    ensureCss();
    shortenLongLinks();
    document.querySelectorAll('a[href*="sistema-cobros"],a[data-url*="sistema-cobros"],a[href*="/api/public/pay/"]').forEach(function (a) {
      var b = findBubble(a);
      if (b) convertBubble(b);
    });
  }

  var scheduled = null;
  function schedule() {
    if (scheduled) return;
    scheduled = setTimeout(function () {
      scheduled = null;
      try {
        scan();
      } catch (e) {}
    }, 120);
  }

  function boot() {
    ensureCss();
    scan();
    new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
    setInterval(scan, 2500);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
