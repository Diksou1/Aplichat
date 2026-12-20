/**
 * Patch PDF/PNG export so design themes (Pop, Lujo, Deportivo, Tinta)
 * render chrome + cards like the public catalog — not just the theme name.
 */
import fs from 'fs';

const p =
  'C:/Users/Marihuana/Downloads/Apli Chat/scratch/prod_deploy_popups_url/assets/catalog-templates.js';
let s = fs.readFileSync(p, 'utf8');

const MARK_START = '  async function renderCatalogExportCanvas(theme, products, opts) {';
const MARK_END = '  function canvasToPdfBlob(canvas) {';

const i0 = s.indexOf(MARK_START);
const i1 = s.indexOf(MARK_END);
if (i0 < 0 || i1 < 0 || i1 <= i0) {
  console.error('markers not found', { i0, i1 });
  process.exit(1);
}

const next = `  async function renderCatalogExportCanvas(theme, products, opts) {
    opts = opts || {};
    var kept = opts.kept || [];
    var store = opts.store || getStoreDisplayName();
    var kind = designThemeKind(theme) || '';
    var isSw = kind === 'streetwear';
    var isInd = kind === 'industrial';
    var isPop = kind === 'pop';
    var isDep = kind === 'deportivo';
    var isLux = kind === 'lujo';
    var isTin = kind === 'tinta';
    var isDesign = !!kind;
    var isLight = isStreetwearLight(theme) || isInd || isPop || isTin || (!isDesign && !themeUsesDarkNav(theme));
    var productCount = (products || []).length;
    var exportScale = opts.exportScale || 2.5;
    var cols = 2;
    var cardW = isInd ? 340 : 340;
    var cardH = isInd ? 520 : isPop || isDep || isLux ? 440 : 420;
    var gap = isInd ? 24 : 20;
    var padX = isInd ? 36 : 28;
    var W = padX * 2 + cols * cardW + Math.max(0, cols - 1) * gap;
    var navH = isInd ? 0 : 64;
    var heroH = isInd ? 0 : 220;
    var introH = isInd
      ? 150
      : isSw
        ? 140
        : isPop
          ? 150
          : isDep || isLux || isTin
            ? 130
            : 72;
    var footerH = isInd ? 48 : isSw || isPop || isDep || isLux ? 120 : 80;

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
    var logicalH = Math.max(H, 900);
    var canvas = document.createElement('canvas');
    canvas.width = Math.round(W * exportScale);
    canvas.height = Math.round(logicalH * exportScale);
    var ctx = canvas.getContext('2d');
    ctx.setTransform(exportScale, 0, 0, exportScale, 0, 0);
    ctx.imageSmoothingEnabled = true;
    try {
      ctx.imageSmoothingQuality = 'high';
    } catch (eSm) {}

    var pageBg = isInd
      ? '#f2f2f2'
      : isSw
        ? isLight
          ? '#ffffff'
          : '#050505'
        : (theme && theme.pageBg) || '#f9fafb';
    var pageFg = isInd
      ? '#111111'
      : isSw
        ? isLight
          ? '#111111'
          : '#fafafa'
        : (theme && theme.pageFg) || '#111827';
    var cardBg = isInd
      ? '#ffffff'
      : isSw
        ? isLight
          ? '#ffffff'
          : '#0a0a0a'
        : (theme && theme.cardBg) || '#ffffff';
    var accent = isInd ? '#e30613' : (theme && theme.accentColor) || '#dc2626';
    var navBg = (theme && theme.navBg) || (themeUsesDarkNav(theme) ? '#111111' : pageBg);
    var navFg = (theme && theme.navFg) || pageFg;
    canvas._apliPdfBg = pageBg;

    async function drawImg(src, x, y, w, h, cover) {
      var im = await loadImageForCanvas(src);
      if (im) kept.push(im);
      if (!im) {
        ctx.fillStyle = '#1a1a1a';
        ctx.fillRect(x, y, w, h);
        return false;
      }
      try {
        ctx.imageSmoothingEnabled = true;
        try {
          ctx.imageSmoothingQuality = 'high';
        } catch (eHq) {}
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
          var ir2 = im.width / im.height;
          var tr2 = w / h;
          var dw = w,
            dh = h,
            dx = x,
            dy = y;
          if (ir2 > tr2) {
            dh = w / ir2;
            dy = y + (h - dh) / 2;
          } else {
            dw = h * ir2;
            dx = x + (w - dw) / 2;
          }
          ctx.drawImage(im, dx, dy, dw, dh);
        }
        return true;
      } catch (e) {
        ctx.fillStyle = '#1a1a1a';
        ctx.fillRect(x, y, w, h);
        return false;
      }
    }

    function roundRect(x, y, w, h, r) {
      var rr = Math.min(r || 0, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + rr, y);
      ctx.arcTo(x + w, y, x + w, y + h, rr);
      ctx.arcTo(x + w, y + h, x, y + h, rr);
      ctx.arcTo(x, y + h, x, y, rr);
      ctx.arcTo(x, y, x + w, y, rr);
      ctx.closePath();
    }

    ctx.fillStyle = pageBg;
    ctx.fillRect(0, 0, W, logicalH);

    if (isInd) {
      var brandW = Math.min(240, Math.floor(W * 0.34));
      var titleH = 100;
      ctx.fillStyle = '#111111';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(brandW, 0);
      ctx.lineTo(brandW - 28, titleH);
      ctx.lineTo(0, titleH);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 42px Oswald, Arial Narrow, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('R', 22, 48);
      ctx.font = 'bold 13px system-ui,sans-serif';
      ctx.fillText(String(store || 'Catálogo').toUpperCase().slice(0, 28), 22, 74);

      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.moveTo(brandW - 20, 0);
      ctx.lineTo(W, 0);
      ctx.lineTo(W, titleH - 18);
      ctx.quadraticCurveTo(W, titleH, W - 18, titleH);
      ctx.lineTo(brandW - 36, titleH);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 36px Oswald, Arial Narrow, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('Catálogo de Productos', brandW + 8, 58);

      ctx.fillStyle = '#111111';
      ctx.fillRect(0, titleH, W, 36);
      ctx.fillStyle = '#ffffff';
      ctx.font = '600 12px system-ui,sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Productos disponibles en nuestra tienda online.', W / 2, titleH + 23);
    } else {
      // NAV
      ctx.fillStyle = navBg;
      ctx.fillRect(0, 0, W, navH);
      ctx.strokeStyle = themeUsesDarkNav(theme) ? 'rgba(255,255,255,.25)' : '#e5e7eb';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, navH - 1);
      ctx.lineTo(W, navH - 1);
      ctx.stroke();
      if (opts.icon) {
        await drawImg(opts.icon, 18, 16, 32, 32, true);
      }
      ctx.fillStyle = navFg;
      ctx.font = 'bold 18px Oswald, Arial Narrow, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(String(store).toUpperCase(), opts.icon ? 60 : 18, 40);
      ctx.textAlign = 'right';
      ctx.font = '20px sans-serif';
      ctx.fillText('\\u{1F6D2}', W - 24, 40);

      // HERO
      var heroY = navH;
      ctx.fillStyle = '#111';
      ctx.fillRect(0, heroY, W, heroH);
      if (opts.banner && !/\\.(mp4|webm|mov)(\\?|#|$)/i.test(String(opts.banner)) && String(opts.banner).indexOf('/videos/') === -1) {
        await drawImg(opts.banner, 0, heroY, W, heroH, true);
      } else if (opts.banner) {
        // Video banner: frame oscuro + etiqueta
        ctx.fillStyle = '#0a0a0a';
        ctx.fillRect(0, heroY, W, heroH);
        ctx.fillStyle = 'rgba(255,255,255,.7)';
        ctx.font = 'bold 14px system-ui,sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('VIDEO BANNER', W / 2, heroY + heroH / 2 + 6);
      }
      var label = String(store).toUpperCase();
      ctx.font = 'bold 24px Oswald, Arial Narrow, sans-serif';
      var tw = Math.min(W - 80, ctx.measureText(label).width + 40);
      var lx = (W - tw) / 2;
      var ly = heroY + heroH / 2 - 24;
      if (isPop) {
        ctx.fillStyle = '#fff';
        ctx.fillRect(lx, ly, tw, 48);
        ctx.strokeStyle = '#111';
        ctx.lineWidth = 3;
        ctx.strokeRect(lx, ly, tw, 48);
        ctx.fillStyle = '#111';
      } else if (isLux) {
        ctx.strokeStyle = accent;
        ctx.lineWidth = 1;
        ctx.strokeRect(lx - 4, ly - 4, tw + 8, 56);
        ctx.fillStyle = 'rgba(11,11,11,.72)';
        ctx.fillRect(lx, ly, tw, 48);
        ctx.strokeStyle = accent;
        ctx.strokeRect(lx, ly, tw, 48);
        ctx.fillStyle = '#f3e9d7';
      } else {
        ctx.fillStyle = '#fff';
        ctx.fillRect(lx + 6, ly + 6, tw, 48);
        ctx.fillStyle = '#000';
        ctx.fillRect(lx, ly, tw, 48);
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.strokeRect(lx, ly, tw, 48);
        ctx.fillStyle = '#fff';
      }
      ctx.textAlign = 'center';
      ctx.fillText(label, W / 2, ly + 32);

      // INTRO / theme chrome
      var introY = heroY + heroH;
      ctx.fillStyle = pageBg;
      ctx.fillRect(0, introY, W, introH);
      ctx.fillStyle = pageFg;
      ctx.textAlign = 'center';
      if (isSw) {
        ctx.font = '22px sans-serif';
        ctx.fillText('\\u265B', W / 2, introY + 32);
        ctx.font = 'bold 52px Oswald, Impact, sans-serif';
        ctx.fillText('CATÁLOGO', W / 2, introY + 88);
        ctx.font = '13px Oswald, sans-serif';
        ctx.fillText('WALK IN STYLE', W / 2, introY + 118);
      } else if (isPop) {
        var bx = padX;
        var by = introY + 18;
        var bw = W - padX * 2;
        var bh = introH - 36;
        ctx.fillStyle = accent;
        ctx.fillRect(bx + 8, by + 8, bw, bh);
        ctx.fillStyle = '#ffe566';
        ctx.fillRect(bx, by, bw, bh);
        ctx.strokeStyle = '#111';
        ctx.lineWidth = 3;
        ctx.strokeRect(bx, by, bw, bh);
        ctx.fillStyle = accent;
        ctx.font = 'bold 22px Oswald,sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText('*', bx + bw - 14, by + 28);
        ctx.fillStyle = '#111';
        ctx.textAlign = 'center';
        ctx.font = '900 42px Oswald, Impact, sans-serif';
        ctx.fillText('¡CATÁLOGO!', W / 2, by + bh / 2 + 4);
        ctx.font = '800 12px system-ui,sans-serif';
        ctx.fillText('NUEVAS PIEZAS · MIRA ESTO', W / 2, by + bh - 18);
      } else if (isDep) {
        ctx.fillStyle = '#111';
        ctx.fillRect(padX, introY + 16, W - padX * 2, introH - 32);
        ctx.fillStyle = accent;
        ctx.fillRect(padX, introY + 16, 14, introH - 32);
        ctx.fillStyle = accent;
        ctx.font = 'bold 12px Oswald,sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('TEAM DROP', padX + 28, introY + 42);
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 40px Oswald,sans-serif';
        ctx.fillText('CATÁLOGO', padX + 28, introY + 88);
        ctx.fillStyle = accent;
        ctx.font = 'bold 14px system-ui,sans-serif';
        ctx.fillText(String(store).toUpperCase(), padX + 28, introY + 114);
      } else if (isLux) {
        ctx.strokeStyle = accent;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(W * 0.28, introY + 28);
        ctx.lineTo(W * 0.72, introY + 28);
        ctx.stroke();
        ctx.fillStyle = accent;
        ctx.font = '600 13px Georgia,serif';
        ctx.fillText(String(store).toUpperCase(), W / 2, introY + 52);
        ctx.fillStyle = pageFg;
        ctx.font = 'italic 36px Georgia,serif';
        ctx.fillText('Colección', W / 2, introY + 92);
        ctx.fillStyle = (theme && theme.mutedFg) || '#a89880';
        ctx.font = '12px system-ui,sans-serif';
        ctx.fillText('Edición limitada · selección curada', W / 2, introY + 118);
        ctx.strokeStyle = accent;
        ctx.beginPath();
        ctx.moveTo(W * 0.28, introY + introH - 18);
        ctx.lineTo(W * 0.72, introY + introH - 18);
        ctx.stroke();
      } else if (isTin) {
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2;
        ctx.strokeRect(padX, introY + 24, 56, 56);
        ctx.fillStyle = accent;
        ctx.font = '28px serif';
        ctx.fillText('\\u5370', padX + 28, introY + 62);
        ctx.textAlign = 'left';
        ctx.fillStyle = pageFg;
        ctx.font = '600 13px Georgia,serif';
        ctx.fillText(String(store).toUpperCase(), padX + 72, introY + 42);
        ctx.font = 'bold 34px Georgia,serif';
        ctx.fillText('Catálogo', padX + 72, introY + 78);
        ctx.fillStyle = (theme && theme.mutedFg) || '#57534e';
        ctx.font = '12px system-ui,sans-serif';
        ctx.fillText('Selección · temporada', padX + 72, introY + 102);
        ctx.strokeStyle = '#171717';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(padX, introY + introH - 8);
        ctx.lineTo(W - padX, introY + introH - 8);
        ctx.stroke();
      } else {
        ctx.font = 'bold 28px system-ui,sans-serif';
        ctx.fillText(themeDisplayName(theme), W / 2, introY + 44);
      }
    }

    var yCursor = isInd ? introH + 12 : navH + heroH + introH + 8;
    var globalIdx = 0;
    for (var gi = 0; gi < groups.length; gi++) {
      var g = groups[gi];
      if (!g.items.length) continue;
      ctx.fillStyle = pageFg;
      ctx.textAlign = 'left';
      ctx.font = isInd
        ? 'bold 22px Oswald, Arial Narrow, sans-serif'
        : isLux || isTin
          ? 'bold 26px Georgia,serif'
          : 'bold 28px Oswald, Impact, sans-serif';
      ctx.fillText(String(g.name).toUpperCase(), padX, yCursor + 32);
      yCursor += 56;

      for (var i = 0; i < g.items.length; i++) {
        var p = g.items[i];
        var col = i % cols;
        var row = Math.floor(i / cols);
        var x = padX + col * (cardW + gap);
        var y = yCursor + row * (cardH + gap);
        globalIdx++;
        var num = String(globalIdx).padStart(2, '0');

        if (isInd) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(x, y, cardW, cardH);
          ctx.strokeStyle = '#e5e7eb';
          ctx.lineWidth = 1;
          ctx.strokeRect(x, y, cardW, cardH);
          var barH = 28;
          var barW = cardW * 0.78;
          ctx.fillStyle = '#111111';
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + barW - 14, y);
          ctx.lineTo(x + barW, y + barH / 2);
          ctx.lineTo(x + barW - 14, y + barH);
          ctx.lineTo(x, y + barH);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 12px Oswald,sans-serif';
          ctx.textAlign = 'left';
          ctx.fillText('Artículo ' + num, x + 12, y + 19);
          var metaY = y + barH + 16;
          ctx.fillStyle = '#111111';
          ctx.font = '600 10px system-ui,sans-serif';
          ctx.fillText('Garantía de 1 año', x + 12, metaY);
          metaY += 13;
          ctx.fillText('Envío sin cargo', x + 12, metaY);
          metaY += 13;
          if (p.sizes) {
            ctx.fillText('Talla: ' + String(p.sizes).slice(0, 28), x + 12, metaY);
            metaY += 13;
          }
          if (p.colors) {
            ctx.fillText('Color: ' + String(p.colors).slice(0, 28), x + 12, metaY);
            metaY += 13;
          }
          var imgTop = metaY + 8;
          var priceReserve = 44;
          var imgH = Math.max(140, y + cardH - priceReserve - imgTop);
          ctx.fillStyle = '#fafafa';
          ctx.fillRect(x + 8, imgTop, cardW - 16, imgH);
          await drawImg(p.img, x + 12, imgTop + 4, cardW - 24, imgH - 8, false);
          ctx.fillStyle = '#111111';
          ctx.font = 'bold 26px Oswald,system-ui,sans-serif';
          ctx.textAlign = 'left';
          ctx.fillText(p.price || '—', x + 14, y + cardH - 18);
          ctx.fillStyle = accent;
          ctx.beginPath();
          ctx.moveTo(x + cardW, y + cardH - 22);
          ctx.lineTo(x + cardW, y + cardH);
          ctx.lineTo(x + cardW - 22, y + cardH);
          ctx.closePath();
          ctx.fill();
          continue;
        }

        // Card shadow / plate
        if (isSw) {
          ctx.fillStyle = '#fff';
          ctx.fillRect(x + 5, y + 5, cardW, cardH);
        } else if (isPop) {
          ctx.fillStyle = '#111';
          ctx.fillRect(x + 6, y + 6, cardW, cardH);
        } else if (isDep) {
          ctx.fillStyle = accent;
          ctx.fillRect(x + 6, y + 6, cardW, cardH);
        }

        ctx.fillStyle = cardBg;
        ctx.fillRect(x, y, cardW, cardH);
        ctx.strokeStyle = isSw
          ? '#fff'
          : isPop || isTin
            ? '#111'
            : isDep
              ? accent
              : isLux
                ? accent
                : '#e5e7eb';
        ctx.lineWidth = isSw || isPop || isDep ? 3 : isLux || isTin ? 1.5 : 1;
        ctx.strokeRect(x, y, cardW, cardH);

        var imgH2 = 230;
        ctx.fillStyle = '#1a1a1a';
        ctx.fillRect(x, y, cardW, imgH2);
        await drawImg(p.img, x, y, cardW, imgH2, true);

        if (isSw) {
          ctx.fillStyle = '#000';
          ctx.fillRect(x + 12, y + 12, 36, 24);
          ctx.strokeStyle = '#fff';
          ctx.strokeRect(x + 12, y + 12, 36, 24);
          ctx.fillStyle = '#fff';
          ctx.font = 'bold 12px Oswald,sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(num, x + 30, y + 28);
        } else if (isPop) {
          ctx.fillStyle = accent;
          roundRect(x + 10, y + 10, 38, 38, 19);
          ctx.fill();
          ctx.strokeStyle = '#111';
          ctx.lineWidth = 3;
          roundRect(x + 10, y + 10, 38, 38, 19);
          ctx.stroke();
          ctx.fillStyle = '#fff';
          ctx.font = 'bold 14px Oswald,sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(num, x + 29, y + 34);
        } else if (isDep) {
          ctx.fillStyle = accent;
          ctx.fillRect(x + 10, y + 10, 44, 28);
          ctx.fillStyle = '#0a0a0a';
          ctx.font = 'bold 14px Oswald,sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(num, x + 32, y + 30);
        } else if (isLux) {
          ctx.strokeStyle = accent;
          ctx.lineWidth = 1;
          ctx.strokeRect(x + 12, y + 12, 40, 24);
          ctx.fillStyle = accent;
          ctx.font = '12px Georgia,serif';
          ctx.textAlign = 'center';
          ctx.fillText(num, x + 32, y + 28);
        }

        var bodyY = y + imgH2;
        ctx.fillStyle = cardBg;
        ctx.fillRect(x, bodyY, cardW, cardH - imgH2);
        ctx.fillStyle = pageFg;
        ctx.textAlign = 'left';
        ctx.font = isLux || isTin ? 'bold 16px Georgia,serif' : 'bold 16px Oswald,sans-serif';
        ctx.fillText(String(p.name || '').slice(0, 30).toUpperCase(), x + 14, bodyY + 28);
        if (isSw || isPop || isDep) {
          ctx.fillStyle = isLight || isPop ? 'rgba(0,0,0,.45)' : 'rgba(255,255,255,.55)';
          ctx.font = '12px system-ui,sans-serif';
          ctx.fillText('Toca Agregar para ver opciones', x + 14, bodyY + 52);
        }
        ctx.fillStyle = pageFg;
        ctx.font = 'bold 22px system-ui,sans-serif';
        ctx.fillText(p.price || '', x + 14, bodyY + 88);

        var btnLabel = '+ AGREGAR';
        var btnW = 96;
        var btnH = 32;
        var btnX = x + cardW - btnW - 14;
        var btnY = bodyY + 66;
        if (isSw) {
          ctx.fillStyle = isLight ? '#111' : '#fff';
          ctx.fillRect(btnX, btnY, btnW, btnH);
          ctx.fillStyle = isLight ? '#fff' : '#000';
        } else if (isPop) {
          ctx.fillStyle = '#00c2ff';
          ctx.fillRect(btnX, btnY, btnW, btnH);
          ctx.strokeStyle = '#111';
          ctx.lineWidth = 2;
          ctx.strokeRect(btnX, btnY, btnW, btnH);
          ctx.fillStyle = '#111';
        } else if (isDep) {
          ctx.fillStyle = accent;
          ctx.fillRect(btnX, btnY, btnW, btnH);
          ctx.fillStyle = '#0a0a0a';
        } else if (isLux) {
          ctx.fillStyle = accent;
          ctx.fillRect(btnX, btnY, btnW, btnH);
          ctx.fillStyle = '#0b0b0b';
        } else if (isTin) {
          ctx.strokeStyle = '#171717';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(btnX, btnY, btnW, btnH);
          ctx.fillStyle = '#171717';
        } else {
          ctx.fillStyle = accent;
          ctx.fillRect(btnX, btnY, btnW, btnH);
          ctx.fillStyle = '#fff';
        }
        if (isSw || isPop || isDep || isLux || isTin || !isDesign) {
          ctx.font = 'bold 12px system-ui,sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(btnLabel, btnX + btnW / 2, btnY + 21);
        }

        if (p.sizes) {
          var sizeLabel = 'TALLAS: ' + String(p.sizes).slice(0, 28);
          ctx.font = 'bold 11px system-ui,sans-serif';
          var sw = Math.min(cardW - 28, ctx.measureText(sizeLabel).width + 20);
          ctx.fillStyle = isSw ? '#fff' : isPop ? accent : '#f3f4f6';
          ctx.fillRect(x + 14, bodyY + 112, sw, 26);
          ctx.fillStyle = isPop ? '#fff' : '#000';
          ctx.textAlign = 'left';
          ctx.fillText(sizeLabel, x + 24, bodyY + 129);
        }
      }
      var rows = Math.ceil(g.items.length / cols);
      yCursor += rows * cardH + Math.max(0, rows - 1) * gap + 24;
    }

    var footY = logicalH - footerH;
    ctx.fillStyle = pageBg;
    ctx.fillRect(0, footY, W, footerH);
    ctx.fillStyle = pageFg;
    ctx.textAlign = 'center';
    if (isSw) {
      ctx.font = '20px sans-serif';
      ctx.fillText('\\u265B', W / 2, footY + 30);
      ctx.font = 'bold 20px Oswald,sans-serif';
      ctx.fillText(String(store).toUpperCase(), W / 2, footY + 58);
      ctx.font = '12px Oswald,sans-serif';
      ctx.fillText('WALK IN STYLE', W / 2, footY + 82);
    } else if (isPop) {
      ctx.fillStyle = '#ffe566';
      ctx.fillRect(W / 2 - 120, footY + 24, 240, 44);
      ctx.strokeStyle = '#111';
      ctx.lineWidth = 3;
      ctx.strokeRect(W / 2 - 120, footY + 24, 240, 44);
      ctx.fillStyle = '#111';
      ctx.font = 'bold 16px Oswald,sans-serif';
      ctx.fillText(String(store).toUpperCase(), W / 2, footY + 52);
    } else if (isDep || isLux || isTin) {
      ctx.font = isLux || isTin ? 'bold 18px Georgia,serif' : 'bold 18px Oswald,sans-serif';
      ctx.fillText(String(store).toUpperCase(), W / 2, footY + 48);
    }
    var link = getPublicCatalogLinkFromAdmin();
    if (link && !isInd) {
      ctx.fillStyle = isLight || isPop || isTin ? '#6b7280' : 'rgba(255,255,255,.5)';
      ctx.font = '11px system-ui,sans-serif';
      ctx.fillText(link, W / 2, logicalH - 18);
    }
    return canvas;
  }

`;

// Fix unicode escapes that were written as literal \\u in template - convert to real chars
let fixed = next
  .replace(/\\u\{1F6D2\}/g, '\u{1F6D2}')
  .replace(/\\u265B/g, '\u265B')
  .replace(/\\u5370/g, '\u5370');

s = s.slice(0, i0) + fixed + s.slice(i1);
fs.writeFileSync(p, s);

// Also make PNG export reuse full canvas for all design themes
s = fs.readFileSync(p, 'utf8');
const oldPngInd = `    var isInd = isIndustrialTheme(theme);
    if (isInd) {
      // Reusa el mismo canvas del PDF (diseño Industrial completo)`;
const newPngInd = `    var isInd = isIndustrialTheme(theme);
    if (isDesignTheme(theme)) {
      // Reusa el mismo canvas del PDF (diseño completo por plantilla)`;
if (s.includes(oldPngInd)) {
  s = s.replace(oldPngInd, newPngInd);
  s = s.replace(
    "toast('Imagen descargada con diseño Industrial.');",
    "toast('Imagen descargada con el diseño de tu plantilla.');"
  );
  fs.writeFileSync(p, s);
  console.log('png path updated for all design themes');
} else {
  console.log('png path already patched or marker missing');
}

console.log({
  hasPopChrome: s.includes('¡CATÁLOGO!'),
  hasPopYellow: s.includes('#ffe566'),
  hasKind: s.includes("var kind = designThemeKind(theme)"),
  len: s.length,
});
