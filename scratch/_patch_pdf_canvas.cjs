// Patch exportCatalogAsPdf to canvas→JPEG→PDF (keeps black backgrounds; no Chrome print strip)
const fs = require('fs');
const path = require('path');

const file = path.join(
  __dirname,
  'prod_deploy_popups_url',
  'assets',
  'catalog-templates.js'
);

const replacement = `  async function exportCatalogAsPdf(theme) {
    try {
      toast('Generando PDF con el diseño…');
      var store = getStoreDisplayName();
      var products = collectAdminProductsForExport().slice(0, 24);
      var canvas = await renderCatalogExportCanvas(theme, products);
      var blob = await canvasToPdfBlob(canvas);
      if (!blob) {
        toast('No se pudo crear el PDF', true);
        return;
      }
      var safe = store.replace(/[^\\w\\-]+/g, '_').slice(0, 40) || 'catalogo';
      downloadBlob(safe + '_catalogo.pdf', blob);
      toast('PDF descargado con fondo del tema (negro en Streetwear).');
    } catch (err) {
      console.error(err);
      toast('Error al generar PDF', true);
    }
  }

  async function renderCatalogExportCanvas(theme, products) {
    var store = getStoreDisplayName();
    var isSw = !!(theme && theme.id === 'streetwear');
    var cols = 2;
    var cardW = 320;
    var cardH = 360;
    var gap = 18;
    var padX = 28;
    var W = padX * 2 + cols * cardW + (cols - 1) * gap;
    var navH = 56;
    var heroH = 220;
    var introH = isSw ? 130 : 70;
    var footerH = isSw ? 120 : 70;
    var rows = Math.max(1, Math.ceil(Math.max(products.length, 1) / cols));
    var gridH = rows * cardH + Math.max(0, rows - 1) * gap + 24;
    var H = navH + heroH + introH + gridH + footerH;
    var canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    var ctx = canvas.getContext('2d');
    var pageBg = isSw ? '#050505' : (theme && theme.pageBg) || '#f9fafb';
    var pageFg = isSw ? '#fafafa' : (theme && theme.pageFg) || '#111827';
    var cardBg = isSw ? '#0a0a0a' : (theme && theme.cardBg) || '#ffffff';

    ctx.fillStyle = pageBg;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = isSw ? '#ffffff' : '#e5e7eb';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, navH);
    ctx.lineTo(W, navH);
    ctx.stroke();

    var icon = typeof getAdminBrandIconUrl === 'function' ? getAdminBrandIconUrl() : '';
    var iconImg = await loadImageCors(icon);
    if (iconImg) {
      try {
        ctx.drawImage(iconImg, 18, 14, 28, 28);
      } catch (e) {}
    }
    ctx.fillStyle = pageFg;
    ctx.font = "bold 18px Oswald, Arial Narrow, sans-serif";
    ctx.textAlign = 'left';
    ctx.fillText(String(store).toUpperCase(), iconImg ? 56 : 18, 36);
    ctx.textAlign = 'right';
    ctx.font = '18px sans-serif';
    ctx.fillText('🛒', W - 22, 36);

    var heroY = navH;
    var banner = typeof getAdminBannerUrl === 'function' ? getAdminBannerUrl() : '';
    var bannerImg = await loadImageCors(banner);
    ctx.fillStyle = '#111111';
    ctx.fillRect(0, heroY, W, heroH);
    if (bannerImg) {
      try {
        ctx.drawImage(bannerImg, 0, heroY, W, heroH);
      } catch (e) {}
    }
    var label = String(store).toUpperCase();
    ctx.font = "bold 22px Oswald, Arial Narrow, sans-serif";
    var tw = Math.min(W - 80, ctx.measureText(label).width + 36);
    var lx = (W - tw) / 2;
    var ly = heroY + heroH / 2 - 22;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(lx + 5, ly + 5, tw, 44);
    ctx.fillStyle = '#000000';
    ctx.fillRect(lx, ly, tw, 44);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.strokeRect(lx, ly, tw, 44);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.fillText(label, W / 2, ly + 30);

    var introY = heroY + heroH;
    ctx.fillStyle = pageBg;
    ctx.fillRect(0, introY, W, introH);
    ctx.fillStyle = pageFg;
    ctx.textAlign = 'center';
    if (isSw) {
      ctx.font = '20px sans-serif';
      ctx.fillText('♛', W / 2, introY + 28);
      ctx.font = "bold 48px Oswald, Impact, sans-serif";
      ctx.fillText('CATÁLOGO', W / 2, introY + 78);
      ctx.font = "12px Oswald, sans-serif";
      ctx.fillText('WALK IN STYLE', W / 2, introY + 108);
    } else {
      ctx.font = "bold 32px system-ui,sans-serif";
      ctx.fillText(themeDisplayName(theme), W / 2, introY + 42);
    }

    var gridY = introY + introH + 8;
    if (!products.length) {
      ctx.fillStyle = pageFg;
      ctx.font = '16px system-ui,sans-serif';
      ctx.fillText('Sin productos para exportar', W / 2, gridY + 40);
    }
    for (var i = 0; i < products.length; i++) {
      var p = products[i];
      var col = i % cols;
      var row = Math.floor(i / cols);
      var x = padX + col * (cardW + gap);
      var y = gridY + row * (cardH + gap);

      if (isSw) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x + 4, y + 4, cardW, cardH);
      }
      ctx.fillStyle = cardBg;
      ctx.fillRect(x, y, cardW, cardH);
      ctx.strokeStyle = isSw ? '#ffffff' : '#e5e7eb';
      ctx.lineWidth = isSw ? 2 : 1;
      ctx.strokeRect(x, y, cardW, cardH);

      var imgH = 210;
      ctx.fillStyle = '#222222';
      ctx.fillRect(x, y, cardW, imgH);
      var img = await loadImageCors(p.img);
      if (img) {
        try {
          ctx.drawImage(img, x, y, cardW, imgH);
        } catch (e) {}
      }
      if (isSw) {
        var num = String(i + 1).padStart(2, '0');
        ctx.fillStyle = '#000000';
        ctx.fillRect(x + 10, y + 10, 34, 22);
        ctx.strokeStyle = '#ffffff';
        ctx.strokeRect(x + 10, y + 10, 34, 22);
        ctx.fillStyle = '#ffffff';
        ctx.font = "bold 12px Oswald,sans-serif";
        ctx.textAlign = 'center';
        ctx.fillText(num, x + 27, y + 25);
      }

      var bodyY = y + imgH;
      ctx.fillStyle = cardBg;
      ctx.fillRect(x, bodyY, cardW, cardH - imgH);
      ctx.fillStyle = pageFg;
      ctx.textAlign = 'left';
      ctx.font = "bold 15px Oswald,sans-serif";
      ctx.fillText(String(p.name || '').slice(0, 28).toUpperCase(), x + 12, bodyY + 28);
      ctx.font = 'bold 18px system-ui,sans-serif';
      ctx.fillText(p.price || '', x + 12, bodyY + 58);
      if (isSw) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x + cardW - 98, bodyY + 38, 86, 28);
        ctx.fillStyle = '#000000';
        ctx.font = 'bold 11px system-ui,sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('+ AGREGAR', x + cardW - 55, bodyY + 56);
      }
      if (p.sizes) {
        ctx.fillStyle = isSw ? '#ffffff' : '#f3f4f6';
        ctx.fillRect(x + 12, bodyY + 78, Math.min(cardW - 24, 180), 22);
        ctx.fillStyle = '#000000';
        ctx.font = 'bold 10px system-ui,sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('TALLAS: ' + String(p.sizes).slice(0, 22), x + 18, bodyY + 93);
      }
    }

    var footY = H - footerH;
    ctx.fillStyle = pageBg;
    ctx.fillRect(0, footY, W, footerH);
    ctx.fillStyle = pageFg;
    ctx.textAlign = 'center';
    if (isSw) {
      ctx.font = '18px sans-serif';
      ctx.fillText('♛', W / 2, footY + 28);
      ctx.font = "bold 18px Oswald,sans-serif";
      ctx.fillText(String(store).toUpperCase(), W / 2, footY + 54);
      ctx.font = '11px Oswald,sans-serif';
      ctx.fillText('WALK IN STYLE', W / 2, footY + 74);
    }
    var link = getPublicCatalogLinkFromAdmin();
    if (link) {
      ctx.fillStyle = isSw ? 'rgba(255,255,255,.55)' : '#6b7280';
      ctx.font = '11px system-ui,sans-serif';
      ctx.fillText(link, W / 2, H - 16);
    }
    return canvas;
  }

  function canvasToPdfBlob(canvas) {
    var pageW = 595;
    var pageH = 842;
    var scale = pageW / canvas.width;
    var sliceSrcH = Math.max(1, Math.floor(pageH / scale));
    var pages = [];
    var y = 0;
    while (y < canvas.height) {
      var h = Math.min(sliceSrcH, canvas.height - y);
      var slice = document.createElement('canvas');
      slice.width = canvas.width;
      slice.height = h;
      var sctx = slice.getContext('2d');
      sctx.fillStyle = '#050505';
      sctx.fillRect(0, 0, slice.width, slice.height);
      sctx.drawImage(canvas, 0, y, canvas.width, h, 0, 0, canvas.width, h);
      var dataUrl = slice.toDataURL('image/jpeg', 0.93);
      var raw = atob(dataUrl.split(',')[1]);
      var bytes = new Uint8Array(raw.length);
      for (var i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
      pages.push({
        bytes: bytes,
        imgW: canvas.width,
        imgH: h,
        pageW: pageW,
        pageH: Math.min(pageH, Math.round(h * scale)),
      });
      y += h;
    }
    return jpegPagesToPdfBlob(pages);
  }

  function jpegPagesToPdfBlob(pages) {
    var encoder = new TextEncoder();
    var chunks = [];
    function pushStr(s) {
      chunks.push(encoder.encode(s));
    }
    function pushBytes(u8) {
      chunks.push(u8);
    }
    function sizeSoFar() {
      var n = 0;
      for (var i = 0; i < chunks.length; i++) n += chunks[i].length;
      return n;
    }

    pushStr('%PDF-1.4\\n');
    var offsets = { 1: 0, 2: 0 };
    var kids = [];
    var nextId = 3;
    var pageMeta = [];

    for (var p = 0; p < pages.length; p++) {
      var contentId = nextId++;
      var imageId = nextId++;
      var pageId = nextId++;
      kids.push(pageId + ' 0 R');
      pageMeta.push({ contentId: contentId, imageId: imageId, pageId: pageId, page: pages[p], idx: p });
    }

    offsets[1] = sizeSoFar();
    pushStr('1 0 obj\\n<< /Type /Catalog /Pages 2 0 R >>\\nendobj\\n');
    offsets[2] = sizeSoFar();
    pushStr(
      '2 0 obj\\n<< /Type /Pages /Kids [' +
        kids.join(' ') +
        '] /Count ' +
        pages.length +
        ' >>\\nendobj\\n'
    );

    for (var k = 0; k < pageMeta.length; k++) {
      var m = pageMeta[k];
      var pg = m.page;
      var stream =
        'q\\n' + pg.pageW + ' 0 0 ' + pg.pageH + ' 0 0 cm\\n/Im' + m.idx + ' Do\\nQ\\n';
      offsets[m.contentId] = sizeSoFar();
      pushStr(
        m.contentId +
          ' 0 obj\\n<< /Length ' +
          stream.length +
          ' >>\\nstream\\n' +
          stream +
          'endstream\\nendobj\\n'
      );

      offsets[m.imageId] = sizeSoFar();
      pushStr(
        m.imageId +
          ' 0 obj\\n<< /Type /XObject /Subtype /Image /Width ' +
          pg.imgW +
          ' /Height ' +
          pg.imgH +
          ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' +
          pg.bytes.length +
          ' >>\\nstream\\n'
      );
      pushBytes(pg.bytes);
      pushStr('\\nendstream\\nendobj\\n');

      offsets[m.pageId] = sizeSoFar();
      pushStr(
        m.pageId +
          ' 0 obj\\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' +
          pg.pageW +
          ' ' +
          pg.pageH +
          '] /Contents ' +
          m.contentId +
          ' 0 R /Resources << /XObject << /Im' +
          m.idx +
          ' ' +
          m.imageId +
          ' 0 R >> >> >>\\nendobj\\n'
      );
    }

    var xrefStart = sizeSoFar();
    var maxId = nextId - 1;
    pushStr('xref\\n0 ' + (maxId + 1) + '\\n');
    pushStr('0000000000 65535 f \\n');
    for (var id = 1; id <= maxId; id++) {
      var off = offsets[id] || 0;
      pushStr(String(off).padStart(10, '0') + ' 00000 n \\n');
    }
    pushStr('trailer\\n<< /Size ' + (maxId + 1) + ' /Root 1 0 R >>\\nstartxref\\n' + xrefStart + '\\n%%EOF');

    var total = sizeSoFar();
    var out = new Uint8Array(total);
    var pos = 0;
    for (var c = 0; c < chunks.length; c++) {
      out.set(chunks[c], pos);
      pos += chunks[c].length;
    }
    return new Blob([out], { type: 'application/pdf' });
  }
`;

let src = fs.readFileSync(file, 'utf8');
const start = src.indexOf('  function exportCatalogAsPdf(theme) {');
const end = src.indexOf('  async function exportCatalogAsWhatsAppText()');
if (start < 0 || end < 0) {
  throw new Error('markers not found: ' + start + ' ' + end);
}

// Fix escaped newlines in the replacement string that were double-escaped for the template
const fixed = replacement
  .replace(/\\\\n/g, '\\n')
  .replace(/\\\\w/g, '\\w')
  .replace(/\\\\\-/g, '\\-');

src = src.slice(0, start) + fixed + '\n' + src.slice(end);

// bump guard so cached clients reload logic
src = src.replace('window.__apliCatalogThemesV9', 'window.__apliCatalogThemesV10');
src = src.replace('__apliCatalogThemesV9', '__apliCatalogThemesV10');

fs.writeFileSync(file, src);
console.log('patched', file, 'bytes', src.length);

// sync to dist
const distFile = path.join(__dirname, '..', 'dist', 'assets', 'catalog-templates.js');
fs.copyFileSync(file, distFile);
console.log('copied to', distFile);

// bump cache in both index.html
function bumpHtml(htmlPath) {
  let h = fs.readFileSync(htmlPath, 'utf8');
  const next = 'catalog-templates.js?v=1788608000014';
  const before = h;
  h = h.replace(/catalog-templates\.js\?v=\d+/g, next);
  if (h === before && !h.includes(next)) {
    throw new Error('no catalog-templates version in ' + htmlPath);
  }
  fs.writeFileSync(htmlPath, h);
  console.log('bumped', htmlPath);
}
bumpHtml(path.join(__dirname, 'prod_deploy_popups_url', 'index.html'));
bumpHtml(path.join(__dirname, '..', 'dist', 'index.html'));
console.log('done');
