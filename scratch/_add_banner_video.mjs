import fs from 'fs';

const jsPath =
  'C:/Users/Marihuana/Downloads/Apli Chat/scratch/prod_deploy_popups_url/assets/catalog-templates.js';
let s = fs.readFileSync(jsPath, 'utf8');

if (!s.includes('function isBannerVideoUrl')) {
  s = s.replace(
    '  function ensurePublicBrandBanner() {',
    `  function isBannerVideoUrl(url) {
    var u = String(url || '').trim().toLowerCase();
    if (!u || u.indexOf('css:') === 0) return false;
    if (/\\.(mp4|webm|mov|m4v|ogg)(\\?|#|$)/i.test(u)) return true;
    if (u.indexOf('/videos/') !== -1) return true;
    return false;
  }

  function mountBannerMedia(host, url, storeName) {
    if (!host) return;
    host.querySelectorAll('video[data-apli-banner-video]').forEach(function (v) {
      v.remove();
    });
    if (isBannerVideoUrl(url)) {
      host.style.backgroundImage = 'none';
      host.style.backgroundColor = '#0a0a0a';
      var vid = document.createElement('video');
      vid.setAttribute('data-apli-banner-video', '1');
      vid.src = url;
      vid.autoplay = true;
      vid.muted = true;
      vid.loop = true;
      vid.playsInline = true;
      vid.setAttribute('playsinline', '');
      vid.preload = 'metadata';
      vid.style.cssText =
        'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:0;pointer-events:none';
      host.insertBefore(vid, host.firstChild);
      try {
        vid.play().catch(function () {});
      } catch (ePlay) {}
    } else {
      host.style.backgroundImage = 'url(' + url + ')';
      host.style.backgroundSize = 'cover';
      host.style.backgroundPosition = 'center';
    }
    host.style.display = 'flex';
    host.setAttribute('data-apli-brand-banner', '1');
    if (storeName) {
      var h1 = host.querySelector('h1');
      if (h1) h1.textContent = storeName;
    }
  }

  function ensurePublicBrandBanner() {`
  );
}

// Replace ensurePublicBrandBanner body to use mountBannerMedia
s = s.replace(
  /function ensurePublicBrandBanner\(\) \{[\s\S]*?\n  \}\n\n  function applyThemeToDocument/,
  `function ensurePublicBrandBanner() {
    if (!isPublicCatalogPage()) return;
    var brand = (publicCatalogCache && publicCatalogCache.brand) || {};
    var url = String(brand.backgroundUrl || '').trim();
    if (!url || url.indexOf('css:') === 0) return;
    var existing =
      document.querySelector('section[data-apli-brand-banner="1"]') ||
      document.querySelector('section.bg-cover.h-64, section.bg-cover.h-80, section.h-64.bg-cover, section.h-80.bg-cover');
    var name = normalizeStoreName(brand.name || cachedStoreName || '');
    if (existing) {
      mountBannerMedia(existing, url, name);
      return;
    }
    var nav = document.querySelector('nav.sticky') || document.querySelector('nav');
    var section = document.createElement('section');
    section.setAttribute('data-apli-brand-banner', '1');
    section.className = 'relative h-64 md:h-80 flex items-center justify-center bg-cover bg-center overflow-hidden';
    section.style.cssText =
      'position:relative;min-height:16rem;display:flex;align-items:center;justify-content:center;overflow:hidden;';
    section.innerHTML =
      '<div style="position:absolute;inset:0;background:linear-gradient(to bottom,rgba(0,0,0,.35),rgba(0,0,0,.45));pointer-events:none;z-index:1"></div>' +
      '<div style="position:relative;z-index:10;text-align:center;padding:0 1rem">' +
      '<h1 style="margin:0;font:700 clamp(2rem,6vw,3.5rem)/1.1 system-ui,sans-serif;color:#fff;letter-spacing:-0.02em;text-shadow:0 2px 12px rgba(0,0,0,.55)">' +
      (name || '') +
      '</h1></div>';
    mountBannerMedia(section, url, name);
    var products = document.getElementById('catalog-products');
    if (nav && nav.parentNode) {
      if (nav.nextSibling) nav.parentNode.insertBefore(section, nav.nextSibling);
      else nav.parentNode.appendChild(section);
    } else if (products && products.parentNode) {
      products.parentNode.insertBefore(section, products);
    } else {
      document.body.insertBefore(section, document.body.firstChild);
    }
  }

  function applyThemeToDocument`
);

// onUploadBanner: allow video
s = s.replace(
  /async function onUploadBanner\(file\) \{[\s\S]*?finally \{\s*busy = false;\s*\}\s*\}/,
  `async function onUploadBanner(file) {
    if (busy) return;
    var mime = String(file && file.type || '');
    var isImage = mime.indexOf('image/') === 0;
    var isVideo = mime.indexOf('video/') === 0 || /\\.(mp4|webm|mov|m4v)$/i.test(String(file && file.name || ''));
    if (!file || (!isImage && !isVideo)) {
      toast('Selecciona una imagen o un video corto', true);
      return;
    }
    if (isVideo && file.size > 40 * 1024 * 1024) {
      toast('El video supera 40 MB', true);
      return;
    }
    busy = true;
    try {
      var fd = new FormData();
      fd.append('file', file);
      var res = await fetch(API_BASE + '/catalog/upload-image', {
        method: 'POST',
        headers: apiHeaders(false),
        body: fd,
      });
      var data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Error al subir');
      var stored = data.media_path || data.url;
      await fetch(API_BASE + '/catalog/brand', {
        method: 'PUT',
        headers: apiHeaders(true),
        body: JSON.stringify({ backgroundUrl: stored }),
      });
      var layer = lastFromBtn && lastFromBtn.closest('.relative')
        ? lastFromBtn.closest('.relative').querySelector('.bg-cover, video, [data-apli-banner-video]')
        : document.querySelector('.bg-cover.bg-center, [data-apli-brand-banner]');
      var host = layer && layer.tagName === 'VIDEO' ? layer.parentElement : layer;
      if (host) mountBannerMedia(host, data.url || stored, '');
      closeModal();
      toast((isVideo ? 'Video' : 'Imagen') + ' del banner actualizado. Pulsa Publicar.');
    } catch (e) {
      toast((e && e.message) || 'Error al subir banner', true);
    } finally {
      busy = false;
    }
  }`
);

s = s.replace(
  "bannerFileInput.accept = 'image/*';",
  "bannerFileInput.accept = 'image/*,video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov';"
);

s = s.replace(
  /return t\.indexOf\('cambiar imagen'\) !== -1 \|\| t === 'imagen';/,
  "return t.indexOf('cambiar imagen') !== -1 || t.indexOf('imagen o video') !== -1 || t.indexOf('video del banner') !== -1 || t === 'imagen';"
);

s = s.replace(
  /Elige una plantilla y se guarda\. La imagen de fondo se cambia solo con el botón «Cambiar imagen» del banner\./,
  'Elige una plantilla y se guarda. El fondo (imagen o video corto) se cambia con «Cambiar imagen o video del banner».'
);

fs.writeFileSync(jsPath, s);
fs.copyFileSync(jsPath, 'C:/Users/Marihuana/Downloads/Apli Chat/dist/assets/catalog-templates.js');

try {
  new Function(s);
  console.log('js ok');
} catch (e) {
  console.log('SYNTAX', e.message);
}

const bust = Date.now();
for (const p of [
  'C:/Users/Marihuana/Downloads/Apli Chat/scratch/prod_deploy_popups_url/index.html',
  'C:/Users/Marihuana/Downloads/Apli Chat/dist/index.html',
]) {
  let h = fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, '');
  h = h.replace(/catalog-templates\.js\?v=\d+/g, 'catalog-templates.js?v=' + bust);
  fs.writeFileSync(p, h);
}
console.log('bust', bust, {
  hasHelper: s.includes('isBannerVideoUrl'),
  acceptOk: s.includes('video/mp4'),
});
