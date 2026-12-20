import fs from 'fs';

const cssPath =
  'C:/Users/Marihuana/Downloads/Apli Chat/scratch/prod_deploy_popups_url/assets/catalog-themes.css';
const jsPath =
  'C:/Users/Marihuana/Downloads/Apli Chat/scratch/prod_deploy_popups_url/assets/catalog-templates.js';

const cssBlock = `
/* ========== Per-theme AUTHENTIC filter chips ========== */
nav.sticky [data-apli-facet-row] button,
#apli-pub-filter-bar button,
.apli-filter-chip {
  flex: 0 0 auto !important;
  cursor: pointer !important;
  white-space: nowrap !important;
  opacity: 1 !important;
  visibility: visible !important;
}

/* Streetwear: stamp / graffiti */
html[data-catalog-theme='streetwear'] #apli-pub-filter-bar button,
html[data-catalog-theme='streetwear'] nav.sticky [data-apli-facet-row] button,
html[data-catalog-theme='streetwear'] .apli-filter-chip {
  font: 900 11px/1 Impact, 'Arial Black', Oswald, sans-serif !important;
  letter-spacing: 0.1em !important;
  text-transform: uppercase !important;
  border: 3px solid #fff !important;
  border-radius: 0 !important;
  background: transparent !important;
  color: #fff !important;
  -webkit-text-fill-color: #fff !important;
  box-shadow: 3px 3px 0 #fff !important;
  padding: 8px 12px !important;
  transform: skewX(-6deg) !important;
}
html[data-catalog-theme='streetwear'] #apli-pub-filter-bar button:first-child,
html[data-catalog-theme='streetwear'] nav.sticky [data-apli-facet-row] button:first-child,
html[data-catalog-theme='streetwear'] .apli-filter-chip.is-active {
  background: #fff !important;
  color: #000 !important;
  -webkit-text-fill-color: #000 !important;
  box-shadow: 3px 3px 0 #888 !important;
}

/* Deportivo: jersey / lime */
html[data-catalog-theme='deportivo'] #apli-pub-filter-bar button,
html[data-catalog-theme='deportivo'] nav.sticky [data-apli-facet-row] button {
  font: 800 11px/1 Oswald, 'Arial Narrow', sans-serif !important;
  letter-spacing: 0.14em !important;
  text-transform: uppercase !important;
  border: 2px solid #c8ff00 !important;
  border-radius: 2px !important;
  background: transparent !important;
  color: #c8ff00 !important;
  -webkit-text-fill-color: #c8ff00 !important;
  box-shadow: none !important;
  padding: 7px 11px !important;
  transform: none !important;
}
html[data-catalog-theme='deportivo'] #apli-pub-filter-bar button:first-child,
html[data-catalog-theme='deportivo'] nav.sticky [data-apli-facet-row] button:first-child {
  background: #c8ff00 !important;
  color: #0a0a0a !important;
  -webkit-text-fill-color: #0a0a0a !important;
}

/* Lujo: editorial gold serif */
html[data-catalog-theme='lujo'] #apli-pub-filter-bar button,
html[data-catalog-theme='lujo'] nav.sticky [data-apli-facet-row] button {
  font: 500 10px/1.2 Georgia, 'Times New Roman', serif !important;
  letter-spacing: 0.22em !important;
  text-transform: uppercase !important;
  border: 1px solid #c5a572 !important;
  border-radius: 0 !important;
  background: transparent !important;
  color: #e8d9b8 !important;
  -webkit-text-fill-color: #e8d9b8 !important;
  box-shadow: none !important;
  padding: 8px 14px !important;
  transform: none !important;
}
html[data-catalog-theme='lujo'] #apli-pub-filter-bar button:first-child,
html[data-catalog-theme='lujo'] nav.sticky [data-apli-facet-row] button:first-child {
  background: #c5a572 !important;
  color: #0b0b0b !important;
  -webkit-text-fill-color: #0b0b0b !important;
  border-color: #c5a572 !important;
}

/* Pop: comic chunky */
html[data-catalog-theme='pop'] #apli-pub-filter-bar button,
html[data-catalog-theme='pop'] nav.sticky [data-apli-facet-row] button {
  font: 900 11px/1 'Comic Sans MS', 'Arial Black', system-ui, sans-serif !important;
  letter-spacing: 0.04em !important;
  text-transform: uppercase !important;
  border: 3px solid #111 !important;
  border-radius: 4px !important;
  background: #fffdf5 !important;
  color: #111 !important;
  -webkit-text-fill-color: #111 !important;
  box-shadow: 4px 4px 0 #ff2e63 !important;
  padding: 7px 11px !important;
  transform: rotate(-1deg) !important;
}
html[data-catalog-theme='pop'] #apli-pub-filter-bar button:first-child,
html[data-catalog-theme='pop'] nav.sticky [data-apli-facet-row] button:first-child {
  background: #ffe566 !important;
  transform: rotate(1deg) !important;
  box-shadow: 4px 4px 0 #111 !important;
}

/* Tinta: seal / paper */
html[data-catalog-theme='tinta'] #apli-pub-filter-bar button,
html[data-catalog-theme='tinta'] nav.sticky [data-apli-facet-row] button {
  font: 600 11px/1 Georgia, serif !important;
  letter-spacing: 0.12em !important;
  text-transform: uppercase !important;
  border: 1px solid #171717 !important;
  border-radius: 0 !important;
  background: #f7f6f2 !important;
  color: #171717 !important;
  -webkit-text-fill-color: #171717 !important;
  box-shadow: none !important;
  padding: 7px 12px !important;
  transform: none !important;
}
html[data-catalog-theme='tinta'] #apli-pub-filter-bar button:first-child,
html[data-catalog-theme='tinta'] nav.sticky [data-apli-facet-row] button:first-child {
  background: #b91c1c !important;
  color: #fff !important;
  -webkit-text-fill-color: #fff !important;
  border-color: #b91c1c !important;
}

/* Industrial: technical */
html[data-catalog-theme='industrial'] #apli-pub-filter-bar button,
html[data-catalog-theme='industrial'] nav.sticky [data-apli-facet-row] button {
  font: 700 10px/1 system-ui, 'Segoe UI', sans-serif !important;
  letter-spacing: 0.1em !important;
  text-transform: uppercase !important;
  border: 1px solid #111 !important;
  border-radius: 2px !important;
  background: #fff !important;
  color: #111 !important;
  -webkit-text-fill-color: #111 !important;
  box-shadow: none !important;
  padding: 7px 10px !important;
  transform: none !important;
}
html[data-catalog-theme='industrial'] #apli-pub-filter-bar button:first-child,
html[data-catalog-theme='industrial'] nav.sticky [data-apli-facet-row] button:first-child {
  background: #111 !important;
  color: #fff !important;
  -webkit-text-fill-color: #fff !important;
}

/* Editorial: magazine hairline on black nav */
html[data-catalog-theme='editorial'] #apli-pub-filter-bar button,
html[data-catalog-theme='editorial'] nav.sticky [data-apli-facet-row] button {
  font: 400 10px/1.3 Georgia, 'Times New Roman', serif !important;
  letter-spacing: 0.2em !important;
  text-transform: uppercase !important;
  border: 1px solid rgba(250,250,249,.55) !important;
  border-radius: 0 !important;
  background: transparent !important;
  color: #fafaf9 !important;
  -webkit-text-fill-color: #fafaf9 !important;
  box-shadow: none !important;
  padding: 8px 13px !important;
  transform: none !important;
}
html[data-catalog-theme='editorial'] #apli-pub-filter-bar button:first-child,
html[data-catalog-theme='editorial'] nav.sticky [data-apli-facet-row] button:first-child {
  background: #fafaf9 !important;
  color: #0c0a09 !important;
  -webkit-text-fill-color: #0c0a09 !important;
  border-color: #fafaf9 !important;
}

/* Noche: soft rose */
html[data-catalog-theme='noche'] #apli-pub-filter-bar button,
html[data-catalog-theme='noche'] nav.sticky [data-apli-facet-row] button {
  font: 600 11px/1 system-ui, sans-serif !important;
  letter-spacing: 0.06em !important;
  text-transform: uppercase !important;
  border: 1px solid #fb7185 !important;
  border-radius: 999px !important;
  background: transparent !important;
  color: #fecdd3 !important;
  -webkit-text-fill-color: #fecdd3 !important;
  box-shadow: none !important;
  padding: 7px 14px !important;
  transform: none !important;
}
html[data-catalog-theme='noche'] #apli-pub-filter-bar button:first-child,
html[data-catalog-theme='noche'] nav.sticky [data-apli-facet-row] button:first-child {
  background: #fb7185 !important;
  color: #0b0f14 !important;
  -webkit-text-fill-color: #0b0f14 !important;
}

/* Minimal */
html[data-catalog-theme='minimal'] #apli-pub-filter-bar button,
html[data-catalog-theme='minimal'] nav.sticky [data-apli-facet-row] button {
  font: 500 11px/1 'Helvetica Neue', Helvetica, Arial, sans-serif !important;
  letter-spacing: 0.16em !important;
  text-transform: uppercase !important;
  border: 1px solid #d4d4d4 !important;
  border-radius: 0 !important;
  background: #fff !important;
  color: #171717 !important;
  -webkit-text-fill-color: #171717 !important;
  box-shadow: none !important;
  padding: 8px 14px !important;
}
html[data-catalog-theme='minimal'] #apli-pub-filter-bar button:first-child,
html[data-catalog-theme='minimal'] nav.sticky [data-apli-facet-row] button:first-child {
  background: #171717 !important;
  color: #fff !important;
  -webkit-text-fill-color: #fff !important;
  border-color: #171717 !important;
}

/* Streetwear blanco */
html[data-catalog-theme='streetwear-blanco'] #apli-pub-filter-bar button,
html[data-catalog-theme='streetwear-blanco'] nav.sticky [data-apli-facet-row] button {
  font: 900 11px/1 Impact, 'Arial Black', sans-serif !important;
  letter-spacing: 0.1em !important;
  text-transform: uppercase !important;
  border: 3px solid #111 !important;
  border-radius: 0 !important;
  background: #fff !important;
  color: #111 !important;
  -webkit-text-fill-color: #111 !important;
  box-shadow: 3px 3px 0 #111 !important;
  padding: 8px 12px !important;
  transform: skewX(-6deg) !important;
}
html[data-catalog-theme='streetwear-blanco'] #apli-pub-filter-bar button:first-child,
html[data-catalog-theme='streetwear-blanco'] nav.sticky [data-apli-facet-row] button:first-child {
  background: #111 !important;
  color: #fff !important;
  -webkit-text-fill-color: #fff !important;
}
`;

let css = fs.readFileSync(cssPath, 'utf8');
if (css.includes('Per-theme AUTHENTIC filter chips')) {
  css = css.replace(
    /\/\* ========== Per-theme AUTHENTIC filter chips ========== \*\/[\s\S]*?(?=\/\* ==========|\s*$)/,
    cssBlock + '\n'
  );
} else {
  css += cssBlock;
}
fs.writeFileSync(cssPath, css);

let js = fs.readFileSync(jsPath, 'utf8');

// Replace ensurePublicFilterBar styling to use classes, not one Oswald style
const newEnsure = `
  function stylePublicFilterButtons(bar, themeAttr) {
    if (!bar) return;
    bar.setAttribute('data-apli-theme-filters', themeAttr || 'classic');
    bar.querySelectorAll('button').forEach(function (b, idx) {
      b.classList.add('apli-filter-chip');
      if (idx === 0) b.classList.add('is-active');
      else b.classList.remove('is-active');
      // Clear generic inline paint so CSS theme rules win
      b.style.font = '';
      b.style.letterSpacing = '';
      b.style.textTransform = '';
      b.style.border = '';
      b.style.borderRadius = '';
      b.style.background = '';
      b.style.color = '';
      b.style.boxShadow = '';
      b.style.transform = '';
      b.style.padding = '';
      b.style.webkitTextFillColor = '';
      b.style.flex = '0 0 auto';
      b.style.cursor = 'pointer';
      b.style.whiteSpace = 'nowrap';
    });
  }

  function ensurePublicFilterBar() {
    if (location.pathname.indexOf('/catalogo/') !== 0) return;
    var existing = document.getElementById('apli-pub-filter-bar');
    var themeAttr = document.documentElement.getAttribute('data-catalog-theme') || '';
    if (!themeAttr) {
      var themed = document.querySelector('[data-catalog-theme]');
      if (themed) themeAttr = themed.getAttribute('data-catalog-theme') || '';
    }
    // Also mark React facet row
    document.querySelectorAll('nav.sticky .overflow-x-auto, nav.sticky [class*=\"overflow-x-auto\"]').forEach(function (row) {
      if (row.querySelector('button') && /todo|categor/i.test(String(row.textContent || ''))) {
        row.setAttribute('data-apli-facet-row', '1');
      }
    });

    if (existing) {
      stylePublicFilterButtons(existing, themeAttr);
      return;
    }
    var nav = document.querySelector('nav.sticky, nav.sticky.top-0');
    if (!nav) return;
    var host = nav.querySelector('.max-w-7xl') || nav;
    var bar = document.createElement('div');
    bar.id = 'apli-pub-filter-bar';
    bar.setAttribute('data-apli-theme-filters', themeAttr || 'classic');
    bar.style.cssText =
      'display:flex;align-items:center;gap:8px;overflow-x:auto;padding:8px 4px 12px;-webkit-overflow-scrolling:touch';
    var chips = [
      { label: 'Todo', panel: 'root', open: true },
      { label: 'Categorías', panel: 'categories' },
      { label: 'Marcas', panel: 'brands' },
      { label: 'Género', panel: 'genders' },
      { label: 'Edad', panel: 'ages' },
      { label: 'Color', panel: 'colors' },
    ];
    chips.forEach(function (chip, idx) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'apli-filter-chip' + (idx === 0 ? ' is-active' : '');
      b.textContent = chip.label;
      if (idx === 0) {
        b.innerHTML =
          '☰ TODO <span id="apli-pub-facet-count" style="display:none;min-width:1.1rem;height:20px;padding:0 4px;border-radius:0;background:#dc2626;color:#fff;font-size:10px;font-weight:800;align-items:center;justify-content:center;margin-left:4px">0</span>';
      }
      b.onclick = function () {
        if (chip.open || chip.panel === 'root') openPublicMenu('root');
        else openPublicMenu(chip.panel);
      };
      bar.appendChild(b);
    });
    host.appendChild(bar);
    stylePublicFilterButtons(bar, themeAttr);
    applyPublicFacetToDom();
  }
`;

if (js.includes('function ensurePublicFilterBar()')) {
  js = js.replace(
    /  function ensurePublicFilterBar\(\) \{[\s\S]*?\n  \}\n\n  function bootPublicFilters/,
    newEnsure + '\n  function bootPublicFilters'
  );
  console.log('replaced ensurePublicFilterBar');
} else {
  console.log('ensurePublicFilterBar not found');
}

// Crown safety
js = js.split('â™›').join('\u265B');
js = js.split('å°').join('\u5370');

fs.writeFileSync(jsPath, js);
fs.copyFileSync(cssPath, 'C:/Users/Marihuana/Downloads/Apli Chat/dist/assets/catalog-themes.css');
fs.copyFileSync(jsPath, 'C:/Users/Marihuana/Downloads/Apli Chat/dist/assets/catalog-templates.js');

try {
  new Function(js);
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
  h = h.replace(/catalog-themes\.css\?v=\d+/g, 'catalog-themes.css?v=' + bust);
  h = h.replace(/catalog-templates\.js\?v=\d+/g, 'catalog-templates.js?v=' + bust);
  fs.writeFileSync(p, h);
}
console.log('bust', bust);
