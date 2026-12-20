/*! Apli Chat — network picker + Instagram publish (body portal, inline styles) */
(function () {
  if (window.__apliChannelUiFix) return;
  window.__apliChannelUiFix = true;

  var ROOT_ID = 'apli-network-picker-root';
  var Z = 2147483000;

  var CHANNELS = [
    { key: 'whatsapp', name: 'WhatsApp', color: '#25D366' },
    { key: 'instagram', name: 'Instagram', color: '#E4405F' },
    { key: 'messenger', name: 'Messenger', color: '#0084FF' },
    { key: 'telegram', name: 'Telegram', color: '#26A5E4' },
    { key: 'tiktok', name: 'TikTok', color: '#FE2C55' },
    { key: 'sms', name: 'SMS', color: '#F22F46' },
    { key: 'email', name: 'Gmail', color: '#EA4335' },
    { key: 'leeme', name: 'Chatlive', color: '#8B5CF6' },
  ];

  var open = false;

  function currentChannel() {
    try {
      var p = new URLSearchParams(window.location.search);
      var u = p.get('integrationSelectedKey');
      if (u) return u.toLowerCase();
    } catch (e) {}
    try {
      var ls = localStorage.getItem('integrationSelectedKey') || localStorage.getItem('activeIntegrationKey');
      if (ls) return ls.toLowerCase();
    } catch (e2) {}
    return 'instagram';
  }

  function selectChannel(key) {
    key = String(key || '').toLowerCase();
    try {
      localStorage.setItem('activeIntegrationKey', key);
      localStorage.setItem('integrationSelectedKey', key);
    } catch (e) {}
    try {
      var url = new URL(window.location.href);
      url.searchParams.set('integrationSelectedKey', key);
      window.history.replaceState({}, '', url.toString());
    } catch (e2) {}
    try {
      window.dispatchEvent(
        new CustomEvent('active_integration_channel_changed', { detail: { selectedKey: key, key: key } })
      );
    } catch (e3) {}
    closeSocialPublish();
    closePicker();
  }

  function isNetworkSwitcherButton(target) {
    if (!target || !target.closest) return false;
    if (target.closest('#' + ROOT_ID)) return true;
    var modal = target.closest('.fixed');
    if (modal) {
      var headings = modal.querySelectorAll('p');
      for (var i = 0; i < headings.length; i++) {
        if (/cambiar red/i.test(headings[i].textContent || '')) return true;
      }
    }
    return false;
  }

  function closeSocialPublish() {
    try {
      if (window.ApliSocialPublish && typeof window.ApliSocialPublish.close === 'function') {
        window.ApliSocialPublish.close();
      }
    } catch (e) {}
  }

  function openSocialPublish(channel) {
    channel = String(channel || currentChannel()).toLowerCase();
    if (channel !== 'instagram' && channel !== 'messenger' && channel !== 'tiktok') channel = 'instagram';
    try {
      window.dispatchEvent(new CustomEvent('open_social_publish', { detail: { channel: channel } }));
    } catch (e) {}
    try {
      if (window.ApliSocialPublish && typeof window.ApliSocialPublish.open === 'function') {
        window.ApliSocialPublish.open(channel);
      }
    } catch (e2) {}
  }

  function renderPicker() {
    var root = document.getElementById(ROOT_ID);
    if (!open) {
      if (root) root.remove();
      return;
    }
    if (!root) {
      root = document.createElement('div');
      root.id = ROOT_ID;
      document.body.appendChild(root);
    }

    var active = currentChannel();
    var items = CHANNELS.map(function (ch) {
      var sel = ch.key === active;
      return (
        '<button type="button" data-ch="' +
        ch.key +
        '" style="display:flex;align-items:center;gap:12px;width:100%;padding:12px 16px;border:none;background:' +
        (sel ? '#f0f2f5' : '#fff') +
        ';cursor:pointer;text-align:left;border-left:4px solid ' +
        ch.color +
        '">' +
        '<span style="width:10px;height:10px;border-radius:999px;background:' +
        ch.color +
        ';flex-shrink:0"></span>' +
        '<span style="font-size:15px;font-weight:700;color:' +
        (ch.key === 'whatsapp' ? '#111b21' : ch.color) +
        '">' +
        ch.name +
        '</span></button>'
      );
    }).join('');

    root.innerHTML =
      '<div data-backdrop="1" style="position:fixed;inset:0;z-index:' +
      Z +
      ';background:rgba(0,0,0,.45)"></div>' +
      '<div style="position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:' +
      (Z + 1) +
      ';background:#fff;border:1px solid #e9edef;border-radius:16px;box-shadow:0 20px 60px rgba(0,0,0,.25);min-width:300px;max-width:92vw;overflow:hidden;font-family:system-ui,sans-serif">' +
      '<p style="margin:0;padding:14px 16px 8px;font-size:11px;font-weight:900;letter-spacing:.12em;text-transform:uppercase;color:#8696a0">Cambiar red</p>' +
      items +
      '</div>';

    root.querySelector('[data-backdrop="1"]').onclick = closePicker;
    root.querySelectorAll('button[data-ch]').forEach(function (btn) {
      btn.onclick = function () {
        selectChannel(btn.getAttribute('data-ch'));
      };
    });
  }

  function openPicker() {
    open = true;
    renderPicker();
  }

  function closePicker() {
    open = false;
    renderPicker();
  }

  window.ApliOpenNetworkPicker = openPicker;
  window.addEventListener('open_network_picker', openPicker);

  /* Botón de color INSTAGRAM / FACEBOOK / TIKTOK en el menú ⋮
     (publicaciones + bot de comentarios). El bundle prod no lo renderiza. */
  var SOCIAL_BTN_ATTR = 'data-apli-social-publish-btn';

  function socialMetaForChannel(ch) {
    ch = String(ch || '').toLowerCase();
    if (ch === 'instagram') return { channel: 'instagram', label: 'INSTAGRAM', color: '#E4405F' };
    if (ch === 'messenger') return { channel: 'messenger', label: 'FACEBOOK', color: '#0084FF' };
    if (ch === 'tiktok') return { channel: 'tiktok', label: 'TIKTOK', color: '#FE2C55' };
    return null;
  }

  function isHeaderToolsMenu(el) {
    if (!el || el.nodeType !== 1) return false;
    var text = (el.textContent || '').replace(/\s+/g, ' ');
    if (!/Cerrar sesi/i.test(text)) return false;
    if (!/Herramientas|Popups|Cat/i.test(text)) return false;
    var cls = el.className || '';
    return /absolute|z-\[50\]|min-w-\[240px\]|shadow/.test(cls) || el.querySelector('button') != null;
  }

  function findHeaderMenus() {
    var out = [];
    var nodes = document.querySelectorAll('div.absolute, div[class*="z-[50]"], div[class*="min-w-[240px]"]');
    for (var i = 0; i < nodes.length; i++) {
      if (isHeaderToolsMenu(nodes[i])) out.push(nodes[i]);
    }
    return out;
  }

  function closeHeaderMenuNear(btn) {
    try {
      var menu = btn && btn.parentElement;
      var wrap = menu && menu.parentElement;
      var backdrop = wrap && wrap.querySelector('.fixed.inset-0, [class*="fixed"][class*="inset-0"]');
      if (backdrop) backdrop.click();
    } catch (e) {}
  }

  function injectSocialPublishButton() {
    var meta = socialMetaForChannel(currentChannel());
    var existing = document.querySelectorAll('[' + SOCIAL_BTN_ATTR + ']');
    if (!meta) {
      for (var r = 0; r < existing.length; r++) existing[r].remove();
      return;
    }
    var menus = findHeaderMenus();
    for (var m = 0; m < menus.length; m++) {
      var menu = menus[m];
      if (menu.querySelector('[' + SOCIAL_BTN_ATTR + ']')) continue;
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.setAttribute(SOCIAL_BTN_ATTR, meta.channel);
      btn.textContent = meta.label;
      btn.style.cssText =
        'display:block;width:100%;padding:10px 16px;text-align:left;font-size:11px;font-weight:900;' +
        'letter-spacing:0.12em;text-transform:uppercase;color:#fff;border:none;' +
        'border-bottom:1px solid rgba(0,0,0,0.1);cursor:pointer;background:' +
        meta.color;
      btn.addEventListener('click', function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        openSocialPublish(meta.channel);
        closeHeaderMenuNear(btn);
      });
      var first = menu.firstElementChild;
      if (first) menu.insertBefore(btn, first);
      else menu.appendChild(btn);
    }
  }

  var injectTimer = null;
  function scheduleInjectSocialBtn() {
    if (injectTimer) clearTimeout(injectTimer);
    injectTimer = setTimeout(function () {
      injectTimer = null;
      injectSocialPublishButton();
    }, 40);
  }

  try {
    var mo = new MutationObserver(scheduleInjectSocialBtn);
    mo.observe(document.documentElement, { childList: true, subtree: true });
  } catch (eMo) {}

  document.addEventListener(
    'click',
    function (e) {
      var t = e.target;
      if (!t || !t.closest) return;

      var publishBtn = t.closest('button');
      if (publishBtn && !isNetworkSwitcherButton(publishBtn)) {
        var label = (publishBtn.textContent || '').trim().toUpperCase();
        if (label === 'INSTAGRAM' || publishBtn.getAttribute(SOCIAL_BTN_ATTR) === 'instagram') {
          e.preventDefault();
          e.stopPropagation();
          openSocialPublish('instagram');
          closeHeaderMenuNear(publishBtn);
          return;
        }
        if (label === 'FACEBOOK' || publishBtn.getAttribute(SOCIAL_BTN_ATTR) === 'messenger') {
          e.preventDefault();
          e.stopPropagation();
          openSocialPublish('messenger');
          closeHeaderMenuNear(publishBtn);
          return;
        }
        if (label === 'TIKTOK' || publishBtn.getAttribute(SOCIAL_BTN_ATTR) === 'tiktok') {
          e.preventDefault();
          e.stopPropagation();
          openSocialPublish('tiktok');
          closeHeaderMenuNear(publishBtn);
          return;
        }
        // Al abrir el menú ⋮, inyectar el botón de la red
        scheduleInjectSocialBtn();
      }

      var changeBtn = t.closest('[aria-label="Cambiar red"]');
      if (changeBtn) {
        e.preventDefault();
        e.stopPropagation();
        openPicker();
        return;
      }

      var menuBtn = t.closest('button');
      if (menuBtn) {
        var menuText = (menuBtn.textContent || '').replace(/\s+/g, ' ').trim();
        // Catálogo: NO interceptar. El handler de React abre el panel interno.
        // Antes se disparaba open_catalog → App lo mandaba a Settings (foco perdido).
        if (menuText === 'Popups') {
          e.preventDefault();
          e.stopPropagation();
          try {
            window.dispatchEvent(new CustomEvent('open_popups'));
          } catch (err2) {}
          return;
        }
      }

      var h2 = t.closest('h2');
      if (h2 && /instagram/i.test(h2.textContent || '') && h2.closest('.text-center')) {
        e.preventDefault();
        e.stopPropagation();
        openPicker();
      }
    },
    true
  );
})();
