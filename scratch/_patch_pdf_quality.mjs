import fs from 'fs';

const path =
  'C:/Users/Marihuana/Downloads/Apli Chat/scratch/prod_deploy_popups_url/assets/catalog-templates.js';
let c = fs.readFileSync(path, 'utf8');

function mustReplace(label, oldStr, newStr) {
  if (!c.includes(oldStr)) {
    console.error('FAIL:', label);
    process.exit(1);
  }
  c = c.replace(oldStr, newStr);
  console.log('OK:', label);
}

mustReplace(
  'start',
  `  async function renderCatalogExportCanvas(theme, products, opts) {
    opts = opts || {};
    var kept = opts.kept || [];
    var store = opts.store || getStoreDisplayName();
    var isSw = isStreetwearFamily(theme);
    var isInd = isIndustrialTheme(theme);
    var isLight = isStreetwearLight(theme) || isInd;
    var cols = isInd ? 3 : 2;
    var cardW = isInd ? 220 : 340;
    var cardH = isInd ? 360 : 420;
    var gap = isInd ? 16 : 20;
    var padX = 28;
    var W = padX * 2 + cols * cardW + (cols - 1) * gap;
    var navH = isInd ? 0 : 64;
    var heroH = isInd ? 0 : 240;
    var introH = isInd ? 150 : isSw ? 140 : 80;
    var footerH = isInd ? 40 : isSw ? 130 : 80;`,
  `  async function renderCatalogExportCanvas(theme, products, opts) {
    opts = opts || {};
    var kept = opts.kept || [];
    var store = opts.store || getStoreDisplayName();
    var isSw = isStreetwearFamily(theme);
    var isInd = isIndustrialTheme(theme);
    var isLight = isStreetwearLight(theme) || isInd;
    var productCount = (products || []).length;
    var exportScale = opts.exportScale || 2.5;
    var cols;
    var cardW;
    var cardH;
    var gap;
    var padX;
    if (isInd) {
      cols = productCount <= 1 ? 1 : productCount <= 6 ? 2 : 3;
      gap = cols === 1 ? 0 : 22;
      padX = 40;
      if (cols === 1) {
        cardW = 520;
        cardH = 640;
      } else if (cols === 2) {
        cardW = 320;
        cardH = 480;
      } else {
        cardW = 240;
        cardH = 400;
      }
    } else {
      cols = 2;
      cardW = 340;
      cardH = 420;
      gap = 20;
      padX = 28;
    }
    var W = padX * 2 + cols * cardW + Math.max(0, cols - 1) * gap;
    var navH = isInd ? 0 : 64;
    var heroH = isInd ? 0 : 240;
    var introH = isInd ? (cols === 1 ? 160 : 150) : isSw ? 140 : 80;
    var footerH = isInd ? 48 : isSw ? 130 : 80;`
);

mustReplace(
  'canvas',
  `    var H = navH + heroH + introH + gridH + footerH;
    var canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = Math.max(H, 900);
    var ctx = canvas.getContext('2d');
    var pageBg = isInd
      ? '#f2f2f2'
      : isSw
        ? isLight
          ? '#ffffff'
          : '#050505'
        : (theme && theme.pageBg) || '#f9fafb';`,
  `    var H = navH + heroH + introH + gridH + footerH;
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
    canvas._apliPdfBg = isInd || isLight || !isSw ? '#ffffff' : '#050505';
    var pageBg = isInd
      ? '#f2f2f2'
      : isSw
        ? isLight
          ? '#ffffff'
          : '#050505'
        : (theme && theme.pageBg) || '#f9fafb';`
);

mustReplace(
  'fillRect page',
  `    ctx.fillStyle = pageBg;
    ctx.fillRect(0, 0, W, canvas.height);`,
  `    ctx.fillStyle = pageBg;
    ctx.fillRect(0, 0, W, logicalH);`
);

mustReplace(
  'drawImg smooth',
  `      try {
        if (cover) {
          var ir = im.width / im.height;`,
  `      try {
        ctx.imageSmoothingEnabled = true;
        try {
          ctx.imageSmoothingQuality = 'high';
        } catch (eHq) {}
        if (cover) {
          var ir = im.width / im.height;`
);

mustReplace(
  'ind imgH',
  `          var imgTop = metaY + 4;
          var priceReserve = 40;
          var imgH = Math.max(110, y + cardH - priceReserve - imgTop);`,
  `          var imgTop = metaY + 8;
          var priceReserve = cols === 1 ? 56 : 44;
          var imgH = Math.max(cols === 1 ? 280 : 140, y + cardH - priceReserve - imgTop);`
);

mustReplace(
  'ind price font',
  `          ctx.fillStyle = '#111111';
          ctx.font = 'bold 26px Oswald,system-ui,sans-serif';
          ctx.textAlign = 'left';
          ctx.fillText(p.price || '—', x + 12, y + cardH - 18);`,
  `          ctx.fillStyle = '#111111';
          ctx.font =
            cols === 1
              ? 'bold 36px Oswald,system-ui,sans-serif'
              : 'bold 26px Oswald,system-ui,sans-serif';
          ctx.textAlign = 'left';
          ctx.fillText(p.price || '—', x + 14, y + cardH - (cols === 1 ? 22 : 18));`
);

mustReplace(
  'footer',
  `    var footY = canvas.height - footerH;
    ctx.fillStyle = pageBg;
    ctx.fillRect(0, footY, W, footerH);`,
  `    var footY = logicalH - footerH;
    ctx.fillStyle = pageBg;
    ctx.fillRect(0, footY, W, footerH);`
);

mustReplace(
  'link y',
  `      ctx.fillText(link, W / 2, canvas.height - 18);`,
  `      ctx.fillText(link, W / 2, logicalH - 18);`
);

mustReplace(
  'pdf blob',
  `  function canvasToPdfBlob(canvas) {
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
      var dataUrl = slice.toDataURL('image/jpeg', 0.93);`,
  `  function canvasToPdfBlob(canvas) {
    var pageW = 595;
    var pageH = 842;
    var scale = pageW / canvas.width;
    var sliceSrcH = Math.max(1, Math.floor(pageH / scale));
    var pages = [];
    var y = 0;
    var bg = (canvas && canvas._apliPdfBg) || '#ffffff';
    while (y < canvas.height) {
      var h = Math.min(sliceSrcH, canvas.height - y);
      var slice = document.createElement('canvas');
      slice.width = canvas.width;
      slice.height = h;
      var sctx = slice.getContext('2d');
      sctx.imageSmoothingEnabled = true;
      try {
        sctx.imageSmoothingQuality = 'high';
      } catch (eQ) {}
      sctx.fillStyle = bg;
      sctx.fillRect(0, 0, slice.width, slice.height);
      sctx.drawImage(canvas, 0, y, canvas.width, h, 0, 0, canvas.width, h);
      var dataUrl = slice.toDataURL('image/jpeg', 0.96);`
);

fs.writeFileSync(path, c);
console.log('done', c.length);
