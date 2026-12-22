/*! Apli Chat — Temas COMPLETOS del catálogo (estilo de página, no solo banner) */
(function () {
  if (window.__apliCatalogThemesV24) return;
  window.__apliCatalogThemesV24 = true;

  var PUBLIC_CATALOG_ORIGIN = 'https://apli-catalogo.web.app';
  function rewriteMenuCatalogUrls(root) {
    try {
      var scope = root || document;
      scope.querySelectorAll('a[href*="apli-menu.web.app/catalogo"]').forEach(function (a) {
        a.href = String(a.href || '').replace(/https?:\/\/apli-menu\.web\.app/gi, PUBLIC_CATALOG_ORIGIN);
        if (/apli-menu\.web\.app/i.test(a.textContent || '')) {
          a.textContent = String(a.textContent || '').replace(/https?:\/\/apli-menu\.web\.app/gi, PUBLIC_CATALOG_ORIGIN);
        }
      });
      scope.querySelectorAll('p, span, code, input, textarea').forEach(function (el) {
        if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') {
          var v = String(el.value || '');
          if (/apli-menu\.web\.app/i.test(v)) el.value = v.replace(/https?:\/\/apli-menu\.web\.app/gi, PUBLIC_CATALOG_ORIGIN);
          return;
        }
        var t = String(el.textContent || '');
        if (/apli-menu\.web\.app\/catalogo/i.test(t) && t.length < 220) {
          el.textContent = t.replace(/https?:\/\/apli-menu\.web\.app/gi, PUBLIC_CATALOG_ORIGIN);
        }
      });
    } catch (e) {}
  }
  try {
    rewriteMenuCatalogUrls(document);
    var mo = new MutationObserver(function () {
      rewriteMenuCatalogUrls(document);
    });
    mo.observe(document.documentElement, { childList: true, subtree: true, characterData: true });
    setInterval(function () {
      rewriteMenuCatalogUrls(document);
    }, 1500);
  } catch (e) {}

  function stripMenuFromDocumentTitle() {
    try {
      if (!/^\/catalogo\//i.test(location.pathname)) return;
      var t = String(document.title || '');
      var cleaned = t
        .replace(/\s*[—–|-]\s*Men[uú]\s*$/i, '')
        .replace(/\s+Men[uú]\s*$/i, '')
        .trim();
      if (cleaned && cleaned !== t) document.title = cleaned;
    } catch (e) {}
  }
  try {
    stripMenuFromDocumentTitle();
    setInterval(stripMenuFromDocumentTitle, 800);
  } catch (e2) {}

    var API_BASE = (function () {
    try {
      if (window.API_BASE_URL) return String(window.API_BASE_URL).replace(/\/$/, '');
    } catch (e) {}
    return 'https://apli-iqi1.onrender.com/api';
  })();

  var THEMES = [
    {
      id: 'classic',
      name: 'Clásico',
      tag: 'Default',
      description: 'Grilla limpia, blanco y acento rojo',
      preview: 'linear-gradient(145deg,#f3f4f6 0%,#fff 55%,#e5e7eb 100%)',
      accentColor: '#dc2626',
      pageBg: '#f9fafb',
      pageFg: '#111827',
      mutedFg: '#6b7280',
      cardBg: '#ffffff',
      cardBorder: '1px solid #e5e7eb',
      cardRadius: '12px',
      cardShadow: '0 4px 14px rgba(0,0,0,.08)',
      navBg: '#ffffff',
      navFg: '#111827',
      headingFont: 'system-ui, sans-serif',
      bodyFont: 'system-ui, sans-serif',
      buttonRadius: '9999px',
      productImageRadius: '0px',
      heroOverlay: 'transparent',
      chipBg: '#ffffff',
      chipFg: '#374151',
    },
    {
      id: 'streetwear',
      name: 'Streetwear',
      tag: 'Diseño',
      description: 'Plantilla graffiti: marcos, números, tipografía urbana',
      preview: 'url(/catalog-templates/streetwear-catalogo.jpg) center/cover',
      design: true,
      accentColor: '#ffffff',
      pageBg: '#000000',
      pageFg: '#ffffff',
      mutedFg: '#d4d4d4',
      cardBg: '#000000',
      cardBorder: '2px solid #ffffff',
      cardRadius: '4px',
      cardShadow: '4px 4px 0 rgba(255,255,255,0.35)',
      navBg: '#000000',
      navFg: '#ffffff',
      headingFont: '"Oswald", "Arial Narrow", sans-serif',
      bodyFont: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
      buttonRadius: '2px',
      productImageRadius: '0px',
      heroOverlay: 'transparent',
      chipBg: '#000000',
      chipFg: '#ffffff',
    },
    {
      id: 'streetwear-blanco',
      name: 'Streetwear Blanco',
      tag: 'Diseño',
      description: 'Misma plantilla urbana, fondo blanco',
      preview: 'linear-gradient(145deg,#ffffff 0%,#f3f3f3 40%,#ffffff 70%),repeating-linear-gradient(-45deg,#111 0 6px,#fff 6px 14px)',
      design: true,
      accentColor: '#111111',
      pageBg: '#ffffff',
      pageFg: '#111111',
      mutedFg: '#525252',
      cardBg: '#ffffff',
      cardBorder: '2px solid #111111',
      cardRadius: '0px',
      cardShadow: '4px 4px 0 #111111',
      navBg: '#ffffff',
      navFg: '#111111',
      headingFont: '"Oswald", "Arial Narrow", Impact, sans-serif',
      bodyFont: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
      buttonRadius: '2px',
      productImageRadius: '0px',
      heroOverlay: 'transparent',
      chipBg: '#111111',
      chipFg: '#ffffff',
    },
    {
      id: 'industrial',
      name: 'Industrial',
      tag: 'Diseño',
      description: 'Catálogo técnico: blanco, rojo y negro',
      preview: 'url(/catalog-templates/industrial-catalogo.webp) center/cover',
      design: true,
      accentColor: '#e30613',
      pageBg: '#f2f2f2',
      pageFg: '#111111',
      mutedFg: '#6b7280',
      cardBg: '#ffffff',
      cardBorder: '1px solid #e5e7eb',
      cardRadius: '0px',
      cardShadow: '0 8px 24px rgba(0,0,0,.08)',
      navBg: '#ffffff',
      navFg: '#111111',
      headingFont: '"Oswald", "Arial Narrow", system-ui, sans-serif',
      bodyFont: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
      buttonRadius: '2px',
      productImageRadius: '0px',
      heroOverlay: 'transparent',
      chipBg: '#111111',
      chipFg: '#ffffff',
    },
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
    {
      id: 'vitrina',
      name: 'Vitrina',
      tag: 'Diseño',
      description: 'Tienda blanca: título negro, precio en rojo y grilla amplia',
      preview: 'linear-gradient(#000 0 14%, #fff 14% 100%)',
      design: true,
      accentColor: '#e32b2b',
      pageBg: '#ffffff',
      pageFg: '#000000',
      mutedFg: '#767677',
      cardBg: '#ffffff',
      cardBorder: 'none',
      cardRadius: '0px',
      cardShadow: 'none',
      navBg: '#ffffff',
      navFg: '#000000',
      headingFont: '"Arial Narrow", "Oswald", Impact, sans-serif',
      bodyFont: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
      buttonRadius: '0px',
      productImageRadius: '0px',
      heroOverlay: 'transparent',
      chipBg: '#000000',
      chipFg: '#ffffff',
    },
  ];

  var MODAL_ID = 'apli-catalog-theme-modal';
  var busy = false;
  var lastFromBtn = null;

  function ensureCss() {
    var href = '/assets/catalog-themes.css?v=35';
    var link = document.getElementById('apli-catalog-themes-css');
    if (!link) {
      link = document.createElement('link');
      link.id = 'apli-catalog-themes-css';
      link.rel = 'stylesheet';
      document.head.appendChild(link);
    }
    if (link.getAttribute('href') !== href) link.href = href;
  }

  function isStreetwearFamily(themeOrId) {
    var id =
      typeof themeOrId === 'string'
        ? themeOrId
        : themeOrId && themeOrId.id
          ? themeOrId.id
          : '';
    return id === 'streetwear' || id === 'streetwear-blanco';
  }

  function isStreetwearLight(themeOrId) {
    var id =
      typeof themeOrId === 'string'
        ? themeOrId
        : themeOrId && themeOrId.id
          ? themeOrId.id
          : '';
    return id === 'streetwear-blanco';
  }

  function isIndustrialTheme(themeOrId) {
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
    if (id === 'vitrina') return 'vitrina';
    return '';
  }

  function themeUsesDarkNav(themeOrId) {
    var id =
      typeof themeOrId === 'string'
        ? themeOrId
        : themeOrId && themeOrId.id
          ? themeOrId.id
          : '';
    return (
      id === 'streetwear' ||
      id === 'deportivo' ||
      id === 'lujo' ||
      id === 'pop' ||
      id === 'noche' ||
      id === 'editorial'
    );
  }

  function isDesignTheme(themeOrId) {
    return !!designThemeKind(themeOrId);
  }

  function auth() {
    try {
      return JSON.parse(localStorage.getItem('crm_auth') || '{}');
    } catch (e) {
      return {};
    }
  }

  function apiHeaders(json) {
    var a = auth();
    var h = { Authorization: 'Bearer ' + (a.token || '') };
    if (a.company && a.company.id) h['x-company-id'] = a.company.id;
    try {
      h['x-slot-id'] = localStorage.getItem('activeSlotId') || 'slot-1';
    } catch (e) {
      h['x-slot-id'] = 'slot-1';
    }
    if (json) h['Content-Type'] = 'application/json';
    return h;
  }

  function themeToVars(t) {
    return {
      '--cat-page-bg': t.pageBg,
      '--cat-page-fg': t.pageFg,
      '--cat-muted': t.mutedFg,
      '--cat-card-bg': t.cardBg,
      '--cat-card-border': t.cardBorder,
      '--cat-card-radius': t.cardRadius,
      '--cat-card-shadow': t.cardShadow,
      '--cat-nav-bg': t.navBg,
      '--cat-nav-fg': t.navFg,
      '--cat-heading-font': t.headingFont,
      '--cat-body-font': t.bodyFont,
      '--cat-btn-radius': t.buttonRadius,
      '--cat-img-radius': t.productImageRadius,
      '--cat-hero-overlay': 'transparent',
      '--cat-accent': t.accentColor,
      '--cat-chip-bg': t.chipBg || t.cardBg,
      '--cat-chip-fg': t.chipFg || t.pageFg,
    };
  }

  function paintEl(el, styles) {
    if (!el || !styles) return;
    Object.keys(styles).forEach(function (k) {
      try { el.style.setProperty(k, styles[k], 'important'); } catch (e) {
        try { el.style[k] = styles[k]; } catch (e2) {}
      }
    });
  }

  var cachedStoreName = '';

  function normalizeStoreName(raw) {
    var name = String(raw || '')
      .replace(/\s+/g, ' ')
      .trim();
    if (!name) return '';
    if (/eight\s*street/i.test(name)) return '';
    if (/^mi\s+cat[aá]logo$/i.test(name)) return '';
    if (/^men[uú]$/i.test(name)) return '';
    if (name.length > 80) return '';
    return name;
  }

  function updateStreetwearBrandInDom(name) {
    var n = normalizeStoreName(name) || String(name || '').trim();
    if (!n) return;
    document.querySelectorAll('[data-apli-theme-chrome="streetwear-footer"] .sw-brand').forEach(function (el) {
      el.textContent = '♛ ' + n;
    });
    document.querySelectorAll('[data-apli-theme-chrome="industrial-footer"] .ind-footer-brand').forEach(function (el) {
      el.textContent = n;
    });
    document.querySelectorAll('[data-apli-theme-chrome="industrial-header"] .ind-brand-name').forEach(function (el) {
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
  }

  function streetwearSlogan() {
    return 'WALK IN STYLE';
  }

  function streetwearFooterHtml() {
    return (
      '<div class="sw-brand">♛ ' +
      getStoreDisplayName() +
      '</div><div class="sw-sub">' +
      streetwearSlogan() +
      '</div>'
    );
  }

  function streetwearHeaderHtml() {
    return (
      '<span class="sw-crown" aria-hidden="true">♛</span>' +
      '<h2 class="sw-title">CATÁLOGO</h2>' +
      '<p class="sw-slogan">' +
      streetwearSlogan() +
      '</p>'
    );
  }

  function industrialHeaderHtml() {
    var store = getStoreDisplayName() || 'Tu marca';
    return (
      '<div class="ind-top">' +
      '<div class="ind-brand-chip"><span class="ind-brand-mark" aria-hidden="true">R</span><span class="ind-brand-name">' +
      store +
      '</span></div>' +
      '<div class="ind-title-block"><h2 class="ind-title">Catálogo de Productos</h2></div>' +
      '</div>' +
      '<div class="ind-ribbon">Productos disponibles en nuestra tienda online.</div>'
    );
  }

  function industrialFooterHtml() {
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
      '<span class="pop-burst" aria-hidden="true">*</span>' +
      '<h2 class="pop-title">¡CATÁLOGO!</h2>' +
      '<p class="pop-sub">NUEVAS PIEZAS · MIRA ESTO</p></div>'
    );
  }

  function vitrinaHeaderHtml() {
    return '<p class="vit-lead">Ofertas de temporada. Precio en rojo, grilla amplia y fondo blanco.</p>';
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
  }

  function getStoreDisplayName() {
    if (cachedStoreName) return cachedStoreName;
    var candidates = [];
    try {
      // Título de pestaña: "TABAS C.O.R.P — Menú"
      var title = String(document.title || '');
      var titleName = normalizeStoreName(title.split(/\s*[—–|-]\s*/)[0]);
      if (titleName) candidates.push(titleName);

      // Nav público / admin: logo + nombre de tienda
      document.querySelectorAll('nav .font-bold, nav span.font-semibold, nav span.font-bold, header .font-bold').forEach(function (el) {
        var t = normalizeStoreName(el.textContent);
        if (t) candidates.push(t);
      });

      // Nombre editable del catálogo (botón con lápiz en admin)
      document.querySelectorAll('button span, h1, .truncate').forEach(function (el) {
        var t = normalizeStoreName(el.textContent);
        if (!t) return;
        if (/cat[aá]logo/i.test(t) && t.length < 20) return;
        candidates.push(t);
      });
      var bannerTitle = document.querySelector('.group h1, .relative.h-36 h1, .relative.h-44 h1, .relative.h-52 h1');
      if (bannerTitle) {
        var bt = normalizeStoreName(bannerTitle.textContent);
        if (bt) candidates.unshift(bt);
      }
      var hero = document.querySelector('section.bg-cover h1, section.h-64 h1, section.h-80 h1');
      if (hero) {
        var ht = normalizeStoreName(hero.textContent);
        if (ht) candidates.unshift(ht);
      }
    } catch (e) {}
    for (var i = 0; i < candidates.length; i++) {
      if (candidates[i]) {
        cachedStoreName = candidates[i];
        return candidates[i];
      }
    }
    return 'Mi Tienda';
  }

  var brandCache = null;
  var brandCacheAt = 0;
  var brandInflight = null;
  var BRAND_TTL_MS = 300000;

  function invalidateBrandCache() {
    brandCache = null;
    brandCacheAt = 0;
  }

  function fetchBrandCached() {
    if (brandCache && Date.now() - brandCacheAt < BRAND_TTL_MS) return Promise.resolve(brandCache);
    if (brandInflight) return brandInflight;
    brandInflight = fetch(API_BASE + '/catalog/brand', { headers: apiHeaders(false) })
      .then(function (r) {
        return r.json();
      })
      .then(function (data) {
        brandCache = data || {};
        brandCacheAt = Date.now();
        return brandCache;
      })
      .finally(function () {
        brandInflight = null;
      });
    return brandInflight;
  }

  async function refreshStoreNameFromApi() {
    try {
      // Público: /public/catalog/:id
      var m = location.pathname.match(/^\/catalogo\/([^/]+)/);
      if (m) {
        if (publicCatalogCache) {
          var cachedName = normalizeStoreName((publicCatalogCache.brand && publicCatalogCache.brand.name) || '');
          if (cachedName) {
            cachedStoreName = cachedName;
            updateStreetwearBrandInDom(cachedName);
          }
          return;
        }
        if (publicThemeInflight || Date.now() < publicThemeRetryAt) return;
        var pub = await fetch(API_BASE + '/public/catalog/' + encodeURIComponent(m[1]));
        var pubData = await pub.json();
        var pubName = normalizeStoreName(
          (pubData && pubData.data && pubData.data.brand && pubData.data.brand.name) || ''
        );
        if (pubName) {
          cachedStoreName = pubName;
          updateStreetwearBrandInDom(pubName);
          return;
        }
      }
      // Admin autenticado
      var data = await fetchBrandCached();
      var name = normalizeStoreName((data && data.data && data.data.name) || '');
      if (name) {
        cachedStoreName = name;
        updateStreetwearBrandInDom(name);
      }
    } catch (e) {}
  }

  function findAdminCatalogPanel() {
    var needles = ['Tu catálogo en internet', 'Sincronizar ERP', 'Guardar estilo', 'Cambiar imagen', 'Cambiar tema'];
    var nodes = document.querySelectorAll('p, button, span, h1, h2, h3, div');
    for (var i = 0; i < nodes.length; i++) {
      var t = String(nodes[i].textContent || '')
        .replace(/\s+/g, ' ')
        .trim();
      var hit = false;
      for (var n = 0; n < needles.length; n++) {
        if (t === needles[n] || t.indexOf(needles[n]) === 0) {
          hit = true;
          break;
        }
      }
      if (!hit) continue;
      var el = nodes[i];
      for (var d = 0; d < 14 && el; d++) {
        if (
          el.querySelector &&
          el.querySelector('.grid.grid-cols-1 img, .grid img') &&
          (el.querySelector('.grid.grid-cols-1, .grid.sm\\:grid-cols-2') || el.querySelector('.grid'))
        ) {
          // Prefer a reasonably large panel, not the whole app
          var rect = el.getBoundingClientRect ? el.getBoundingClientRect() : null;
          if (!rect || rect.width > 280) return el;
        }
        el = el.parentElement;
      }
    }
    return null;
  }

  function showSimBanner(theme) {
    var old = document.getElementById('apli-catalog-sim-banner');
    if (old) old.remove();
    if (!theme) return;
    var bar = document.createElement('div');
    bar.id = 'apli-catalog-sim-banner';
    bar.setAttribute('data-apli-theme-chrome', 'sim-banner');
    bar.innerHTML =
      '<strong>Simulación:</strong> ' +
      (theme.name || theme.id) +
      ' — así se verá el diseño aquí. Pulsa <b>Publicar</b> para el enlace público.' +
      '<button type="button" id="apli-catalog-sim-close" style="margin-left:10px;border:0;background:#fff;color:#111;border-radius:999px;padding:4px 10px;font:600 11px system-ui;cursor:pointer">Ocultar</button>';
    bar.style.cssText =
      'position:sticky;top:0;z-index:40;margin:0 0 12px;padding:10px 14px;border-radius:10px;background:#111;color:#fff;font:500 12px/1.35 system-ui,sans-serif;display:flex;align-items:center;flex-wrap:wrap;gap:6px;box-shadow:0 6px 20px rgba(0,0,0,.25)';
    var panel = findAdminCatalogPanel();
    if (panel) {
      panel.insertBefore(bar, panel.firstChild);
    } else {
      document.body.appendChild(bar);
      bar.style.position = 'fixed';
      bar.style.left = '50%';
      bar.style.transform = 'translateX(-50%)';
      bar.style.top = '12px';
      bar.style.zIndex = '99980';
    }
    var btn = document.getElementById('apli-catalog-sim-close');
    if (btn)
      btn.onclick = function () {
        bar.remove();
      };
  }

  function getPublicCatalogLinkFromAdmin() {
    try {
      var a = document.querySelector('a[href*="apli-catalogo.web.app/catalogo"], a[href*="/catalogo/"]');
      if (a && a.href) return a.href;
      var text = '';
      document.querySelectorAll('p, a, span').forEach(function (el) {
        var t = String(el.textContent || '').trim();
        if (/(apli-catalogo|apli-menu)\.web\.app\/catalogo\//.test(t)) text = t;
      });
      if (text) {
        var m = text.match(/https?:\/\/[^\s]+catalogo\/[a-f0-9-]+/i);
        if (m) return m[0];
        if (text.indexOf('http') === 0) return text;
      }
    } catch (e) {}
    return '';
  }

  function collectAdminProductsForExport() {
    var items = [];
    var panel = findAdminCatalogPanel() || document;
    panel.querySelectorAll('.grid').forEach(function (grid) {
      if (!grid.querySelector('img')) return;
      Array.prototype.forEach.call(grid.children, function (card) {
        if (!card || card.tagName !== 'DIV') return;
        var img = card.querySelector('img');
        if (!img) return;
        var titleEl = card.querySelector('h3, .font-semibold, .font-bold');
        var title = String((titleEl && titleEl.textContent) || '')
          .replace(/\s+/g, ' ')
          .trim();
        if (!title || title.length > 120) return;
        var price = '';
        card.querySelectorAll('span, p, div').forEach(function (el) {
          var t = String(el.textContent || '').trim();
          if (/^S\/\s*[\d.,]+/.test(t) && t.length < 24) price = t;
        });
        items.push({
          name: title,
          price: price,
          img: img.getAttribute('src') || '',
          sizes: (function () {
            var tallasEl = card.querySelector('[data-apli-tallas]');
            if (!tallasEl) return '';
            return String(tallasEl.textContent || '')
              .replace(/^tallas?\s*:\s*/i, '')
              .replace(/\s+/g, ' ')
              .trim();
          })(),
          colors: (function () {
            var found = '';
            card.querySelectorAll('span, p, div').forEach(function (el) {
              var t = String(el.textContent || '').replace(/\s+/g, ' ').trim();
              var m = t.match(/^colou?r(?:es)?\s*:\s*(.+)$/i);
              if (m && m[1] && m[1].length < 80) found = m[1].trim();
            });
            return found;
          })(),
        });
      });
    });
    // unique by name
    var seen = {};
    return items.filter(function (it) {
      var k = it.name.toLowerCase();
      if (seen[k]) return false;
      seen[k] = true;
      return true;
    });
  }

  function getAdminBannerUrl() {
    try {
      var layer = document.querySelector(
        '.group .bg-cover, .relative.h-36 .bg-cover, .relative.h-44 .bg-cover, .relative.h-52 .bg-cover, section.bg-cover, .bg-cover.bg-center'
      );
      if (!layer) return '';
      var bg = layer.style.backgroundImage || window.getComputedStyle(layer).backgroundImage || '';
      var m = bg.match(/url\(["']?(.*?)["']?\)/i);
      return m ? m[1] : '';
    } catch (e) {
      return '';
    }
  }

  function getAdminBrandIconUrl() {
    try {
      var img = document.querySelector('button img.rounded-lg, img.h-8.w-8, .group img');
      return img ? img.getAttribute('src') || '' : '';
    } catch (e) {
      return '';
    }
  }

  function downloadBlob(filename, blob) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 2000);
  }

  function loadImageSimple(src) {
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
      var m = link && link.match(/\/catalogo\/([a-f0-9-]+)/i);
      if (m) return m[1];
    } catch (e) {}
    try {
      var a = auth();
      if (a && a.company && a.company.id) return a.company.id;
    } catch (e2) {}
    return '';
  }

  function formatProductSizes(p) {
    var fromReal = realSizesFromProduct(p);
    if (fromReal.length) return fromReal.join(' · ');
    var sizes = [];
    if (p && Array.isArray(p.sizes)) {
      p.sizes.forEach(function (s) {
        var n = sizeLabelFromValue(s);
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

  function formatProductColors(p) {
    if (!p) return '';
    var seen = {};
    var out = [];
    function push(raw) {
      var s = '';
      if (raw == null) return;
      if (typeof raw === 'string' || typeof raw === 'number') s = String(raw).trim();
      else if (typeof raw === 'object') {
        s = String(
          raw.nombre || raw.name || raw.label || raw.color || raw.valor || raw.value || ''
        ).trim();
      }
      if (!s) return;
      var key = s.toLowerCase();
      if (seen[key]) return;
      seen[key] = true;
      out.push(s);
    }
    (Array.isArray(p.colors) ? p.colors : []).forEach(push);
    var stock = p.variant_stock || p.variantStock || [];
    if (Array.isArray(stock)) {
      stock.forEach(function (row) {
        push(row && (row.color || row.colour));
      });
    }
    (Array.isArray(p.variations) ? p.variations : []).forEach(function (row) {
      push(row && (row.color || row.colour || row.colorName));
    });
    return out.join(' · ');
  }

  function formatMoney(price) {
    var n = Number(price);
    if (!isFinite(n)) {
      var s = String(price || '').trim();
      if (!s) return '';
      return /^S\//i.test(s) ? s : 'S/ ' + s;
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

  function bestProductImageUrl(p) {
    if (!p) return '';
    var candidates = [];
    function push(u) {
      u = String(u || '').trim();
      if (!u) return;
      if (candidates.indexOf(u) === -1) candidates.push(u);
    }
    if (Array.isArray(p.images)) {
      p.images.forEach(function (im) {
        if (!im) return;
        if (typeof im === 'string') push(im);
        else {
          // Preferir URL completa sobre preview comprimido
          push(im.url);
          push(im.src);
          push(im.original);
          push(im.preview);
        }
      });
    }
    push(p.imageUrl);
    push(p.image);
    push(p.img);
    // Evitar data: minúsculos si hay http
    var http = candidates.filter(function (u) {
      return /^https?:\/\//i.test(u);
    });
    if (http.length) return http[0];
    return candidates[0] || '';
  }

  async function collectProductsForExport() {
    try {
      var cat = await fetchPublicCatalogForExport();
      if (cat && Array.isArray(cat.products) && cat.products.length) {
        return cat.products.map(function (p) {
          return {
            name: String(p.name || '').trim(),
            price: formatMoney(p.price),
            img: bestProductImageUrl(p),
            sizes: formatProductSizes(p),
            colors: formatProductColors(p),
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
        sizes: p.sizes || '',
        colors: p.colors || '',
        category: 'Productos',
      };
    });
  }

  async function exportCatalogAsImage(theme) {
    var store = getStoreDisplayName();
    var products = (await collectProductsForExport()).slice(0, 8);
    var isInd = isIndustrialTheme(theme);
    if (isDesignTheme(theme)) {
      // Reusa el mismo canvas del PDF (diseño completo por plantilla)
      var kept = [];
      try {
        var canvas = await renderCatalogExportCanvas(theme, products, {
          store: store,
          banner: '',
          icon: '',
          kept: kept,
        });
        return await new Promise(function (resolve) {
          canvas.toBlob(function (blob) {
            revokeCanvasImages(kept);
            if (!blob) {
              toast('No se pudo crear la imagen', true);
              resolve(false);
              return;
            }
            var safe = store.replace(/[^\w\-]+/g, '_').slice(0, 40) || 'catalogo';
            downloadBlob(safe + '_catalogo.png', blob);
            toast('Imagen descargada con el diseño de tu plantilla.');
            resolve(true);
          }, 'image/png');
        });
      } catch (e) {
        revokeCanvasImages(kept);
        toast('No se pudo crear la imagen', true);
        return false;
      }
    }
    var W = 720;
    var rowH = 150;
    var headerH = 220;
    var H = headerH + Math.max(1, products.length) * rowH + 80;
    var canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    var ctx = canvas.getContext('2d');
    var isSw = isStreetwearFamily(theme);
    var isLight = isStreetwearLight(theme);
    ctx.fillStyle = isSw ? (isLight ? '#ffffff' : '#050505') : '#f9fafb';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = isSw ? (isLight ? '#111111' : '#fafafa') : '#111';
    ctx.font = 'bold 28px Oswald, Arial Black, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(store, W / 2, 48);
    ctx.font = 'bold 42px Oswald, Impact, sans-serif';
    ctx.fillText('CATÁLOGO', W / 2, 110);
    ctx.font = '16px Oswald, sans-serif';
    ctx.fillText(isSw ? 'WALK IN STYLE' : themeDisplayName(theme), W / 2, 140);
    ctx.fillStyle = isSw ? '#fff' : '#111';
    ctx.fillRect(W / 2 - 120, 160, 240, 36);
    ctx.fillStyle = isSw ? '#000' : '#fff';
    ctx.font = 'bold 14px system-ui,sans-serif';
    ctx.fillText(store, W / 2, 184);

    for (var i = 0; i < products.length; i++) {
      var p = products[i];
      var y = headerH + i * rowH;
      ctx.fillStyle = isSw ? '#0a0a0a' : '#fff';
      ctx.strokeStyle = isSw ? '#fafafa' : '#e5e7eb';
      ctx.lineWidth = 2;
      ctx.fillRect(40, y, W - 80, rowH - 16);
      ctx.strokeRect(40, y, W - 80, rowH - 16);
      var img = await loadImageCors(p.img);
      if (img) {
        try {
          ctx.drawImage(img, 52, y + 12, 110, 110);
        } catch (e) {}
      } else {
        ctx.fillStyle = '#333';
        ctx.fillRect(52, y + 12, 110, 110);
      }
      ctx.fillStyle = isSw ? '#fff' : '#111';
      ctx.textAlign = 'left';
      ctx.font = 'bold 18px Oswald, system-ui, sans-serif';
      ctx.fillText(p.name.slice(0, 36), 180, y + 48);
      if (p.price) {
        ctx.font = 'bold 20px system-ui,sans-serif';
        ctx.fillText(p.price, 180, y + 80);
      }
    }

    ctx.textAlign = 'center';
    ctx.fillStyle = isSw ? 'rgba(255,255,255,.55)' : '#6b7280';
    ctx.font = '12px system-ui,sans-serif';
    var link = getPublicCatalogLinkFromAdmin();
    ctx.fillText(link || 'Catálogo Apli Chat', W / 2, H - 28);

    return new Promise(function (resolve) {
      canvas.toBlob(function (blob) {
        if (!blob) {
          toast('No se pudo crear la imagen', true);
          resolve(false);
          return;
        }
        var safe = store.replace(/[^\w\-]+/g, '_').slice(0, 40) || 'catalogo';
        downloadBlob(safe + '_catalogo.png', blob);
        toast('Imagen descargada. Ya puedes enviarla por WhatsApp o Messenger.');
        resolve(true);
      }, 'image/png');
    });
  }

  async function exportCatalogAsPdf(theme) {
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
      var safe = String(store).replace(/[^\w\-]+/g, '_').slice(0, 40) || 'catalogo';
      downloadBlob(safe + '_catalogo.pdf', blob);
      toast('PDF listo con el diseño de tu plantilla.');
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
      ctx.fillText('🛒', W - 24, 40);

      // HERO
      var heroY = navH;
      ctx.fillStyle = '#111';
      ctx.fillRect(0, heroY, W, heroH);
      if (opts.banner && !/\.(mp4|webm|mov)(\?|#|$)/i.test(String(opts.banner)) && String(opts.banner).indexOf('/videos/') === -1) {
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
        ctx.fillText('♛', W / 2, introY + 32);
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
        ctx.fillText('印', padX + 28, introY + 62);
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
      ctx.fillText('♛', W / 2, footY + 30);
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

  function canvasToPdfBlob(canvas) {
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
      var dataUrl = slice.toDataURL('image/jpeg', 0.96);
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

    pushStr('%PDF-1.4\n');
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
    pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
    offsets[2] = sizeSoFar();
    pushStr(
      '2 0 obj\n<< /Type /Pages /Kids [' +
        kids.join(' ') +
        '] /Count ' +
        pages.length +
        ' >>\nendobj\n'
    );

    for (var k = 0; k < pageMeta.length; k++) {
      var m = pageMeta[k];
      var pg = m.page;
      var stream =
        'q\n' + pg.pageW + ' 0 0 ' + pg.pageH + ' 0 0 cm\n/Im' + m.idx + ' Do\nQ\n';
      offsets[m.contentId] = sizeSoFar();
      pushStr(
        m.contentId +
          ' 0 obj\n<< /Length ' +
          stream.length +
          ' >>\nstream\n' +
          stream +
          'endstream\nendobj\n'
      );

      offsets[m.imageId] = sizeSoFar();
      pushStr(
        m.imageId +
          ' 0 obj\n<< /Type /XObject /Subtype /Image /Width ' +
          pg.imgW +
          ' /Height ' +
          pg.imgH +
          ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' +
          pg.bytes.length +
          ' >>\nstream\n'
      );
      pushBytes(pg.bytes);
      pushStr('\nendstream\nendobj\n');

      offsets[m.pageId] = sizeSoFar();
      pushStr(
        m.pageId +
          ' 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' +
          pg.pageW +
          ' ' +
          pg.pageH +
          '] /Contents ' +
          m.contentId +
          ' 0 R /Resources << /XObject << /Im' +
          m.idx +
          ' ' +
          m.imageId +
          ' 0 R >> >> >>\nendobj\n'
      );
    }

    var xrefStart = sizeSoFar();
    var maxId = nextId - 1;
    pushStr('xref\n0 ' + (maxId + 1) + '\n');
    pushStr('0000000000 65535 f \n');
    for (var id = 1; id <= maxId; id++) {
      var off = offsets[id] || 0;
      pushStr(String(off).padStart(10, '0') + ' 00000 n \n');
    }
    pushStr('trailer\n<< /Size ' + (maxId + 1) + ' /Root 1 0 R >>\nstartxref\n' + xrefStart + '\n%%EOF');

    var total = sizeSoFar();
    var out = new Uint8Array(total);
    var pos = 0;
    for (var c = 0; c < chunks.length; c++) {
      out.set(chunks[c], pos);
      pos += chunks[c].length;
    }
    return new Blob([out], { type: 'application/pdf' });
  }

  async function exportCatalogAsWhatsAppText() {
    var store = getStoreDisplayName();
    var products = collectAdminProductsForExport();
    var link = getPublicCatalogLinkFromAdmin();
    var lines = ['*' + store + '*', 'Catálogo:', ''];
    products.forEach(function (p, i) {
      lines.push(i + 1 + '. *' + p.name + '*' + (p.price ? ' — ' + p.price : ''));
    });
    if (link) {
      lines.push('');
      lines.push('Ver catálogo: ' + link);
    }
    var text = lines.join('\n');
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        toast('Texto copiado. Pégalo en WhatsApp / Messenger.');
        return;
      }
    } catch (e) {}
    window.prompt('Copia este texto para enviar:', text);
  }

  async function exportCatalogCopyLink() {
    var link = getPublicCatalogLinkFromAdmin();
    if (!link) {
      toast('No encontré el enlace público. Pulsa Publicar primero.', true);
      return;
    }
    try {
      await navigator.clipboard.writeText(link);
      toast('Enlace del catálogo copiado.');
    } catch (e) {
      window.prompt('Copia el enlace:', link);
    }
  }

  function closeDemoDownloadMenu() {
    var m = document.getElementById('apli-demo-dl-menu');
    if (m) m.remove();
  }

  function openDemoDownloadMenu(anchorBtn, theme) {
    closeDemoDownloadMenu();
    var menu = document.createElement('div');
    menu.id = 'apli-demo-dl-menu';
    menu.style.cssText =
      'position:absolute;z-index:40;right:0;top:110%;min-width:220px;background:#fff;border:1px solid #e5e7eb;border-radius:12px;box-shadow:0 12px 30px rgba(0,0,0,.18);padding:6px;font:600 13px system-ui,sans-serif';
    var opts = [
      { id: 'png', label: '🖼️ Imagen (PNG)', tip: 'Ideal para WhatsApp / Instagram' },
      { id: 'pdf', label: '📄 PDF', tip: 'Para imprimir o enviar por correo' },
      { id: 'wa', label: '💬 Texto WhatsApp', tip: 'Lista de productos para pegar' },
      { id: 'link', label: '🔗 Copiar enlace web', tip: 'Link del catálogo público' },
    ];
    opts.forEach(function (o) {
      var b = document.createElement('button');
      b.type = 'button';
      b.style.cssText =
        'width:100%;text-align:left;border:0;background:#fff;border-radius:8px;padding:10px 12px;cursor:pointer;display:block';
      b.innerHTML =
        '<div style="color:#111">' +
        o.label +
        '</div><div style="font:400 11px system-ui;color:#6b7280;margin-top:2px">' +
        o.tip +
        '</div>';
      b.onmouseenter = function () {
        b.style.background = '#f3f4f6';
      };
      b.onmouseleave = function () {
        b.style.background = '#fff';
      };
      b.onclick = async function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        closeDemoDownloadMenu();
        try {
          if (o.id === 'png') await exportCatalogAsImage(theme);
          else if (o.id === 'pdf') exportCatalogAsPdf(theme);
          else if (o.id === 'wa') await exportCatalogAsWhatsAppText();
          else if (o.id === 'link') await exportCatalogCopyLink();
        } catch (err) {
          toast((err && err.message) || 'No se pudo exportar', true);
        }
      };
      menu.appendChild(b);
    });
    var wrap = anchorBtn.closest('[data-apli-demo-dl-wrap]') || anchorBtn.parentElement;
    if (wrap) {
      wrap.style.position = 'relative';
      wrap.appendChild(menu);
    } else {
      document.body.appendChild(menu);
    }
    setTimeout(function () {
      document.addEventListener(
        'click',
        function once(ev) {
          if (!menu.contains(ev.target) && ev.target !== anchorBtn) {
            closeDemoDownloadMenu();
            document.removeEventListener('click', once, true);
          }
        },
        true
      );
    }, 0);
  }

  function findAdminProductsAnchor() {
    var panel = findAdminCatalogPanel();
    if (!panel) return null;
    // Ancla cerca de la grilla de productos (solo esa zona)
    var grid = panel.querySelector('.grid.grid-cols-1, .grid.sm\\:grid-cols-2, .grid');
    if (grid && grid.querySelector('img')) return grid;
    var h = null;
    panel.querySelectorAll('h3, h2').forEach(function (el) {
      var t = String(el.textContent || '').trim();
      if (t && t.length < 40 && !h) h = el;
    });
    return h || panel;
  }

  function ensureThemeDemoPreview(theme) {
    if (!isAdminCatalogVisible() || !theme) {
      var old = document.getElementById('apli-theme-demo');
      if (old) old.remove();
      return;
    }
    ensureCss();
    clearGlobalThemeLeak();

    var anchor = findAdminProductsAnchor();
    if (!anchor || !anchor.parentNode) return;

    var store = getStoreDisplayName();
    var name = themeDisplayName(theme);
    var demo = document.getElementById('apli-theme-demo');
    if (!demo) {
      demo = document.createElement('div');
      demo.id = 'apli-theme-demo';
      demo.setAttribute('data-apli-theme-demo', '1');
      demo.style.cssText = 'margin:12px 0 20px;padding:0 4px';
      // Insertar encima de la grilla / categoría, sin tocar filtros ni chats
      if (anchor.classList && anchor.classList.contains('grid')) {
        anchor.parentNode.insertBefore(demo, anchor);
      } else {
        anchor.parentNode.insertBefore(demo, anchor);
      }
    }

    var firstImg = '';
    var firstTitle = 'Producto';
    var firstPrice = '';
    try {
      var card = (findAdminCatalogPanel() || document).querySelector('.grid img');
      if (card) {
        firstImg = card.getAttribute('src') || '';
        var wrap = card.closest('div');
        var titleEl = wrap && wrap.querySelector('h3, .font-semibold, .font-bold');
        if (titleEl) firstTitle = String(titleEl.textContent || '').trim() || firstTitle;
        wrap &&
          wrap.querySelectorAll('span, p, div').forEach(function (el) {
            var t = String(el.textContent || '').trim();
            if (/^S\/\s*[\d.]+/.test(t) && t.length < 20) firstPrice = t;
          });
      }
    } catch (e) {}

    var isSw = isStreetwearFamily(theme);
    var isInd = isIndustrialTheme(theme);
    var isVit = theme && theme.id === 'vitrina';
    var isLight = isStreetwearLight(theme) || isInd;
    var bg = isInd ? '#f2f2f2' : isSw ? (isLight ? '#ffffff' : '#050505') : theme.pageBg || '#f9fafb';
    var fg = isInd ? '#111111' : isSw ? (isLight ? '#111111' : '#fafafa') : theme.pageFg || '#111';
    var cardBg = isInd ? '#ffffff' : isSw ? (isLight ? '#ffffff' : '#0a0a0a') : theme.cardBg || '#fff';
    var ink = isLight ? '#111111' : '#fafafa';
    var paper = isLight ? '#ffffff' : '#050505';
    var border = isInd ? '1px solid #e5e7eb' : isSw ? '2px solid ' + ink : theme.cardBorder || '1px solid #e5e7eb';
    var hairline = isInd ? '#e5e7eb' : isSw ? (isLight ? 'rgba(0,0,0,.2)' : 'rgba(255,255,255,.25)') : '#e5e7eb';
    var storeBadgeBg = isInd ? '#111' : isLight ? '#111' : '#000';
    var storeBadgeFg = '#fff';
    var storeBadgeBorder = isInd ? '#111' : isLight ? '#111' : '#fafafa';
    var storeBadgeShadow = isInd ? 'transparent' : isLight ? '#111' : '#fafafa';
    var cardShadow = isInd ? 'box-shadow:0 8px 20px rgba(0,0,0,.08)' : isSw ? 'box-shadow:4px 4px 0 ' + ink : '';
    var btnBg = isInd ? '#e30613' : isSw ? (isLight ? '#111' : '#fff') : theme.accentColor || '#dc2626';
    var btnFg = isInd ? '#fff' : isSw ? (isLight ? '#fff' : '#000') : '#fff';
    var frameFont = isInd
      ? 'Oswald, Arial Narrow, system-ui, sans-serif'
      : isSw
        ? 'Oswald, Arial Narrow, sans-serif'
        : 'system-ui,sans-serif';

    var headerBlock = isInd
      ? '<div style="padding:0">' +
        '<div style="display:flex;align-items:stretch;gap:0">' +
        '<div style="background:#111;color:#fff;padding:14px 16px;min-width:38%;clip-path:polygon(0 0,100% 0,88% 100%,0 100%)">' +
        '<div style="font:800 22px/1 Oswald,sans-serif;letter-spacing:.04em">R</div>' +
        '<div style="font:700 11px/1.2 system-ui;margin-top:6px;text-transform:uppercase;letter-spacing:.04em">' +
        store +
        '</div></div>' +
        '<div style="flex:1;background:#e30613;color:#fff;display:flex;align-items:center;padding:14px 16px;border-bottom-right-radius:18px">' +
        '<div style="font:800 18px/1.1 Oswald,sans-serif">Catálogo de Productos</div></div></div>' +
        '<div style="background:#111;color:#fff;font:600 10px/1.3 system-ui;letter-spacing:.04em;padding:8px 12px;text-align:center">Productos disponibles en nuestra tienda online.</div></div>'
      : isSw
        ? '<div style="text-align:center;padding:6px 8px 14px"><div style="font-size:28px;font-weight:800;letter-spacing:.12em;line-height:1;color:' +
          fg +
          '">♛<br>CATÁLOGO</div><div style="font-size:10px;letter-spacing:.3em;opacity:.85;margin-top:4px;color:' +
          fg +
          '">WALK IN STYLE</div></div>'
        : '';

    var cardInner =
      '<div style="position:relative;background:' +
      cardBg +
      ';border:' +
      border +
      ';border-radius:' +
      (isSw || isInd ? '0' : '10px') +
      ';overflow:hidden;' +
      cardShadow +
      '">' +
      (isInd
        ? '<div style="background:#111;color:#fff;font:700 11px/1 Oswald,sans-serif;letter-spacing:.06em;padding:8px 12px;clip-path:polygon(0 0, calc(100% - 14px) 0, 100% 50%, calc(100% - 14px) 100%, 0 100%)">Artículo 01</div>' +
          '<div style="padding:8px 12px 0;font:600 10px/1.35 system-ui;color:#111">Garantía de 1 año<br>Envío sin cargo</div>'
        : '') +
      (firstImg
        ? '<img src="' +
          firstImg +
          '" alt="" style="width:100%;height:140px;object-fit:cover;display:block;margin-top:' +
          (isInd ? '8px' : '0') +
          '">'
        : '<div style="height:120px;background:' +
          (isLight ? '#e5e5e5' : '#222') +
          ';margin-top:' +
          (isInd ? '8px' : '0') +
          '"></div>') +
      '<div style="padding:10px;position:relative">' +
      (isInd
        ? ''
        : '<div style="font-weight:700;font-size:13px;text-transform:uppercase">' + firstTitle + '</div>') +
      (firstPrice
        ? '<div style="margin-top:4px;font-weight:800;font-size:' +
          (isInd ? '22px' : '14px') +
          ';color:#111">' +
          firstPrice +
          '</div>'
        : isInd
          ? '<div style="margin-top:4px;font-weight:800;font-size:22px;color:#111">€ —</div>'
          : '') +
      (isInd
        ? '<div style="position:absolute;right:0;bottom:0;width:0;height:0;border-left:18px solid transparent;border-bottom:18px solid #e30613"></div>'
        : '<div style="margin-top:8px;display:inline-block;padding:6px 10px;background:' +
          btnBg +
          ';color:' +
          btnFg +
          ';font-size:11px;font-weight:800;text-transform:none;border-radius:' +
          (isSw ? '2px' : '999px') +
          '">+ Agregar</div>') +
      '</div></div>';

    if (isVit) {
      var vitImg = firstImg
        ? '<img src="' + firstImg + '" alt="" style="width:100%;height:88px;object-fit:cover;display:block;background:#eee">'
        : '<div style="height:88px;background:#eee"></div>';
      demo.innerHTML =
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;flex-wrap:wrap">' +
        '<div style="font:700 11px/1.2 system-ui;letter-spacing:.06em;text-transform:uppercase;color:#6b7280">Demo · así se ve tu web</div>' +
        '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">' +
        '<div style="font:700 12px system-ui;color:#166534">Plantilla: ' +
        name +
        '</div>' +
        '<span data-apli-demo-dl-wrap="1" style="position:relative;display:inline-block">' +
        '<button type="button" id="apli-demo-download-btn" style="display:inline-flex;align-items:center;gap:6px;padding:7px 12px;border-radius:10px;border:1px solid #111;background:#111;color:#fff;font:700 12px system-ui;cursor:pointer">Descargar ▾</button>' +
        '</span></div></div>' +
        '<div id="apli-theme-demo-frame" style="border-radius:12px;overflow:hidden;border:1px solid #e5e7eb;background:#fff;color:#000;font-family:Arial,Helvetica,sans-serif">' +
        '<div style="background:#000;color:#fff;text-align:center;font:700 10px/1 system-ui;letter-spacing:.08em;padding:6px 8px">OFERTAS DE TEMPORADA</div>' +
        '<div style="display:flex;justify-content:space-between;align-items:center;padding:8px 12px;border-bottom:1px solid #eee"><b style="font-size:13px">' +
        store +
        '</b><span style="font-size:11px;color:#111">Buscar</span></div>' +
        '<div style="padding:14px 12px 4px"><div style="font:800 22px/1 Arial Narrow,Impact,sans-serif;letter-spacing:-.03em">OFERTAS</div>' +
        '<div style="margin-top:4px;font-size:11px;color:#767677">Selección de temporada.</div></div>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;padding:10px 12px 14px">' +
        '<div>' + vitImg + '<div style="margin-top:6px;color:#e32b2b;font:700 13px system-ui">' + (firstPrice || 'S/ —') + '</div>' +
        '<div style="font-size:12px;margin-top:2px">' + firstTitle + '</div><div style="font-size:11px;color:#767677">Nuevo</div></div>' +
        '<div>' + vitImg + '<div style="margin-top:6px;color:#e32b2b;font:700 13px system-ui">' + (firstPrice || 'S/ —') + '</div>' +
        '<div style="font-size:12px;margin-top:2px">' + firstTitle + '</div><div style="font-size:11px;color:#767677">Nuevo</div></div>' +
        '</div></div>';
      var vitDl = document.getElementById('apli-demo-download-btn');
      if (vitDl) {
        vitDl.onclick = function (ev) {
          ev.preventDefault();
          ev.stopPropagation();
          openDemoDownloadMenu(vitDl, theme);
        };
      }
      return;
    }

    demo.innerHTML =
      '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;flex-wrap:wrap">' +
      '<div style="font:700 11px/1.2 system-ui;letter-spacing:.06em;text-transform:uppercase;color:#6b7280">Demo · así se ve tu web</div>' +
      '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">' +
      '<div style="font:700 12px system-ui;color:#166534">Plantilla: ' +
      name +
      '</div>' +
      '<span data-apli-demo-dl-wrap="1" style="position:relative;display:inline-block">' +
      '<button type="button" id="apli-demo-download-btn" style="display:inline-flex;align-items:center;gap:6px;padding:7px 12px;border-radius:10px;border:1px solid #111;background:#111;color:#fff;font:700 12px system-ui;cursor:pointer">Descargar ▾</button>' +
      '</span></div></div>' +
      '<div id="apli-theme-demo-frame" style="border-radius:12px;overflow:hidden;border:1px solid #e5e7eb;background:' +
      bg +
      ';color:' +
      fg +
      ';font-family:' +
      frameFont +
      '">' +
      (isInd
        ? ''
        : '<div style="display:flex;align-items:center;justify-content:space-between;padding:10px 12px;border-bottom:1px solid ' +
          hairline +
          '"><span style="font-weight:800;font-size:13px;letter-spacing:.04em">' +
          store +
          '</span><span style="opacity:.7;font-size:12px">🛒</span></div>' +
          '<div style="padding:18px 12px 8px;text-align:center">' +
          '<span style="display:inline-block;padding:8px 14px;background:' +
          storeBadgeBg +
          ';color:' +
          storeBadgeFg +
          ';border:2px solid ' +
          storeBadgeBorder +
          ';box-shadow:4px 4px 0 ' +
          storeBadgeShadow +
          ';font-weight:800;letter-spacing:.06em;text-transform:uppercase;font-size:14px">' +
          store +
          '</span></div>') +
      headerBlock +
      '<div style="padding:14px 14px 16px;max-width:280px;margin:0 auto">' +
      cardInner +
      '</div>' +
      '<div style="text-align:center;padding:0 12px 14px;font-size:11px;opacity:.75">Plantilla fijada · se mantiene al volver al catálogo</div>' +
      '</div>';

    var dlBtn = document.getElementById('apli-demo-download-btn');
    if (dlBtn) {
      dlBtn.onclick = function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        openDemoDownloadMenu(dlBtn, theme);
      };
    }
  }

  function applyAdminSimulation(theme) {
    // Demo pequeño SOLO en la zona de productos del catálogo
    if (!isAdminCatalogVisible()) {
      clearGlobalThemeLeak();
      var old = document.getElementById('apli-theme-demo');
      if (old) old.remove();
      return;
    }
    ensureCss();
    clearGlobalThemeLeak();
    // Quita simulación antigua a pantalla completa del panel
    document.querySelectorAll('[data-apli-catalog-sim]').forEach(function (el) {
      el.removeAttribute('data-apli-catalog-sim');
    });
    clearDesignChrome();
    var bar = document.getElementById('apli-catalog-sim-banner');
    if (bar) bar.remove();
    ensureThemeDemoPreview(theme);
    updatePlantillaBadge(theme);
  }

  function findProductGrids() {
    var grids = Array.prototype.slice.call(
      document.querySelectorAll(
        '#catalog-products .grid, section.py-12 .grid, section.py-16 .grid, .min-h-screen .grid, [data-apli-catalog-sim] .grid'
      )
    );
    return grids.filter(function (g) {
      return g.querySelector('img') && g.children && g.children.length > 0;
    });
  }

  function findProductsHost() {
    return (
      document.getElementById('catalog-products') ||
      document.querySelector('[data-apli-catalog-sim]') ||
      document.querySelector('section.py-12 .max-w-7xl, section.py-16 .max-w-7xl') ||
      document.querySelector('section.py-12, section.py-16') ||
      document.querySelector('.min-h-screen')
    );
  }

  function productCards() {
    var cards = [];
    findProductGrids().forEach(function (g) {
      Array.prototype.forEach.call(g.children, function (c) {
        if (c && c.tagName === 'DIV') cards.push(c);
      });
    });
    return cards;
  }

  function isPublicCatalogPage() {
    return location.pathname.indexOf('/catalogo/') === 0;
  }

  function isAdminCatalogVisible() {
    if (isPublicCatalogPage()) return false;
    // Solo cuando hay UI del catálogo admin (no en chats/Instagram)
    var needles = ['Sincronizar ERP', 'Nuevo Producto', 'Ver página', 'Estilo guardado', 'Guardar estilo'];
    var hit = 0;
    var nodes = document.querySelectorAll('button, p, h1, h2');
    for (var i = 0; i < nodes.length && hit < 2; i++) {
      var t = String(nodes[i].textContent || '')
        .replace(/\s+/g, ' ')
        .trim();
      for (var n = 0; n < needles.length; n++) {
        if (t === needles[n] || t.indexOf(needles[n]) === 0) {
          hit++;
          break;
        }
      }
    }
    return hit >= 2;
  }

  function clearGlobalThemeLeak() {
    try {
      var root = document.documentElement;
      root.removeAttribute('data-catalog-theme');
      [
        '--cat-page-bg',
        '--cat-page-fg',
        '--cat-muted',
        '--cat-card-bg',
        '--cat-card-border',
        '--cat-card-radius',
        '--cat-card-shadow',
        '--cat-nav-bg',
        '--cat-nav-fg',
        '--cat-heading-font',
        '--cat-body-font',
        '--cat-btn-radius',
        '--cat-img-radius',
        '--cat-hero-overlay',
        '--cat-chip-bg',
        '--cat-chip-fg',
        '--cat-accent',
      ].forEach(function (k) {
        root.style.removeProperty(k);
      });
      if (document.body) {
        document.body.style.removeProperty('background');
        document.body.style.removeProperty('background-color');
        document.body.style.removeProperty('color');
      }
      var app = document.getElementById('root');
      if (app) {
        app.style.removeProperty('background');
        app.style.removeProperty('background-color');
        app.style.removeProperty('color');
      }
      // Quita simulación fuera del catálogo
      if (!isAdminCatalogVisible()) {
        document.querySelectorAll('[data-apli-catalog-sim]').forEach(function (el) {
          el.removeAttribute('data-apli-catalog-sim');
        });
        clearDesignChrome();
        var bar = document.getElementById('apli-catalog-sim-banner');
        if (bar) bar.remove();
        var badge = document.getElementById('apli-plantilla-badge');
        if (badge) badge.remove();
        removeThemeDemo();
      }
    } catch (e) {}
  }




  function ensureProductCardTextContrast() {
    if (!isPublicCatalogPage()) return;
    var themeId = document.documentElement.getAttribute('data-catalog-theme') || '';
    var dark =
      themeId === 'lujo' ||
      themeId === 'deportivo' ||
      themeId === 'noche' ||
      themeId === 'streetwear';
    if (!dark) return;
    var fg = themeId === 'deportivo' ? '#f5f5f5' : '#f8f1e3';
    var muted = themeId === 'deportivo' ? '#d0d0d0' : '#e8d9b8';
    var accent =
      themeId === 'deportivo' ? '#c8ff00' : themeId === 'lujo' ? '#c5a572' : '#ffffff';
    document
      .querySelectorAll('#catalog-products .grid > div, .catalog-product-card')
      .forEach(function (card) {
        card.style.setProperty('color', fg, 'important');
        card
          .querySelectorAll(
            'h3, h3 button, p, span, .text-gray-900, .text-gray-800, .text-gray-700, .text-gray-600, .text-gray-500, .text-gray-400'
          )
          .forEach(function (el) {
            if (el.closest && el.closest('button.inline-flex')) return;
            var txt = String(el.textContent || '');
            var isPrice =
              /S\/\s*\d/.test(txt) ||
              (el.classList && el.classList.contains('text-xl'));
            var isMuted =
              el.tagName === 'P' ||
              (el.classList &&
                (el.classList.contains('text-xs') || el.classList.contains('text-sm')));
            var col = isPrice ? accent : isMuted ? muted : fg;
            el.style.setProperty('color', col, 'important');
            el.style.setProperty('-webkit-text-fill-color', col, 'important');
            el.style.setProperty('opacity', '1', 'important');
          });
        card.querySelectorAll('button').forEach(function (btn) {
          var t = String(btn.textContent || '').toLowerCase();
          if (t.indexOf('agregar') !== -1 || btn.classList.contains('inline-flex')) {
            btn.style.setProperty('background', accent, 'important');
            btn.style.setProperty('color', '#0b0b0b', 'important');
            btn.style.setProperty('-webkit-text-fill-color', '#0b0b0b', 'important');
          } else {
            btn.style.setProperty('background', 'transparent', 'important');
            btn.style.setProperty('color', fg, 'important');
            btn.style.setProperty('-webkit-text-fill-color', fg, 'important');
          }
        });
      });
    document.querySelectorAll('#catalog-products h2, #catalog-products .text-2xl').forEach(function (el) {
      el.style.setProperty('color', fg, 'important');
      el.style.setProperty('-webkit-text-fill-color', fg, 'important');
    });
    document.querySelectorAll('input[type="text"], input[type="search"]').forEach(function (el) {
      el.style.setProperty('color', fg, 'important');
      el.style.setProperty('-webkit-text-fill-color', fg, 'important');
    });
  }


  function ensureEditorialNavContrast() {
    if (!isPublicCatalogPage()) return;
    var id = document.documentElement.getAttribute('data-catalog-theme') || '';
    if (id !== 'editorial' && id !== 'noche') return;
    document.querySelectorAll('nav.sticky button, #apli-pub-filter-bar button').forEach(function (btn) {
      var txt = String(btn.textContent || '').toLowerCase();
      var isTodo = txt.indexOf('todo') !== -1;
      if (isTodo) {
        btn.style.setProperty('background', '#ffffff', 'important');
        btn.style.setProperty('color', '#0c0a09', 'important');
        btn.style.setProperty('-webkit-text-fill-color', '#0c0a09', 'important');
        btn.style.setProperty('border-color', '#ffffff', 'important');
      } else {
        btn.style.setProperty('color', '#ffffff', 'important');
        btn.style.setProperty('-webkit-text-fill-color', '#ffffff', 'important');
        btn.style.setProperty('border-color', 'rgba(255,255,255,.85)', 'important');
        btn.style.setProperty('background', 'transparent', 'important');
        btn.style.setProperty('opacity', '1', 'important');
      }
    });
    document
      .querySelectorAll('nav.sticky .text-gray-800, nav.sticky .text-gray-900, nav.sticky .text-gray-700, nav.sticky span, nav.sticky svg')
      .forEach(function (el) {
        var parentBtn = el.closest ? el.closest('button') : null;
        if (parentBtn && /todo/i.test(String(parentBtn.textContent || ''))) return;
        el.style.setProperty('color', '#ffffff', 'important');
        el.style.setProperty('-webkit-text-fill-color', '#ffffff', 'important');
        if (el.tagName === 'svg' || el.tagName === 'SVG') {
          el.style.setProperty('stroke', '#ffffff', 'important');
        }
      });
  }

  function ensureCartDrawerContrast() {
    if (!isPublicCatalogPage()) return;
    document.querySelectorAll('.fixed.inset-y-0.right-0, .fixed.right-0.top-0').forEach(function (el) {
      if (!el) return;
      var t = String(el.textContent || '');
      if (!/Tu pedido|Carrito|Total:|Ver opciones|Enviar compra|Limpiar/i.test(t)) return;
      el.setAttribute('data-apli-cart-drawer', '1');
      el.style.setProperty('background', '#ffffff', 'important');
      el.style.setProperty('background-color', '#ffffff', 'important');
      el.style.setProperty('color', '#111111', 'important');
      // Filas / tarjetas internas: claro (streetwear las pintaba negras)
      el.querySelectorAll('.bg-white, [class*="bg-white"], .rounded-xl, .rounded-lg, .rounded-2xl').forEach(function (node) {
        if (node === el) return;
        if (node.tagName === 'BUTTON' || node.tagName === 'IMG') return;
        node.style.setProperty('background', '#f9fafb', 'important');
        node.style.setProperty('background-color', '#f9fafb', 'important');
        node.style.setProperty('color', '#111111', 'important');
        node.style.setProperty('border-color', '#e5e7eb', 'important');
      });
      el.querySelectorAll('h2, h3, p, span, div, .text-gray-900, .font-bold, .font-semibold, .text-gray-700, .text-gray-500, .text-gray-400').forEach(function (node) {
        if (node.closest('button')) return;
        node.style.setProperty('color', '#111111', 'important');
        node.style.setProperty('-webkit-text-fill-color', '#111111', 'important');
        node.style.setProperty('opacity', '1', 'important');
        node.style.setProperty('text-shadow', 'none', 'important');
        node.style.setProperty('-webkit-text-stroke', '0', 'important');
        node.style.setProperty('transform', 'none', 'important');
      });
      el.querySelectorAll('button, a').forEach(function (btn) {
        paintCartControlContrast(btn);
      });
    });
  }

  function isDarkRgb(color) {
    var m = String(color || '').match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
    if (!m) return false;
    return 0.2126 * Number(m[1]) + 0.7152 * Number(m[2]) + 0.0722 * Number(m[3]) < 150;
  }

  function paintCartControlContrast(btn) {
    if (!btn) return;
    var txt = String(btn.textContent || '').toLowerCase().replace(/\s+/g, ' ').trim();
    var isPrimary =
      /ver opciones|enviar|ocultar env[ií]o|limpiar|whatsapp|continuar|confirmar|comprar/.test(txt) ||
      (btn.classList.contains('w-full') && txt.length > 2);
    if (isPrimary) {
      btn.style.setProperty('background', '#111111', 'important');
      btn.style.setProperty('background-color', '#111111', 'important');
      btn.style.setProperty('border-color', '#111111', 'important');
    }
    var cs = window.getComputedStyle ? window.getComputedStyle(btn) : null;
    var bg = cs ? cs.backgroundColor : '#111111';
    var fg = isDarkRgb(bg) ? '#ffffff' : '#111111';
    btn.style.setProperty('color', fg, 'important');
    btn.style.setProperty('-webkit-text-fill-color', fg, 'important');
    btn.style.setProperty('opacity', '1', 'important');
    btn.querySelectorAll('span, div, p, h2, h3, strong, b, label, svg').forEach(function (child) {
      child.style.setProperty('color', fg, 'important');
      child.style.setProperty('-webkit-text-fill-color', fg, 'important');
      child.style.setProperty('opacity', '1', 'important');
      if (child.tagName === 'SVG') {
        child.style.setProperty('stroke', fg, 'important');
      }
    });
  }

  function isBannerVideoUrl(url) {
    var u = String(url || '').trim().toLowerCase();
    if (!u || u.indexOf('css:') === 0) return false;
    if (/\.(mp4|webm|mov|m4v|ogg)(\?|#|$)/i.test(u)) return true;
    if (u.indexOf('/videos/') !== -1) return true;
    return false;
  }

  function mountBannerMedia(host, url, storeName) {
    if (!host) return;
    var existingVid = host.querySelector('video[data-apli-banner-video]');
    if (isBannerVideoUrl(url) && existingVid) {
      var cur = String(existingVid.currentSrc || existingVid.src || '');
      var base = String(url).split('?')[0];
      if (cur && (cur.indexOf(base) !== -1 || base.indexOf(cur.split('?')[0]) !== -1)) {
        host.setAttribute('data-apli-brand-banner', '1');
        if (storeName) {
          var hKeep = host.querySelector('h1');
          if (hKeep) hKeep.textContent = storeName;
        }
        if (existingVid.paused) {
          try {
            existingVid.play().catch(function () {});
          } catch (eKeep) {}
        }
        return;
      }
    }
    host.querySelectorAll('video[data-apli-banner-video]').forEach(function (v) {
      v.remove();
    });
    var cs = window.getComputedStyle ? window.getComputedStyle(host) : null;
    if (!cs || cs.position === 'static') {
      host.style.position = 'relative';
    }
    host.style.overflow = 'hidden';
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
      vid.setAttribute('muted', '');
      vid.preload = 'auto';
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
    host.style.minHeight = host.style.minHeight || '16rem';
    host.setAttribute('data-apli-brand-banner', '1');
    if (storeName) {
      var h1 = host.querySelector('h1');
      if (h1) h1.textContent = storeName;
    }
  }

  function ensurePublicBrandBanner() {
    if (!isPublicCatalogPage()) return;
    var brand = (publicCatalogCache && publicCatalogCache.brand) || {};
    var url = String(brand.backgroundUrl || '').trim();
    if (!url || url.indexOf('css:') === 0) return;
    var name = normalizeStoreName(brand.name || cachedStoreName || '');
    var candidates = Array.prototype.slice.call(
      document.querySelectorAll(
        'section[data-apli-brand-banner="1"], section.bg-cover.h-64, section.bg-cover.h-80, section.h-64.bg-cover, section.h-80.bg-cover, section.relative.h-64, section.relative.h-80'
      )
    ).filter(function (el) {
      if (!el || !el.querySelector) return false;
      // Solo heroes de marca (tienen h1 o clase bg-cover), no cards
      return !!(el.querySelector('h1') || /\bbg-cover\b/.test(String(el.className || '')));
    });
    // Preferir el que ya está en el árbol de React (#root) y no es un inject previo huérfano
    var existing = null;
    for (var i = 0; i < candidates.length; i++) {
      if (candidates[i].closest && candidates[i].closest('#root')) {
        existing = candidates[i];
        break;
      }
    }
    if (!existing && candidates.length) existing = candidates[0];
    // Eliminar héroes duplicados (React + inject) para no dejar un bloque negro vacío
    candidates.forEach(function (el) {
      if (existing && el !== existing && el.parentNode) el.parentNode.removeChild(el);
    });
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
      '<div style="position:absolute;inset:0;background:linear-gradient(to bottom,rgba(0,0,0,.25),rgba(0,0,0,.35));pointer-events:none;z-index:1"></div>' +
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

  function applyThemeToDocument(theme) {
    // CRÍTICO: en el CRM (chats, etc.) NUNCA pintar body/html — rompe la app
    if (!isPublicCatalogPage()) {
      clearGlobalThemeLeak();
      return;
    }
    ensureCss();
    var root = document.documentElement;
    root.setAttribute('data-catalog-theme', theme.id || 'classic');
    try {
      document.querySelectorAll('[data-catalog-theme], .catalog-theme, .min-h-screen').forEach(function (el) {
        if (el && el.setAttribute) el.setAttribute('data-catalog-theme', theme.id || 'classic');
      });
    } catch (eSync) {}
    var vars = themeToVars(theme);
    Object.keys(vars).forEach(function (k) {
      root.style.setProperty(k, vars[k]);
    });
    paintEl(document.body, { background: theme.pageBg, 'background-color': theme.pageBg, color: theme.pageFg });
    paintEl(document.getElementById('root'), {
      background: theme.pageBg,
      'background-color': theme.pageBg,
      color: theme.pageFg,
    });
    document
      .querySelectorAll('.min-h-screen, #catalog-products, section.py-12, section.py-16')
      .forEach(function (el) {
        paintEl(el, { background: theme.pageBg, 'background-color': theme.pageBg, color: theme.pageFg });
      });
    document.querySelectorAll('nav.sticky, nav.sticky.top-0').forEach(function (el) {
      paintEl(el, { background: theme.navBg, 'background-color': theme.navBg, color: theme.navFg });
    });

    productCards().forEach(function (card) {
      paintEl(card, {
        background: theme.cardBg,
        'background-color': theme.cardBg,
        border: theme.cardBorder,
        'border-radius': theme.cardRadius,
        'box-shadow': theme.cardShadow,
        color: theme.pageFg,
        position: 'relative',
        overflow: 'visible',
      });
      card.querySelectorAll('.bg-white, .p-3, .p-4').forEach(function (inner) {
        paintEl(inner, { background: theme.cardBg, 'background-color': theme.cardBg, color: theme.pageFg });
      });
    });

    document
      .querySelectorAll(
        '#catalog-products h2, #catalog-products .text-2xl, section.py-12 h2, section.py-12 .text-2xl, .min-h-screen h2.text-2xl, .min-h-screen .text-2xl.font-bold'
      )
      .forEach(function (el) {
        paintEl(el, { color: theme.pageFg, 'font-family': theme.headingFont });
      });

    document.querySelectorAll('.min-h-screen .grid button, section.py-12 .grid button, #catalog-products button').forEach(function (btn) {
      if (btn.closest && btn.closest('[data-apli-cart-drawer="1"]')) return;
      var txt = String(btn.textContent || '').toLowerCase();
      var isAdd =
        txt.indexOf('agregar') !== -1 ||
        txt.indexOf('pedir') !== -1 ||
        btn.classList.contains('inline-flex');
      if (isAdd) {
        paintEl(btn, { display: 'inline-flex', visibility: 'visible', opacity: '1' });
        if (theme.id === 'vitrina') {
          paintEl(btn, {
            display: 'inline-flex',
            visibility: 'visible',
            opacity: '1',
            'background-color': 'transparent',
            background: 'transparent',
            color: '#111111',
            border: '1px solid #111111',
            'border-radius': '0',
            padding: '6px 12px',
            'font-size': '12px',
            'font-weight': '600',
            'letter-spacing': '0.02em',
            'text-transform': 'none',
            'box-shadow': 'none',
            width: 'fit-content',
            'margin-top': '8px',
          });
          return;
        }
        paintEl(btn, {
          'background-color': isStreetwearLight(theme)
            ? '#111111'
            : isStreetwearFamily(theme)
              ? '#ffffff'
              : theme.accentColor,
          'border-radius': theme.buttonRadius,
          color: isStreetwearLight(theme)
            ? '#ffffff'
            : isStreetwearFamily(theme)
              ? '#111111'
              : theme.id === 'lujo' || theme.id === 'deportivo' || theme.id === 'pop'
                ? '#0b0b0b'
                : '#fff',
          'font-family': isStreetwearFamily(theme)
            ? 'system-ui, -apple-system, Segoe UI, sans-serif'
            : theme.bodyFont,
          'font-weight': '700',
          'letter-spacing': '0.01em',
          'text-transform': isStreetwearFamily(theme) ? 'none' : 'uppercase',
          transform: 'none',
          'text-shadow': 'none',
          '-webkit-text-stroke': '0',
        });
      }
    });

    // NUNCA teñir banner/imágenes
    document
      .querySelectorAll(
        'section.bg-cover > .absolute.inset-0, section.h-64 > .absolute.inset-0, section.h-80 > .absolute.inset-0'
      )
      .forEach(function (overlay) {
        if (overlay.querySelector('img')) return;
        paintEl(overlay, { background: 'transparent', 'background-color': 'transparent' });
        overlay.classList.remove('bg-black/40');
      });

    applyDesignChrome(theme);
    ensureProductCardTextContrast();
    try {
      ensurePublicFilterBar();
    } catch (eBar) {}
    try {
      ensurePublicBrandBanner();
    } catch (eBan) {}
    try {
      ensureCartDrawerContrast();
    } catch (eCart) {}
  }

  function findAdminBannerHost() {
    var panel = findAdminCatalogPanel();
    var scope = panel || document;
    var host =
      scope.querySelector('[data-apli-brand-banner="1"]') ||
      scope.querySelector('section.bg-cover, section.h-64.bg-cover, section.h-80.bg-cover, .bg-cover.bg-center');
    if (host && host.tagName === 'VIDEO') host = host.parentElement;
    return host || null;
  }

  function urlFromBackgroundImage(bg) {
    var m = String(bg || '').match(/url\(["']?([^"')]+)["']?\)/i);
    return m ? m[1] : '';
  }

  async function ensureAdminBannerMedia() {
    if (isPublicCatalogPage() || !isAdminCatalogVisible()) return;
    var host = findAdminBannerHost();
    if (!host) return;
    var url = '';
    try {
      var data = await fetchBrandCached();
      url = String((data && data.data && data.data.backgroundUrl) || '').trim();
    } catch (eFetch) {}
    if (!url) url = urlFromBackgroundImage(host.style && host.style.backgroundImage);
    if (!url || url.indexOf('css:') === 0) return;
    if (isBannerVideoUrl(url)) {
      if (host.querySelector('video[data-apli-banner-video]')) {
        var existing = host.querySelector('video[data-apli-banner-video]');
        if (existing && existing.src && existing.src.indexOf(url.split('?')[0]) !== -1) return;
      }
      mountBannerMedia(host, url, '');
    }
    // Relabel change button
    document.querySelectorAll('button').forEach(function (btn) {
      var t = String(btn.textContent || '').replace(/\s+/g, ' ').trim();
      if (t === 'Cambiar imagen' || t === 'Cambiar imagen del banner') {
        btn.textContent = 'Cambiar imagen o video del banner';
      }
    });
  }

  function clearDesignChrome() {
    document.querySelectorAll('[data-apli-theme-chrome]').forEach(function (el) {
      el.remove();
    });
    productCards().forEach(function (card) {
      card.removeAttribute('data-apli-card-num');
      var t = card.querySelector('[data-apli-tallas]');
      if (t) t.remove();
    });
  }

  function removeThemeDemo() {
    var d = document.getElementById('apli-theme-demo');
    if (d) d.remove();
  }

  function cardProductName(card) {
    var titleEl = card.querySelector('h3, h2, .font-semibold, .font-bold');
    return String((titleEl && titleEl.textContent) || '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function sizeLabelFromValue(v) {
    if (v == null) return '';
    if (typeof v === 'string' || typeof v === 'number') return String(v).trim();
    if (typeof v === 'object') {
      return String(v.nombre || v.name || v.label || v.talla || v.size || v.value || '').trim();
    }
    return '';
  }

  function realSizesFromProduct(p) {
    if (!p) return [];
    var seen = {};
    var out = [];
    function push(raw) {
      var s = sizeLabelFromValue(raw);
      if (!s) return;
      // Evita valores inventados / genéricos
      if (/^(s|m|l|xl|xxl)(\s*[·•|,/-]\s*(s|m|l|xl|xxl))*$/i.test(s)) return;
      var key = s.toLowerCase();
      if (seen[key]) return;
      seen[key] = true;
      out.push(s);
    }
    (Array.isArray(p.sizes) ? p.sizes : []).forEach(push);
    var stock = p.variant_stock || p.variantStock || [];
    if (Array.isArray(stock)) {
      stock.forEach(function (row) {
        push(row && (row.talla || row.size || row.nombre));
      });
    }
    (Array.isArray(p.variations) ? p.variations : []).forEach(function (row) {
      push(row && (row.talla || row.size || row.presentacion));
    });
    return out;
  }

  function findProductForCard(card) {
    var name = cardProductName(card).toLowerCase();
    if (!name) return null;
    var list =
      (publicCatalogCache && publicCatalogCache.products) ||
      (window.__apliPublicCatalogProducts) ||
      [];
    for (var i = 0; i < list.length; i++) {
      var n = String(list[i].name || '')
        .trim()
        .toLowerCase();
      if (n && n === name) return list[i];
    }
    // match parcial por si el DOM corta el nombre
    for (var j = 0; j < list.length; j++) {
      var n2 = String(list[j].name || '')
        .trim()
        .toLowerCase();
      if (n2 && (name.indexOf(n2) !== -1 || n2.indexOf(name) !== -1)) return list[j];
    }
    return null;
  }

  function extractSizesText(card) {
    // 1) Datos reales del producto (API pública / cache)
    var sizes = realSizesFromProduct(findProductForCard(card));
    if (sizes.length) return sizes.join(' · ');

    // 2) Texto ya visible en la card (sin inventar)
    var fromDom = [];
    card.querySelectorAll('p, span, div').forEach(function (el) {
      if (el.getAttribute && el.getAttribute('data-apli-tallas')) return;
      var t = String(el.textContent || '').trim();
      var m = t.match(/^tallas?\s*:\s*(.+)$/i);
      if (m) {
        m[1]
          .split(/\s*[·•|,/]\s*/)
          .forEach(function (part) {
            var s = String(part || '').trim();
            if (s && !/^(s|m|l|xl|xxl)$/i.test(s)) fromDom.push(s);
          });
      }
    });
    if (fromDom.length) {
      var uniq = [];
      var seen = {};
      fromDom.forEach(function (s) {
        var k = s.toLowerCase();
        if (!seen[k]) {
          seen[k] = true;
          uniq.push(s);
        }
      });
      return uniq.join(' · ');
    }
    // No inventamos tallas
    return '';
  }

  function upsertTallasLabel(card) {
    var sizes = extractSizesText(card);
    var existing = card.querySelector('[data-apli-tallas]');
    if (!sizes) {
      if (existing) existing.remove();
      return;
    }
    if (!existing) {
      existing = document.createElement('div');
      existing.setAttribute('data-apli-tallas', '1');
      (card.querySelector('.p-4, .p-3') || card).appendChild(existing);
    }
    existing.innerHTML = 'Tallas: <b>' + sizes + '</b>';
  }

  function applyDesignChrome(theme) {
    if (!isDesignTheme(theme)) {
      clearDesignChrome();
      return;
    }
    var kindEarly = designThemeKind(theme) || 'streetwear';
    if (document.querySelector('[data-apli-theme-chrome="' + kindEarly + '-header"]')) return;
    clearDesignChrome();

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
          : kind === 'vitrina'
            ? vitrinaHeaderHtml()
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
  }

  function resolveTheme(style) {
    style = style || {};
    if (style.themeId === 'custom' && style.customTheme) {
      var c = style.customTheme;
      var base = THEMES[0];
      return Object.assign({}, base, c, { id: 'custom', name: c.name || 'Personalizado' });
    }
    var id = String(style.themeId || 'classic').toLowerCase();
    for (var i = 0; i < THEMES.length; i++) {
      if (THEMES[i].id === id) return THEMES[i];
    }
    return THEMES[0];
  }

  function toast(msg, isError) {
    var id = 'apli-catalog-theme-toast';
    var old = document.getElementById(id);
    if (old) old.remove();
    var el = document.createElement('div');
    el.id = id;
    el.textContent = msg;
    el.style.cssText =
      'position:fixed;bottom:24px;left:50%;transform:translateX(-50%);z-index:99999;padding:10px 16px;border-radius:999px;font:600 13px/1.3 system-ui,sans-serif;color:#fff;background:' +
      (isError ? '#b91c1c' : '#15803d') +
      ';box-shadow:0 8px 24px rgba(0,0,0,.25);max-width:90vw;';
    document.body.appendChild(el);
    setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 4200);
  }

  function closeModal() {
    var m = document.getElementById(MODAL_ID);
    if (m) m.remove();
  }

  var cachedSavedTheme = null;
  var THEME_PIN_KEY = 'apli_catalog_theme_pin_v1';

  function pinThemeLocal(theme) {
    if (!theme) return;
    cachedSavedTheme = theme;
    try {
      localStorage.setItem('apli_catalog_theme_id', theme.id || 'classic');
      localStorage.setItem('apli_catalog_theme_name', theme.name || theme.id || '');
      localStorage.setItem(
        THEME_PIN_KEY,
        JSON.stringify({
          id: theme.id || 'classic',
          name: theme.name || theme.id || 'Clásico',
          accentColor: theme.accentColor || '',
          custom: theme.id === 'custom' ? theme : null,
          pinnedAt: Date.now(),
        })
      );
    } catch (e) {}
    try {
      window.dispatchEvent(
        new CustomEvent('apli_catalog_theme_pinned', {
          detail: { themeId: theme.id || 'classic', name: theme.name || '' },
        })
      );
    } catch (e2) {}
  }

  function readPinnedTheme() {
    try {
      var raw = localStorage.getItem(THEME_PIN_KEY);
      if (raw) {
        var pin = JSON.parse(raw);
        if (pin && pin.id) {
          if (pin.id === 'custom' && pin.custom) {
            return Object.assign({}, THEMES[0], pin.custom, {
              id: 'custom',
              name: pin.custom.name || pin.name || 'Personalizado',
            });
          }
          for (var i = 0; i < THEMES.length; i++) {
            if (THEMES[i].id === pin.id) return THEMES[i];
          }
        }
      }
      var sid = localStorage.getItem('apli_catalog_theme_id');
      if (sid) {
        for (var j = 0; j < THEMES.length; j++) {
          if (THEMES[j].id === sid) return THEMES[j];
        }
      }
    } catch (e) {}
    return null;
  }

  async function saveTheme(theme, customTheme) {
    var body = {
      viewMode: detectAdminViewMode(),
      showHero: true,
      showCategories: true,
      accentColor: theme.accentColor,
      themeId: customTheme ? 'custom' : theme.id,
      customTheme: customTheme || null,
    };
    var res = await fetch(API_BASE + '/catalog/style', {
      method: 'PUT',
      headers: apiHeaders(true),
      body: JSON.stringify(body),
    });
    var data = await res.json().catch(function () {
      return {};
    });
    if (!res.ok || data.success === false) {
      throw new Error(data.error || 'No se pudo guardar el tema');
    }
    var pinned = customTheme
      ? Object.assign({}, theme, customTheme, { id: 'custom', name: (customTheme && customTheme.name) || 'Personalizado' })
      : theme;
    pinThemeLocal(pinned);
    updatePlantillaBadge(cachedSavedTheme);
  }

  function detectAdminViewMode() {
    try {
      var buttons = document.querySelectorAll('button');
      for (var j = 0; j < buttons.length; j++) {
        var btn = buttons[j];
        var t = String(btn.getAttribute('title') || '');
        if (t.indexOf('Vista lista') !== -1) {
          var cs = window.getComputedStyle(btn);
          var bg = String(cs.backgroundColor || '');
          if (bg.indexOf('220') !== -1 || /bg-red-600/.test(btn.className || '')) return 'list';
        }
      }
    } catch (e) {}
    return 'grid';
  }

  function themeDisplayName(theme) {
    if (!theme) return 'Clásico';
    if (theme.name) return theme.name;
    for (var i = 0; i < THEMES.length; i++) {
      if (THEMES[i].id === theme.id) return THEMES[i].name;
    }
    return theme.id || 'Clásico';
  }

  function updatePlantillaBadge(theme) {
    if (location.pathname.indexOf('/catalogo/') === 0) return;
    var name = themeDisplayName(theme);
    var id = (theme && theme.id) || 'classic';
    var badge = document.getElementById('apli-plantilla-badge');
    if (!badge) {
      badge = document.createElement('button');
      badge.id = 'apli-plantilla-badge';
      badge.type = 'button';
      badge.title = 'Ver o cambiar plantilla del catálogo';
      badge.style.cssText =
        'display:inline-flex;align-items:center;gap:6px;flex:1 1 auto;min-height:44px;padding:8px 14px;border-radius:12px;border:1px solid #86efac;background:#f0fdf4;color:#166534;font:600 13px/1.2 system-ui,sans-serif;cursor:pointer;white-space:nowrap';
      badge.onclick = function () {
        openModal(badge);
      };
    }
    badge.innerHTML =
      '<span style="font-size:11px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;opacity:.75">Plantilla</span>' +
      '<span style="font-weight:800">' +
      name +
      '</span>' +
      '<span style="font-size:11px;opacity:.8">✓ fijada</span>';
    badge.setAttribute('data-theme-id', id);

    // Colocar junto a "Estilo guardado" / "Guardar estilo" si existe
    var hostBtn = null;
    document.querySelectorAll('button').forEach(function (b) {
      var t = String(b.textContent || '')
        .replace(/\s+/g, ' ')
        .trim();
      if (t === 'Estilo guardado' || t === 'Guardar estilo') hostBtn = b;
    });
    if (hostBtn && hostBtn.parentNode) {
      if (badge.parentNode !== hostBtn.parentNode) {
        hostBtn.parentNode.insertBefore(badge, hostBtn.nextSibling);
      }
    } else if (!badge.parentNode) {
      var panel = findAdminCatalogPanel();
      if (panel) panel.insertBefore(badge, panel.firstChild);
    }
  }

  async function loadSavedThemeForAdmin() {
    if (isPublicCatalogPage()) return;
    // Fuera del catálogo: limpia fugas de tema que rompen chats/CRM
    if (!isAdminCatalogVisible()) {
      clearGlobalThemeLeak();
      return;
    }
    // Restaura al instante la plantilla fijada (no esperar al API)
    var pinned = readPinnedTheme();
    if (pinned) {
      cachedSavedTheme = pinned;
      updatePlantillaBadge(cachedSavedTheme);
      ensureTemasButton();
      ensureThemeDemoPreview(cachedSavedTheme);
    }
    try {
      var res = await fetch(API_BASE + '/catalog/style', { headers: apiHeaders(false) });
      var data = await res.json();
      if (!data || !data.success || !data.data) return;
      var fromApi = resolveTheme(data.data);
      // Si el API aún no tiene tema o volvió a classic, respeta el pin local
      if (
        pinned &&
        pinned.id &&
        pinned.id !== 'classic' &&
        (!fromApi || !fromApi.id || fromApi.id === 'classic')
      ) {
        cachedSavedTheme = pinned;
        saveTheme(pinned, pinned.id === 'custom' ? pinned : null).catch(function () {});
      } else {
        cachedSavedTheme = fromApi;
        pinThemeLocal(fromApi);
      }
      updatePlantillaBadge(cachedSavedTheme);
      ensureTemasButton();
      ensureThemeDemoPreview(cachedSavedTheme);
    } catch (e) {}
  }

  async function onPickTheme(theme) {
    if (busy) return;
    busy = true;
    try {
      pinThemeLocal(theme);
      applyAdminSimulation(theme);
      await saveTheme(theme, null);
      closeModal();
      applyAdminSimulation(theme);
      toast('Plantilla «' + theme.name + '» fijada. Se mantendrá seleccionada.');
    } catch (e) {
      toast((e && e.message) || 'Error al guardar plantilla', true);
    } finally {
      busy = false;
    }
  }

  async function onUploadJson(file) {
    if (busy) return;
    busy = true;
    try {
      var text = await file.text();
      var parsed = JSON.parse(text);
      if (!parsed || typeof parsed !== 'object') throw new Error('JSON inválido');
      if (!parsed.pageBg && !parsed.accentColor && !parsed.cardBg) {
        throw new Error('El JSON debe incluir pageBg, accentColor o cardBg');
      }
      var custom = Object.assign({}, THEMES[0], parsed, {
        name: parsed.name || file.name.replace(/\.json$/i, ''),
      });
      await saveTheme(custom, custom);
      closeModal();
      applyAdminSimulation(Object.assign({}, custom, { id: 'custom' }));
      toast('Plantilla personalizada «' + (custom.name || 'Custom') + '» guardada. Pulsa Publicar.');
    } catch (e) {
      toast((e && e.message) || 'No se pudo leer el JSON', true);
    } finally {
      busy = false;
    }
  }

  async function onUploadBanner(file) {
    if (busy) return;
    var mime = String(file && file.type || '');
    var isImage = mime.indexOf('image/') === 0;
    var isVideo = mime.indexOf('video/') === 0 || /\.(mp4|webm|mov|m4v)$/i.test(String(file && file.name || ''));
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
      invalidateBrandCache();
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
  }

  async function onUploadDesignTemplate(file) {
    if (busy) return;
    if (!file || !String(file.type || '').startsWith('image/')) {
      toast('Selecciona una imagen de plantilla', true);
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
      if (!res.ok || !data.success) throw new Error(data.error || 'Error al subir plantilla');
      var previewUrl = data.url || '';
      var stored = data.media_path || previewUrl;
      // Activa plantilla Streetwear (diseño) + guarda la imagen como referencia de marca/banner
      var street = null;
      for (var i = 0; i < THEMES.length; i++) {
        if (THEMES[i].id === 'streetwear') street = THEMES[i];
      }
      if (!street) throw new Error('Plantilla Streetwear no disponible');
      await saveTheme(street, null);
      if (stored) {
        await fetch(API_BASE + '/catalog/brand', {
          method: 'PUT',
          headers: apiHeaders(true),
          body: JSON.stringify({ backgroundUrl: stored }),
        });
        invalidateBrandCache();
      }
      closeModal();
      applyAdminSimulation(street);
      var layer = document.querySelector('.bg-cover.bg-center, section.bg-cover, section.h-64, section.h-80');
      if (layer && (previewUrl || stored)) {
        layer.style.backgroundImage = 'url(' + (previewUrl || stored) + ')';
        layer.style.backgroundSize = 'cover';
        layer.style.backgroundPosition = 'center';
      }
      toast('Plantilla «Streetwear» guardada. Pulsa Publicar.');
      return;
    } catch (e) {
      toast((e && e.message) || 'Error al subir plantilla de diseño', true);
    } finally {
      busy = false;
    }
  }

  function openModal(fromBtn) {
    lastFromBtn = fromBtn;
    closeModal();
    var wrap = document.createElement('div');
    wrap.id = MODAL_ID;
    wrap.style.cssText =
      'position:fixed;inset:0;z-index:99990;display:flex;align-items:flex-end;justify-content:center;background:rgba(0,0,0,.5);';
    if (window.matchMedia && window.matchMedia('(min-width:640px)').matches) {
      wrap.style.alignItems = 'center';
      wrap.style.padding = '16px';
    }
    var panel = document.createElement('div');
    panel.style.cssText =
      'width:100%;max-width:42rem;max-height:88vh;overflow:auto;background:#fff;border-radius:16px 16px 0 0;box-shadow:0 20px 50px rgba(0,0,0,.35);';
    if (window.matchMedia && window.matchMedia('(min-width:640px)').matches) panel.style.borderRadius = '16px';

    var header = document.createElement('div');
    header.style.cssText =
      'position:sticky;top:0;display:flex;justify-content:space-between;align-items:center;gap:12px;padding:14px 18px;border-bottom:1px solid #f3f4f6;background:rgba(255,255,255,.96);z-index:1';
    header.innerHTML =
      '<div><div style="font:600 16px/1.3 system-ui,sans-serif;color:#111">Tema del catálogo</div>' +
      '<div style="font:400 12px/1.35 system-ui,sans-serif;color:#6b7280">Plantilla activa: <b style="color:#166534">' +
      themeDisplayName(cachedSavedTheme) +
      '</b> — elige otra para guardar</div></div>';
    var closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.textContent = '✕';
    closeBtn.style.cssText =
      'border:0;background:#f3f4f6;width:36px;height:36px;border-radius:999px;cursor:pointer;color:#4b5563';
    closeBtn.onclick = closeModal;
    header.appendChild(closeBtn);

    var body = document.createElement('div');
    body.style.cssText = 'padding:16px 18px 22px';

    var label = document.createElement('p');
    label.textContent = 'PLANTILLAS CON DISEÑO';
    label.style.cssText =
      'margin:0 0 10px;font:700 11px system-ui,sans-serif;letter-spacing:.06em;color:#6b7280';

    var grid = document.createElement('div');
    grid.style.cssText = 'display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-bottom:18px';
    if (window.matchMedia && window.matchMedia('(min-width:640px)').matches) {
      grid.style.gridTemplateColumns = 'repeat(3,minmax(0,1fr))';
    }

    THEMES.forEach(function (tpl) {
      var selected = cachedSavedTheme && cachedSavedTheme.id === tpl.id;
      var card = document.createElement('button');
      card.type = 'button';
      card.style.cssText =
        'text-align:left;border:2px solid ' +
        (selected ? '#16a34a' : '#e5e7eb') +
        ';border-radius:12px;overflow:hidden;padding:0;background:#fff;cursor:pointer;box-shadow:' +
        (selected ? '0 0 0 2px rgba(22,163,74,.25)' : 'none');
      var prev = document.createElement('div');
      prev.style.cssText = 'height:104px;width:100%;position:relative;padding:10px;background:' + tpl.preview;
      if (tpl.id === 'vitrina') {
        prev.style.padding = '0';
        prev.style.background = '#fff';
        prev.innerHTML =
          '<div style="height:16px;background:#000"></div>' +
          '<div style="padding:8px 8px 0;font:800 11px/1 Arial Narrow,Impact,sans-serif;letter-spacing:-.03em;color:#000">OFERTAS</div>' +
          '<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:6px 8px 0">' +
          '<div><div style="height:36px;background:#eee"></div><div style="margin-top:3px;font:700 9px system-ui;color:#e32b2b">S/ 209</div></div>' +
          '<div><div style="height:36px;background:#eee"></div><div style="margin-top:3px;font:700 9px system-ui;color:#e32b2b">S/ 137</div></div>' +
          '</div>';
      }
      if (selected) {
        var mark = document.createElement('div');
        mark.textContent = 'EN USO';
        mark.style.cssText =
          'position:absolute;top:8px;right:8px;background:#16a34a;color:#fff;font:700 10px system-ui;padding:3px 7px;border-radius:999px;letter-spacing:.04em';
        prev.appendChild(mark);
      }
      var mini = document.createElement('div');
      mini.style.cssText =
        'position:absolute;left:10px;right:10px;bottom:10px;height:32px;background:' +
        tpl.cardBg +
        ';border:' +
        tpl.cardBorder +
        ';border-radius:' +
        tpl.cardRadius +
        ';box-shadow:' +
        tpl.cardShadow;
      if (tpl.id !== 'vitrina') prev.appendChild(mini);
      var meta = document.createElement('div');
      meta.style.cssText = 'padding:8px 10px';
      meta.innerHTML =
        '<div style="font:600 13px system-ui,sans-serif;color:#111">' +
        tpl.name +
        (selected ? ' ✓' : '') +
        '</div><div style="font:400 11px/1.3 system-ui,sans-serif;color:#6b7280">' +
        (tpl.description || '') +
        '</div>' +
        (tpl.tag
          ? '<div style="margin-top:2px;font:600 10px system-ui,sans-serif;color:#dc2626;text-transform:uppercase">' +
            tpl.tag +
            '</div>'
          : '');
      card.appendChild(prev);
      card.appendChild(meta);
      card.onclick = function () {
        onPickTheme(tpl);
      };
      grid.appendChild(card);
    });

    var hint = document.createElement('p');
    hint.textContent =
      'Elige una plantilla y se guarda. El fondo (imagen o video corto) se cambia con «Cambiar imagen o video del banner».';
    hint.style.cssText = 'margin:10px 0 0;font:400 11px/1.4 system-ui,sans-serif;color:#6b7280';

    body.appendChild(label);
    body.appendChild(grid);
    body.appendChild(hint);
    panel.appendChild(header);
    panel.appendChild(body);
    wrap.appendChild(panel);
    wrap.addEventListener('click', function (e) {
      if (e.target === wrap) closeModal();
    });
    document.body.appendChild(wrap);
  }

  function btnLabel(btn) {
    return String((btn && btn.textContent) || '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function isCambiarImagenButton(btn) {
    if (!btn || btn.tagName !== 'BUTTON') return false;
    var t = btnLabel(btn).toLowerCase();
    return t.indexOf('cambiar imagen') !== -1 || t.indexOf('imagen o video') !== -1 || t.indexOf('video del banner') !== -1 || t === 'imagen';
  }

  function isTemasButton(btn) {
    if (!btn || btn.tagName !== 'BUTTON') return false;
    if (btn.id === 'apli-temas-btn' || btn.id === 'apli-plantilla-badge') return true;
    var t = btnLabel(btn).toLowerCase();
    return t === 'temas' || t.indexOf('cambiar tema') !== -1;
  }

  var bannerFileInput = null;
  function ensureBannerFileInput() {
    if (bannerFileInput && bannerFileInput.parentNode) return bannerFileInput;
    bannerFileInput = document.createElement('input');
    bannerFileInput.type = 'file';
    bannerFileInput.accept = 'image/*,video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov';
    bannerFileInput.style.display = 'none';
    bannerFileInput.id = 'apli-banner-file-input';
    bannerFileInput.onchange = function () {
      var f = bannerFileInput.files && bannerFileInput.files[0];
      if (f) onUploadBanner(f);
      bannerFileInput.value = '';
    };
    document.body.appendChild(bannerFileInput);
    return bannerFileInput;
  }

  function ensureTemasButton() {
    if (isPublicCatalogPage() || !isAdminCatalogVisible()) return;
    if (document.getElementById('apli-temas-btn')) return;
    var publishBtn = null;
    document.querySelectorAll('button').forEach(function (b) {
      var t = btnLabel(b);
      if (t === 'Publicar') {
        var parentTxt = String((b.parentElement && b.parentElement.textContent) || '');
        if (/Copiar|Ver página/.test(parentTxt)) publishBtn = b;
        else if (!publishBtn) publishBtn = b;
      }
    });
    if (!publishBtn || !publishBtn.parentNode) return;

    var temas = document.createElement('button');
    temas.id = 'apli-temas-btn';
    temas.type = 'button';
    temas.textContent = 'Temas';
    temas.title = 'Elegir plantilla del catálogo';
    temas.style.cssText =
      'display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:8px 14px;min-height:40px;border-radius:10px;border:1px solid #e5e7eb;background:#fff;color:#111;font:600 13px/1 system-ui,sans-serif;cursor:pointer;white-space:nowrap;box-shadow:0 1px 2px rgba(0,0,0,.04)';
    temas.onclick = function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      openModal(temas);
    };
    publishBtn.parentNode.insertBefore(temas, publishBtn);
  }

  document.addEventListener(
    'click',
    function (e) {
      var btn = e.target && e.target.closest ? e.target.closest('button') : null;
      if (!btn) return;
      if (isPublicCatalogPage()) return;

      if (isCambiarImagenButton(btn)) {
        e.preventDefault();
        e.stopPropagation();
        if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();
        lastFromBtn = btn;
        ensureBannerFileInput().click();
        return;
      }

      if (isTemasButton(btn)) {
        e.preventDefault();
        e.stopPropagation();
        if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();
        openModal(btn);
      }
    },
    true
  );

  // ========== Filtros del catálogo PÚBLICO (no toca el CRM) ==========
  var publicCatalogCache = null;
  var publicFacets = { category: null, brand: null, gender: null, age: null, color: null };
  var publicMenuPanel = 'root';

  function uniqueSortedLabels(arr) {
    var map = {};
    (arr || []).forEach(function (v) {
      var t = String(v || '').trim();
      if (t) map[t.toLowerCase()] = t;
    });
    return Object.keys(map)
      .map(function (k) {
        return map[k];
      })
      .sort(function (a, b) {
        return a.localeCompare(b, 'es');
      });
  }

  function productAttrLabels(val) {
    if (!val) return [];
    if (Array.isArray(val)) {
      return val
        .map(function (x) {
          if (typeof x === 'string') return x;
          if (x && typeof x === 'object') return x.name || x.label || x.value || '';
          return '';
        })
        .filter(Boolean);
    }
    if (typeof val === 'string') {
      try {
        var parsed = JSON.parse(val);
        return productAttrLabels(parsed);
      } catch (e) {
        return val
          .split(/[,|/]/)
          .map(function (s) {
            return s.trim();
          })
          .filter(Boolean);
      }
    }
    return [];
  }

  function activePublicFacetCount() {
    return ['category', 'brand', 'gender', 'age', 'color'].filter(function (k) {
      return !!publicFacets[k];
    }).length;
  }

  function productMatchesPublicFacets(p) {
    if (publicFacets.category && String(p.category || '').trim() !== publicFacets.category) return false;
    if (publicFacets.brand && String(p.brand || '').trim() !== publicFacets.brand) return false;
    if (publicFacets.gender && String(p.gender || '').trim() !== publicFacets.gender) return false;
    if (publicFacets.age && String(p.age || '').trim() !== publicFacets.age) return false;
    if (publicFacets.color) {
      var colors = productAttrLabels(p.colors).map(function (c) {
        return c.toLowerCase();
      });
      if (colors.indexOf(publicFacets.color.toLowerCase()) === -1) return false;
    }
    return true;
  }

  function applyPublicFacetToDom() {
    if (!publicCatalogCache || !publicCatalogCache.products) return;
    var byName = {};
    publicCatalogCache.products.forEach(function (p) {
      var key = String(p.name || '')
        .trim()
        .toLowerCase();
      if (key) byName[key] = p;
    });
    var cards = productCards();
    cards.forEach(function (card) {
      var titleEl = card.querySelector('h3, h2, .font-semibold, .font-bold');
      var name = String((titleEl && titleEl.textContent) || '')
        .trim()
        .toLowerCase();
      var p = byName[name];
      var show = !p || productMatchesPublicFacets(p);
      card.style.display = show ? '' : 'none';
      var wrap = card.closest('[class*="grid"] > div') || card.parentElement;
      if (wrap && wrap !== card) wrap.style.display = show ? '' : 'none';
    });
    // Oculta secciones de categoría vacías
    document.querySelectorAll('section.py-12 h2, section.py-16 h2, .min-h-screen h2.text-2xl, .min-h-screen h2.font-bold').forEach(function (h2) {
      var section = h2.parentElement;
      if (!section) return;
      var grid = section.querySelector('.grid');
      if (!grid) return;
      var any = false;
      Array.prototype.forEach.call(grid.children, function (ch) {
        if (ch.style.display !== 'none' && getComputedStyle(ch).display !== 'none') any = true;
      });
      section.style.display = any ? '' : 'none';
    });
    var badge = document.getElementById('apli-pub-facet-count');
    if (badge) {
      var n = activePublicFacetCount();
      badge.textContent = String(n);
      badge.style.display = n > 0 ? 'inline-flex' : 'none';
    }
  }

  function closePublicMenu() {
    var overlay = document.getElementById('apli-pub-menu-overlay');
    var drawer = document.getElementById('apli-pub-menu-drawer');
    if (overlay) overlay.remove();
    if (drawer) drawer.remove();
  }

  function openPublicMenu(panel) {
    publicMenuPanel = panel || 'root';
    closePublicMenu();
    if (!publicCatalogCache) return;
    var products = publicCatalogCache.products || [];
    var cats = uniqueSortedLabels(products.map(function (p) { return p.category; }));
    var brands = uniqueSortedLabels(products.map(function (p) { return p.brand; }));
    var genders = uniqueSortedLabels(products.map(function (p) { return p.gender; }));
    var ages = uniqueSortedLabels(products.map(function (p) { return p.age; }));
    var colors = uniqueSortedLabels(
      products.reduce(function (acc, p) {
        return acc.concat(productAttrLabels(p.colors));
      }, [])
    );
    var store = getStoreDisplayName();

    var themeAttr = document.documentElement.getAttribute('data-catalog-theme');
    var isStreet = isStreetwearFamily(themeAttr);
    var isLight = isStreetwearLight(themeAttr);
    var drawerBg = isStreet ? (isLight ? '#ffffff' : '#0a0a0a') : '#fff';
    var drawerFg = isStreet ? (isLight ? '#111111' : '#fafafa') : '#111';
    var drawerMuted = isStreet ? (isLight ? 'rgba(0,0,0,.45)' : 'rgba(255,255,255,.55)') : '#9ca3af';
    var drawerBorder = isStreet ? (isLight ? 'rgba(0,0,0,.2)' : 'rgba(255,255,255,.2)') : '#f3f4f6';
    var rowHover = isStreet ? (isLight ? 'rgba(0,0,0,.06)' : 'rgba(255,255,255,.08)') : '#fef2f2';
    var rowActiveFg = isStreet ? (isLight ? '#111' : '#fff') : '#dc2626';

    var overlay = document.createElement('div');
    overlay.id = 'apli-pub-menu-overlay';
    overlay.style.cssText = 'position:fixed;inset:0;z-index:99990;background:rgba(0,0,0,.55)';
    overlay.onclick = closePublicMenu;

    var drawer = document.createElement('aside');
    drawer.id = 'apli-pub-menu-drawer';
    drawer.setAttribute('role', 'dialog');
    drawer.setAttribute('aria-label', 'Menú del catálogo');
    drawer.style.cssText =
      'position:fixed;top:0;left:0;bottom:0;z-index:99991;width:min(92vw,340px);background:' +
      drawerBg +
      ';color:' +
      drawerFg +
      ';box-shadow:0 25px 50px rgba(0,0,0,.45);display:flex;flex-direction:column;font:500 14px Oswald,Arial Narrow,system-ui,sans-serif;border-right:2px solid ' +
      (isStreet ? (isLight ? '#111111' : '#fafafa') : '#e5e7eb');

    var titles = {
      root: store || 'Menú',
      categories: 'Categorías',
      brands: 'Marcas',
      genders: 'Género',
      ages: 'Edad',
      colors: 'Color',
    };

    var head = document.createElement('div');
    head.style.cssText =
      'display:flex;align-items:center;justify-content:space-between;gap:8px;padding:16px;border-bottom:1px solid ' +
      drawerBorder;
    head.innerHTML =
      '<div style="min-width:0;display:flex;align-items:center;gap:8px">' +
      (publicMenuPanel !== 'root'
        ? '<button type="button" id="apli-pub-menu-back" aria-label="Volver" style="border:1px solid ' +
          drawerBorder +
          ';background:transparent;color:inherit;width:36px;height:36px;border-radius:4px;cursor:pointer;flex-shrink:0;font-size:18px;line-height:1">&larr;</button>'
        : '') +
      '<div style="min-width:0;max-width:220px">' +
      '<div style="font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:' +
      drawerMuted +
      '">' +
      (publicMenuPanel === 'root' ? 'Explorar' : 'Filtrar') +
      '</div>' +
      '<div style="font-size:16px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:inherit">' +
      (titles[publicMenuPanel] || 'Menú') +
      '</div></div></div>' +
      '<button type="button" id="apli-pub-menu-close" aria-label="Cerrar" style="border:1px solid ' +
      drawerBorder +
      ';background:transparent;color:inherit;width:40px;height:40px;border-radius:4px;cursor:pointer;font-size:18px;flex-shrink:0">&times;</button>';
    drawer.appendChild(head);

    var nav = document.createElement('nav');
    nav.style.cssText = 'flex:1;overflow:auto;padding:4px 0';

    function addRow(label, count, onClick, active) {
      var b = document.createElement('button');
      b.type = 'button';
      b.style.cssText =
        'width:100%;display:flex;align-items:center;justify-content:space-between;padding:14px 16px;border:0;border-bottom:1px solid ' +
        drawerBorder +
        ';background:' +
        (active ? rowHover : 'transparent') +
        ';cursor:pointer;text-align:left;font:600 14px Oswald,system-ui;color:' +
        (active ? rowActiveFg : drawerFg) +
        ';letter-spacing:.04em;text-transform:uppercase';
      b.innerHTML =
        '<span>' +
        label +
        '</span>' +
        (count != null
          ? '<span style="color:' + drawerMuted + ';font-size:12px">' + count + ' ›</span>'
          : '');
      b.onclick = onClick;
      nav.appendChild(b);
    }

    if (publicMenuPanel === 'root') {
      addRow('Todo el catálogo', null, function () {
        publicFacets = { category: null, brand: null, gender: null, age: null, color: null };
        applyPublicFacetToDom();
        closePublicMenu();
      });
      addRow('Categorías', cats.length, function () { openPublicMenu('categories'); });
      addRow('Marcas', brands.length, function () { openPublicMenu('brands'); });
      addRow('Género', genders.length, function () { openPublicMenu('genders'); });
      addRow('Edad', ages.length, function () { openPublicMenu('ages'); });
      addRow('Color', colors.length, function () { openPublicMenu('colors'); });
      var tip = document.createElement('p');
      tip.style.cssText = 'padding:16px;font-size:12px;color:#9ca3af;line-height:1.4';
      tip.textContent = 'Filtra el catálogo por categoría, marca, género, edad o color.';
      nav.appendChild(tip);
    } else {
      var list =
        publicMenuPanel === 'categories'
          ? cats
          : publicMenuPanel === 'brands'
            ? brands
            : publicMenuPanel === 'genders'
              ? genders
              : publicMenuPanel === 'ages'
                ? ages
                : colors;
      var key =
        publicMenuPanel === 'categories'
          ? 'category'
          : publicMenuPanel === 'brands'
            ? 'brand'
            : publicMenuPanel === 'genders'
              ? 'gender'
              : publicMenuPanel === 'ages'
                ? 'age'
                : 'color';
      if (!list.length) {
        var empty = document.createElement('p');
        empty.style.cssText = 'padding:24px 16px;color:#9ca3af;font-size:14px';
        empty.textContent = 'Sin datos en el catálogo';
        nav.appendChild(empty);
      } else {
        list.forEach(function (item) {
          addRow(
            item,
            null,
            function () {
              publicFacets[key] = item;
              applyPublicFacetToDom();
              closePublicMenu();
            },
            publicFacets[key] === item
          );
        });
      }
    }

    drawer.appendChild(nav);
    document.body.appendChild(overlay);
    document.body.appendChild(drawer);
    var closeBtn = document.getElementById('apli-pub-menu-close');
    if (closeBtn) closeBtn.onclick = closePublicMenu;
    var backBtn = document.getElementById('apli-pub-menu-back');
    if (backBtn)
      backBtn.onclick = function () {
        openPublicMenu('root');
      };
  }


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
    document.querySelectorAll('nav.sticky .overflow-x-auto, nav.sticky [class*="overflow-x-auto"]').forEach(function (row) {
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

  function bootPublicFilters(data) {
    if (!data) return;
    publicCatalogCache = data;
    try {
      window.__apliPublicCatalogProducts = data.products || [];
    } catch (e) {}
    if (data.brand && data.brand.name) {
      var bn = normalizeStoreName(data.brand.name);
      if (bn) cachedStoreName = bn;
    }
    ensurePublicFilterBar();
    applyPublicFacetToDom();
  }

  // Página pública: cargar style y aplicar tema completo
  var cachedPublicTheme = null;
  var publicThemeInflight = false;
  var publicThemeRetryAt = 0;
  var publicThemeFailures = 0;
  async function bootPublicTheme() {
    var m = location.pathname.match(/^\/catalogo\/([^/]+)/);
    if (!m) return;
    ensureCss();
    try {
      if (!cachedPublicTheme || !publicCatalogCache) {
        if (publicThemeInflight || Date.now() < publicThemeRetryAt) return;
        publicThemeInflight = true;
        var data = null;
        try {
          var res = await fetch(API_BASE + '/public/catalog/' + encodeURIComponent(m[1]));
          data = await res.json();
        } catch (eFetch) {
          data = null;
        } finally {
          publicThemeInflight = false;
        }
        if (!data || !data.success || !data.data) {
          publicThemeFailures++;
          publicThemeRetryAt = Date.now() + Math.min(60000, 2000 * Math.pow(2, publicThemeFailures));
          return;
        }
        publicThemeFailures = 0;
        cachedPublicTheme = resolveTheme(data.data.style || {});
        var brandName = normalizeStoreName((data.data.brand && data.data.brand.name) || '');
        if (brandName) cachedStoreName = brandName;
        bootPublicFilters(data.data);
      }
      applyThemeToDocument(cachedPublicTheme);
      ensurePublicFilterBar();
      ensurePublicBrandBanner();
      if (cachedStoreName) updateStreetwearBrandInDom(cachedStoreName);
      else refreshStoreNameFromApi();
    } catch (e) {}
  }

  // Si React guarda estilo (cuadrícula/lista), no debe borrar la plantilla
  document.addEventListener(
    'click',
    function (e) {
      var btn = e.target && e.target.closest ? e.target.closest('button') : null;
      if (!btn) return;
      var label = String(btn.textContent || '')
        .replace(/\s+/g, ' ')
        .trim();
      if (label !== 'Guardar estilo' && label !== 'Estilo guardado') return;
      var themeToKeep = cachedSavedTheme || readPinnedTheme();
      if (!themeToKeep) return;
      var keep = themeToKeep;
      pinThemeLocal(keep);
      // Re-guardar plantilla tras el PUT del CRM (que a veces no manda themeId)
      [400, 900, 1600].forEach(function (ms) {
        setTimeout(function () {
          saveTheme(keep, keep.id === 'custom' ? keep : null).catch(function () {});
        }, ms);
      });
    },
    true
  );

  ensureCss();
  // Limpia fuga inmediata si el tema streetwear quedó pegado en el CRM
  clearGlobalThemeLeak();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      clearGlobalThemeLeak();
      bootPublicTheme();
      loadSavedThemeForAdmin();
    });
  } else {
    bootPublicTheme();
    loadSavedThemeForAdmin();
  }
  // React puede pintar después — re-pintar fondo/cards sin re-fetch
  setTimeout(bootPublicTheme, 600);
  setTimeout(bootPublicTheme, 1500);
  setTimeout(bootPublicTheme, 3000);
  setTimeout(loadSavedThemeForAdmin, 800);
  setTimeout(loadSavedThemeForAdmin, 2000);
  var livePaintTimer = 0;
  function scheduleLiveCatalogPaint() {
    if (livePaintTimer) return;
    livePaintTimer = setTimeout(function () {
      livePaintTimer = 0;
      if (!isPublicCatalogPage()) return;
      if (!cachedPublicTheme) {
        bootPublicTheme();
        return;
      }
      document
        .querySelectorAll('.grid button.inline-flex, #catalog-products button.inline-flex')
        .forEach(function (btn) {
          if (btn.closest && btn.closest('[data-apli-cart-drawer="1"]')) return;
          paintEl(btn, { display: 'inline-flex', visibility: 'visible', opacity: '1' });
        });
      ensureCartDrawerContrast();
    }, 40);
  }
  try {
    new MutationObserver(scheduleLiveCatalogPaint).observe(document.documentElement, {
      childList: true,
      subtree: true,
    });
  } catch (eLive) {}
  document.addEventListener(
    'click',
    function () {
      setTimeout(function () {
        if (!isPublicCatalogPage()) return;
        ensureCartDrawerContrast();
      }, 30);
    },
    true
  );
  setInterval(ensureCartDrawerContrast, 400);
  setInterval(function () {
    if (isPublicCatalogPage() && cachedPublicTheme) {
      applyThemeToDocument(cachedPublicTheme);
      try {
        ensurePublicBrandBanner();
      } catch (eBan2) {}
    } else if (!isPublicCatalogPage()) {
      // Evita que el CRM vuelva a quedar negro
      if (!isAdminCatalogVisible()) clearGlobalThemeLeak();
      else {
        ensureTemasButton();
        ensureAdminBannerMedia();
        if (!cachedSavedTheme) cachedSavedTheme = readPinnedTheme();
        if (cachedSavedTheme) {
          updatePlantillaBadge(cachedSavedTheme);
          ensureThemeDemoPreview(cachedSavedTheme);
        }
      }
    }
  }, 2500);
  setTimeout(function () {
    try {
      ensurePublicBrandBanner();
    } catch (e) {}
    try {
      ensureAdminBannerMedia();
    } catch (e2) {}
  }, 900);
})();
