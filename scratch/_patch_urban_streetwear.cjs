/**
 * Urbanize streetwear theme: chalk frames, circular stamps, crowns, grain, Rubik Dirt.
 */
const fs = require('fs');
const path = require('path');

const cssPath = path.join(__dirname, 'prod_deploy_popups_url', 'assets', 'catalog-themes.css');
let css = fs.readFileSync(cssPath, 'utf8');

const urbanBlock = `
/* ========== STREETWEAR URBAN GRUNGE (ref. catálogo sneakers) ========== */
html[data-catalog-theme='streetwear'] body,
html[data-catalog-theme='streetwear'] .min-h-screen,
html[data-catalog-theme='streetwear'] section.py-12,
html[data-catalog-theme='streetwear'] section.py-16,
html[data-catalog-theme='streetwear'] #catalog-products {
  background-color: #050505 !important;
  background-image:
    radial-gradient(ellipse at 20% 0%, rgba(255,255,255,0.04), transparent 45%),
    radial-gradient(ellipse at 80% 100%, rgba(255,255,255,0.03), transparent 40%),
    url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 0.07 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E") !important;
  background-size: auto, auto, 180px 180px !important;
  color: #f5f5f5 !important;
  font-family: 'Oswald', 'Arial Narrow', sans-serif !important;
}

html[data-catalog-theme='streetwear'] #catalog-products .grid,
html[data-catalog-theme='streetwear'] section.py-12 .grid,
html[data-catalog-theme='streetwear'] section.py-16 .grid,
html[data-catalog-theme='streetwear'] .min-h-screen .grid.grid-cols-1 {
  grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
  gap: 1.35rem 1.15rem !important;
  max-width: 56rem;
  margin-left: auto;
  margin-right: auto;
  padding: 0.25rem !important;
}

@media (max-width: 640px) {
  html[data-catalog-theme='streetwear'] #catalog-products .grid,
  html[data-catalog-theme='streetwear'] section.py-12 .grid,
  html[data-catalog-theme='streetwear'] section.py-16 .grid,
  html[data-catalog-theme='streetwear'] .min-h-screen .grid.grid-cols-1 {
    grid-template-columns: 1fr !important;
  }
}

/* Marco tipo tiza / paint stroke */
html[data-catalog-theme='streetwear'] #catalog-products .grid > div,
html[data-catalog-theme='streetwear'] section.py-12 .grid > div,
html[data-catalog-theme='streetwear'] section.py-16 .grid > div,
html[data-catalog-theme='streetwear'] .min-h-screen .grid.grid-cols-1 > div {
  background: transparent !important;
  background-color: transparent !important;
  border: none !important;
  border-radius: 0 !important;
  box-shadow: none !important;
  overflow: visible !important;
  padding: 1.1rem 0.9rem 1rem !important;
  position: relative !important;
  color: #fff !important;
  isolation: isolate;
}

html[data-catalog-theme='streetwear'] .min-h-screen .grid > div .bg-white,
html[data-catalog-theme='streetwear'] .min-h-screen .grid > div [class*='bg-white'],
html[data-catalog-theme='streetwear'] .min-h-screen .grid > div .p-3,
html[data-catalog-theme='streetwear'] .min-h-screen .grid > div .p-4,
html[data-catalog-theme='streetwear'] section.py-12 .grid > div .p-3,
html[data-catalog-theme='streetwear'] section.py-12 .grid > div .p-4 {
  background: transparent !important;
  background-color: transparent !important;
  color: #fff !important;
}

/* Borde irregular chalk (SVG stroke) */
html[data-catalog-theme='streetwear'] .min-h-screen .grid > div::after,
html[data-catalog-theme='streetwear'] section.py-12 .grid > div::after {
  content: '' !important;
  position: absolute !important;
  inset: 0 !important;
  pointer-events: none !important;
  z-index: 4 !important;
  border: none !important;
  background:
    url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100' preserveAspectRatio='none'%3E%3Cpath d='M3.2 6.5 C2.4 18 2.1 35 2.8 52 C3.4 68 2.2 82 4.1 94.2 C18 96.8 38 97.5 55 97.1 C72 96.6 88 95.2 96.2 93.4 C97.4 78 97.8 58 97.2 40 C96.6 22 97.5 10 95.8 4.2 C78 2.4 55 2.1 35 2.8 C18 3.4 8 4.6 3.2 6.5 Z' fill='none' stroke='white' stroke-width='1.35' stroke-linejoin='round' vector-effect='non-scaling-stroke'/%3E%3Cpath d='M6 9 C5.2 22 5 40 5.6 58 C6.1 74 5.4 86 7 92 C22 94.2 42 94.8 60 94.2 C78 93.6 90 92 93.5 90.5 C94.5 74 94.8 52 94.2 34 C93.6 18 94.2 10 92.5 7.2 C74 5.2 50 4.8 30 5.6 C14 6.3 8.2 7.6 6 9 Z' fill='none' stroke='white' stroke-opacity='0.45' stroke-width='0.7' stroke-linejoin='round' vector-effect='non-scaling-stroke'/%3E%3C/svg%3E")
    center / 100% 100% no-repeat !important;
  opacity: 0.95;
  filter: contrast(1.15) brightness(1.05);
}

/* Número circular stamp (como la ref.) */
html[data-catalog-theme='streetwear'] .min-h-screen .grid > div::before,
html[data-catalog-theme='streetwear'] section.py-12 .grid > div::before {
  content: attr(data-apli-card-num) !important;
  position: absolute !important;
  top: 18px !important;
  left: 18px !important;
  z-index: 6 !important;
  width: 2.35rem !important;
  height: 2.35rem !important;
  min-width: 0 !important;
  padding: 0 !important;
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  font-family: 'Rubik Dirt', 'Oswald', Impact, sans-serif !important;
  font-weight: 400 !important;
  font-size: 0.95rem !important;
  letter-spacing: 0.02em !important;
  color: #fff !important;
  background: transparent !important;
  border: 2.5px solid #fff !important;
  border-radius: 50% !important;
  box-shadow:
    0 0 0 1px rgba(0,0,0,0.35),
    inset 0 0 0 1px rgba(255,255,255,0.25) !important;
  clip-path: none !important;
  transform: rotate(-6deg);
  text-shadow: 0 1px 0 rgba(0,0,0,0.6);
}

/* Corona encima de la foto */
html[data-catalog-theme='streetwear'] .sw-card-crown {
  position: absolute;
  top: 1.05rem;
  left: 50%;
  transform: translateX(-50%);
  z-index: 5;
  font-size: 1.15rem;
  line-height: 1;
  color: #fff;
  pointer-events: none;
  text-shadow: 0 1px 0 #000, 1px 1px 0 rgba(255,255,255,0.25);
  filter: drop-shadow(0 1px 0 rgba(0,0,0,0.8));
}

html[data-catalog-theme='streetwear'] .min-h-screen .grid > div img,
html[data-catalog-theme='streetwear'] section.py-12 .grid > div img {
  border-radius: 0 !important;
  aspect-ratio: 1 / 1;
  object-fit: contain !important;
  object-position: center !important;
  width: 100%;
  background: transparent !important;
  margin-top: 0.35rem;
  padding: 0.35rem 0.55rem 0.15rem;
  filter: drop-shadow(0 8px 14px rgba(0,0,0,0.55));
}

html[data-catalog-theme='streetwear'] .min-h-screen h2,
html[data-catalog-theme='streetwear'] section.py-12 h2,
html[data-catalog-theme='streetwear'] .min-h-screen .text-2xl,
html[data-catalog-theme='streetwear'] section.py-12 .text-2xl {
  font-family: 'Rubik Dirt', 'Oswald', Impact, sans-serif !important;
  text-transform: uppercase !important;
  letter-spacing: 0.16em !important;
  color: #fff !important;
  text-align: center !important;
  text-shadow: 2px 2px 0 rgba(0,0,0,0.85), -1px 0 0 rgba(255,255,255,0.15);
}

html[data-catalog-theme='streetwear'] .min-h-screen .grid > div h3,
html[data-catalog-theme='streetwear'] .min-h-screen .grid > div .font-semibold,
html[data-catalog-theme='streetwear'] .min-h-screen .grid > div .font-bold,
html[data-catalog-theme='streetwear'] section.py-12 .grid > div h3 {
  font-family: 'Rubik Dirt', 'Oswald', Impact, sans-serif !important;
  text-transform: uppercase !important;
  letter-spacing: 0.06em !important;
  color: #fff !important;
  text-align: center !important;
  font-size: clamp(0.95rem, 2.4vw, 1.15rem) !important;
  line-height: 1.15 !important;
  text-shadow: 1px 1px 0 #000, 2px 2px 0 rgba(255,255,255,0.12);
  margin-top: 0.35rem !important;
}

html[data-catalog-theme='streetwear'] .min-h-screen .grid > div p,
html[data-catalog-theme='streetwear'] section.py-12 .grid > div p,
html[data-catalog-theme='streetwear'] .min-h-screen .grid > div .text-gray-500,
html[data-catalog-theme='streetwear'] .min-h-screen .grid > div .text-gray-600,
html[data-catalog-theme='streetwear'] .min-h-screen .grid > div .text-gray-400 {
  color: rgba(255,255,255,0.78) !important;
  text-align: center !important;
}

/* Precio + tallas estilo flyer */
html[data-catalog-theme='streetwear'] .min-h-screen .grid > div [class*='text-lg'],
html[data-catalog-theme='streetwear'] .min-h-screen .grid > div [class*='font-extrabold'],
html[data-catalog-theme='streetwear'] section.py-12 .grid > div [class*='font-bold'][class*='text-'] {
  font-family: 'Oswald', sans-serif !important;
  letter-spacing: 0.08em !important;
  text-align: center !important;
}

html[data-catalog-theme='streetwear'] [data-apli-tallas] {
  display: block;
  margin-top: 0.35rem;
  font-family: 'Oswald', sans-serif;
  font-size: 0.78rem;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: #fff;
  text-align: center;
  text-shadow: 1px 1px 0 #000;
}
html[data-catalog-theme='streetwear'] [data-apli-tallas] b {
  display: inline !important;
  margin: 0 !important;
  padding: 0 !important;
  background: transparent !important;
  color: #fff !important;
  font-weight: 600 !important;
  transform: none !important;
}

html[data-catalog-theme='streetwear'] .min-h-screen .grid > div button,
html[data-catalog-theme='streetwear'] section.py-12 .grid > div button {
  border-radius: 0 !important;
  text-transform: uppercase;
  letter-spacing: 0.12em;
  font-family: 'Oswald', sans-serif !important;
  background: #fff !important;
  color: #000 !important;
  border: 2px solid #fff !important;
  box-shadow: 3px 3px 0 rgba(255,255,255,0.25) !important;
  clip-path: polygon(2% 0, 100% 4%, 98% 100%, 0 96%);
}

[data-apli-theme-chrome='streetwear-header'] .sw-title {
  font-family: 'Rubik Dirt', 'Oswald', Impact, sans-serif !important;
  text-shadow: 3px 3px 0 #000, -1px -1px 0 rgba(255,255,255,0.2) !important;
}
[data-apli-theme-chrome='streetwear-header'] .sw-crown {
  font-size: 1.75rem !important;
  filter: drop-shadow(0 2px 0 #000);
}
[data-apli-theme-chrome='streetwear-footer'] .sw-brand {
  font-family: 'Rubik Dirt', 'Oswald', Impact, sans-serif !important;
  letter-spacing: 0.18em !important;
}

/* Sim admin */
[data-apli-catalog-sim='streetwear'],
[data-apli-catalog-sim='streetwear'] .space-y-16,
[data-apli-catalog-sim='streetwear'] .scroll-mt-16 {
  background-color: #050505 !important;
  background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 0.07 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E") !important;
  color: #f5f5f5 !important;
  font-family: 'Oswald', 'Arial Narrow', sans-serif !important;
  border-radius: 12px;
  padding: 12px 10px 20px;
}
[data-apli-catalog-sim='streetwear'] .grid > div {
  background: transparent !important;
  border: none !important;
  box-shadow: none !important;
  border-radius: 0 !important;
  padding: 1rem 0.85rem !important;
  position: relative !important;
  color: #fff !important;
}
[data-apli-catalog-sim='streetwear'] .grid > div::after {
  content: '' !important;
  position: absolute !important;
  inset: 0 !important;
  pointer-events: none !important;
  z-index: 4 !important;
  background:
    url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100' preserveAspectRatio='none'%3E%3Cpath d='M3.2 6.5 C2.4 18 2.1 35 2.8 52 C3.4 68 2.2 82 4.1 94.2 C18 96.8 38 97.5 55 97.1 C72 96.6 88 95.2 96.2 93.4 C97.4 78 97.8 58 97.2 40 C96.6 22 97.5 10 95.8 4.2 C78 2.4 55 2.1 35 2.8 C18 3.4 8 4.6 3.2 6.5 Z' fill='none' stroke='white' stroke-width='1.35' stroke-linejoin='round' vector-effect='non-scaling-stroke'/%3E%3C/svg%3E")
    center / 100% 100% no-repeat !important;
}
[data-apli-catalog-sim='streetwear'] .grid > div::before {
  content: attr(data-apli-card-num) !important;
  position: absolute !important;
  top: 16px !important;
  left: 16px !important;
  z-index: 6 !important;
  width: 2.2rem !important;
  height: 2.2rem !important;
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  border-radius: 50% !important;
  border: 2.5px solid #fff !important;
  background: transparent !important;
  color: #fff !important;
  font-family: 'Rubik Dirt', Oswald, Impact, sans-serif !important;
  clip-path: none !important;
  transform: rotate(-6deg);
  padding: 0 !important;
  min-width: 0 !important;
}
[data-apli-catalog-sim='streetwear'] .grid > div img {
  object-fit: contain !important;
  background: transparent !important;
  filter: drop-shadow(0 6px 10px rgba(0,0,0,0.5));
}
[data-apli-catalog-sim='streetwear'] .grid > div h3,
[data-apli-catalog-sim='streetwear'] .grid > div .font-semibold,
[data-apli-catalog-sim='streetwear'] .grid > div .font-bold {
  font-family: 'Rubik Dirt', Oswald, Impact, sans-serif !important;
  text-align: center !important;
  text-transform: uppercase !important;
}
[data-apli-catalog-sim='streetwear'] .sw-card-crown {
  position: absolute;
  top: 0.9rem;
  left: 50%;
  transform: translateX(-50%);
  z-index: 5;
  font-size: 1.05rem;
  color: #fff;
  pointer-events: none;
}
`;

// Remove old product-grid streetwear rules + sim streetwear card rules by cutting from marker to editorial grid
const startMarker = `/* Product grids (viejo + nuevo) */`;
const endMarker = `html[data-catalog-theme='editorial'] #catalog-products .grid,`;
const i0 = css.indexOf(startMarker);
const i1 = css.indexOf(endMarker);
if (i0 < 0 || i1 < 0) throw new Error('css markers missing ' + i0 + ' ' + i1);

// Also remove old body streetwear bg block at line ~90 - replace with comment pointing to urban
css = css.replace(
  /html\[data-catalog-theme='streetwear'\] body,\s*html\[data-catalog-theme='streetwear'\] \.min-h-screen,\s*html\[data-catalog-theme='streetwear'\] section\.py-12,\s*html\[data-catalog-theme='streetwear'\] section\.py-16,\s*html\[data-catalog-theme='streetwear'\] #catalog-products \{[\s\S]*?\n\}/,
  `/* streetwear page bg moved to URBAN GRUNGE block */\nhtml[data-catalog-theme='streetwear'] body { color: #f5f5f5 !important; }`
);

// Remove old sim streetwear section (from sim streetwear to noche)
const simStart = css.indexOf(`[data-apli-catalog-sim='streetwear'],`);
const simEnd = css.indexOf(`[data-apli-catalog-sim='noche'],`);
if (simStart < 0 || simEnd < 0) throw new Error('sim markers ' + simStart + ' ' + simEnd);

// Re-find product grid after first replace
const i0b = css.indexOf(startMarker);
const i1b = css.indexOf(endMarker);
css = css.slice(0, i0b) + urbanBlock + '\n' + css.slice(i1b);

// Re-find sim after product replace
const simStart2 = css.indexOf(`[data-apli-catalog-sim='streetwear'],`);
const simEnd2 = css.indexOf(`[data-apli-catalog-sim='noche'],`);
if (simStart2 >= 0 && simEnd2 > simStart2) {
  css = css.slice(0, simStart2) + css.slice(simEnd2);
}

fs.writeFileSync(cssPath, css);
console.log('CSS updated', css.length);

// JS: inject crowns + load Rubik Dirt + bump guard
const jsPath = path.join(__dirname, 'prod_deploy_popups_url', 'assets', 'catalog-templates.js');
let js = fs.readFileSync(jsPath, 'utf8');
js = js.replace(/__apliCatalogThemesV11/g, '__apliCatalogThemesV12');

if (!js.includes('ensureUrbanFonts')) {
  const insertAfter = `  var API_BASE = (function () {`;
  const fontHelper = `  function ensureUrbanFonts() {
    if (document.getElementById('apli-urban-fonts')) return;
    var l = document.createElement('link');
    l.id = 'apli-urban-fonts';
    l.rel = 'stylesheet';
    l.href =
      'https://fonts.googleapis.com/css2?family=Rubik+Dirt&family=Oswald:wght@400;500;600;700&display=swap';
    document.head.appendChild(l);
  }

  `;
  js = js.replace(insertAfter, fontHelper + insertAfter);
}

const oldStamp = `    productCards().forEach(function (card, i) {
      card.setAttribute('data-apli-card-num', String(i + 1).padStart(2, '0'));
      upsertTallasLabel(card);
    });`;

const newStamp = `    ensureUrbanFonts();
    productCards().forEach(function (card, i) {
      card.setAttribute('data-apli-card-num', String(i + 1).padStart(2, '0'));
      upsertTallasLabel(card);
      if (!card.querySelector('.sw-card-crown')) {
        var crown = document.createElement('span');
        crown.className = 'sw-card-crown';
        crown.setAttribute('aria-hidden', 'true');
        crown.textContent = '♛';
        card.insertBefore(crown, card.firstChild);
      }
    });`;

if (!js.includes(oldStamp)) throw new Error('stamp block missing');
js = js.replace(oldStamp, newStamp);

// also call ensureUrbanFonts when applying streetwear theme
js = js.replace(
  `if (!theme || theme.id !== 'streetwear') return;`,
  `if (!theme || theme.id !== 'streetwear') return;\n    ensureUrbanFonts();`
);

fs.writeFileSync(jsPath, js);

// sync dist + bump html
function copy(a, b) {
  fs.copyFileSync(a, b);
  console.log('copied', path.basename(a));
}
copy(cssPath, path.join(__dirname, '..', 'dist', 'assets', 'catalog-themes.css'));
copy(jsPath, path.join(__dirname, '..', 'dist', 'assets', 'catalog-templates.js'));

function bump(html) {
  let h = fs.readFileSync(html, 'utf8');
  h = h.replace(/catalog-themes\.css\?v=\d+/g, 'catalog-themes.css?v=12');
  h = h.replace(/catalog-templates\.js\?v=\d+/g, 'catalog-templates.js?v=1788608000016');
  // ensure Rubik Dirt in head fonts if Oswald link exists
  if (!h.includes('Rubik+Dirt') && h.includes('Oswald')) {
    h = h.replace(
      'family=Oswald:wght@400;500;600;700',
      'family=Rubik+Dirt&family=Oswald:wght@400;500;600;700'
    );
  }
  fs.writeFileSync(html, h);
  console.log('bumped', html);
}
bump(path.join(__dirname, 'prod_deploy_popups_url', 'index.html'));
bump(path.join(__dirname, '..', 'dist', 'index.html'));

// sanity
const js2 = fs.readFileSync(jsPath, 'utf8');
const css2 = fs.readFileSync(cssPath, 'utf8');
['__apliCatalogThemesV12', 'sw-card-crown', 'ensureUrbanFonts', 'Rubik+Dirt'].forEach((k) => {
  if (!js2.includes(k) && k !== 'Rubik+Dirt') throw new Error('js missing ' + k);
});
if (!css2.includes('URBAN GRUNGE')) throw new Error('css missing urban');
if (!css2.includes('sw-card-crown')) throw new Error('css missing crown');
console.log('OK urban streetwear');
