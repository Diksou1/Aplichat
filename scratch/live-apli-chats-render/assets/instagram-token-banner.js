/*! Apli Chat — Instagram TOKEN section (Settings → General) */
(function () {
  if (window.__apliIgTokenSection) return;
  window.__apliIgTokenSection = true;

  var SECTION_ID = 'apli-ig-token-section';
  var LEGACY_BANNER_ID = 'apli-ig-token-expiry-banner';
  var STYLE_ID = 'apli-ig-token-section-style';

  var API_BASE = (function () {
    var h = window.location.hostname;
    if (h === 'localhost' || h === '127.0.0.1') return '/api';
    return 'https://apli-iqi1.onrender.com/api';
  })();

  function getAuthHeaders() {
    var headers = {};
    try {
      var auth = JSON.parse(localStorage.getItem('crm_auth') || 'null');
      if (auth && auth.token) headers['Authorization'] = 'Bearer ' + auth.token;
      headers['x-slot-id'] = localStorage.getItem('activeSlotId') || 'slot-1';
    } catch (e) {}
    return headers;
  }

  function isInstagramChannel() {
    var spans = document.querySelectorAll('span');
    for (var i = 0; i < spans.length; i++) {
      if ((spans[i].textContent || '').trim().toUpperCase() === 'INSTAGRAM') return true;
    }
    try {
      if (localStorage.getItem('integrationSelectedKey') === 'instagram') return true;
      if (new URLSearchParams(window.location.search).get('integrationSelectedKey') === 'instagram') return true;
    } catch (e) {}
    return false;
  }

  function isGeneralSettings() {
    return Boolean(document.querySelector('img[alt="Bot Profile"]'));
  }

  function findProfileCard() {
    var img = document.querySelector('img[alt="Bot Profile"]');
    return img ? img.closest('.rounded-3xl') : null;
  }

  function removeLegacyBanner() {
    var legacy = document.getElementById(LEGACY_BANNER_ID);
    if (legacy) legacy.remove();
  }

  function formatDate(iso) {
    try {
      return new Date(iso).toLocaleDateString('es-PE', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      });
    } catch (e) {
      return '—';
    }
  }

  function formatRemaining(expiresAt) {
    var ms = Date.parse(expiresAt);
    if (!Number.isFinite(ms)) return '—';
    var diff = ms - Date.now();
    if (diff <= 0) return 'Token caducado';
    var totalMinutes = Math.floor(diff / 60000);
    var days = Math.floor(totalMinutes / (60 * 24));
    var hours = Math.floor((totalMinutes % (60 * 24)) / 60);
    var minutes = totalMinutes % 60;
    if (days > 0) return days + 'd ' + hours + 'h ' + minutes + 'm';
    if (hours > 0) return hours + 'h ' + minutes + 'm';
    return minutes + 'm';
  }

  function ensureStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var s = document.createElement('style');
    s.id = STYLE_ID;
    s.textContent =
      '#' +
      SECTION_ID +
      '{border-radius:24px;border:1px solid #f5f5f5;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.04);padding:20px 24px;margin:0;font-family:system-ui,sans-serif}' +
      '#' +
      SECTION_ID +
      ' .apli-token-head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;margin-bottom:16px}' +
      '#' +
      SECTION_ID +
      ' .apli-token-title{font-size:14px;font-weight:900;text-transform:uppercase;letter-spacing:.04em;color:#111827;margin:0}' +
      '#' +
      SECTION_ID +
      ' .apli-token-sub{font-size:11px;color:#a3a3a3;margin:4px 0 0}' +
      '#' +
      SECTION_ID +
      ' .apli-token-badge{font-size:10px;font-weight:900;text-transform:uppercase;letter-spacing:.08em;padding:6px 12px;border-radius:8px;border:1px solid}' +
      '#' +
      SECTION_ID +
      ' .apli-token-grid{display:grid;grid-template-columns:1fr;gap:12px;padding:16px 20px;border-radius:16px;border:1px solid #f5f5f5;background:rgba(250,250,250,.8)}' +
      '@media(min-width:640px){#' +
      SECTION_ID +
      ' .apli-token-grid{grid-template-columns:1fr 1fr}}' +
      '#' +
      SECTION_ID +
      ' .apli-token-label{font-size:9px;font-weight:900;text-transform:uppercase;letter-spacing:.12em;color:#a3a3a3}' +
      '#' +
      SECTION_ID +
      ' .apli-token-value{font-size:15px;font-weight:700;color:#111827;margin-top:4px}' +
      '#' +
      SECTION_ID +
      ' .apli-token-ok{color:#047857}' +
      '#' +
      SECTION_ID +
      ' .apli-token-warn{color:#b45309}' +
      '#' +
      SECTION_ID +
      ' .apli-token-err{color:#dc2626}';
    document.head.appendChild(s);
  }

  function patchOnlineBadge(st) {
    if (!isGeneralSettings() || !isInstagramChannel()) return;
    var img = document.querySelector('img[alt="Bot Profile"]');
    if (!img) return;
    var card = img.closest('.rounded-3xl');
    if (!card) return;
    var badges = card.querySelectorAll('span');
    for (var i = 0; i < badges.length; i++) {
      var t = (badges[i].textContent || '').trim().toLowerCase();
      if (t !== 'en línea' && t !== 'en linea' && t !== 'token vencido' && t !== 'reconectar' && t !== 'verificando...') continue;
      var expired = Boolean(st && (st.tokenExpired || st.needsReconnect));
      var online = Boolean(st && st.connected);
      if (expired) {
        badges[i].className =
          'text-red-500 text-[9px] sm:text-[10px] font-black uppercase flex items-center gap-2 bg-red-500/10 px-3 py-1.5 rounded-lg border border-red-500/20';
        badges[i].innerHTML =
          '<span class="w-2 h-2 bg-red-500 rounded-full"></span> Token vencido';
      } else if (online) {
        badges[i].className =
          'text-[#00ff00] text-[9px] sm:text-[10px] font-black uppercase flex items-center gap-2 bg-[#00ff00]/10 px-3 py-1.5 rounded-lg border border-[#00ff00]/20';
        badges[i].innerHTML =
          '<span class="w-2 h-2 bg-[#00ff00] rounded-full animate-pulse"></span> En Línea';
      }
      break;
    }
  }

  function renderSection(st) {
    removeLegacyBanner();
    ensureStyles();

    var existing = document.getElementById(SECTION_ID);
    if (!isGeneralSettings() || !isInstagramChannel()) {
      if (existing) existing.remove();
      return;
    }

    var expired = Boolean(st && (st.tokenExpired || st.needsReconnect));
    var expiresAt = st && st.expiresAt;
    var hasData = Boolean(st && (st.connected || expired || expiresAt || st.pageName));
    if (!hasData) {
      if (existing) existing.remove();
      return;
    }

    if (!existing) {
      existing = document.createElement('div');
      existing.id = SECTION_ID;
    }

    var remain = expired
      ? 'Caducado — reconecta OAuth'
      : expiresAt
        ? formatRemaining(expiresAt)
        : '—';
    var expMs = expiresAt ? Date.parse(expiresAt) : NaN;
    var soon =
      !expired &&
      Number.isFinite(expMs) &&
      expMs > Date.now() &&
      expMs - Date.now() < 7 * 24 * 60 * 60 * 1000;

    var badgeText = expired ? 'Vencido' : st.connected ? 'Activo' : 'Sin conexión';
    var badgeStyle = expired
      ? 'color:#dc2626;background:#fef2f2;border-color:#fecaca'
      : soon
        ? 'color:#b45309;background:#fffbeb;border-color:#fde68a'
        : 'color:#047857;background:#ecfdf5;border-color:#a7f3d0';

    var remainClass = expired ? 'apli-token-err' : soon ? 'apli-token-warn' : 'apli-token-ok';

    existing.innerHTML =
      '<div class="apli-token-head">' +
      '<div>' +
      '<h4 class="apli-token-title">Token</h4>' +
      '<p class="apli-token-sub">Duración del acceso OAuth de Instagram (~60 días).</p>' +
      '</div>' +
      '<span class="apli-token-badge" style="' +
      badgeStyle +
      '">' +
      badgeText +
      '</span>' +
      '</div>' +
      '<div class="apli-token-grid">' +
      '<div><div class="apli-token-label">Vence el</div><div class="apli-token-value">' +
      (expiresAt ? formatDate(expiresAt) : 'Sin fecha') +
      '</div></div>' +
      '<div><div class="apli-token-label">Tiempo restante</div><div class="apli-token-value ' +
      remainClass +
      '">' +
      remain +
      '</div></div>' +
      '</div>' +
      (expired && st.tokenError
        ? '<p class="apli-token-err" style="font-size:11px;font-family:monospace;word-break:break-all;margin:12px 0 0">' +
          String(st.tokenError) +
          '</p>'
        : '') +
      (expired
        ? '<p class="apli-token-err" style="font-size:12px;margin:12px 0 0">Ve a Integraciones → Instagram → Desconectar → Continuar con Instagram. No uses el token de prueba de Meta (~2 h).</p>'
        : '') +
      (soon && !expired
        ? '<p class="apli-token-warn" style="font-size:12px;margin:12px 0 0">El token vence pronto. Ve a Integraciones → Instagram y reconecta con OAuth.</p>'
        : '');

    var anchor = findProfileCard();
    if (anchor) {
      if (existing.parentElement !== anchor.parentElement || existing.previousElementSibling !== anchor) {
        anchor.insertAdjacentElement('afterend', existing);
      }
    } else if (!existing.parentElement) {
      document.body.appendChild(existing);
    }
    patchOnlineBadge(st);
  }

  var lastFetch = 0;
  async function tick() {
    removeLegacyBanner();
    if (!isGeneralSettings() || !isInstagramChannel()) {
      renderSection(null);
      return;
    }
    var now = Date.now();
    if (now - lastFetch < 8000) return;
    lastFetch = now;
    try {
      var res = await fetch(API_BASE + '/instagram/status', { headers: getAuthHeaders() });
      if (!res.ok) return;
      renderSection(await res.json());
    } catch (e) {
      // ignore
    }
  }

  var moTimer = null;
  function scheduleTick() {
    if (moTimer) return;
    moTimer = window.setTimeout(function () {
      moTimer = null;
      tick();
    }, 400);
  }

  setInterval(tick, 30000);
  window.addEventListener('popstate', tick);
  var mo = new MutationObserver(function () {
    if (!isGeneralSettings()) return;
    scheduleTick();
  });
  if (document.body) mo.observe(document.body, { childList: true, subtree: true });
  tick();
})();
