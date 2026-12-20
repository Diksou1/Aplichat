/**
 * Revert urban grunge streetwear → previous clean streetwear look.
 */
const fs = require('fs');
const path = require('path');

const cssPath = path.join(__dirname, 'prod_deploy_popups_url', 'assets', 'catalog-themes.css');
let css = fs.readFileSync(cssPath, 'utf8');

const restoredBodyAndGrids = `html[data-catalog-theme='streetwear'] body,
html[data-catalog-theme='streetwear'] .min-h-screen,
html[data-catalog-theme='streetwear'] section.py-12,
html[data-catalog-theme='streetwear'] section.py-16,
html[data-catalog-theme='streetwear'] #catalog-products {
  background: #050505 !important;
  color: #f5f5f5 !important;
  font-family: 'Oswald', 'Arial Narrow', sans-serif !important;
}
`;

// Fix the stub left by urban patch
css = css.replace(
  /\/\* streetwear page bg moved to URBAN GRUNGE block \*\/\s*html\[data-catalog-theme='streetwear'\] body \{ color: #f5f5f5 !important; \}/,
  restoredBodyAndGrids.trim()
);

const oldGrids = `/* Product grids (viejo + nuevo) */
html[data-catalog-theme='streetwear'] #catalog-products .grid,
html[data-catalog-theme='streetwear'] section.py-12 .grid,
html[data-catalog-theme='streetwear'] section.py-16 .grid,
html[data-catalog-theme='streetwear'] .min-h-screen .grid.grid-cols-1 {
  grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
  gap: 1.15rem !important;
  max-width: 56rem;
  margin-left: auto;
  margin-right: auto;
}

@media (max-width: 640px) {
  html[data-catalog-theme='streetwear'] #catalog-products .grid,
  html[data-catalog-theme='streetwear'] section.py-12 .grid,
  html[data-catalog-theme='streetwear'] section.py-16 .grid,
  html[data-catalog-theme='streetwear'] .min-h-screen .grid.grid-cols-1 {
    grid-template-columns: 1fr !important;
  }
}

html[data-catalog-theme='streetwear'] #catalog-products .grid > div,
html[data-catalog-theme='streetwear'] section.py-12 .grid > div,
html[data-catalog-theme='streetwear'] section.py-16 .grid > div,
html[data-catalog-theme='streetwear'] .min-h-screen .grid.grid-cols-1 > div {
  background: #0a0a0a !important;
  background-color: #0a0a0a !important;
  border: 2px solid #fafafa !important;
  border-radius: 3px !important;
  box-shadow: 4px 4px 0 #fafafa !important;
  overflow: visible !important;
  padding: 0.65rem !important;
  position: relative !important;
  color: #fff !important;
}

/* Quitar fondo blanco del cuerpo de la card */
html[data-catalog-theme='streetwear'] .min-h-screen .grid > div .bg-white,
html[data-catalog-theme='streetwear'] .min-h-screen .grid > div [class*='bg-white'],
html[data-catalog-theme='streetwear'] .min-h-screen .grid > div .p-3,
html[data-catalog-theme='streetwear'] .min-h-screen .grid > div .p-4,
html[data-catalog-theme='streetwear'] section.py-12 .grid > div .p-3,
html[data-catalog-theme='streetwear'] section.py-12 .grid > div .p-4 {
  background: #0a0a0a !important;
  background-color: #0a0a0a !important;
  color: #fff !important;
}

html[data-catalog-theme='streetwear'] .min-h-screen .grid > div::after,
html[data-catalog-theme='streetwear'] section.py-12 .grid > div::after {
  content: '';
  position: absolute;
  inset: 8px;
  border: 1px solid rgba(255, 255, 255, 0.45);
  pointer-events: none;
  z-index: 3;
}

html[data-catalog-theme='streetwear'] .min-h-screen .grid > div::before,
html[data-catalog-theme='streetwear'] section.py-12 .grid > div::before {
  content: attr(data-apli-card-num);
  position: absolute;
  top: 14px;
  left: 14px;
  z-index: 5;
  min-width: 2rem;
  padding: 0.15rem 0.45rem;
  font-family: 'Oswald', Impact, sans-serif;
  font-weight: 700;
  font-size: 0.85rem;
  color: #000;
  background: #fff;
  clip-path: polygon(8% 0, 100% 6%, 94% 100%, 0 90%);
  box-shadow: 2px 2px 0 rgba(255, 255, 255, 0.25);
}

html[data-catalog-theme='streetwear'] .min-h-screen .grid > div img,
html[data-catalog-theme='streetwear'] section.py-12 .grid > div img {
  border-radius: 0 !important;
  aspect-ratio: 1 / 1;
  object-fit: cover;
  width: 100%;
}

html[data-catalog-theme='streetwear'] .min-h-screen h2,
html[data-catalog-theme='streetwear'] section.py-12 h2,
html[data-catalog-theme='streetwear'] .min-h-screen .text-2xl,
html[data-catalog-theme='streetwear'] section.py-12 .text-2xl {
  font-family: 'Oswald', Impact, sans-serif !important;
  text-transform: uppercase !important;
  letter-spacing: 0.14em !important;
  color: #fff !important;
  text-align: center !important;
}

html[data-catalog-theme='streetwear'] .min-h-screen .grid > div h3,
html[data-catalog-theme='streetwear'] .min-h-screen .grid > div .font-semibold,
html[data-catalog-theme='streetwear'] .min-h-screen .grid > div .font-bold,
html[data-catalog-theme='streetwear'] section.py-12 .grid > div h3 {
  font-family: 'Oswald', sans-serif !important;
  text-transform: uppercase !important;
  letter-spacing: 0.04em;
  color: #fff !important;
}

html[data-catalog-theme='streetwear'] .min-h-screen .grid > div p,
html[data-catalog-theme='streetwear'] section.py-12 .grid > div p,
html[data-catalog-theme='streetwear'] .min-h-screen .grid > div .text-gray-500,
html[data-catalog-theme='streetwear'] .min-h-screen .grid > div .text-gray-600,
html[data-catalog-theme='streetwear'] .min-h-screen .grid > div .text-gray-400 {
  color: #d4d4d4 !important;
}

html[data-catalog-theme='streetwear'] [data-apli-tallas] {
  display: block;
  margin-top: 0.4rem;
  font-family: 'Oswald', sans-serif;
  font-size: 0.72rem;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: #fff;
}
html[data-catalog-theme='streetwear'] [data-apli-tallas] b {
  display: inline-block;
  margin-top: 0.2rem;
  padding: 0.15rem 0.55rem 0.2rem;
  background: #fff;
  color: #000;
  font-weight: 700;
  transform: skewX(-8deg);
}

html[data-catalog-theme='streetwear'] .min-h-screen .grid > div button,
html[data-catalog-theme='streetwear'] section.py-12 .grid > div button {
  border-radius: 2px !important;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  font-family: 'Oswald', sans-serif !important;
  background: #fff !important;
  color: #000 !important;
}

`;

const simRestored = `[data-apli-catalog-sim='streetwear'],
[data-apli-catalog-sim='streetwear'] .space-y-16,
[data-apli-catalog-sim='streetwear'] .scroll-mt-16 {
  background: #050505 !important;
  color: #f5f5f5 !important;
  font-family: 'Oswald', 'Arial Narrow', sans-serif !important;
  border-radius: 12px;
  padding: 12px 10px 20px;
}

[data-apli-catalog-sim='streetwear'] h3,
[data-apli-catalog-sim='streetwear'] .text-xl,
[data-apli-catalog-sim='streetwear'] .text-2xl,
[data-apli-catalog-sim='streetwear'] .font-bold.text-gray-900 {
  color: #fff !important;
  font-family: 'Oswald', Impact, sans-serif !important;
  text-transform: uppercase !important;
  letter-spacing: 0.12em !important;
}

[data-apli-catalog-sim='streetwear'] .grid.grid-cols-1,
[data-apli-catalog-sim='streetwear'] .grid {
  grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
  gap: 1.1rem !important;
  max-width: 56rem;
  margin-left: auto;
  margin-right: auto;
}

@media (max-width: 640px) {
  [data-apli-catalog-sim='streetwear'] .grid.grid-cols-1,
  [data-apli-catalog-sim='streetwear'] .grid {
    grid-template-columns: 1fr !important;
  }
}

[data-apli-catalog-sim='streetwear'] .grid > div {
  background: #0a0a0a !important;
  border: 2px solid #fafafa !important;
  border-radius: 3px !important;
  box-shadow: 4px 4px 0 #fafafa !important;
  overflow: visible !important;
  padding: 0.65rem !important;
  position: relative !important;
  color: #fff !important;
}

[data-apli-catalog-sim='streetwear'] .grid > div .bg-white,
[data-apli-catalog-sim='streetwear'] .grid > div .p-3,
[data-apli-catalog-sim='streetwear'] .grid > div .p-4,
[data-apli-catalog-sim='streetwear'] .grid > div [class*='bg-white'] {
  background: #0a0a0a !important;
  color: #fff !important;
}

[data-apli-catalog-sim='streetwear'] .grid > div::before {
  content: attr(data-apli-card-num);
  position: absolute;
  top: 14px;
  left: 14px;
  z-index: 5;
  min-width: 2rem;
  padding: 0.15rem 0.45rem;
  font-family: 'Oswald', Impact, sans-serif;
  font-weight: 700;
  font-size: 0.85rem;
  color: #000;
  background: #fff;
  clip-path: polygon(8% 0, 100% 6%, 94% 100%, 0 90%);
}

[data-apli-catalog-sim='streetwear'] .grid > div::after {
  content: '';
  position: absolute;
  inset: 8px;
  border: 1px solid rgba(255, 255, 255, 0.45);
  pointer-events: none;
  z-index: 3;
}

[data-apli-catalog-sim='streetwear'] .grid > div img {
  border-radius: 0 !important;
  aspect-ratio: 1 / 1;
  object-fit: cover;
  width: 100%;
}

[data-apli-catalog-sim='streetwear'] .grid > div button {
  border-radius: 2px !important;
  background: #fff !important;
  color: #000 !important;
  text-transform: uppercase;
  font-family: 'Oswald', sans-serif !important;
}

`;

const urbanStart = css.indexOf('/* ========== STREETWEAR URBAN GRUNGE');
let afterUrban = css.indexOf(`/* Sim admin */`);
if (afterUrban < 0) afterUrban = css.indexOf(`[data-apli-catalog-sim='noche'],`);
if (urbanStart < 0 || afterUrban < 0) throw new Error('urban/after markers ' + urbanStart + ' ' + afterUrban);
css = css.slice(0, urbanStart) + oldGrids + '\n' + simRestored + css.slice(afterUrban);

// Clean leftover urban crown/header rules if any
css = css.replace(/\n\[data-apli-theme-chrome='streetwear-header'\] \.sw-title \{[\s\S]*?\[data-apli-theme-chrome='streetwear-footer'\] \.sw-brand \{[\s\S]*?\}\n/g, '\n');
css = css.replace(/html\[data-catalog-theme='streetwear'\] \.sw-card-crown \{[\s\S]*?\}\n/g, '');
css = css.replace(/\[data-apli-catalog-sim='streetwear'\] \.sw-card-crown \{[\s\S]*?\}\n/g, '');
css = css.replace(/Rubik Dirt, /g, '');
css = css.replace(/\/\* Sim admin \*\/\s*/g, '');

fs.writeFileSync(cssPath, css);
console.log('CSS restored', css.length, 'urban?', css.includes('URBAN'), '4px?', css.includes('4px 4px 0 #fafafa'));

// JS revert
const jsPath = path.join(__dirname, 'prod_deploy_popups_url', 'assets', 'catalog-templates.js');
let js = fs.readFileSync(jsPath, 'utf8');
js = js.replace(/__apliCatalogThemesV12/g, '__apliCatalogThemesV13'); // new guard so clients reload reverted CSS/JS

// remove ensureUrbanFonts function
js = js.replace(/\n  function ensureUrbanFonts\(\) \{[\s\S]*?\n  \}\n\n/, '\n');
js = js.replace(/\n    ensureUrbanFonts\(\);\n/g, '\n');

const crownStamp = `    productCards().forEach(function (card, i) {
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

const plainStamp = `    productCards().forEach(function (card, i) {
      card.setAttribute('data-apli-card-num', String(i + 1).padStart(2, '0'));
      upsertTallasLabel(card);
    });`;

if (js.includes(crownStamp)) js = js.replace(crownStamp, plainStamp);
else if (js.includes("crown.className = 'sw-card-crown'")) {
  throw new Error('crown stamp present but not exact match');
}

// strip any remaining crowns on next decorate via small cleanup helper - optional
if (!js.includes('removeUrbanCrowns')) {
  js = js.replace(
    plainStamp,
    `    document.querySelectorAll('.sw-card-crown').forEach(function (el) { el.remove(); });
` + plainStamp
  );
}

fs.writeFileSync(jsPath, js);

function copy(a, b) {
  fs.copyFileSync(a, b);
}
copy(cssPath, path.join(__dirname, '..', 'dist', 'assets', 'catalog-themes.css'));
copy(jsPath, path.join(__dirname, '..', 'dist', 'assets', 'catalog-templates.js'));

function bump(html) {
  let h = fs.readFileSync(html, 'utf8');
  h = h.replace(/catalog-themes\.css\?v=\d+/g, 'catalog-themes.css?v=13');
  h = h.replace(/catalog-templates\.js\?v=\d+/g, 'catalog-templates.js?v=1788608000017');
  h = h.replace(/family=Rubik\+Dirt&/g, '');
  fs.writeFileSync(html, h);
}
bump(path.join(__dirname, 'prod_deploy_popups_url', 'index.html'));
bump(path.join(__dirname, '..', 'dist', 'index.html'));

const js2 = fs.readFileSync(jsPath, 'utf8');
const css2 = fs.readFileSync(cssPath, 'utf8');
if (css2.includes('URBAN GRUNGE')) throw new Error('urban still in css');
if (!css2.includes('4px 4px 0 #fafafa')) throw new Error('old shadow missing');
if (js2.includes('ensureUrbanFonts')) throw new Error('fonts helper still there');
if (js2.includes("crown.className = 'sw-card-crown'")) throw new Error('crown inject still there');
console.log('OK reverted to previous streetwear');
