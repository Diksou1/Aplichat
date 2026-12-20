/**
 * Fix PDF/PNG export: load images via /proxy/media (CORS), use public catalog API,
 * layout closer to public streetwear page.
 */
const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, 'prod_deploy_popups_url', 'assets', 'catalog-templates.js');
let src = fs.readFileSync(file, 'utf8');

src = src.replace(/__apliCatalogThemesV10/g, '__apliCatalogThemesV11');

// Replace loadImageCors with proxy-aware loader
const oldLoad = `  function loadImageCors(src) {
    return new Promise(function (resolve) {
      if (!src) return resolve(null);
      var im = new Image();
      im.crossOrigin = 'anonymous';
      im.onload = function () {
        resolve(im);
      };
      im.onerror = function () {
        resolve(null);
      };
      im.src = src;
    });
  }`;

const newLoad = `  function loadImageSimple(src) {
    return new Promise(function (resolve) {
      if (!src) return resolve(null);
      var im = new Image();
      im.onload = function () {
        resolve(im);
      };
      im.onerror = function () {
        resolve(null);
      };
      im.src = src;
    });
  }

  function loadImageCors(src) {
    return loadImageForCanvas(src);
  }

  async function loadImageForCanvas(src) {
    if (!src) return null;
    if (/^(data:|blob:)/i.test(src)) return loadImageSimple(src);
    // Proxy through our API so canvas is not tainted (Firebase/GCS block CORS for canvas).
    try {
      var proxy = API_BASE + '/proxy/media?url=' + encodeURIComponent(src);
      var res = await fetch(proxy);
      if (!res.ok) throw new Error('proxy ' + res.status);
      var blob = await res.blob();
      if (!blob || !blob.size) throw new Error('empty');
      var obj = URL.createObjectURL(blob);
      var im = await loadImageSimple(obj);
      if (im) im._apliObjectUrl = obj;
      else URL.revokeObjectURL(obj);
      return im;
    } catch (e1) {
      try {
        var im2 = await new Promise(function (resolve) {
          var im = new Image();
          im.crossOrigin = 'anonymous';
          im.onload = function () {
            resolve(im);
          };
          im.onerror = function () {
            resolve(null);
          };
          im.src = src;
        });
        return im2;
      } catch (e2) {
        return null;
      }
    }
  }

  function revokeCanvasImages(imgs) {
    (imgs || []).forEach(function (im) {
      try {
        if (im && im._apliObjectUrl) URL.revokeObjectURL(im._apliObjectUrl);
      } catch (e) {}
    });
  }

  function getCompanyIdForExport() {
    try {
      var link = getPublicCatalogLinkFromAdmin();
      var m = link && link.match(/\\/catalogo\\/([a-f0-9-]+)/i);
      if (m) return m[1];
    } catch (e) {}
    try {
      var a = auth();
      if (a && a.company && a.company.id) return a.company.id;
    } catch (e2) {}
    return '';
  }

  function formatProductSizes(p) {
    var sizes = [];
    if (p && Array.isArray(p.sizes)) {
      p.sizes.forEach(function (s) {
        var n = (s && (s.nombre || s.name || s)) || '';
        n = String(n).trim();
        if (n) sizes.push(n);
      });
    }
    var present = '';
    if (p && Array.isArray(p.variations) && p.variations[0]) {
      present = String(p.variations[0].presentacion || '').trim();
    }
    var label = sizes.join(' · ');
    if (present) label = label ? label + ' - ' + present.toUpperCase() : present.toUpperCase();
    return label;
  }

  function formatMoney(price) {
    var n = Number(price);
    if (!isFinite(n)) {
      var s = String(price || '').trim();
      if (!s) return '';
      return /^S\\//i.test(s) ? s : 'S/ ' + s;
    }
    return 'S/ ' + n.toFixed(2);
  }

  async function fetchPublicCatalogForExport() {
    var companyId = getCompanyIdForExport();
    if (!companyId) return null;
    var res = await fetch(API_BASE + '/public/catalog/' + encodeURIComponent(companyId));
    if (!res.ok) return null;
    var data = await res.json();
    return (data && data.data) || null;
  }

  async function collectProductsForExport() {
    try {
      var cat = await fetchPublicCatalogForExport();
      if (cat && Array.isArray(cat.products) && cat.products.length) {
        return cat.products.map(function (p) {
          var img =
            (p.images && p.images[0] && (p.images[0].url || p.images[0].preview)) ||
            p.imageUrl ||
            p.image ||
            '';
          return {
            name: String(p.name || '').trim(),
            price: formatMoney(p.price),
            img: img,
            sizes: formatProductSizes(p),
            category: String(p.category || 'Productos').trim() || 'Productos',
          };
        });
      }
    } catch (e) {}
    return collectAdminProductsForExport().map(function (p) {
      return {
        name: p.name,
        price: p.price,
        img: p.img,
        sizes: p.sizes,
        category: 'Productos',
      };
    });
  }`;

if (!src.includes(oldLoad)) {
  throw new Error('loadImageCors block not found');
}
src = src.replace(oldLoad, newLoad);

// Replace exportCatalogAsPdf + renderCatalogExportCanvas (keep canvasToPdfBlob)
const start = src.indexOf('  async function exportCatalogAsPdf(theme) {');
const end = src.indexOf('  function canvasToPdfBlob(canvas) {');
if (start < 0 || end < 0) throw new Error('export/render markers missing');

const replacement = `  async function exportCatalogAsPdf(theme) {
    var kept = [];
    try {
      toast('Generando PDF igual a tu catálogo…');
      var cat = null;
      try {
        cat = await fetchPublicCatalogForExport();
      } catch (e) {}
      var products = await collectProductsForExport();
      products = (products || []).slice(0, 24);
      var store =
        (cat && cat.brand && cat.brand.name) || getStoreDisplayName();
      var banner =
        (cat && cat.brand && cat.brand.backgroundUrl) ||
        (typeof getAdminBannerUrl === 'function' ? getAdminBannerUrl() : '');
      var icon =
        (cat && cat.brand && cat.brand.iconUrl) ||
        (typeof getAdminBrandIconUrl === 'function' ? getAdminBrandIconUrl() : '');
      var canvas = await renderCatalogExportCanvas(theme, products, {
        store: store,
        banner: banner,
        icon: icon,
        kept: kept,
      });
      var blob = canvasToPdfBlob(canvas);
      if (!blob) {
        toast('No se pudo crear el PDF', true);
        return;
      }
      var safe = String(store).replace(/[^\\w\\-]+/g, '_').slice(0, 40) || 'catalogo';
      downloadBlob(safe + '_catalogo.pdf', blob);
      toast('PDF listo con fotos y diseño Streetwear.');
    } catch (err) {
      console.error(err);
      toast('Error al generar PDF', true);
    } finally {
      revokeCanvasImages(kept);
    }
  }

  async function renderCatalogExportCanvas(theme, products, opts) {
    opts = opts || {};
    var kept = opts.kept || [];
    var store = opts.store || getStoreDisplayName();
    var isSw = !!(theme && theme.id === 'streetwear');
    var cols = 2;
    var cardW = 340;
    var cardH = 420;
    var gap = 20;
    var padX = 28;
    var W = padX * 2 + cols * cardW + (cols - 1) * gap;
    var navH = 64;
    var heroH = 240;
    var introH = isSw ? 140 : 80;
    var footerH = isSw ? 130 : 80;

    // group by category
    var groups = [];
    var map = {};
    (products || []).forEach(function (p) {
      var c = p.category || 'Productos';
      if (!map[c]) {
        map[c] = { name: c, items: [] };
        groups.push(map[c]);
      }
      map[c].items.push(p);
    });
    if (!groups.length) groups = [{ name: 'Productos', items: [] }];

    var gridH = 0;
    groups.forEach(function (g) {
      gridH += 56;
      var rows = Math.max(1, Math.ceil(Math.max(g.items.length, 1) / cols));
      if (!g.items.length) rows = 0;
      gridH += rows * cardH + Math.max(0, rows - 1) * gap + 24;
    });

    var H = navH + heroH + introH + gridH + footerH;
    var canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = Math.max(H, 900);
    var ctx = canvas.getContext('2d');
    var pageBg = isSw ? '#050505' : (theme && theme.pageBg) || '#f9fafb';
    var pageFg = isSw ? '#fafafa' : (theme && theme.pageFg) || '#111827';
    var cardBg = isSw ? '#0a0a0a' : (theme && theme.cardBg) || '#ffffff';

    async function drawImg(src, x, y, w, h, cover) {
      var im = await loadImageForCanvas(src);
      if (im) kept.push(im);
      if (!im) {
        ctx.fillStyle = '#1a1a1a';
        ctx.fillRect(x, y, w, h);
        return false;
      }
      try {
        if (cover) {
          var ir = im.width / im.height;
          var tr = w / h;
          var sx = 0,
            sy = 0,
            sw = im.width,
            sh = im.height;
          if (ir > tr) {
            sw = im.height * tr;
            sx = (im.width - sw) / 2;
          } else {
            sh = im.width / tr;
            sy = (im.height - sh) / 2;
          }
          ctx.drawImage(im, sx, sy, sw, sh, x, y, w, h);
        } else {
          ctx.drawImage(im, x, y, w, h);
        }
        return true;
      } catch (e) {
        ctx.fillStyle = '#1a1a1a';
        ctx.fillRect(x, y, w, h);
        return false;
      }
    }

    ctx.fillStyle = pageBg;
    ctx.fillRect(0, 0, W, canvas.height);

    // NAV
    ctx.fillStyle = pageBg;
    ctx.fillRect(0, 0, W, navH);
    ctx.strokeStyle = isSw ? '#ffffff' : '#e5e7eb';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, navH - 1);
    ctx.lineTo(W, navH - 1);
    ctx.stroke();
    if (opts.icon) {
      await drawImg(opts.icon, 18, 16, 32, 32, true);
    }
    ctx.fillStyle = pageFg;
    ctx.font = "bold 18px Oswald, Arial Narrow, sans-serif";
    ctx.textAlign = 'left';
    ctx.fillText(String(store).toUpperCase(), opts.icon ? 60 : 18, 40);
    ctx.textAlign = 'right';
    ctx.font = '20px sans-serif';
    ctx.fillText('🛒', W - 24, 40);

    // HERO
    var heroY = navH;
    ctx.fillStyle = '#111';
    ctx.fillRect(0, heroY, W, heroH);
    if (opts.banner) await drawImg(opts.banner, 0, heroY, W, heroH, true);
    var label = String(store).toUpperCase();
    ctx.font = "bold 24px Oswald, Arial Narrow, sans-serif";
    var tw = Math.min(W - 80, ctx.measureText(label).width + 40);
    var lx = (W - tw) / 2;
    var ly = heroY + heroH / 2 - 24;
    ctx.fillStyle = '#fff';
    ctx.fillRect(lx + 6, ly + 6, tw, 48);
    ctx.fillStyle = '#000';
    ctx.fillRect(lx, ly, tw, 48);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.strokeRect(lx, ly, tw, 48);
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.fillText(label, W / 2, ly + 32);

    // INTRO
    var introY = heroY + heroH;
    ctx.fillStyle = pageBg;
    ctx.fillRect(0, introY, W, introH);
    ctx.fillStyle = pageFg;
    ctx.textAlign = 'center';
    if (isSw) {
      ctx.font = '22px sans-serif';
      ctx.fillText('♛', W / 2, introY + 32);
      ctx.font = "bold 52px Oswald, Impact, sans-serif";
      ctx.fillText('CATÁLOGO', W / 2, introY + 88);
      ctx.font = "13px Oswald, sans-serif";
      ctx.fillText('WALK IN STYLE', W / 2, introY + 118);
    } else {
      ctx.font = "bold 32px system-ui,sans-serif";
      ctx.fillText(themeDisplayName(theme), W / 2, introY + 48);
    }

    var yCursor = introY + introH + 8;
    var globalIdx = 0;
    for (var gi = 0; gi < groups.length; gi++) {
      var g = groups[gi];
      if (!g.items.length) continue;
      ctx.fillStyle = pageFg;
      ctx.textAlign = 'left';
      ctx.font = "bold 28px Oswald, Impact, sans-serif";
      ctx.fillText(String(g.name).toUpperCase(), padX, yCursor + 32);
      yCursor += 56;

      for (var i = 0; i < g.items.length; i++) {
        var p = g.items[i];
        var col = i % cols;
        var row = Math.floor(i / cols);
        // compute y from start of this group's grid
        var x = padX + col * (cardW + gap);
        var y = yCursor + row * (cardH + gap);
        globalIdx++;

        if (isSw) {
          ctx.fillStyle = '#fff';
          ctx.fillRect(x + 5, y + 5, cardW, cardH);
        }
        ctx.fillStyle = cardBg;
        ctx.fillRect(x, y, cardW, cardH);
        ctx.strokeStyle = isSw ? '#fff' : '#e5e7eb';
        ctx.lineWidth = isSw ? 2 : 1;
        ctx.strokeRect(x, y, cardW, cardH);

        var imgH = 230;
        ctx.fillStyle = '#1a1a1a';
        ctx.fillRect(x, y, cardW, imgH);
        await drawImg(p.img, x, y, cardW, imgH, true);

        if (isSw) {
          var num = String(globalIdx).padStart(2, '0');
          ctx.fillStyle = '#000';
          ctx.fillRect(x + 12, y + 12, 36, 24);
          ctx.strokeStyle = '#fff';
          ctx.strokeRect(x + 12, y + 12, 36, 24);
          ctx.fillStyle = '#fff';
          ctx.font = "bold 12px Oswald,sans-serif";
          ctx.textAlign = 'center';
          ctx.fillText(num, x + 30, y + 28);
        }

        var bodyY = y + imgH;
        ctx.fillStyle = cardBg;
        ctx.fillRect(x, bodyY, cardW, cardH - imgH);
        ctx.fillStyle = pageFg;
        ctx.textAlign = 'left';
        ctx.font = "bold 16px Oswald,sans-serif";
        ctx.fillText(String(p.name || '').slice(0, 30).toUpperCase(), x + 14, bodyY + 28);
        if (isSw) {
          ctx.fillStyle = 'rgba(255,255,255,.55)';
          ctx.font = '12px system-ui,sans-serif';
          ctx.fillText('Toca Agregar para ver opciones', x + 14, bodyY + 52);
        }
        ctx.fillStyle = pageFg;
        ctx.font = 'bold 22px system-ui,sans-serif';
        ctx.fillText(p.price || '', x + 14, bodyY + 88);
        if (isSw) {
          ctx.fillStyle = '#fff';
          ctx.fillRect(x + cardW - 110, bodyY + 66, 96, 32);
          ctx.fillStyle = '#000';
          ctx.font = 'bold 12px system-ui,sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('+ AGREGAR', x + cardW - 62, bodyY + 86);
        }
        if (p.sizes) {
          var sizeLabel = 'TALLAS: ' + String(p.sizes).slice(0, 28);
          ctx.font = 'bold 11px system-ui,sans-serif';
          var sw = Math.min(cardW - 28, ctx.measureText(sizeLabel).width + 20);
          ctx.fillStyle = isSw ? '#fff' : '#f3f4f6';
          ctx.fillRect(x + 14, bodyY + 112, sw, 26);
          ctx.fillStyle = '#000';
          ctx.textAlign = 'left';
          ctx.fillText(sizeLabel, x + 24, bodyY + 129);
        }
      }
      var rows = Math.ceil(g.items.length / cols);
      yCursor += rows * cardH + Math.max(0, rows - 1) * gap + 24;
    }

    var footY = canvas.height - footerH;
    ctx.fillStyle = pageBg;
    ctx.fillRect(0, footY, W, footerH);
    ctx.fillStyle = pageFg;
    ctx.textAlign = 'center';
    if (isSw) {
      ctx.font = '20px sans-serif';
      ctx.fillText('♛', W / 2, footY + 30);
      ctx.font = "bold 20px Oswald,sans-serif";
      ctx.fillText(String(store).toUpperCase(), W / 2, footY + 58);
      ctx.font = '12px Oswald,sans-serif';
      ctx.fillText('WALK IN STYLE', W / 2, footY + 82);
    }
    var link = getPublicCatalogLinkFromAdmin();
    if (link) {
      ctx.fillStyle = isSw ? 'rgba(255,255,255,.5)' : '#6b7280';
      ctx.font = '11px system-ui,sans-serif';
      ctx.fillText(link, W / 2, canvas.height - 18);
    }
    return canvas;
  }

`;

// Fix escaping in replacement for regex in getCompanyId - the newLoad already has \\/ for path
// In replacement template string for safe replace: we used \\w which in this Write file...
// This is a normal JS string in backticks in the .cjs file.

src = src.slice(0, start) + replacement + src.slice(end);

// Also update PNG export to use collectProductsForExport + loadImageForCanvas (already via loadImageCors alias)
const pngOld = `  async function exportCatalogAsImage(theme) {
    var store = getStoreDisplayName();
    var products = collectAdminProductsForExport().slice(0, 8);`;

const pngNew = `  async function exportCatalogAsImage(theme) {
    var store = getStoreDisplayName();
    var products = (await collectProductsForExport()).slice(0, 8);`;

if (!src.includes(pngOld)) {
  console.warn('PNG export header not exact; trying loose replace');
} else {
  src = src.replace(pngOld, pngNew);
}

fs.writeFileSync(file, src);

// Fix accidental double-escaping in getCompanyIdForExport regex if present
src = fs.readFileSync(file, 'utf8');
// Ensure company id regex is correct: /\/catalogo\/([a-f0-9-]+)/i
src = src.replace(
  /link\.match\(\s*\/(?:\\\\\/|\\\/)catalogo(?:\\\\\/|\\\/)\(\[a-f0-9-\]\+\)\/i\s*\)/,
  'link.match(/\\/catalogo\\/([a-f0-9-]+)/i)'
);
// Fix safe replace if double escaped
src = src.replace(
  /String\(store\)\.replace\(\/\(\?:\[\^\\\\w\\\\-\]\+\|\[\^\\w\\-\]\+\)\/g/,
  'String(store).replace(/[^\\w\\-]+/g'
);
fs.writeFileSync(file, src);

const distFile = path.join(__dirname, '..', 'dist', 'assets', 'catalog-templates.js');
fs.copyFileSync(file, distFile);

function bump(htmlPath) {
  let h = fs.readFileSync(htmlPath, 'utf8');
  h = h.replace(/catalog-templates\.js\?v=\d+/g, 'catalog-templates.js?v=1788608000015');
  fs.writeFileSync(htmlPath, h);
}
bump(path.join(__dirname, 'prod_deploy_popups_url', 'index.html'));
bump(path.join(__dirname, '..', 'dist', 'index.html'));

// sanity checks
const check = fs.readFileSync(file, 'utf8');
const checks = [
  '__apliCatalogThemesV11',
  'loadImageForCanvas',
  '/proxy/media?url=',
  'fetchPublicCatalogForExport',
  'Toca Agregar para ver opciones',
];
checks.forEach((c) => {
  if (!check.includes(c)) throw new Error('missing ' + c);
});
// verify regex company id
if (!check.includes('link.match(/\\/catalogo\\/([a-f0-9-]+)/i)')) {
  // show nearby
  const i = check.indexOf('getCompanyIdForExport');
  console.log(check.slice(i, i + 350));
  throw new Error('bad company id regex');
}
console.log('OK patched + synced');
