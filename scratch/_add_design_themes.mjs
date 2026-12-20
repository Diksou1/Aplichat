import fs from 'fs';

const jsPath =
  'C:/Users/Marihuana/Downloads/Apli Chat/scratch/prod_deploy_popups_url/assets/catalog-templates.js';
const cssPath =
  'C:/Users/Marihuana/Downloads/Apli Chat/scratch/prod_deploy_popups_url/assets/catalog-themes.css';

let js = fs.readFileSync(jsPath, 'utf8');

const NEW_THEMES = `
    {
      id: 'deportivo',
      name: 'Deportivo',
      tag: 'Diseño',
      description: 'Atlético: franjas, números de dorsal, acento lima',
      preview: 'linear-gradient(135deg,#0a0a0a 0%,#111 40%,#c8ff00 40%,#c8ff00 55%,#0a0a0a 55%)',
      design: true,
      accentColor: '#c8ff00',
      pageBg: '#0a0a0a',
      pageFg: '#f5f5f5',
      mutedFg: '#a3a3a3',
      cardBg: '#111111',
      cardBorder: '2px solid #c8ff00',
      cardRadius: '0px',
      cardShadow: '6px 6px 0 #c8ff00',
      navBg: '#000000',
      navFg: '#f5f5f5',
      headingFont: '"Oswald", "Arial Narrow", system-ui, sans-serif',
      bodyFont: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
      buttonRadius: '2px',
      productImageRadius: '0px',
      heroOverlay: 'transparent',
      chipBg: '#c8ff00',
      chipFg: '#0a0a0a',
    },
    {
      id: 'lujo',
      name: 'Lujo',
      tag: 'Diseño',
      description: 'Elegante: negro, oro y tipografía de editorial',
      preview: 'linear-gradient(160deg,#050505 0%,#1a1510 50%,#c5a572 100%)',
      design: true,
      accentColor: '#c5a572',
      pageBg: '#0b0b0b',
      pageFg: '#f3e9d7',
      mutedFg: '#a89880',
      cardBg: '#141210',
      cardBorder: '1px solid #c5a572',
      cardRadius: '0px',
      cardShadow: '0 12px 40px rgba(197,165,114,.18)',
      navBg: '#050505',
      navFg: '#f3e9d7',
      headingFont: 'Georgia, "Times New Roman", serif',
      bodyFont: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
      buttonRadius: '0px',
      productImageRadius: '0px',
      heroOverlay: 'transparent',
      chipBg: '#c5a572',
      chipFg: '#0b0b0b',
    },
    {
      id: 'pop',
      name: 'Pop',
      tag: 'Diseño',
      description: 'Cómic: bordes gruesos, badges y contraste fuerte',
      preview: 'linear-gradient(145deg,#ffffff 0%,#ffe566 35%,#ff2e63 70%,#00c2ff 100%)',
      design: true,
      accentColor: '#ff2e63',
      pageBg: '#fffdf5',
      pageFg: '#111111',
      mutedFg: '#525252',
      cardBg: '#ffffff',
      cardBorder: '3px solid #111111',
      cardRadius: '4px',
      cardShadow: '6px 6px 0 #111111',
      navBg: '#111111',
      navFg: '#ffffff',
      headingFont: '"Oswald", Impact, "Arial Black", sans-serif',
      bodyFont: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
      buttonRadius: '4px',
      productImageRadius: '0px',
      heroOverlay: 'transparent',
      chipBg: '#00c2ff',
      chipFg: '#111111',
    },
    {
      id: 'tinta',
      name: 'Tinta',
      tag: 'Diseño',
      description: 'Editorial japonesa: sello, reglas y papel frío',
      preview: 'linear-gradient(180deg,#eceae4 0%,#f7f6f2 40%,#111 40%,#111 48%,#eceae4 48%)',
      design: true,
      accentColor: '#b91c1c',
      pageBg: '#eceae4',
      pageFg: '#171717',
      mutedFg: '#57534e',
      cardBg: '#f7f6f2',
      cardBorder: '1px solid #171717',
      cardRadius: '0px',
      cardShadow: 'none',
      navBg: '#f7f6f2',
      navFg: '#171717',
      headingFont: 'Georgia, "Times New Roman", serif',
      bodyFont: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
      buttonRadius: '0px',
      productImageRadius: '0px',
      heroOverlay: 'transparent',
      chipBg: '#171717',
      chipFg: '#f7f6f2',
    },
`;

const insertAfter = `      chipFg: '#ffffff',
    },
    {
      id: 'minimal',`;

if (!js.includes(insertAfter)) {
  console.error('insert point not found');
  process.exit(1);
}
if (js.includes("id: 'deportivo'")) {
  console.log('themes already present, skip insert');
} else {
  js = js.replace(
    insertAfter,
    `      chipFg: '#ffffff',
    },` +
      NEW_THEMES +
      `    {
      id: 'minimal',`
  );
  console.log('OK themes inserted');
}

function mustReplace(label, a, b) {
  if (!js.includes(a)) {
    console.error('FAIL', label);
    process.exit(1);
  }
  js = js.replace(a, b);
  console.log('OK', label);
}

mustReplace(
  'isDesignTheme',
  `  function isIndustrialTheme(themeOrId) {
    var id =
      typeof themeOrId === 'string'
        ? themeOrId
        : themeOrId && themeOrId.id
          ? themeOrId.id
          : '';
    return id === 'industrial';
  }

  function isDesignTheme(themeOrId) {
    return isStreetwearFamily(themeOrId) || isIndustrialTheme(themeOrId);
  }`,
  `  function isIndustrialTheme(themeOrId) {
    var id =
      typeof themeOrId === 'string'
        ? themeOrId
        : themeOrId && themeOrId.id
          ? themeOrId.id
          : '';
    return id === 'industrial';
  }

  function designThemeKind(themeOrId) {
    var id =
      typeof themeOrId === 'string'
        ? themeOrId
        : themeOrId && themeOrId.id
          ? themeOrId.id
          : '';
    if (id === 'streetwear' || id === 'streetwear-blanco') return 'streetwear';
    if (id === 'industrial') return 'industrial';
    if (id === 'deportivo') return 'deportivo';
    if (id === 'lujo') return 'lujo';
    if (id === 'pop') return 'pop';
    if (id === 'tinta') return 'tinta';
    return '';
  }

  function isDesignTheme(themeOrId) {
    return !!designThemeKind(themeOrId);
  }`
);

mustReplace(
  'header htmls',
  `  function industrialFooterHtml() {
    var store = getStoreDisplayName() || 'Catálogo';
    return (
      '<div class="ind-footer-inner"><span class="ind-globe" aria-hidden="true"></span><span class="ind-footer-brand">' +
      store +
      '</span></div>'
    );
  }`,
  `  function industrialFooterHtml() {
    var store = getStoreDisplayName() || 'Catálogo';
    return (
      '<div class="ind-footer-inner"><span class="ind-globe" aria-hidden="true"></span><span class="ind-footer-brand">' +
      store +
      '</span></div>'
    );
  }

  function deportivoHeaderHtml() {
    var store = getStoreDisplayName() || 'Tu marca';
    return (
      '<div class="dep-banner">' +
      '<div class="dep-stripes" aria-hidden="true"></div>' +
      '<div class="dep-copy"><span class="dep-kicker">TEAM DROP</span>' +
      '<h2 class="dep-title">CATÁLOGO</h2>' +
      '<p class="dep-brand">' +
      store +
      '</p></div></div>'
    );
  }

  function lujoHeaderHtml() {
    var store = getStoreDisplayName() || 'Tu marca';
    return (
      '<div class="lux-wrap">' +
      '<div class="lux-rule" aria-hidden="true"></div>' +
      '<p class="lux-brand">' +
      store +
      '</p>' +
      '<h2 class="lux-title">Colección</h2>' +
      '<p class="lux-sub">Edición limitada · selección curada</p>' +
      '<div class="lux-rule" aria-hidden="true"></div></div>'
    );
  }

  function popHeaderHtml() {
    return (
      '<div class="pop-wrap">' +
      '<span class="pop-burst" aria-hidden="true">★</span>' +
      '<h2 class="pop-title">¡CATÁLOGO!</h2>' +
      '<p class="pop-sub">NUEVAS PIEZAS · MIRA ESTO</p></div>'
    );
  }

  function tintaHeaderHtml() {
    var store = getStoreDisplayName() || 'Tu marca';
    return (
      '<div class="tin-wrap">' +
      '<div class="tin-seal" aria-hidden="true">印</div>' +
      '<div class="tin-text"><p class="tin-brand">' +
      store +
      '</p><h2 class="tin-title">Catálogo</h2>' +
      '<p class="tin-sub">Selección · temporada</p></div></div>'
    );
  }`
);

mustReplace(
  'applyDesignChrome',
  `  function applyDesignChrome(theme) {
    clearDesignChrome();
    if (!isDesignTheme(theme)) return;

    var host = findProductsHost();
    if (!host) return;

    var kind = isIndustrialTheme(theme) ? 'industrial' : 'streetwear';
    var header = document.createElement('div');
    header.setAttribute('data-apli-theme-chrome', kind + '-header');
    header.innerHTML = kind === 'industrial' ? industrialHeaderHtml() : streetwearHeaderHtml();

    // Insertar cabecera de diseño encima del buscador / productos
    var anchor =
      host.querySelector('.relative.max-w-md') ||
      host.querySelector('input[type="text"]') ||
      host.querySelector('.grid') ||
      host.firstChild;
    if (anchor && anchor.parentNode) {
      if (anchor.tagName === 'INPUT') {
        var wrap = anchor.closest('.relative') || anchor.parentNode;
        wrap.parentNode.insertBefore(header, wrap);
      } else if (anchor.classList && anchor.classList.contains('grid')) {
        anchor.parentNode.insertBefore(header, anchor);
      } else {
        anchor.parentNode.insertBefore(header, anchor);
      }
    } else {
      host.insertBefore(header, host.firstChild);
    }

    document.querySelectorAll('.sw-card-crown').forEach(function (el) {
      el.remove();
    });
    productCards().forEach(function (card, i) {
      card.setAttribute('data-apli-card-num', String(i + 1).padStart(2, '0'));
      if (kind === 'streetwear') upsertTallasLabel(card);
    });

    // Industrial: sin pie de marca (solo streetwear lleva footer de diseño)
    if (kind === 'streetwear') {
      var footer = document.querySelector('[data-apli-theme-chrome="streetwear-footer"]');
      if (!footer) {
        footer = document.createElement('div');
        footer.setAttribute('data-apli-theme-chrome', 'streetwear-footer');
        var section = document.querySelector('section.py-12, section.py-16, #catalog-products') || host;
        section.appendChild(footer);
      }
      footer.innerHTML = streetwearFooterHtml();
    }
    refreshStoreNameFromApi();
  }`,
  `  function applyDesignChrome(theme) {
    clearDesignChrome();
    if (!isDesignTheme(theme)) return;

    var host = findProductsHost();
    if (!host) return;

    var kind = designThemeKind(theme) || 'streetwear';
    var headerHtml =
      kind === 'industrial'
        ? industrialHeaderHtml()
        : kind === 'deportivo'
          ? deportivoHeaderHtml()
          : kind === 'lujo'
            ? lujoHeaderHtml()
            : kind === 'pop'
              ? popHeaderHtml()
              : kind === 'tinta'
                ? tintaHeaderHtml()
                : streetwearHeaderHtml();

    var header = document.createElement('div');
    header.setAttribute('data-apli-theme-chrome', kind + '-header');
    header.innerHTML = headerHtml;

    // Insertar cabecera de diseño encima del buscador / productos
    var anchor =
      host.querySelector('.relative.max-w-md') ||
      host.querySelector('input[type="text"]') ||
      host.querySelector('.grid') ||
      host.firstChild;
    if (anchor && anchor.parentNode) {
      if (anchor.tagName === 'INPUT') {
        var wrap = anchor.closest('.relative') || anchor.parentNode;
        wrap.parentNode.insertBefore(header, wrap);
      } else if (anchor.classList && anchor.classList.contains('grid')) {
        anchor.parentNode.insertBefore(header, anchor);
      } else {
        anchor.parentNode.insertBefore(header, anchor);
      }
    } else {
      host.insertBefore(header, host.firstChild);
    }

    document.querySelectorAll('.sw-card-crown').forEach(function (el) {
      el.remove();
    });
    productCards().forEach(function (card, i) {
      card.setAttribute('data-apli-card-num', String(i + 1).padStart(2, '0'));
      if (kind === 'streetwear') upsertTallasLabel(card);
    });

    if (kind === 'streetwear') {
      var footer = document.querySelector('[data-apli-theme-chrome="streetwear-footer"]');
      if (!footer) {
        footer = document.createElement('div');
        footer.setAttribute('data-apli-theme-chrome', 'streetwear-footer');
        var section = document.querySelector('section.py-12, section.py-16, #catalog-products') || host;
        section.appendChild(footer);
      }
      footer.innerHTML = streetwearFooterHtml();
    }
    refreshStoreNameFromApi();
  }`
);

// Brand updates for new headers
mustReplace(
  'brand update',
  `    document.querySelectorAll('[data-apli-theme-chrome="industrial-header"] .ind-brand-name').forEach(function (el) {
      el.textContent = n;
    });
  }`,
  `    document.querySelectorAll('[data-apli-theme-chrome="industrial-header"] .ind-brand-name').forEach(function (el) {
      el.textContent = n;
    });
    document.querySelectorAll('[data-apli-theme-chrome="deportivo-header"] .dep-brand').forEach(function (el) {
      el.textContent = n;
    });
    document.querySelectorAll('[data-apli-theme-chrome="lujo-header"] .lux-brand').forEach(function (el) {
      el.textContent = n;
    });
    document.querySelectorAll('[data-apli-theme-chrome="tinta-header"] .tin-brand').forEach(function (el) {
      el.textContent = n;
    });
  }`
);

fs.writeFileSync(jsPath, js);
console.log('JS written', js.length);

const CSS = `
/* ========== Deportivo ========== */
html[data-catalog-theme='deportivo'] body,
html[data-catalog-theme='deportivo'] .min-h-screen,
html[data-catalog-theme='deportivo'] #catalog-products,
[data-catalog-theme='deportivo'] .min-h-screen {
  background: #0a0a0a !important;
  color: #f5f5f5 !important;
}
html[data-catalog-theme='deportivo'] section.bg-cover,
html[data-catalog-theme='deportivo'] section.h-64,
html[data-catalog-theme='deportivo'] section.h-80 {
  display: none !important;
}
[data-apli-theme-chrome='deportivo-header'] {
  margin: 0 0 1.25rem;
  position: relative;
  overflow: hidden;
  background: #000;
  border: 2px solid #c8ff00;
}
[data-apli-theme-chrome='deportivo-header'] .dep-stripes {
  position: absolute;
  inset: 0;
  background: repeating-linear-gradient(
    -45deg,
    #c8ff00 0 10px,
    #0a0a0a 10px 22px
  );
  opacity: 0.22;
}
[data-apli-theme-chrome='deportivo-header'] .dep-copy {
  position: relative;
  padding: 1.25rem 1.1rem;
  text-align: center;
}
[data-apli-theme-chrome='deportivo-header'] .dep-kicker {
  display: inline-block;
  background: #c8ff00;
  color: #0a0a0a;
  font: 800 0.7rem/1 Oswald, sans-serif;
  letter-spacing: 0.14em;
  padding: 0.35rem 0.65rem;
}
[data-apli-theme-chrome='deportivo-header'] .dep-title {
  margin: 0.55rem 0 0.2rem;
  font: 800 clamp(2rem, 6vw, 3.2rem)/1 Oswald, sans-serif;
  letter-spacing: 0.08em;
  color: #fff !important;
  text-transform: uppercase !important;
  transform: none !important;
  text-shadow: none !important;
}
[data-apli-theme-chrome='deportivo-header'] .dep-brand {
  margin: 0;
  font: 700 0.85rem/1.2 system-ui, sans-serif;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: #c8ff00;
}
html[data-catalog-theme='deportivo'] .min-h-screen .grid > div,
html[data-catalog-theme='deportivo'] #catalog-products .grid > div {
  position: relative !important;
  background: #111 !important;
  border: 2px solid #c8ff00 !important;
  border-radius: 0 !important;
  box-shadow: 6px 6px 0 #c8ff00 !important;
  color: #f5f5f5 !important;
  overflow: hidden !important;
}
html[data-catalog-theme='deportivo'] .min-h-screen .grid > div[data-apli-card-num]::before,
html[data-catalog-theme='deportivo'] #catalog-products .grid > div[data-apli-card-num]::before {
  content: attr(data-apli-card-num);
  position: absolute;
  top: 10px;
  left: 10px;
  z-index: 6;
  min-width: 2.4rem;
  text-align: center;
  padding: 0.35rem 0.45rem;
  background: #c8ff00;
  color: #0a0a0a;
  font: 900 1rem/1 Oswald, sans-serif;
  transform: none;
  box-shadow: none;
  clip-path: none;
}
html[data-catalog-theme='deportivo'] .min-h-screen .grid > div button {
  background: #c8ff00 !important;
  color: #0a0a0a !important;
  border-radius: 2px !important;
  font-weight: 800 !important;
  text-transform: uppercase !important;
}

/* ========== Lujo ========== */
html[data-catalog-theme='lujo'] body,
html[data-catalog-theme='lujo'] .min-h-screen,
html[data-catalog-theme='lujo'] #catalog-products,
[data-catalog-theme='lujo'] .min-h-screen {
  background: #0b0b0b !important;
  color: #f3e9d7 !important;
}
html[data-catalog-theme='lujo'] section.bg-cover,
html[data-catalog-theme='lujo'] section.h-64,
html[data-catalog-theme='lujo'] section.h-80 {
  display: none !important;
}
[data-apli-theme-chrome='lujo-header'] {
  margin: 0 0 1.5rem;
  text-align: center;
  padding: 1.5rem 1rem;
}
[data-apli-theme-chrome='lujo-header'] .lux-rule {
  height: 1px;
  background: linear-gradient(90deg, transparent, #c5a572, transparent);
  margin: 0.75rem auto;
  max-width: 16rem;
}
[data-apli-theme-chrome='lujo-header'] .lux-brand {
  margin: 0;
  font: 600 0.72rem/1.2 system-ui, sans-serif;
  letter-spacing: 0.28em;
  text-transform: uppercase;
  color: #c5a572;
}
[data-apli-theme-chrome='lujo-header'] .lux-title {
  margin: 0.4rem 0;
  font: 400 clamp(2rem, 5vw, 3rem)/1.1 Georgia, serif;
  color: #f3e9d7 !important;
  letter-spacing: 0.08em;
  text-transform: none !important;
  transform: none !important;
  text-shadow: none !important;
}
[data-apli-theme-chrome='lujo-header'] .lux-sub {
  margin: 0;
  font: 400 0.8rem/1.4 system-ui, sans-serif;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: #a89880;
}
html[data-catalog-theme='lujo'] .min-h-screen .grid > div,
html[data-catalog-theme='lujo'] #catalog-products .grid > div {
  position: relative !important;
  background: #141210 !important;
  border: 1px solid #c5a572 !important;
  border-radius: 0 !important;
  box-shadow: 0 12px 40px rgba(197,165,114,.15) !important;
  color: #f3e9d7 !important;
  overflow: hidden !important;
}
html[data-catalog-theme='lujo'] .min-h-screen .grid > div[data-apli-card-num]::before,
html[data-catalog-theme='lujo'] #catalog-products .grid > div[data-apli-card-num]::before {
  content: attr(data-apli-card-num);
  position: absolute;
  top: 12px;
  right: 12px;
  z-index: 6;
  font: 400 0.75rem/1 Georgia, serif;
  letter-spacing: 0.12em;
  color: #c5a572;
  background: transparent;
  border: 1px solid #c5a572;
  padding: 0.3rem 0.45rem;
  transform: none;
  clip-path: none;
  box-shadow: none;
  min-width: 0;
}
html[data-catalog-theme='lujo'] .min-h-screen .grid > div button {
  background: #c5a572 !important;
  color: #0b0b0b !important;
  border-radius: 0 !important;
  font-weight: 700 !important;
  letter-spacing: 0.06em !important;
  text-transform: uppercase !important;
}

/* ========== Pop ========== */
html[data-catalog-theme='pop'] body,
html[data-catalog-theme='pop'] .min-h-screen,
html[data-catalog-theme='pop'] #catalog-products,
[data-catalog-theme='pop'] .min-h-screen {
  background: #fffdf5 !important;
  color: #111 !important;
}
html[data-catalog-theme='pop'] section.bg-cover,
html[data-catalog-theme='pop'] section.h-64,
html[data-catalog-theme='pop'] section.h-80 {
  display: none !important;
}
[data-apli-theme-chrome='pop-header'] {
  margin: 0 0 1.25rem;
  text-align: center;
  padding: 1.1rem 1rem 1.3rem;
  background: #ffe566;
  border: 3px solid #111;
  box-shadow: 8px 8px 0 #ff2e63;
  position: relative;
}
[data-apli-theme-chrome='pop-header'] .pop-burst {
  position: absolute;
  top: 8px;
  right: 12px;
  font-size: 1.4rem;
  color: #ff2e63;
}
[data-apli-theme-chrome='pop-header'] .pop-title {
  margin: 0;
  font: 900 clamp(1.8rem, 5vw, 2.8rem)/1 Oswald, Impact, sans-serif;
  letter-spacing: 0.04em;
  color: #111 !important;
  text-transform: uppercase !important;
  transform: rotate(-1deg) !important;
  text-shadow: 3px 3px 0 #00c2ff !important;
}
[data-apli-theme-chrome='pop-header'] .pop-sub {
  margin: 0.45rem 0 0;
  font: 800 0.78rem/1.2 system-ui, sans-serif;
  letter-spacing: 0.16em;
  color: #111;
}
html[data-catalog-theme='pop'] .min-h-screen .grid > div,
html[data-catalog-theme='pop'] #catalog-products .grid > div {
  position: relative !important;
  background: #fff !important;
  border: 3px solid #111 !important;
  border-radius: 4px !important;
  box-shadow: 6px 6px 0 #111 !important;
  color: #111 !important;
  overflow: hidden !important;
}
html[data-catalog-theme='pop'] .min-h-screen .grid > div[data-apli-card-num]::before,
html[data-catalog-theme='pop'] #catalog-products .grid > div[data-apli-card-num]::before {
  content: attr(data-apli-card-num);
  position: absolute;
  top: 8px;
  left: 8px;
  z-index: 6;
  width: 2.4rem;
  height: 2.4rem;
  border-radius: 999px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #ff2e63;
  color: #fff;
  border: 3px solid #111;
  font: 900 0.85rem/2.2rem Oswald, sans-serif;
  text-align: center;
  transform: rotate(-8deg);
  clip-path: none;
  box-shadow: 3px 3px 0 #111;
  min-width: 2.4rem;
  padding: 0;
}
html[data-catalog-theme='pop'] .min-h-screen .grid > div button {
  background: #00c2ff !important;
  color: #111 !important;
  border: 2px solid #111 !important;
  border-radius: 4px !important;
  font-weight: 900 !important;
  text-transform: uppercase !important;
}

/* ========== Tinta ========== */
html[data-catalog-theme='tinta'] body,
html[data-catalog-theme='tinta'] .min-h-screen,
html[data-catalog-theme='tinta'] #catalog-products,
[data-catalog-theme='tinta'] .min-h-screen {
  background: #eceae4 !important;
  color: #171717 !important;
}
html[data-catalog-theme='tinta'] section.bg-cover,
html[data-catalog-theme='tinta'] section.h-64,
html[data-catalog-theme='tinta'] section.h-80 {
  display: none !important;
}
[data-apli-theme-chrome='tinta-header'] {
  margin: 0 0 1.4rem;
  display: flex;
  align-items: center;
  gap: 1rem;
  border-bottom: 2px solid #171717;
  padding-bottom: 1rem;
}
[data-apli-theme-chrome='tinta-header'] .tin-seal {
  flex: 0 0 auto;
  width: 3.2rem;
  height: 3.2rem;
  border: 2px solid #b91c1c;
  color: #b91c1c;
  display: flex;
  align-items: center;
  justify-content: center;
  font: 700 1.35rem/1 Georgia, serif;
  transform: rotate(-8deg);
}
[data-apli-theme-chrome='tinta-header'] .tin-brand {
  margin: 0;
  font: 600 0.7rem/1.2 system-ui, sans-serif;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  color: #57534e;
}
[data-apli-theme-chrome='tinta-header'] .tin-title {
  margin: 0.2rem 0;
  font: 500 clamp(1.8rem, 4vw, 2.6rem)/1.05 Georgia, serif;
  color: #171717 !important;
  text-transform: none !important;
  transform: none !important;
  text-shadow: none !important;
  letter-spacing: 0.02em;
}
[data-apli-theme-chrome='tinta-header'] .tin-sub {
  margin: 0;
  font: 400 0.78rem/1.3 system-ui, sans-serif;
  letter-spacing: 0.08em;
  color: #57534e;
}
html[data-catalog-theme='tinta'] .min-h-screen .grid > div,
html[data-catalog-theme='tinta'] #catalog-products .grid > div {
  position: relative !important;
  background: #f7f6f2 !important;
  border: 1px solid #171717 !important;
  border-radius: 0 !important;
  box-shadow: none !important;
  color: #171717 !important;
  overflow: hidden !important;
}
html[data-catalog-theme='tinta'] .min-h-screen .grid > div[data-apli-card-num]::before,
html[data-catalog-theme='tinta'] #catalog-products .grid > div[data-apli-card-num]::before {
  content: attr(data-apli-card-num);
  position: absolute;
  top: 10px;
  left: 10px;
  z-index: 6;
  width: 2.1rem;
  height: 2.1rem;
  border: 1.5px solid #b91c1c;
  color: #b91c1c;
  background: transparent;
  font: 600 0.75rem/2 Georgia, serif;
  text-align: center;
  transform: rotate(-6deg);
  clip-path: none;
  box-shadow: none;
  min-width: 0;
  padding: 0;
}
html[data-catalog-theme='tinta'] .min-h-screen .grid > div button {
  background: #171717 !important;
  color: #f7f6f2 !important;
  border-radius: 0 !important;
  font-weight: 700 !important;
  letter-spacing: 0.04em !important;
}
`;

fs.appendFileSync(cssPath, CSS);
console.log('CSS appended');
