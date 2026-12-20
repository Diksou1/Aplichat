/*! Abre la foto del avatar grande (perfil del contacto) a pantalla completa. */
(function () {
  if (window.__apliAvatarFullscreenV2) return;
  window.__apliAvatarFullscreenV2 = true;

  var overlay = null;

  function close() {
    if (overlay) {
      overlay.remove();
      overlay = null;
    }
    document.removeEventListener('keydown', onKey);
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(function () {});
    }
  }

  function onKey(ev) {
    if (ev.key === 'Escape') close();
  }

  function open(src, alt) {
    close();
    overlay = document.createElement('div');
    overlay.setAttribute('data-apli-avatar-fs', '1');
    overlay.style.cssText =
      'position:fixed;inset:0;z-index:2147483000;width:100vw;height:100vh;background:#000;display:flex;align-items:center;justify-content:center;margin:0;padding:0;cursor:zoom-out;';

    var img = document.createElement('img');
    img.src = src;
    img.alt = alt || '';
    img.style.setProperty('width', '100vw', 'important');
    img.style.setProperty('height', '100vh', 'important');
    img.style.setProperty('max-width', '100vw', 'important');
    img.style.setProperty('max-height', '100vh', 'important');
    img.style.setProperty('object-fit', 'contain', 'important');
    img.style.setProperty('border-radius', '0', 'important');
    img.style.cursor = 'default';
    img.addEventListener('click', function (ev) {
      ev.stopPropagation();
    });

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.setAttribute('aria-label', 'Cerrar');
    btn.textContent = '×';
    btn.style.cssText =
      'position:absolute;top:16px;right:16px;width:48px;height:48px;border:0;border-radius:999px;background:rgba(255,255,255,.2);color:#fff;font-size:32px;line-height:1;cursor:pointer;z-index:2;';
    btn.addEventListener('click', function (ev) {
      ev.stopPropagation();
      close();
    });

    overlay.appendChild(img);
    overlay.appendChild(btn);
    overlay.addEventListener('click', close);
    document.body.appendChild(overlay);
    document.addEventListener('keydown', onKey);
    if (overlay.requestFullscreen) {
      overlay.requestFullscreen().catch(function () {});
    }
  }

  function photoFrom(node) {
    if (!node) return null;
    if (node.tagName === 'IMG') return node;
    return node.querySelector('img');
  }

  document.addEventListener(
    'click',
    function (ev) {
      var t = ev.target;
      if (!t || !t.closest) return;
      if (t.closest('[data-apli-avatar-fs]')) return;
      var box = t.closest('.w-56.h-56');
      if (!box) return;
      var photo = photoFrom(box);
      if (!photo) return;
      var src = photo.currentSrc || photo.getAttribute('src') || '';
      if (!src || src === 'null' || src === 'undefined') return;
      if (/\bopacity-0\b/.test(photo.className || '')) return;
      ev.preventDefault();
      ev.stopPropagation();
      open(src, photo.getAttribute('alt') || '');
    },
    true
  );

  var style = document.createElement('style');
  style.textContent = '.w-56.h-56{cursor:zoom-in;}';
  document.head.appendChild(style);
})();
