<!DOCTYPE html>
<html lang="en">

<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
  <script>
    /* Capacitor: marcar nativo para padding safe-area (status + nav bar). */
    (function () {
      function mark() {
        try {
          var isNative = !!(window.Capacitor && (window.Capacitor.isNativePlatform
            ? window.Capacitor.isNativePlatform()
            : (window.Capacitor.getPlatform && window.Capacitor.getPlatform() !== 'web')));
          if (isNative || /; wv\)|Capacitor/i.test(navigator.userAgent || '')) {
            document.documentElement.classList.add('apli-native');
            if (document.body) document.body.classList.add('apli-native');
          }
        } catch (e) {}
      }
      mark();
      document.addEventListener('DOMContentLoaded', mark);
    })();
  </script>
  <script>
    /* Bloqueo global de teclado hasta toque explícito (rompe caché + ghost focus). */
    (function () {
      window.__apliAllowKb = false;
      window.__apliArmKb = function () { window.__apliAllowKb = true; };
      window.__apliDisarmKb = function () { window.__apliAllowKb = false; };
      function isSearchInput(t) {
        if (!t || t.tagName !== 'INPUT') return false;
        var ph = String(t.getAttribute('placeholder') || '');
        return /Busca un chat|Buscar correo|Busca un nombre|Buscar un nombre/i.test(ph);
      }
      function isExempt(t) {
        if (!t || !t.tagName) return false;
        var type = String(t.getAttribute && t.getAttribute('type') || '').toLowerCase();
        if (type === 'date' || type === 'time' || type === 'datetime-local' || type === 'file') return true;
        if (t.id && String(t.id).indexOf('asp-') === 0) return true;
        if (t.id === 'apli-setup-id') return true;
        try { if (t.closest && t.closest('[data-apli-setup]')) return true; } catch (e) {}
        try {
          if (t.closest && (t.closest('#apli-social-publish-root') || t.closest('.asp-panel') || t.closest('.asp-body'))) return true;
        } catch (e) {}
        return false;
      }
      function armIfSearch(ev) {
        var t = ev.target;
        if (!t) return;
        try {
          var inp = t.tagName === 'INPUT' ? t : (t.closest ? t.closest('input') : null);
          if (isSearchInput(inp)) {
            window.__apliArmKb();
            return;
          }
          var wrap = t.closest ? t.closest('div.flex.items-center, div[class*="rounded"]') : null;
          if (wrap && wrap.querySelector) {
            var cand = wrap.querySelector(
              'input[placeholder*="Busca un chat"],input[placeholder*="Buscar correo"],input[placeholder*="Busca un nombre"],input[placeholder*="Buscar un nombre"]'
            );
            if (cand) window.__apliArmKb();
          }
        } catch (e) {}
      }
      function block(ev) {
        if (window.__apliAllowKb) return;
        var t = ev.target;
        if (!t) return;
        if (isExempt(t)) return;
        var tag = t.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || t.isContentEditable) {
          try { t.blur(); } catch (e) {}
        }
      }
      document.addEventListener('pointerdown', armIfSearch, true);
      document.addEventListener('mousedown', armIfSearch, true);
      document.addEventListener('touchstart', armIfSearch, true);
      document.addEventListener('focusin', block, true);
      document.addEventListener('focus', block, true);
    })();
  </script>
  <script>
    (function () {
      var host = location.hostname;
      var path = location.pathname;
      if (host === 'apli-chats.web.app' && path.indexOf('/catalogo/') === 0) {
        var m = path.match(/^\/catalogo\/([^/]+)/);
        if (m) location.replace('https://apli-catalogo.web.app/catalogo/' + m[1]);
      }
    })();
  </script>
  <title>Apli Chat</title>
  <meta name="tiktok-developers-site-verification" content="zIcJQpfTPiMQc1r1TtLAt458hCQ5XoSo" />

  <link rel="icon" type="image/png" href="/apli_chat.png?v=1789604000001">
  <script>
    (function () {
      var LOGO = "/M.png?v=1789605000001";
      var started = false;
      function inHybrid() {
        try {
          if (window.Capacitor) return true;
          return /;\s*wv\)/.test(navigator.userAgent || "");
        } catch (e) {
          return false;
        }
      }
      function swap(node) {
        if (!node || node.nodeType !== 1) return;
        if (node.tagName === "IMG") {
          var src = node.getAttribute("src") || "";
          if (src.indexOf("apli_chat.png") !== -1) node.setAttribute("src", LOGO);
        } else if (node.tagName === "LINK" && (node.getAttribute("rel") || "").indexOf("icon") !== -1) {
          var href = node.getAttribute("href") || "";
          if (href.indexOf("apli_chat.png") !== -1) node.setAttribute("href", LOGO);
        }
        if (!node.querySelectorAll) return;
        var list = node.querySelectorAll("img[src*='apli_chat.png'], link[rel*='icon']");
        for (var i = 0; i < list.length; i++) swap(list[i]);
      }
      function boot() {
        if (!inHybrid()) return;
        swap(document.documentElement);
        if (started) return;
        started = true;
        var obs = new MutationObserver(function (recs) {
          for (var i = 0; i < recs.length; i++) {
            var rec = recs[i];
            if (rec.type === "attributes") swap(rec.target);
            var nodes = rec.addedNodes || [];
            for (var j = 0; j < nodes.length; j++) swap(nodes[j]);
          }
        });
        obs.observe(document.documentElement, {
          subtree: true,
          childList: true,
          attributes: true,
          attributeFilter: ["src", "href"]
        });
      }
      if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
      else boot();
      setTimeout(boot, 400);
      setTimeout(boot, 1500);
    })();
  </script>
  <script src="https://cdn.tailwindcss.com"></script>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&family=Press+Start+2P&display=swap" rel="stylesheet">
  <link
    href="https://fonts.googleapis.com/css2?family=Norican&family=Bryndan+Write&family=Oswald:wght@400;500;600;700&display=swap"
    rel="stylesheet">
  <script>
    (function() {
      const originalFetch = window.fetch;
      const CLOUD_API = 'https://apli-iqi1.onrender.com';
      const isLocal = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
      window.fetch = function(resource, config) {
        // En local: Cloud Run Ã¢â€ â€™ mismo origen /api (proxy) para evitar CORS
        if (isLocal && typeof resource === 'string' && resource.indexOf(CLOUD_API) === 0) {
          resource = resource.slice(CLOUD_API.length) || '/';
        } else if (isLocal && typeof resource === 'string' && resource.indexOf('/api/') === 0) {
          // ya same-origin
        } else if (isLocal && resource && typeof resource === 'object' && typeof resource.url === 'string' && resource.url.indexOf(CLOUD_API) === 0) {
          resource = resource.url.slice(CLOUD_API.length) || '/';
        }

        if (typeof resource === 'string' && (resource.includes('run.app/api') || resource.includes('/api/'))) {
          try {
            const authData = JSON.parse(localStorage.getItem('crm_auth') || 'null');
            if (authData && authData.token) {
              config = config || {};
              let headers = config.headers || {};
              
              const token = authData.token;
              const companyId = authData.company?.id;

              if (headers instanceof Headers) {
                if (!headers.has('Authorization')) headers.set('Authorization', `Bearer ${token}`);
                if (companyId && !headers.has('x-company-id')) headers.set('x-company-id', companyId);
                config.headers = headers;
              } else if (Array.isArray(headers)) {
                headers.push(['Authorization', `Bearer ${token}`]);
                if (companyId) headers.push(['x-company-id', companyId]);
                config.headers = headers;
              } else {
                if (!headers['Authorization']) headers['Authorization'] = `Bearer ${token}`;
                if (companyId && !headers['x-company-id']) headers['x-company-id'] = companyId;
                config.headers = headers;
              }
            }
          } catch (e) {
            console.error('Fetch Patch Error:', e);
          }
        }
        return originalFetch(resource, config);
      };
    })();
  </script>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Press+Start+2P&display=swap');

    :root {
      --app-bg: #000000;
      --app-fg: #ffffff;
    }

    html.theme-light {
      --app-bg: #f5f7fb;
      --app-fg: #111827;
    }

    body {
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      background-color: var(--app-bg);
      color: var(--app-fg);
      -webkit-font-smoothing: antialiased;
      -moz-osx-font-smoothing: grayscale;
    }

    /* App híbrida — REGLA GENERAL: ningún chat bajo status/nav */
    html.apli-native,
    html.apli-native body {
      height: 100% !important;
      max-height: 100% !important;
      margin: 0 !important;
      padding: 0 !important;
      overflow: hidden !important;
      box-sizing: border-box !important;
      background: #ffffff;
    }
    html.apli-native #root {
      display: flex !important;
      flex-direction: column !important;
      height: 100% !important;
      max-height: 100% !important;
      min-height: 0 !important;
      margin: 0 !important;
      overflow: hidden !important;
      box-sizing: border-box !important;
      background: #ffffff;
      /* Respaldo si el APK aún no marcó system-fit */
      padding-top: 48px !important;
      padding-bottom: 56px !important;
      padding-top: var(--apli-inset-top, 48px) !important;
      padding-bottom: var(--apli-inset-bottom, 56px) !important;
      padding-left: var(--apli-inset-left, 0px) !important;
      padding-right: var(--apli-inset-right, 0px) !important;
    }
    /* APK nuevo: el sistema ya reservó status/nav → sin padding extra */
    html.apli-native[data-apli-system-fit="1"] #root {
      padding-top: 0 !important;
      padding-bottom: 0 !important;
      padding-left: 0 !important;
      padding-right: 0 !important;
    }
    html.apli-native #root > * {
      flex: 1 1 auto !important;
      min-height: 0 !important;
      max-height: 100% !important;
      box-sizing: border-box !important;
    }
    html.apli-native .h-screen,
    html.apli-native .min-h-screen,
    html.apli-native .h-dvh,
    html.apli-native .min-h-dvh {
      height: 100% !important;
      min-height: 0 !important;
      max-height: 100% !important;
    }
    html.apli-native .safe-area-bottom,
    html.apli-native .safe-area-top {
      padding-top: 0 !important;
      padding-bottom: 0 !important;
    }

    /* Estilo pixelado tipo KICK */

    .kick-logo {
      font-family: 'Press Start 2P', monospace;
      color: #00ff08;
      text-shadow: 0 0 2px #070a07, 0 0 4px #000000, 1px 1px 0px #000000, 2px 2px 0px #33ff5d;
      letter-spacing: 2px;
      font-size: 24px;
      line-height: 1.2;
    }

    .kick-logo-small {
      font-family: 'Press Start 2P', monospace;
      color: #00ff08;
      text-shadow: 0 0 2px #070a07, 0 0 4px #000000, 1px 1px 0px #000000, 2px 2px 0px #33ff5d;
      letter-spacing: 1px;
      font-size: 14px;
    }

    /* Ajustes globales para modo claro */

    html.theme-light body {
      background: #f3f5f9 !important;
      color: #111827 !important;
    }

    html.theme-light .text-white,
    html.theme-light .text-\[\#e9edef\],
    html.theme-light .text-\[\#d1d7db\] {
      color: #111827 !important;
    }

    html.theme-light .text-white\/90 {
      color: #1f2937 !important;
    }

    html.theme-light .text-white\/70,
    html.theme-light .text-\[\#8696a0\],
    html.theme-light .text-white\/50,
    html.theme-light .text-white\/40,
    html.theme-light .text-white\/30 {
      color: #4b5563 !important;
    }

    html.theme-light .text-\[\#54656f\] {
      color: #000000 !important;
    }

    html.theme-light .bg-black {
      background-color: #f5f7fb !important;
    }

    html.theme-light .bg-\[\#171717\],
    html.theme-light .bg-\[\#161616\],
    html.theme-light .bg-\[\#131313\],
    html.theme-light .bg-\[\#1a1a1a\],
    html.theme-light .bg-\[\#0d0f0f\],
    html.theme-light .bg-\[\#202c33\],
    html.theme-light .bg-\[\#233138\],
    html.theme-light .sm\:bg-\[\#233138\],
    html.theme-light .bg-\[\#252524\] {
      background-color: #ffffff !important;
    }

    html.theme-light .bg-\[\#161616\]\/\[0\.69\] {
      background-color: #ffffff !important;
    }

    .bg-\[\#000000e0\] {
      background-color: #292929 !important;
    }

    html:not(.theme-light) .wa-mic-btn.bg-\[\#00a884\],
    html:not(.theme-light) .wa-mic-btn {
      background-color: rgb(14 85 42) !important;
    }

    html:not(.theme-light) .wa-input-pill.bg-\[\#2a3942\],
    html:not(.theme-light) .wa-input-pill {
      background-color: rgb(35 35 35) !important;
    }

    html:not(.theme-light) .bg-\[\#00ff00\]\/10 {
      background-color: rgb(25 25 25) !important;
    }

    html:not(.theme-light) .text-\[\#00ff00\] {
      color: rgb(255 255 255) !important;
    }

    html:not(.theme-light) .border-\[\#00ff00\]\/30 {
      border-color: rgb(10 42 10) !important;
    }

    /* Reloj ventana 24h (chat header) Ã¢â‚¬â€ modo oscuro */
    html:not(.theme-light) [data-wa-window-timer] button {
      background-color: rgb(25 25 25) !important;
      border-color: rgb(10 42 10) !important;
      color: rgb(255 255 255) !important;
    }

    html:not(.theme-light) [data-wa-window-timer] button .text-\[\#00ff00\] {
      color: rgb(255 255 255) !important;
    }

    html:not(.theme-light) [data-wa-window-timer-pop] {
      background-color: rgb(25 25 25) !important;
      border-color: rgb(10 42 10) !important;
      color: rgb(255 255 255) !important;
    }

    html.theme-light .bg-\[\#000000e0\] {
      background-color: #ffffff !important;
    }

    html.theme-light .border-\[\#1a1a1a\],
    html.theme-light .sm\:border-\[\#1a1a1a\] {
      border-color: #e5e7eb !important;
    }

    html.theme-light .border-\[\#252524\],
    html.theme-light .border-white\/10,
    html.theme-light .border-white\/5 {
      border-color: #e5e7eb !important;
    }

    html.theme-light input,
    html.theme-light textarea,
    html.theme-light select {
      background-color: #ffffff !important;
      color: #111827 !important;
      border-color: #d1d5db !important;
    }

    html.theme-light input::placeholder,
    html.theme-light textarea::placeholder {
      color: #9ca3af !important;
    }

    html.theme-light .message-input {
      color: #111827 !important;
      caret-color: #111827 !important;
    }

    html.theme-light .message-input:empty::before {
      color: #9ca3af !important;
    }

    html.theme-light .hover\:bg-\[\#252524\]:hover,
    html.theme-light .hover\:bg-white\/5:hover,
    html.theme-light .hover\:bg-white\/10:hover {
      background-color: #f3f4f6 !important;
    }

    html.theme-light .bg-\[\#23AE2D\],
    html.theme-light .bg-\[\#00ff00\] {
      background-color: #22c55e !important;
      color: #ffffff !important;
    }

    html.theme-light .text-\[\#00ff00\],
    html.theme-light .text-\[\#00a884\] {
      color: #126922 !important;
    }

    html.theme-light .border-\[\#00ff00\]\/30 {
      border-color: rgb(23 80 22) !important;
    }

    html.theme-light .bg-\[\#00ff00\]\/10 {
      background-color: rgb(255 255 255) !important;
    }

    /* ===== Chat en modo claro: contraste fino ===== */

    /* Burbuja del bot (verde WhatsApp) */

    html.theme-light .bg-\[rgb\(20\,77\,55\)\] {
      background-color: #0f766e !important;
    }

    html.theme-light .bg-\[rgb\(20\,77\,55\)\],
    html.theme-light .bg-\[rgb\(20\,77\,55\)\] * {
      color: #f8fafc !important;
    }

    /* Burbuja del usuario (gris) */

    html.theme-light .bg-\[rgb\(36\,38\,38\)\] {
      background-color: #e5e7eb !important;
    }

    html.theme-light .bg-\[rgb\(36\,38\,38\)\],
    html.theme-light .bg-\[rgb\(36\,38\,38\)\] * {
      color: #111827 !important;
    }

    /* Hora/checks dentro de burbujas */

    html.theme-light .text-\[\#8696a0\] {
      color: #6b7280 !important;
    }

    html.theme-light .bg-\[rgb\(20\,77\,55\)\] .text-\[\#8696a0\],
    html.theme-light .bg-\[rgb\(20\,77\,55\)\] .text-\[\#00e676\] {
      color: #7f8890 !important;
    }

    /* CTA dentro de burbuja (botÃƒÂ³n "Pagar en ...") */

    html.theme-light .bg-\[rgb\(20\,77\,55\)\] .text-\[\#00e676\],
    html.theme-light .bg-\[rgb\(20\,77\,55\)\] .text-\[\#00a884\] {
      color: #258145 !important;
    }

    /* URLs dentro de burbuja verde en modo claro */

    html.theme-light .bg-\[rgb\(20\,77\,55\)\] a.url-link,
    html.theme-light .bg-\[rgb\(20\,77\,55\)\] .text-\[\#53bdeb\] {
      color: #258145 !important;
    }

    /* Lista de chats: selecciÃƒÂ³n y hover visibles */

    html.theme-light .hover\:bg-\[\#252524\]:hover {
      background-color: #eef2f7 !important;
    }

    html.theme-light .bg-\[\#202c33\] {
      background-color: #eef2ff !important;
    }

    /* Barra de entrada de mensaje */

    html.theme-light .message-input,
    html.theme-light .message-input * {
      color: #111827 !important;
    }

    /* ===== Pulido visual tipo WhatsApp Web claro ===== */

    html.theme-light .wa-bg {
      opacity: 0.55 !important;
      background-color: #efeae2 !important;
      background-image: url('/FONCLARO.png') !important;
      background-repeat: repeat !important;
      background-size: auto !important;
      filter: none !important;
    }

    /* Escritorio: fondo chat color pedido */
    @media (min-width: 768px) {
      html.theme-light .wa-bg {
        opacity: 1 !important;
        background-color: rgb(255 232 188 / 40%) !important;
        background-image: none !important;
        filter: none !important;
      }
      html.theme-light [style*="FONCLARO"] {
        background-image: none !important;
        background-color: rgb(255 232 188 / 40%) !important;
      }
    }

    /* Sidebar izquierda y encabezados */

    html.theme-light nav,
    html.theme-light .bg-\[\#161616\]\/\[0\.69\],
    html.theme-light .bg-\[\#161616\] {
      background-color: #f8fafc !important;
    }

    html.theme-light .border-r,
    html.theme-light .border-l,
    html.theme-light .border-t,
    html.theme-light .border-b {
      border-color: #e5e7eb !important;
    }

    /* Elementos de lista de chats */

    html.theme-light .bg-\[\#202c33\] {
      background-color: #eaf2ff !important;
    }

    html.theme-light .hover\:bg-\[\#252524\]:hover,
    html.theme-light .hover\:bg-\[\#1a1a1a\]:hover,
    html.theme-light .hover\:bg-white\/5:hover,
    html.theme-light .hover\:bg-white\/10:hover {
      background-color: rgba(15, 23, 42, 0.02) !important; /* hover casi invisible */
    }

    html.theme-light .bg-\[\#252524\] {
      background-color: rgba(15, 23, 42, 0.035) !important; /* selecciÃƒÂ³n muy suave */
    }

    html.theme-light .bg-\[\#1a1a1a\] {
      background-color: #ffffff !important;
    }

    /* Burbujas de mensajes */

    html.theme-light .bg-\[rgb\(20\,77\,55\)\] {
      background-color: #d9fdd3 !important; /* verde claro WA */
    }

    html.theme-light .bg-\[rgb\(20\,77\,55\)\],
    html.theme-light .bg-\[rgb\(20\,77\,55\)\] * {
      color: #111827 !important;
    }

    html.theme-light .bg-\[rgb\(36\,38\,38\)\] {
      background-color: #ffffff !important;
      border: 1px solid #e5e7eb !important;
    }

    html.theme-light .bg-\[rgb\(36\,38\,38\)\],
    html.theme-light .bg-\[rgb\(36\,38\,38\)\] * {
      color: #111827 !important;
    }

    /* Hora/checks y metadatos */

    html.theme-light .text-\[\#8696a0\] {
      color: #667781 !important;
    }

    html.theme-light .text-\[\#00e676\],
    html.theme-light .text-\[\#00a884\] {
      color: #126922 !important;
    }

    /* Filtro seleccionado: Todos / No leÃƒÂ­dos / Favoritos (modo claro) */

    html.theme-light .bg-\[\#193b21\] {
      --tw-bg-opacity: 1 !important;
      background-color: rgb(224 238 155 / var(--tw-bg-opacity)) !important;
    }

    html.theme-light .bg-\[\#193b21\].text-white,
    html.theme-light .bg-\[\#193b21\] .text-white {
      color: #3f6212 !important;
    }

    /* Gmail: buscador (forzar blanco) y filtro/fila seleccionada (#d3e3fd) */
    .bg-\[\#eaf1fb\],
    html.theme-light .bg-\[\#eaf1fb\] {
      --tw-bg-opacity: 1 !important;
      background-color: #ffffff !important;
    }

    .bg-\[\#d3e3fd\],
    html.theme-light .bg-\[\#d3e3fd\] {
      --tw-bg-opacity: 1 !important;
      background-color: #d3e3fd !important;
    }

    /* Input de mensaje inferior */

    html.theme-light .input-wrapper {
      background: transparent !important;
      border: none !important;
    }

    html.theme-light .wa-input-pill {
      background-color: #ffffff !important;
      border: 1px solid #e5e7eb !important;
    }

    html.theme-light .wa-mic-btn {
      background-color: #111b21 !important;
      color: #ffffff !important;
    }

    html.theme-light .message-input:empty::before {
      color: #8696a0 !important;
    }

    /* Botones redondos/acciones */

    html.theme-light .rounded-full.bg-\[\#00a884\],
    html.theme-light .bg-\[\#00a884\] {
      background-color: #00a884 !important;
      color: #ffffff !important;
    }

    /* ===== DifusiÃƒÂ³n (CampaignCreator) en modo claro ===== */

    html.theme-light .campaign-root {
      background: #f5f7fb !important;
      color: #111827 !important;
    }

    html.theme-light .campaign-root .bg-\[\#04080b\],
    html.theme-light .campaign-root .bg-\[\#0b141a\],
    html.theme-light .campaign-root .bg-\[\#2c2c2c\],
    html.theme-light .campaign-root .bg-\[\#4a4a4a\] {
      background-color: #ffffff !important;
    }

    html.theme-light .campaign-root .border-\[\#1a1a1a\],
    html.theme-light .campaign-root .border-\[\#233138\] {
      border-color: #e5e7eb !important;
    }

    html.theme-light .campaign-root .hover\:bg-\[\#0d1117\]:hover,
    html.theme-light .campaign-root .hover\:bg-\[\#202c33\]:hover {
      background-color: rgba(15, 23, 42, 0.04) !important;
    }

    html.theme-light .campaign-root .bg-\[\#2a3942\],
    html.theme-light .campaign-root .bg-\[\#202c33\],
    html.theme-light .campaign-root .bg-\[\#233138\] {
      background-color: #f3f4f6 !important;
    }

    html.theme-light .campaign-root .text-white,
    html.theme-light .campaign-root .text-white\/90,
    html.theme-light .campaign-root .text-white\/70,
    html.theme-light .campaign-root .text-white\/50 {
      color: #111827 !important;
    }

    html.theme-light .campaign-root .text-\[\#8696a0\] {
      color: #6b7280 !important;
    }

    /* ===== Kanban CRM en modo claro ===== */

    html.theme-light .kanban-root {
      background: #f5f7fb !important;
      color: #111827 !important;
    }

    html.theme-light .kanban-root .bg-\[\#131313\],
    html.theme-light .kanban-root .bg-\[\#1a1a1a\],
    html.theme-light .kanban-root .bg-\[\#1a1a1a\]\/50,
    html.theme-light .kanban-root .bg-black\/50,
    html.theme-light .kanban-root .bg-\[\#0d0f0f\]\/40 {
      background-color: #ffffff !important;
    }

    html.theme-light .kanban-root .border-\[\#1a1a1a\],
    html.theme-light .kanban-root .border-\[\#222e35\],
    html.theme-light .kanban-root .border-\[\#202c33\] {
      border-color: #e5e7eb !important;
    }

    html.theme-light .kanban-root .text-white,
    html.theme-light .kanban-root .text-white\/90 {
      color: #111827 !important;
    }

    html.theme-light .kanban-root .text-white\/70 {
      color: #6b7280 !important;
    }

    html.theme-light .kanban-root .bg-\[\#111b21\],
    html.theme-light .kanban-root .bg-\[\#111b21\]\/40 {
      background-color: #f3f4f6 !important;
    }

    html.theme-light .kanban-root .text-\[\#313d45\] {
      color: #64748b !important;
    }

    html.theme-light .kanban-root .bg-\[\#00ff00\] {
      background-color: #22c55e !important;
    }

    html.theme-light .kanban-root .text-\[\#00ff00\] {
      color: #16a34a !important;
    }

    html.theme-light .kanban-root .hover\:border-\[\#00ff00\]\/60:hover,
    html.theme-light .kanban-root .hover\:border-\[\#00ff00\]\/50:hover {
      border-color: #22c55e !important;
    }

    /* Kanban Telegram: tono celeste solicitado para bg-black/30 */

    html.theme-light .kanban-root.kanban-telegram .bg-black\/30 {
      background-color: rgb(159 189 255 / 30%) !important;
    }

    html.theme-light .kanban-root.kanban-instagram .bg-black\/30 {
      background-color: rgb(255 166 166 / 30%) !important;
    }

    html.theme-light .kanban-root.kanban-messenger .bg-black\/30 {
      background-color: rgb(169 200 255 / 56%) !important;
    }

    html.theme-light .kanban-root.kanban-whatsapp .bg-black\/30 {
      background-color: rgb(35 141 39 / 40%) !important;
    }

    /* Kanban Gmail: cobros â€” denso, sin redondeos (estilo CRM enterprise) */
    .kanban-root.kanban-email,
    .kanban-root.kanban-email *:not(svg):not(path) {
      border-radius: 0 !important;
    }
    .kanban-root.kanban-email {
      --kanban-email-accent: #1a73e8;
      font-family: "Segoe UI", "Google Sans", system-ui, sans-serif;
      background: #f3f3f3 !important;
    }
    html.theme-light .kanban-root.kanban-email {
      background: #f3f3f3 !important;
    }
    .kanban-root.kanban-email > .bg-\[\#1a1a1a\] {
      padding: 8px 12px !important;
      box-shadow: none !important;
      border-bottom: 1px solid #d1d1d1 !important;
      background: #ffffff !important;
    }
    .kanban-root.kanban-email h1 {
      font-size: 15px !important;
      font-weight: 600 !important;
      letter-spacing: 0 !important;
      line-height: 1.2 !important;
      color: #1b1b1b !important;
    }
    .kanban-root.kanban-email h1 + p {
      font-size: 11px !important;
      margin-top: 2px !important;
      color: #605e5c !important;
    }
    .kanban-root.kanban-email .h-10.w-\[1px\] {
      height: 24px !important;
      background: #d1d1d1 !important;
    }
    .kanban-root.kanban-email .gap-6 {
      gap: 8px !important;
    }
    .kanban-root.kanban-email .gap-3 {
      gap: 6px !important;
    }
    .kanban-root.kanban-email .gap-2 {
      gap: 4px !important;
    }
    .kanban-root.kanban-email .gap-1\.5,
    .kanban-root.kanban-email .gap-1 {
      gap: 4px !important;
    }
    .kanban-root.kanban-email .p-6 {
      padding: 8px !important;
    }
    .kanban-root.kanban-email .p-4 {
      padding: 8px !important;
    }
    .kanban-root.kanban-email .px-6 {
      padding-left: 12px !important;
      padding-right: 12px !important;
    }
    .kanban-root.kanban-email .py-4 {
      padding-top: 8px !important;
      padding-bottom: 8px !important;
    }
    .kanban-root.kanban-email .px-4 {
      padding-left: 8px !important;
      padding-right: 8px !important;
    }
    .kanban-root.kanban-email .py-2 {
      padding-top: 4px !important;
      padding-bottom: 4px !important;
    }
    .kanban-root.kanban-email .space-y-4 > :not([hidden]) ~ :not([hidden]),
    .kanban-root.kanban-email .space-y-3 > :not([hidden]) ~ :not([hidden]) {
      margin-top: 6px !important;
    }
    .kanban-root.kanban-email .min-w-\[260px\] {
      min-width: 260px !important;
      width: 260px !important;
      max-width: 260px !important;
      flex: 0 0 260px !important;
    }
    .kanban-root.kanban-email .md\:min-w-\[290px\] {
      min-width: 260px !important;
    }
    @media (min-width: 768px) {
      .kanban-root.kanban-email .min-w-\[260px\],
      .kanban-root.kanban-email .md\:min-w-\[290px\] {
        min-width: 280px !important;
        width: 280px !important;
        max-width: 280px !important;
        flex: 0 0 280px !important;
      }
    }
    /* Fila de columnas: no comprimir ni estirar segÃºn contenido */
    .kanban-root.kanban-email .kanban-scrollbar {
      align-items: stretch !important;
    }
    .kanban-root.kanban-email .kanban-scrollbar > div {
      min-width: 260px !important;
      width: 260px !important;
      max-width: 260px !important;
      flex: 0 0 260px !important;
      box-sizing: border-box !important;
    }
    @media (min-width: 768px) {
      .kanban-root.kanban-email .kanban-scrollbar > div {
        min-width: 280px !important;
        width: 280px !important;
        max-width: 280px !important;
        flex: 0 0 280px !important;
      }
    }
    .kanban-root.kanban-email .border-2 {
      border-width: 1px !important;
    }
    .kanban-root.kanban-email .scale-\[1\.01\],
    .kanban-root.kanban-email .scale-105 {
      transform: none !important;
    }
    .kanban-root.kanban-email .shadow-lg,
    .kanban-root.kanban-email .shadow-md {
      box-shadow: none !important;
    }
    .kanban-root.kanban-email .bg-black\/50,
    .kanban-root.kanban-email .bg-\[\#0d0f0f\]\/40 {
      background: #ffffff !important;
      border-color: #c8c6c4 !important;
    }
    .kanban-root.kanban-email .bg-black\/30 {
      background: #faf9f8 !important;
      padding: 6px !important;
    }
    html.theme-light .kanban-root.kanban-email .bg-black\/30 {
      background-color: #faf9f8 !important;
    }
    .kanban-root.kanban-email .bg-\[\#1a1a1a\],
    .kanban-root.kanban-email .bg-\[\#1a1a1a\]\/50 {
      background-color: #ffffff !important;
      box-shadow: none !important;
      border-color: #edebe9 !important;
    }
    .kanban-root.kanban-email .border-\[\#222e35\],
    .kanban-root.kanban-email .border-\[\#1a1a1a\],
    .kanban-root.kanban-email .border-\[\#202c33\] {
      border-color: #edebe9 !important;
    }
    /* Tarjetas densas estilo Dynamics */
    .kanban-root.kanban-email .cursor-grab,
    .kanban-root.kanban-email .active\:cursor-grabbing {
      padding: 8px 10px !important;
      border: 1px solid #e1dfdd !important;
      background: #fff !important;
      box-shadow: none !important;
    }
    .kanban-root.kanban-email .cursor-grab:hover {
      background: #f3f2f1 !important;
      border-color: #c8c6c4 !important;
    }
    .kanban-root.kanban-email .w-10.h-10 {
      width: 28px !important;
      height: 28px !important;
    }
    .kanban-root.kanban-email .w-12.h-12 {
      width: 28px !important;
      height: 28px !important;
    }
    .kanban-root.kanban-email .w-5.h-5 {
      width: 18px !important;
      height: 18px !important;
    }
    .kanban-root.kanban-email .text-sm {
      font-size: 13px !important;
      line-height: 1.25 !important;
    }
    .kanban-root.kanban-email .text-\[12px\],
    .kanban-root.kanban-email .text-\[10px\],
    .kanban-root.kanban-email .text-\[9px\],
    .kanban-root.kanban-email .text-xs {
      font-size: 11px !important;
      line-height: 1.3 !important;
    }
    .kanban-root.kanban-email .line-clamp-2,
    .kanban-root.kanban-email .italic {
      font-style: normal !important;
      background: transparent !important;
      padding: 0 !important;
      margin: 0 !important;
      color: #605e5c !important;
    }
    .kanban-root.kanban-email .bg-\[\#111b21\],
    .kanban-root.kanban-email .bg-\[\#111b21\]\/40,
    .kanban-root.kanban-email .bg-\[\#0d0f0f\] {
      background: #f3f2f1 !important;
    }
    .kanban-root.kanban-email .bg-\[\#00ff00\] {
      background-color: #1a73e8 !important;
      color: #fff !important;
    }
    .kanban-root.kanban-email .text-\[\#00ff00\],
    html.theme-light .kanban-root.kanban-email .text-\[\#00ff00\] {
      color: #1a73e8 !important;
    }
    .kanban-root.kanban-email .hover\:border-\[\#00ff00\]\/60:hover,
    .kanban-root.kanban-email .hover\:border-\[\#00ff00\]\/50:hover {
      border-color: #1a73e8 !important;
    }
    .kanban-root.kanban-email button.border-dashed {
      padding: 8px !important;
      border-style: solid !important;
      border-color: #c8c6c4 !important;
      color: #605e5c !important;
      font-size: 11px !important;
    }
    .kanban-root.kanban-email .tracking-widest {
      letter-spacing: 0.04em !important;
      font-size: 11px !important;
      font-weight: 700 !important;
    }
    .kanban-root.kanban-email .w-2.h-6 {
      width: 3px !important;
      height: 14px !important;
    }
    .kanban-root.kanban-email .w-2.h-2 {
      width: 8px !important;
      height: 8px !important;
    }
    .kanban-root.kanban-email .mb-3 {
      margin-bottom: 6px !important;
    }
    .kanban-root.kanban-email .pt-2 {
      padding-top: 6px !important;
    }
    .kanban-root.kanban-email .max-w-\[150px\] {
      max-width: 140px !important;
    }

    /* Scroll invisible en Kanban Gmail (sigue funcionando rueda/trackpad) */
    .kanban-root.kanban-email .kanban-scrollbar,
    .kanban-root.kanban-email .custom-scrollbar,
    .kanban-root.kanban-email .overflow-y-auto,
    .kanban-root.kanban-email .overflow-x-auto {
      scrollbar-width: none !important;
      -ms-overflow-style: none !important;
    }
    .kanban-root.kanban-email .kanban-scrollbar::-webkit-scrollbar,
    .kanban-root.kanban-email .custom-scrollbar::-webkit-scrollbar,
    .kanban-root.kanban-email .overflow-y-auto::-webkit-scrollbar,
    .kanban-root.kanban-email .overflow-x-auto::-webkit-scrollbar {
      width: 0 !important;
      height: 0 !important;
      display: none !important;
      background: transparent !important;
    }

    /* ===== Settings > Integrations en modo claro ===== */

    html.theme-light .settings-integrations-root {
      background: #f8fafc !important;
      border-color: #e5e7eb !important;
    }

    html.theme-light .settings-integrations-root .bg-\[\#0d0d0d\],
    html.theme-light .settings-integrations-root .bg-\[\#101010\],
    html.theme-light .settings-integrations-root .bg-\[\#111111\],
    html.theme-light .settings-integrations-root .bg-\[\#141414\],
    html.theme-light .settings-integrations-root .bg-\[\#161616\],
    html.theme-light .settings-integrations-root .bg-\[\#1a1a1a\],
    html.theme-light .settings-integrations-root .bg-black\/50,
    html.theme-light .settings-integrations-root .bg-\[\#111b21\],
    html.theme-light .settings-integrations-root .bg-\[\#111b21\]\/80 {
      background-color: #ffffff !important;
    }

    html.theme-light .settings-integrations-root .border-\[\#252524\],
    html.theme-light .settings-integrations-root .border-\[\#2a2a2a\],
    html.theme-light .settings-integrations-root .border-\[\#313d45\] {
      border-color: #e5e7eb !important;
    }

    html.theme-light .settings-integrations-root .text-white,
    html.theme-light .settings-integrations-root .text-\[\#d1d7db\] {
      color: #111827 !important;
    }

    html.theme-light .settings-integrations-root .text-white\/70,
    html.theme-light .settings-integrations-root .text-white\/50,
    html.theme-light .settings-integrations-root .text-\[\#8696a0\] {
      color: #6b7280 !important;
    }

    html.theme-light .settings-integrations-root input,
    html.theme-light .settings-integrations-root textarea,
    html.theme-light .settings-integrations-root select {
      background-color: #ffffff !important;
      color: #111827 !important;
      border-color: #d1d5db !important;
    }

    html.theme-light .settings-integrations-root input::placeholder,
    html.theme-light .settings-integrations-root textarea::placeholder {
      color: #9ca3af !important;
    }

    html.theme-light .settings-integrations-root .hover\:bg-white\/5:hover,
    html.theme-light .settings-integrations-root .hover\:bg-\[\#2a2a2a\]:hover {
      background-color: #f3f4f6 !important;
    }

    /* ===== Scheduler / Fijados en modo claro ===== */

    html.theme-light .scheduler-root {
      background: #f8fafc !important;
      color: #111827 !important;
    }

    html.theme-light .scheduler-root .bg-\[\#121212\],
    html.theme-light .scheduler-root .bg-\[\#1a1a1b\],
    html.theme-light .scheduler-root .bg-\[\#171717\],
    html.theme-light .scheduler-root .bg-\[\#252526\],
    html.theme-light .scheduler-root .bg-\[\#2a3942\] {
      background-color: #ffffff !important;
    }

    html.theme-light .scheduler-root .border-white\/5,
    html.theme-light .scheduler-root .border-white\/20 {
      border-color: #e5e7eb !important;
    }

    html.theme-light .scheduler-root .text-white,
    html.theme-light .scheduler-root .text-white\/90,
    html.theme-light .scheduler-root .text-white\/80 {
      color: #111827 !important;
    }

    html.theme-light .scheduler-root .text-white\/70,
    html.theme-light .scheduler-root .text-white\/60,
    html.theme-light .scheduler-root .text-white\/50,
    html.theme-light .scheduler-root .text-white\/40,
    html.theme-light .scheduler-root .text-white\/30,
    html.theme-light .scheduler-root .text-white\/20 {
      color: #6b7280 !important;
    }

    html.theme-light .scheduler-root .bg-\[\#00a884\] {
      background-color: #00a884 !important;
      color: #ffffff !important;
    }

    html.theme-light .scheduler-root .hover\:bg-\[\#008f6f\]:hover,
    html.theme-light .scheduler-root .hover\:bg-\[\#2a3a4a\]:hover,
    html.theme-light .scheduler-root .hover\:bg-white\/5:hover {
      background-color: #f3f4f6 !important;
    }

    html.theme-light .bg-\[\#1d1d1d\] {
      --tw-bg-opacity: 1 !important;
      background-color: rgb(242 250 246 / var(--tw-bg-opacity)) !important;
    }

    /* ===== Event Creator: visibilidad de capÃƒÂ­tulos en claro ===== */

    html.theme-light .event-creator-root .bg-\[\#2a3942\].text-\[\#00a884\] {
      background-color: #dff3ec !important;
      color: #0f766e !important;
      border: 1px solid #99d7c4 !important;
      font-weight: 700 !important;
    }

    html.theme-light .event-creator-root .text-white\/60 {
      color: #334155 !important;
      background-color: #f3f4f6 !important;
      border: 1px solid #d1d5db !important;
    }

    html.theme-light .event-creator-root .hover\:text-white:hover {
      color: #0f172a !important;
    }

    html.theme-light .event-creator-root .hover\:bg-white\/5:hover,
    html.theme-light .event-creator-root .hover\:bg-white\/10:hover {
      background-color: #e5e7eb !important;
    }

    .custom-scrollbar::-webkit-scrollbar {
      width: 6px;
    }

    .custom-scrollbar::-webkit-scrollbar-track {
      background: transparent;
    }

    .custom-scrollbar::-webkit-scrollbar-thumb {
      background: #374045;
      border-radius: 10px;
    }

    /* Kanban Horizontal Scroll - Desktop Only */

    @media (min-width: 768px) {
      .kanban-scrollbar::-webkit-scrollbar {
        height: 8px;
        display: block;
      }
      .kanban-scrollbar::-webkit-scrollbar-track {
        background: rgba(0, 0, 0, 0.2);
        border-radius: 10px;
      }
      .kanban-scrollbar::-webkit-scrollbar-thumb {
        background: #374045;
        border-radius: 10px;
        border: 2px solid #131313;
      }
      .kanban-scrollbar::-webkit-scrollbar-thumb:hover {
        background: #00ff00;
      }
      .kanban-scrollbar {
        scrollbar-width: thin;
        scrollbar-color: #374045 transparent;
      }
    }

    @media (max-width: 767px) {
      .kanban-scrollbar::-webkit-scrollbar {
        display: none;
      }
      .kanban-scrollbar {
        -ms-overflow-style: none;
        scrollbar-width: none;
      }
    }

    .no-scrollbar::-webkit-scrollbar {
      display: none;
    }

    .no-scrollbar {
      -ms-overflow-style: none;
      scrollbar-width: none;
    }

    
    /* Sidebar izq: sin scrollbars en cada icono */
    nav.shrink-0 button,
    nav.shrink-0 .group {
      overflow: hidden !important;
      scrollbar-width: none !important;
      -ms-overflow-style: none !important;
    }
    nav.shrink-0 button::-webkit-scrollbar,
    nav.shrink-0 .group::-webkit-scrollbar {
      display: none !important;
      width: 0 !important;
      height: 0 !important;
    }

    /* Gmail Kanban: forzar scroll oculto (gana a reglas kanban-scrollbar / custom-scrollbar) */
    .kanban-root.kanban-email .kanban-scrollbar,
    .kanban-root.kanban-email .custom-scrollbar,
    .kanban-root.kanban-email [class*="overflow-y"],
    .kanban-root.kanban-email [class*="overflow-x"] {
      scrollbar-width: none !important;
      -ms-overflow-style: none !important;
    }
    .kanban-root.kanban-email .kanban-scrollbar::-webkit-scrollbar,
    .kanban-root.kanban-email .custom-scrollbar::-webkit-scrollbar,
    .kanban-root.kanban-email [class*="overflow-y"]::-webkit-scrollbar,
    .kanban-root.kanban-email [class*="overflow-x"]::-webkit-scrollbar {
      width: 0 !important;
      height: 0 !important;
      display: none !important;
    }
    @media (min-width: 768px) {
      .kanban-root.kanban-email .kanban-scrollbar::-webkit-scrollbar,
      .kanban-root.kanban-email .custom-scrollbar::-webkit-scrollbar {
        width: 0 !important;
        height: 0 !important;
        display: none !important;
      }
      .kanban-root.kanban-email .kanban-scrollbar {
        scrollbar-width: none !important;
      }
    }

    /* Gmail: bandeja a pantalla completa (no layout estilo WhatsApp/Instagram) */
    .gmail-shell {
      background: #fff !important;
      width: 100% !important;
      max-width: none !important;
    }
    .gmail-shell .gmail-inbox-col {
      flex: 1 1 100% !important;
      width: 100% !important;
      max-width: none !important;
      min-width: 0 !important;
      border-right-color: transparent !important;
    }
    /* Sin hilo abierto: solo bandeja a ancho completo */
    .gmail-shell:not(:has(.gmail-has-thread)) .gmail-reading-pane {
      display: none !important;
      width: 0 !important;
      max-width: 0 !important;
      flex: 0 0 0 !important;
      min-width: 0 !important;
      overflow: hidden !important;
      pointer-events: none !important;
    }
    .gmail-shell:not(:has(.gmail-has-thread)) .gmail-inbox-col {
      flex: 1 1 100% !important;
      width: 100% !important;
      max-width: 100% !important;
      border-right: none !important;
    }
    .gmail-shell:has(.gmail-has-thread) .gmail-inbox-col,
    .gmail-shell.gmail-reading-open .gmail-inbox-col {
      display: none !important;
      width: 0 !important;
      max-width: 0 !important;
      flex: 0 0 0 !important;
      min-width: 0 !important;
      border: none !important;
      overflow: hidden !important;
      pointer-events: none !important;
    }
    .gmail-shell .gmail-reading-pane.gmail-has-thread,
    .gmail-shell.gmail-reading-open .gmail-reading-pane {
      flex: 1 1 100% !important;
      width: 100% !important;
      max-width: none !important;
      min-width: 0 !important;
      background: #fff !important;
      display: flex !important;
      overflow-x: hidden !important;
    }
    /* Sin scroll horizontal en lectura Gmail a pantalla completa */
    .gmail-shell,
    .gmail-shell.gmail-reading-open {
      overflow-x: hidden !important;
      min-width: 0 !important;
    }
    .gmail-shell .gmail-reading-pane,
    .gmail-shell .gmail-reading-pane .overflow-y-auto,
    .gmail-shell .gmail-reading-pane .custom-scrollbar,
    .gmail-shell .gmail-reading-pane .flex-1 {
      overflow-x: hidden !important;
      min-width: 0 !important;
      max-width: 100% !important;
    }
    .gmail-shell .gmail-reading-pane .custom-scrollbar::-webkit-scrollbar:horizontal,
    .gmail-shell .gmail-reading-pane .overflow-y-auto::-webkit-scrollbar:horizontal {
      display: none !important;
      height: 0 !important;
    }
    .gmail-shell .gmail-reading-pane img,
    .gmail-shell .gmail-reading-pane pre,
    .gmail-shell .gmail-reading-pane table {
      max-width: 100% !important;
    }
    .gmail-shell .gmail-inbox-col,
    .gmail-shell .gmail-inbox-col .overflow-y-auto,
    .gmail-shell .gmail-inbox-col .custom-scrollbar {
      scrollbar-width: none !important;
    }
    .gmail-shell .gmail-inbox-col::-webkit-scrollbar,
    .gmail-shell .gmail-inbox-col .overflow-y-auto::-webkit-scrollbar,
    .gmail-shell .gmail-inbox-col .custom-scrollbar::-webkit-scrollbar {
      width: 0 !important;
      height: 0 !important;
      display: none !important;
    }

    /* Filas estilo Gmail escritorio (una lÃ­nea, ancho completo) */
    .gmail-shell .gmail-mail-row {
      display: flex !important;
      align-items: center !important;
      width: 100% !important;
      max-width: none !important;
      min-height: 40px !important;
      padding: 4px 12px 4px 8px !important;
      gap: 10px !important;
      box-sizing: border-box !important;
      border-bottom: 1px solid #f1f3f4 !important;
      border-radius: 0 !important;
    }
    .gmail-shell .gmail-mail-from {
      width: 168px !important;
      max-width: 168px !important;
      flex: 0 0 168px !important;
    }
    .gmail-shell .gmail-mail-main {
      flex: 1 1 auto !important;
      min-width: 0 !important;
    }
    .gmail-shell .gmail-mail-date {
      flex: 0 0 auto !important;
      min-width: 64px !important;
      text-align: right !important;
    }
    .gmail-shell .gmail-compose-wrap {
      display: flex !important;
      align-items: center !important;
      gap: 12px !important;
    }
    .gmail-shell .gmail-compose-btn {
      max-width: none !important;
      width: auto !important;
    }
    .gmail-shell .gmail-toolbar {
      width: 100% !important;
      max-width: none !important;
    }
    .gmail-shell .gmail-toolbar > div:first-child {
      width: 100% !important;
      max-width: none !important;
    }
    .gmail-shell .gmail-select-bar {
      position: sticky !important;
      top: 0 !important;
      z-index: 30 !important;
    }
    .gmail-shell .gmail-select-all-row {
      position: sticky !important;
      top: 0 !important;
      z-index: 25 !important;
      background: #fff !important;
    }
    .gmail-shell .gmail-select-bar + .gmail-select-all-row,
    .gmail-shell:has(.gmail-select-bar) .gmail-select-all-row {
      top: 44px !important;
    }
    .gmail-shell .gmail-mail-check {
      cursor: pointer !important;
    }
    /* Tabs Recibidos a ancho completo, estilo subrayado Gmail */
    .gmail-shell .gmail-inbox-col .flex.gap-2.px-1 {
      gap: 0 !important;
      padding: 0 8px !important;
      border-bottom: 1px solid #e8eaed;
      overflow: visible !important;
    }
    .gmail-shell .gmail-inbox-col .flex.gap-2.px-1 > button {
      border-radius: 0 !important;
      padding: 12px 16px !important;
      background: transparent !important;
      position: relative;
    }
    .gmail-shell .gmail-inbox-col .flex.gap-2.px-1 > button.bg-\[\#d3e3fd\],
    .gmail-shell .gmail-inbox-col .flex.gap-2.px-1 > button[class*="bg-[#d3e3fd]"] {
      background: transparent !important;
      color: #0b57d0 !important;
      box-shadow: inset 0 -3px 0 #0b57d0 !important;
    }

    /* Gmail mÃ³vil: pantalla completa + filas apiladas (estilo app) */
    @media (max-width: 767px) {
      html, body, #root {
        width: 100% !important;
        max-width: 100% !important;
        overflow-x: hidden !important;
      }
      body:has(.gmail-shell) {
        background: #fff !important;
      }
      main:has(.gmail-shell),
      main:has(.gmail-shell) > div,
      .gmail-shell,
      .gmail-shell .gmail-inbox-col,
      .gmail-shell .gmail-reading-pane,
      .gmail-shell .gmail-reading-pane.gmail-has-thread,
      .gmail-shell.gmail-reading-open .gmail-reading-pane {
        width: 100% !important;
        max-width: none !important;
        min-width: 0 !important;
        margin-left: 0 !important;
        margin-right: 0 !important;
        box-sizing: border-box !important;
      }
      .gmail-shell {
        flex: 1 1 100% !important;
      }
      .gmail-shell .gmail-inbox-col {
        flex: 1 1 100% !important;
        border-right: none !important;
      }

      /* Cabecera Gmail mÃ¡s compacta en celular */
      .gmail-shell .gmail-inbox-col > div.flex.items-center.justify-between,
      .gmail-shell .gmail-inbox-col > .flex.items-center.justify-between {
        padding-left: 12px !important;
        padding-right: 10px !important;
        min-height: 52px !important;
      }

      /* Redactar como FAB (arriba del nav inferior) */
      .gmail-shell .gmail-compose-wrap {
        position: fixed !important;
        right: 14px !important;
        bottom: calc(72px + env(safe-area-inset-bottom, 0px)) !important;
        left: auto !important;
        z-index: 55 !important;
        padding: 0 !important;
        pointer-events: none;
      }
      .gmail-shell .gmail-compose-btn {
        pointer-events: auto;
        border-radius: 16px !important;
        padding: 14px 18px !important;
        box-shadow: 0 1px 2px rgba(60,64,67,.3), 0 2px 6px 2px rgba(60,64,67,.15) !important;
        font-size: 14px !important;
      }
      .gmail-shell .gmail-toolbar {
        padding-left: 12px !important;
        padding-right: 12px !important;
        padding-bottom: 8px !important;
      }
      .gmail-shell .gmail-toolbar input {
        font-size: 16px !important; /* evita zoom iOS */
      }

      /* Filas estilo Gmail app: avatar/check + 2 lÃ­neas */
      .gmail-shell .gmail-mail-row {
        display: grid !important;
        grid-template-columns: 40px minmax(0, 1fr) auto !important;
        grid-template-areas:
          "avatar from date"
          "avatar main main" !important;
        align-items: start !important;
        column-gap: 12px !important;
        row-gap: 2px !important;
        min-height: 68px !important;
        padding: 12px 14px 12px 12px !important;
        width: 100% !important;
        max-width: none !important;
        box-sizing: border-box !important;
      }
      .gmail-shell .gmail-mail-star {
        display: none !important;
      }
      .gmail-shell .gmail-mail-check {
        grid-area: avatar !important;
        -webkit-appearance: none !important;
        appearance: none !important;
        width: 40px !important;
        height: 40px !important;
        margin: 2px 0 0 !important;
        border-radius: 50% !important;
        border: none !important;
        background: #a8c7fa !important;
        cursor: pointer !important;
        position: relative !important;
        display: inline-block !important;
        flex: none !important;
        accent-color: transparent !important;
      }
      .gmail-shell .gmail-mail-row:nth-child(3n) .gmail-mail-check {
        background: #f6aea9 !important;
      }
      .gmail-shell .gmail-mail-row:nth-child(3n+1) .gmail-mail-check {
        background: #a8dab5 !important;
      }
      .gmail-shell .gmail-mail-row:nth-child(3n+2) .gmail-mail-check {
        background: #feefc3 !important;
      }
      .gmail-shell .gmail-mail-check:checked {
        background: #0b57d0 !important;
      }
      .gmail-shell .gmail-mail-check:checked::after {
        content: '' !important;
        position: absolute !important;
        left: 14px !important;
        top: 10px !important;
        width: 8px !important;
        height: 14px !important;
        border: solid #fff !important;
        border-width: 0 2.5px 2.5px 0 !important;
        transform: rotate(45deg) !important;
      }
      .gmail-shell .gmail-mail-from {
        grid-area: from !important;
        width: auto !important;
        max-width: none !important;
        flex: none !important;
        font-size: 14px !important;
        font-weight: 700 !important;
        line-height: 1.25 !important;
        padding-top: 1px !important;
      }
      .gmail-shell .gmail-mail-main {
        grid-area: main !important;
        display: block !important;
        width: 100% !important;
        max-width: none !important;
        overflow: hidden !important;
        white-space: nowrap !important;
        text-overflow: ellipsis !important;
        font-size: 13px !important;
        line-height: 1.35 !important;
      }
      .gmail-shell .gmail-mail-main > span {
        max-width: none !important;
        display: inline !important;
        white-space: nowrap !important;
      }
      .gmail-shell .gmail-mail-date {
        grid-area: date !important;
        min-width: 0 !important;
        padding-left: 8px !important;
        font-size: 12px !important;
        white-space: nowrap !important;
      }

      /* Tabs: scroll horizontal si no caben */
      .gmail-shell .gmail-inbox-col .flex.gap-2.px-1 {
        overflow-x: auto !important;
        -webkit-overflow-scrolling: touch;
        scrollbar-width: none;
        padding: 0 4px !important;
      }
      .gmail-shell .gmail-inbox-col .flex.gap-2.px-1::-webkit-scrollbar {
        display: none;
      }
      .gmail-shell .gmail-inbox-col .flex.gap-2.px-1 > button {
        flex: 0 0 auto !important;
        padding: 12px 14px !important;
        font-size: 13px !important;
        white-space: nowrap !important;
      }

      /* Lectura a pantalla completa */
      .gmail-shell .gmail-reading-pane,
      .gmail-shell.gmail-reading-open .gmail-reading-pane {
        position: absolute !important;
        inset: 0 !important;
        z-index: 40 !important;
        background: #fff !important;
      }
      .gmail-shell:has(.gmail-has-thread) .gmail-inbox-col,
      .gmail-shell.gmail-reading-open .gmail-inbox-col {
        display: none !important;
      }

      /* Espacio inferior para no tapar filas con el FAB + nav */
      .gmail-shell .gmail-inbox-col .overflow-y-auto,
      .gmail-shell .gmail-inbox-col .custom-scrollbar {
        padding-bottom: 88px !important;
      }
    }

    /* Clase removida para permitir que Flexbox maneje el espacio dinÃƒÂ¡micamente en ChatInterface */

    .wa-bg {
      background-color: #0b141a;
      background-image: url('https://user-images.githubusercontent.com/15075759/28719144-86dc0f70-73b1-11e7-911d-60d70fcded21.png');
      background-blend-mode: overlay;
      opacity: 0.06;
      position: absolute;
      inset: 0;
      pointer-events: none;
    }

    /* Twemoji styles - WhatsApp Web style rendering */

    img.emoji {
      width: 1em;
      height: 1em;
      vertical-align: baseline;
      display: inline;
      margin: 0;
      padding: 0;
      border: none;
      pointer-events: none;
    }

    /* Input wrapper - controla el tamaÃƒÂ±o, NO el contentEditable (medidas exactas WhatsApp) */

    .input-wrapper {
      max-height: 130px;
      /* WhatsApp usa ~130px */
      overflow-y: auto;
      overflow-x: hidden;
      display: block;
      /* NO flex */
      width: 100%;
    }

    /* Message input - medidas exactas de WhatsApp Web - AISLADO de resets globales */

    .message-input {
      all: unset;
      /* Aislar completamente de resets globales */
      box-sizing: border-box;
      display: block;

      font-size: 15px;
      line-height: 22px;
      /* CLAVE: altura de lÃƒÂ­nea exacta */
      padding-top: 6px;
      /* CLAVE: centra visualmente */
      padding-bottom: 6px;
      /* CLAVE: centra visualmente */
      min-height: 22px;
      /* MÃƒÂ­nimo = line-height */
      white-space: pre-wrap;
      word-break: break-word;
      width: 100%;
      text-align: left;
      outline: none;
      caret-color: white;
      /* Color del cursor */
      color: white;
      /* Color del texto explÃƒÂ­cito */
      /* SIN height, SIN overflow - el wrapper lo controla */
      /* WhatsApp NO controla el cursor, controla el espacio alrededor del texto */
    }

    /* Placeholder (igual a WhatsApp) - SOLO UNO */

    .message-input:empty::before {
      content: attr(data-placeholder);
      color: rgba(255, 255, 255, 0.5);
      pointer-events: none;
    }

    /* Scrollbar para el input cuando tiene scroll */

    .message-input::-webkit-scrollbar {
      width: 4px;
    }

    .message-input::-webkit-scrollbar-track {
      background: transparent;
    }

    .message-input::-webkit-scrollbar-thumb {
      background: rgba(255, 255, 255, 0.2);
      border-radius: 2px;
    }

    .message-input::-webkit-scrollbar-thumb:hover {
      background: rgba(255, 255, 255, 0.3);
    }

    /* Emojis should not interfere with pointer events */

    .message-input img.emoji {
      pointer-events: none;
    }

    /* Emojis in chat messages */

    .message img.emoji,
    [data-emoji-picker] img.emoji {
      width: 1.2em;
      height: 1.2em;
      vertical-align: -0.2em;
    }

    /* Burbujas: no partir palabras a la mitad (URLs van en <a>) */
    .group\/msg .message,
    .bg-\[rgb\(20\,77\,55\)\] .message,
    .bg-\[rgb\(36\,38\,38\)\] .message {
      overflow-wrap: break-word;
      word-break: normal;
      hyphens: none;
    }

    /* Emojis in input field (contentEditable) - aligned for proper cursor position */

    .message-input img.emoji {
      width: 1em;
      height: 1em;
      vertical-align: baseline;
      display: inline;
      pointer-events: none;
      margin: 0;
      padding: 0;
    }

    /* Emojis in emoji picker grid - larger size */

    [data-emoji-picker] button img.emoji {
      width: 1.5em;
      height: 1.5em;
      vertical-align: middle;
      margin: 0;
    }

    /* Legacy support for .twemoji class */

    .twemoji,
    img.twemoji {
      width: 1.2em;
      height: 1.2em;
      vertical-align: -0.2em;
      display: inline-block;
    }

    /* Custom slider styles for shape controls */

    .slider-custom::-webkit-slider-thumb {
      appearance: none;
      width: 16px;
      height: 16px;
      border-radius: 50%;
      background: #00ff00;
      cursor: pointer;
      border: 2px solid #0d0f0f;
      box-shadow: 0 0 0 2px rgba(0, 255, 0, 0.3), 0 2px 4px rgba(0, 0, 0, 0.3);
      transition: all 0.2s ease;
    }

    .slider-custom::-webkit-slider-thumb:hover {
      transform: scale(1.2);
      box-shadow: 0 0 0 3px rgba(0, 255, 0, 0.4), 0 2px 8px rgba(0, 255, 0, 0.4);
    }

    .slider-custom::-moz-range-thumb {
      width: 16px;
      height: 16px;
      border-radius: 50%;
      background: #00ff00;
      cursor: pointer;
      border: 2px solid #0d0f0f;
      box-shadow: 0 0 0 2px rgba(0, 255, 0, 0.3), 0 2px 4px rgba(0, 0, 0, 0.3);
      transition: all 0.2s ease;
    }

    /* Animaciones Premium */

    @keyframes bounce-slow {
      0%, 100% { transform: translateY(-5%); animation-timing-function: cubic-bezier(0.8, 0, 1, 1); }
      50% { transform: translateY(0); animation-timing-function: cubic-bezier(0, 0, 0.2, 1); }
    }

    .animate-bounce-slow { animation: bounce-slow 3s infinite; }

    @keyframes float {
      0% { transform: translateY(0px) rotate(0deg); }
      50% { transform: translateY(-10px) rotate(2deg); }
      100% { transform: translateY(0px) rotate(0deg); }
    }

    .animate-float { animation: float 6s ease-in-out infinite; }

    @keyframes fade-in {
      from { opacity: 0; }
      to { opacity: 1; }
    }

    .animate-fade-in { animation: fade-in 0.5s ease-out forwards; }

    @keyframes slide-in-bottom {
      from { transform: translateY(20px); opacity: 0; }
      to { transform: translateY(0); opacity: 1; }
    }

    .animate-slide-in-bottom { animation: slide-in-bottom 0.6s cubic-bezier(0.23, 1, 0.32, 1) forwards; }

    /* Glassmorphism y Elevaciones */

    .glass-premium {
      background: rgba(255, 255, 255, 0.7);
      backdrop-filter: blur(10px);
      -webkit-backdrop-filter: blur(10px);
      border: 1px solid rgba(255, 255, 255, 0.2);
    }

    .shadow-premium {
      box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.05);
    }

    .no-scrollbar::-webkit-scrollbar { display: none; }

    .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }

    /* Reset global para Inputs premium */

    input:focus, textarea:focus {
      ring: 2px solid rgba(59, 130, 246, 0.1);
      border-color: #3B82F6 !important;
      outline: none;
    }
  </style>

  <link rel="stylesheet" href="/index.css?v=1789703300001">
  <link rel="stylesheet" href="/assets/catalog-themes.css?v=1789703300001">
  <script src="/assets/catalog-live-fix.js?v=1789703300001"></script>
  <script>
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw-catalog.js?v=1789703300001').catch(function () {});
    }
  </script>
  <style id="apli-catalog-live-fix">
    html[data-catalog-theme='vitrina'] .grid button.inline-flex,
    html[data-catalog-theme='vitrina'] #catalog-products button.inline-flex {
      display: inline-flex !important;
      visibility: visible !important;
      opacity: 1 !important;
    }
    [data-apli-cart-drawer='1'] button.w-full,
    [data-apli-cart-drawer='1'] a.w-full {
      background: #111111 !important;
      background-color: #111111 !important;
      color: #ffffff !important;
      -webkit-text-fill-color: #ffffff !important;
    }
    [data-apli-cart-drawer='1'] button.w-full *,
    [data-apli-cart-drawer='1'] a.w-full * {
      color: #ffffff !important;
      -webkit-text-fill-color: #ffffff !important;
      opacity: 1 !important;
    }
  </style>
  <script>
    (function () {
      function paintLive() {
        var nodes = document.querySelectorAll('.fixed.inset-y-0.right-0, .fixed.right-0.top-0, [data-apli-cart-drawer="1"]');
        for (var i = 0; i < nodes.length; i++) {
          var el = nodes[i];
          var t = String(el.textContent || '');
          if (!/Carrito|Total:|Limpiar|Enviar/i.test(t)) continue;
          el.setAttribute('data-apli-cart-drawer', '1');
          el.querySelectorAll('button.w-full, a.w-full').forEach(function (btn) {
            btn.style.setProperty('background', '#111111', 'important');
            btn.style.setProperty('background-color', '#111111', 'important');
            btn.style.setProperty('color', '#ffffff', 'important');
            btn.style.setProperty('-webkit-text-fill-color', '#ffffff', 'important');
            btn.querySelectorAll('span, div, p, svg, strong').forEach(function (child) {
              child.style.setProperty('color', '#ffffff', 'important');
              child.style.setProperty('-webkit-text-fill-color', '#ffffff', 'important');
            });
          });
        }
        document.querySelectorAll('.grid button.inline-flex, #catalog-products button.inline-flex').forEach(function (btn) {
          if (btn.closest && btn.closest('[data-apli-cart-drawer="1"]')) return;
          btn.style.setProperty('display', 'inline-flex', 'important');
          btn.style.setProperty('visibility', 'visible', 'important');
          btn.style.setProperty('opacity', '1', 'important');
        });
      }
      var timer = 0;
      function schedule() {
        if (timer) return;
        timer = setTimeout(function () {
          timer = 0;
          paintLive();
        }, 40);
      }
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', paintLive);
      else paintLive();
      document.addEventListener('click', function () { setTimeout(paintLive, 20); }, true);
      try {
        new MutationObserver(schedule).observe(document.documentElement, { childList: true, subtree: true });
      } catch (e) {}
    })();
  </script>
  <!-- HARD CAP burbujas (inline HTML; no depende de JS en caché) -->
  <style id="apli-bubble-hard-cap-inline">
    [class*="rgb(20,77,55)"],
    [class*="rgb(36,38,38)"],
    [class*="group/msg"] {
      max-width: 240px !important;
      width: fit-content !important;
      min-width: 0 !important;
      box-sizing: border-box !important;
      overflow-wrap: anywhere !important;
      word-break: break-word !important;
    }
    [class*="rgb(20,77,55)"] *,
    [class*="rgb(36,38,38)"] *,
    [class*="group/msg"] * {
      max-width: 100% !important;
      overflow-wrap: anywhere !important;
      word-break: break-word !important;
    }
    img.emoji, .emoji {
      width: 1.25em !important;
      height: 1.25em !important;
      max-width: 1.25em !important;
      max-height: 1.25em !important;
    }
  </style>
  <script type="importmap">
{
  "imports": {
    "@google/genai": "https://esm.sh/@google/genai@^1.34.0",
    "react-dom/": "https://esm.sh/react-dom@^19.2.3/",
    "recharts": "https://esm.sh/recharts@^3.6.0",
    "react/": "https://esm.sh/react@^19.2.3/",
    "react": "https://esm.sh/react@^19.2.3",
    "lucide-react": "https://esm.sh/lucide-react@^0.562.0"
  }
}
</script>
  <script src="/assets/chat-preload.js?v=1789607000001"></script>
  <script type="module" crossorigin src="/assets/index-DwFReim7-catselect.js?v=1789703300001"></script>
</head>

<body>
  <div id="root"></div>
  <script src="/assets/avatar-fullscreen.js?v=1789603000001"></script>
  <script src="/assets/hide-apk-gate-native.js?v=1789028000001"></script>
  <script src="/assets/native-chat-safe-area.js?v=1789031000002"></script>
  <script src="/assets/popups-ui.js?v=40-mobile"></script>
  <script src="/assets/social-publish-panel-v19.js?v=1789615000001"></script>
  <script src="/assets/channel-ui-fix.js?v=1788900000001"></script>
  <script src="/assets/instagram-token-banner.js?v=1788075300000"></script>
  <script src="/assets/instagram-live-poll.js?v=1788074000000"></script>
  <script src="/assets/instagram-chat-bubbles.js?v=1789460000001"></script>
  <script src="/assets/bubble-hard-cap.js?v=1789032500001"></script>
  <script src="/assets/whatsapp-embedded-onboard.js?v=1789619000001"></script>
  <script src="/assets/chat-payment-alert.js?v=1789800000001"></script>
  <script src="/assets/chat-pay-url-fix.js?v=1789019000001"></script>
  <script src="/assets/chat-bubble-mobile-fix.js?v=1789032000001"></script>
  <script src="/assets/chat-width-lock.js?v=1789032500001"></script>
  <script src="/assets/chat-bot-bar-play-fix.js?v=1789027000001"></script>
  <script src="/assets/tiktok-connect.js?v=1789002000001"></script>
  <script src="/assets/tiktok-inbox-hint.js?v=1789001000001"></script>
  <script src="/assets/gmail-connect.js?v=1788778000001"></script>
  <script src="/assets/gmail-cobros-menu.js?v=1788779300001"></script>
  <script src="/assets/gmail-reminders-panel.js?v=1788789000002"></script>
  <script src="/assets/gmail-templates-panel.js?v=1788784700004"></script>
  <script src="/assets/gmail-compose-panel.js?v=1788789000001"></script>
  <script src="/assets/android-back-nav.js?v=1789606000001"></script>
  <script src="/assets/mobile-kb-lock-v7.js?v=1789035000001"></script>
  <script src="/assets/twilio-sms-panel.js?v=1788777000001"></script>
  <script src="/assets/catalog-templates.js?v=1789800000003"></script>
<!-- apli-catalog-themes-bust:1789609200001 -->
</body>

</html>
