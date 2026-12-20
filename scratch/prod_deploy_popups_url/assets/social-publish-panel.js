/*! Apli Chat — Social publish scheduler panel */
(function () {
  var PANEL_VERSION = 19;
  if (window.__apliSocialPublishPanelVersion >= PANEL_VERSION) return;
  window.__apliSocialPublishPanelVersion = PANEL_VERSION;
  window.__apliSocialPublishPanel = true;

  var ROOT_ID = 'apli-social-publish-root';
  var STYLE_ID = 'apli-social-publish-style-v19';

  var CHANNEL_META = {
    instagram: {
      label: 'Instagram',
      color: '#E4405F',
      subtitle: 'Programa Reels, imágenes y videos',
      icon: '/img/instagram-icon.jpg',
      banner: '/img/instagram-banner.jpg',
    },
    messenger: {
      label: 'Facebook',
      color: '#0084FF',
      subtitle: 'Programa publicaciones en tu página',
      icon: '/img/facebook-icon.png',
      banner: '/img/facebook-banner.webp',
    },
    tiktok: { label: 'TikTok', color: '#FE2C55', subtitle: 'Programa videos para tu cuenta' },
  };

  var state = {
    open: false,
    channel: 'instagram',
    tab: 'compose',
    postType: 'reel',
    caption: '',
    scheduledDate: '',
    scheduledTime: '',
    mediaFile: null,
    mediaPreview: '',
    blockPickUntil: 0,
    pickUnlockTimer: null,
    pickReady: true,
    allowFilePick: false,
    posts: [],
    postStats: {},
    saving: false,
    autoReplyRules: [],
    autoReplyLoading: false,
    autoReplyPublishedCount: 0,
    autoReplyMasterEnabled: true,
    autoReplyMasterBusy: false,
    autoReplyMatchType: 'keywords',
    autoReplyKeywords: [''],
    autoReplyMentionUser: true,
    autoReplyEditingId: null,
    autoReplyEditReply: '',
  };

  var API_BASE = (function () {
    var h = window.location.hostname;
    if (h === 'localhost' || h === '127.0.0.1') return '/api';
    return 'https://iconos-crm-backend-678007643078.southamerica-east1.run.app/api';
  })();

  function getAuthHeaders(json) {
    var headers = {};
    try {
      var auth = JSON.parse(localStorage.getItem('crm_auth') || 'null');
      if (auth && auth.token) headers['Authorization'] = 'Bearer ' + auth.token;
      var slot = localStorage.getItem('activeSlotId') || 'slot-1';
      headers['x-slot-id'] = slot;
    } catch (e) {}
    if (json) headers['Content-Type'] = 'application/json';
    return headers;
  }

  async function loadPostsFromApi(channel) {
    try {
      var res = await fetch(API_BASE + '/social-publish/posts?channel=' + encodeURIComponent(channel), {
        headers: getAuthHeaders(false),
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      var data = await res.json();
      return Array.isArray(data.posts) ? data.posts : [];
    } catch (e) {
      console.warn('[social-publish] API load failed, using localStorage', e);
      return loadPosts(channel);
    }
  }

  async function uploadMediaFile(file) {
    var fd = new FormData();
    fd.append('file', file);
    var isImage = file.type && file.type.indexOf('image/') === 0;
    var endpoint = isImage ? '/catalog/upload-image' : '/upload';
    var res = await fetch(API_BASE + endpoint, {
      method: 'POST',
      headers: getAuthHeaders(false),
      body: fd,
    });
    var data = await res.json().catch(function () { return {}; });
    if (!res.ok) throw new Error(data.error || data.details || 'Error al subir archivo');
    return data.media_path || data.url || '';
  }

  async function createPostOnApi(post) {
    var res = await fetch(API_BASE + '/social-publish/posts', {
      method: 'POST',
      headers: getAuthHeaders(true),
      body: JSON.stringify(post),
    });
    var data = await res.json().catch(function () { return {}; });
    if (!res.ok) throw new Error(data.error || 'Error al guardar publicación');
    return data.post;
  }

  async function deletePostOnApi(id, channel) {
    var res = await fetch(API_BASE + '/social-publish/posts/' + encodeURIComponent(id) + '?channel=' + encodeURIComponent(channel), {
      method: 'DELETE',
      headers: getAuthHeaders(false),
    });
    if (!res.ok) {
      var data = await res.json().catch(function () { return {}; });
      throw new Error(data.error || 'Error al eliminar');
    }
  }

  function getCompanyId() {
    try {
      var auth = JSON.parse(localStorage.getItem('crm_auth') || 'null');
      if (!auth) return 'default';
      return String(
        (auth.company && (auth.company.id || auth.company.company_id || auth.company.companyId)) ||
          auth.companyId ||
          auth.company_id ||
          'default'
      ).trim() || 'default';
    } catch (e) {
      return 'default';
    }
  }

  function storageKey(channel) {
    return 'apli_social_scheduled_posts_v1_' + getCompanyId() + '_' + channel;
  }

  function loadPosts(channel) {
    try {
      var raw = localStorage.getItem(storageKey(channel));
      if (!raw) return [];
      var parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  function savePosts(channel, posts) {
    try {
      localStorage.setItem(storageKey(channel), JSON.stringify(posts));
    } catch (e) {}
  }

  function postTypes(channel) {
    if (channel === 'instagram') return [{ key: 'reel', label: 'Reel' }, { key: 'image', label: 'Imagen' }, { key: 'video', label: 'Video' }];
    if (channel === 'tiktok') return [{ key: 'video', label: 'Video' }];
    return [{ key: 'post', label: 'Publicación' }, { key: 'video', label: 'Video' }];
  }

  function defaultType(channel) {
    if (channel === 'instagram') return 'reel';
    if (channel === 'tiktok') return 'video';
    return 'post';
  }

  function acceptForType(t) {
    return t === 'image' || t === 'post' ? 'image/*' : 'video/*';
  }

  function postTypeGuide(channel, postType) {
    if (channel === 'instagram') {
      if (postType === 'reel') {
        return {
          title: 'Reel',
          where: 'Aparece en la pestaña Reels del perfil (descubrimiento, como TikTok).',
          bullets: [
            'Duración: 3 seg a 90 seg (límite de la API de Instagram).',
            'Orientación: vertical 9:16 recomendado (también 1:1 o 4:5).',
            'Tamaño máximo: 1 GB.',
            'Instagram prioriza Reels para alcance orgánico en video corto.',
          ],
          formats: 'MP4 o MOV · códec H.264 · audio AAC',
        };
      }
      if (postType === 'video') {
        return {
          title: 'Video en el feed',
          where: 'Aparece en la cuadrícula del perfil como publicación normal (no en Reels).',
          bullets: [
            'Duración: hasta 60 minutos.',
            'Horizontal o vertical; ideal para promos, tutoriales o contenido fijo.',
            'No compite en la pestaña Reels; queda visible en tu feed.',
            'Tamaño máximo: 1 GB.',
          ],
          formats: 'MP4 o MOV · códec H.264 · audio AAC',
        };
      }
      if (postType === 'image') {
        return {
          title: 'Imagen',
          where: 'Aparece en el feed / cuadrícula del perfil.',
          bullets: [
            'Proporción entre 4:5 (vertical) y 1.91:1 (horizontal).',
            'Tamaño máximo: 8 MB.',
            'Resolución mínima: 320 px de ancho.',
          ],
          formats: 'JPG, PNG, JFIF, WEBP (se convierte a JPG)',
        };
      }
    }
    if (channel === 'tiktok' && postType === 'video') {
      return {
        title: 'Video TikTok',
        where: 'Se publicará en tu cuenta de TikTok.',
        bullets: ['Duración: hasta 10 min.', 'Formato vertical 9:16 recomendado.'],
        formats: 'MP4 o MOV',
      };
    }
    if (postType === 'video') {
      return {
        title: 'Video',
        where: 'Publicación de video en tu página.',
        bullets: ['Duración recomendada: hasta 4 min.', 'Horizontal o vertical.'],
        formats: 'MP4 o MOV',
      };
    }
    if (postType === 'post') {
      return {
        title: 'Publicación',
        where: 'Imagen en el feed de tu página de Facebook.',
        bullets: ['Añade un caption claro y una imagen nítida.'],
        formats: 'JPG, PNG, JFIF o WEBP',
      };
    }
    return null;
  }

  function uploadHintForType(postType) {
    if (postType === 'image' || postType === 'post') {
      return { action: 'imagen', formats: 'JPG, PNG, JFIF, WEBP' };
    }
    if (postType === 'reel') {
      return { action: 'video para Reel', formats: 'MP4, MOV · 3–90 seg · vertical 9:16' };
    }
    if (postType === 'video') {
      return { action: 'video para el feed', formats: 'MP4, MOV · hasta 60 min' };
    }
    return { action: 'video', formats: 'MP4, MOV' };
  }

  function isMetaTokenError(msg) {
    var s = String(msg || '').toLowerCase();
    return (
      s.indexOf('access token') !== -1 ||
      s.indexOf('session has expired') !== -1 ||
      s.indexOf('token expir') !== -1 ||
      s.indexOf('reconecta') !== -1 ||
      s.indexOf('no conectado') !== -1
    );
  }

  function isInstagramTokenError(msg) {
    return isMetaTokenError(msg);
  }

  function goReconnectMessenger() {
    close();
    try {
      var url = new URL(window.location.href);
      url.searchParams.set('integrationSelectedKey', 'messenger');
      window.location.assign(url.pathname + url.search);
    } catch (e) {
      window.location.assign('/?integrationSelectedKey=messenger');
    }
  }

  function alertMetaReconnect(msg, channel) {
    var ch = String(channel || state.channel || 'instagram').toLowerCase();
    var label = ch === 'messenger' ? 'Messenger' : 'Instagram';
    var text =
      (msg || 'El token expiró.') +
      '\n\nVe a Ajustes → Integraciones → ' +
      label +
      ', desconecta y vuelve a conectar.';
    if (window.confirm(text + '\n\n¿Ir ahora a reconectar?')) {
      if (ch === 'messenger') goReconnectMessenger();
      else goReconnectInstagram();
    }
  }

  function goReconnectInstagram() {
    close();
    try {
      var url = new URL(window.location.href);
      url.searchParams.set('integrationSelectedKey', 'instagram');
      window.location.assign(url.pathname + url.search);
    } catch (e) {
      window.location.assign('/?integrationSelectedKey=instagram');
    }
  }

  async function checkInstagramReady() {
    try {
      var res = await fetch(API_BASE + '/integrations/status', { headers: getAuthHeaders(false) });
      if (!res.ok) return null;
      var data = await res.json();
      var ig = (data && data.channels && data.channels.instagram) || (data && data.instagram);
      if (ig && ig.tokenExpired) {
        return 'El token de Instagram expiró. Desconecta y vuelve a conectar en Ajustes → Integraciones → Instagram.';
      }
      if (ig && ig.connected === false) {
        return 'Instagram no está conectado. Conéctalo en Ajustes → Integraciones → Instagram.';
      }
      return null;
    } catch (e) {
      return null;
    }
  }

  function isInstagramRestrictionError(msg) {
    var s = String(msg || '').toLowerCase();
    return (
      s.indexOf('restringimos ciertas actividades') !== -1 ||
      s.indexOf('protect our community') !== -1 ||
      s.indexOf('restrict certain activities') !== -1
    );
  }

  function publishErrorHint(msg) {
    if (isInstagramTokenError(msg)) {
      return 'Token expirado. Ve a Ajustes → Integraciones → Instagram y reconecta.';
    }
    if (isInstagramRestrictionError(msg)) {
      return (
        'Meta rechazó la llamada de la API (mensaje: “restringimos ciertas actividades”). ' +
        'Eso NO es lo mismo que un bloqueo visible en el celular o en Estado de la cuenta: ' +
        'puede salir aunque Meta y el móvil digan que todo está bien. ' +
        'Si la foto YA está en el perfil de Instagram, no pulses Reintentar: recarga Programadas ' +
        'para sincronizar y usar Comentarios / estadísticas. ' +
        'Si no salió en Instagram, espera unas horas y vuelve a intentar desde Apli.'
      );
    }
    return String(msg || 'Error desconocido');
  }

  function alertPublishError(msg) {
    if (isInstagramTokenError(msg)) {
      window.alert(
        'No se pudo publicar en Instagram:\n\n' +
        msg +
        '\n\n→ Ve a Ajustes → Integraciones → Instagram, desconecta y vuelve a conectar. Luego pulsa Reintentar.'
      );
      return;
    }
    if (isInstagramRestrictionError(msg)) {
      window.alert(
        'Instagram no dejó publicar:\n\n' +
        publishErrorHint(msg) +
        '\n\nMensaje de Meta:\n' +
        (msg || '')
      );
      return;
    }
    window.alert('No se pudo publicar en Instagram:\n\n' + (msg || 'Error desconocido'));
  }

  function fmt(iso) {
    try {
      return new Date(iso).toLocaleString('es-PE', { dateStyle: 'medium', timeStyle: 'short' });
    } catch (e) {
      return iso;
    }
  }

  function ensureStyle() {
    if (document.getElementById(STYLE_ID)) return;
    var st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent = [
      '#' + ROOT_ID + '{position:fixed;inset:0;z-index:2147482000;font-family:Inter,Segoe UI,system-ui,-apple-system,Roboto,sans-serif;background:#f0f2f5;pointer-events:auto}',
      '.asp-panel{display:flex;flex-direction:column;height:100%;height:100dvh;background:#f0f2f5;color:#111b21;padding-bottom:env(safe-area-inset-bottom,0)}',
      '.asp-head{flex-shrink:0;display:flex;flex-wrap:wrap;align-items:center;gap:10px 12px;padding:12px 16px;padding-top:max(12px,env(safe-area-inset-top,0px));border-bottom:1px solid #e4e6eb;background:#fff;box-shadow:0 1px 0 rgba(0,0,0,.03)}',
      '.asp-head-top{display:flex;align-items:center;gap:12px;min-width:0;flex:1 1 auto}',
      '.asp-back{background:#f0f2f5;border:none;color:#050505;cursor:pointer;padding:8px 10px;border-radius:10px;flex-shrink:0;font-size:16px;line-height:1;font-weight:700}',
      '.asp-back:hover{background:#e4e6eb}',
      '.asp-brand-icon{width:40px;height:40px;border-radius:12px;object-fit:cover;flex-shrink:0;box-shadow:0 1px 3px rgba(0,0,0,.12);background:#fff}',
      '.asp-brand-icon.round{border-radius:50%}',
      '.asp-head-text{min-width:0;flex:1}',
      '.asp-title{font-size:17px;font-weight:700;margin:0;color:#050505;line-height:1.25;letter-spacing:-.01em}',
      '.asp-sub{font-size:12px;color:#65676b;margin:3px 0 0;line-height:1.35;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}',
      '.asp-brand-hero{display:block;width:100%;height:auto;max-height:148px;object-fit:cover;border-radius:14px;border:1px solid #e4e6eb;box-shadow:0 2px 8px rgba(0,0,0,.06);margin:0}',
      '.asp-brand-hero-wrap{padding:0;overflow:hidden;background:transparent;border:none;box-shadow:none}',
      '.asp-tabs{display:flex;width:100%;gap:4px;padding:4px;border:none;border-radius:12px;overflow-x:auto;overflow-y:hidden;-webkit-overflow-scrolling:touch;background:#f0f2f5;flex-shrink:0;scrollbar-width:none}',
      '.asp-tabs::-webkit-scrollbar{display:none}',
      '.asp-tab{border:none;background:transparent;color:#65676b;padding:9px 14px;font-size:13px;font-weight:650;cursor:pointer;white-space:nowrap;flex:1 0 auto;text-align:center;border-radius:9px;transition:background .15s,color .15s}',
      '.asp-tab:hover{background:rgba(0,0,0,.04);color:#050505}',
      '.asp-tab.on{color:#fff;box-shadow:0 1px 2px rgba(0,0,0,.12)}',
      '.asp-body{flex:1;overflow:auto;-webkit-overflow-scrolling:touch;padding:16px 14px 32px;background:#f0f2f5}',
      '.asp-inner{max-width:680px;margin:0 auto;padding-bottom:8px;display:flex;flex-direction:column;gap:12px}',
      '.asp-section{background:#fff;border:1px solid #e4e6eb;border-radius:14px;padding:16px 16px 14px;box-shadow:0 1px 2px rgba(0,0,0,.04)}',
      '.asp-section-head{display:flex;align-items:baseline;justify-content:space-between;gap:10px;margin:0 0 12px}',
      '.asp-label{font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#65676b;margin:0 0 8px}',
      '.asp-section .asp-label{margin:0}',
      '.asp-types{display:flex;flex-wrap:wrap;gap:0;margin:0;position:relative;z-index:60;isolation:isolate;background:#f0f2f5;border-radius:12px;padding:4px;border:1px solid #e4e6eb}',
      '.asp-type{border:none;background:transparent;color:#65676b;padding:10px 16px;border-radius:9px;font-size:13px;font-weight:650;cursor:pointer;outline:none!important;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;position:relative;z-index:1;display:inline-flex;align-items:center;justify-content:center;flex:1 1 auto;min-width:120px;transition:background .15s,color .15s,box-shadow .15s}',
      '.asp-type.on{color:#fff;border-color:transparent;box-shadow:0 1px 3px rgba(0,0,0,.14)}',
      '.asp-type:focus,.asp-type:focus-visible{outline:none!important;box-shadow:none}',
      '.asp-type.on:focus,.asp-type.on:focus-visible{box-shadow:0 1px 3px rgba(0,0,0,.14)}',
      '.asp-upload{width:100%;border:1.5px dashed #ccd0d5;background:linear-gradient(180deg,#fafbfc 0%,#f0f2f5 100%);border-radius:12px;padding:28px 16px;text-align:center;cursor:default;box-sizing:border-box;transition:border-color .15s,background .15s}',
      '.asp-upload:hover{border-color:#0084FF;background:#f5f9ff}',
      '.asp-upload-icon{width:40px;height:40px;margin:0 auto 10px;border-radius:12px;background:#fff;border:1px solid #e4e6eb;display:flex;align-items:center;justify-content:center;color:#0084FF;box-shadow:0 1px 2px rgba(0,0,0,.04)}',
      '.asp-upload-icon svg{width:20px;height:20px;display:block}',
      '.asp-upload img,.asp-upload video{max-height:220px;max-width:100%;border-radius:10px;box-shadow:0 2px 8px rgba(0,0,0,.08)}',
      '.asp-pick{display:inline-block;margin-top:14px;border:none;border-radius:10px;padding:11px 18px;font-size:13px;font-weight:700;cursor:pointer;color:#fff;box-shadow:0 1px 2px rgba(0,0,0,.12)}',
      '.asp-pick:disabled,.asp-pick.is-blocked{pointer-events:none!important;opacity:.45;cursor:default}',
      '.asp-pick-hint{color:#65676b;font-size:12px;margin-top:8px;line-height:1.45}',
      '.asp-ta{width:100%;box-sizing:border-box;border-radius:10px;background:#f0f2f5;border:1px solid transparent;color:#050505;padding:12px 14px;font-size:15px;resize:vertical;min-height:110px;line-height:1.45;transition:border-color .15s,background .15s,box-shadow .15s}',
      '.asp-ta:focus{outline:none;background:#fff;border-color:#0084FF;box-shadow:0 0 0 3px rgba(0,132,255,.12)}',
      '.asp-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:0}',
      '.asp-input{width:100%;box-sizing:border-box;border-radius:10px;background:#f0f2f5;border:1px solid transparent;color:#050505;padding:11px 12px;font-size:15px;min-height:46px;transition:border-color .15s,background .15s,box-shadow .15s}',
      '.asp-input:focus{outline:none;background:#fff;border-color:#0084FF;box-shadow:0 0 0 3px rgba(0,132,255,.12)}',
      '.asp-actions{display:flex;flex-direction:column;gap:8px;margin-top:4px}',
      '.asp-submit{width:100%;border:none;border-radius:10px;color:#fff;font-weight:700;font-size:14px;padding:13px 14px;cursor:pointer;min-height:46px;-webkit-tap-highlight-color:transparent;box-shadow:0 1px 2px rgba(0,0,0,.12)}',
      '.asp-submit-outline{background:#fff!important;box-shadow:none}',
      '.asp-submit:disabled{opacity:.5;cursor:not-allowed;box-shadow:none}',
      '.asp-hint{font-size:12px;color:#65676b;text-align:left;margin:0;line-height:1.45;padding:0}',
      '.asp-file-name{font-size:12px;color:#65676b;margin:8px 0 0;word-break:break-all}',
      '@media(max-width:480px){.asp-grid{grid-template-columns:1fr;gap:10px}.asp-title{font-size:16px}.asp-guide{padding:12px;font-size:12px}.asp-upload{padding:22px 12px}.asp-section{padding:14px}.asp-ar-modes{grid-template-columns:1fr}.asp-ar-form{position:static;box-shadow:none}.asp-ar-wrap{padding:4px 0 24px}.asp-ar-hero{padding:14px 16px;margin-bottom:16px}.asp-lightbox-side{max-width:100%}}',
      '@media(min-width:720px){.asp-head{flex-wrap:nowrap;height:auto;min-height:68px;padding:0 20px}.asp-tabs{width:auto;margin-left:auto;overflow:hidden;min-width:380px}.asp-tab{flex:0 0 auto;padding:8px 12px;font-size:12px}.asp-title{font-size:18px}.asp-sub{font-size:13px;-webkit-line-clamp:1}.asp-body{padding:20px}.asp-ta,.asp-input{font-size:14px}.asp-actions{flex-direction:row-reverse}.asp-actions .asp-submit{flex:1}}',
      '.asp-card{display:flex;gap:16px;padding:16px;border-radius:12px;background:#f8f9fa;border:1px solid #e9edef;margin-bottom:12px}',
      '.asp-thumb{width:64px;height:64px;border-radius:8px;background:#e9edef;overflow:hidden;flex-shrink:0}',
      '.asp-thumb img,.asp-thumb video{width:100%;height:100%;object-fit:cover}',
      '.asp-del{margin-left:auto;background:none;border:none;color:#ef4444;cursor:pointer;padding:8px;border-radius:8px}',
      '.asp-del:hover{background:#fef2f2}',
      '.asp-retry{margin-top:8px;border-radius:8px;padding:6px 10px;font-size:12px;font-weight:700;cursor:pointer;background:#fff}',
      '.asp-status{font-size:10px;font-weight:900;text-transform:uppercase;color:#fff;padding:2px 8px;border-radius:4px;display:inline-block;margin-right:6px}',
      '.asp-empty{text-align:center;padding:64px 16px;color:#8696a0}',
      '.asp-badge{font-size:10px;font-weight:900;text-transform:uppercase;color:#fff;padding:2px 8px;border-radius:4px;display:inline-block}',
      '.asp-guide{margin:12px 0 0;border-radius:10px;border:1px solid #e4e6eb;border-left:3px solid #0084FF;background:#f7f8fa;padding:12px 14px;font-size:13px;line-height:1.45;color:#65676b}',
      '.asp-guide-title{font-weight:700;color:#050505;margin:0 0 2px;font-size:13px}',
      '.asp-guide-where{margin:0;color:#65676b}',
      '.asp-guide ul{margin:6px 0 0;padding-left:18px}',
      '.asp-guide li{margin:2px 0}',
      '.asp-guide-formats{font-size:11px;color:#65676b;margin:8px 0 0;display:inline-flex;align-items:center;gap:6px;background:#fff;border:1px solid #e4e6eb;border-radius:999px;padding:4px 10px}',
      '.asp-guide-formats strong{font-weight:700;color:#050505}',
      '.asp-stats{margin-top:8px;border-radius:8px;padding:6px 12px;font-size:12px;font-weight:700;cursor:pointer;background:#fff;border:1px solid #e9edef;color:#54656f}',
      '.asp-stats:hover{border-color:#8696a0}',
      '.asp-eng-modal{position:fixed;inset:0;z-index:2147482100;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;padding:16px}',
      '.asp-eng-box{background:#fff;border-radius:16px;max-width:520px;width:100%;max-height:90vh;overflow:auto;padding:20px;box-shadow:0 20px 50px rgba(0,0,0,.2)}',
      '.asp-eng-title{font-size:18px;font-weight:800;margin:0 0 4px;color:#111b21}',
      '.asp-eng-sub{font-size:12px;color:#8696a0;margin:0 0 16px}',
      '.asp-eng-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:16px}',
      '.asp-eng-card{border:1px solid #e9edef;border-radius:12px;padding:14px;background:#f8f9fa;text-align:center}',
      '.asp-eng-num{font-size:28px;font-weight:800;color:#111b21}',
      '.asp-eng-lbl{font-size:11px;font-weight:700;text-transform:uppercase;color:#8696a0;margin-top:4px}',
      '.asp-eng-section{margin:20px 0 0;padding-top:16px;border-top:1px solid #e9edef}',
      '.asp-eng-section h4{margin:0 0 10px;font-size:13px;font-weight:800;text-transform:uppercase;letter-spacing:.06em;color:#54656f}',
      '.asp-eng-comment{border-bottom:1px solid #f0f2f5;padding:10px 0;font-size:13px;color:#111b21}',
      '.asp-eng-user{font-weight:700;color:#E4405F;font-size:12px}',
      '.asp-rule{border:1px solid #e9edef;border-radius:12px;padding:12px;margin-bottom:10px;background:#fafbfc}',
      '.asp-rule-trigger{font-size:12px;font-weight:700;color:#111b21;margin:0 0 4px}',
      '.asp-rule-reply{font-size:12px;color:#54656f;margin:0;white-space:pre-wrap;line-height:1.45}',
      '.asp-rule-actions{display:flex;gap:8px;margin-top:10px;flex-wrap:wrap}',
      '.asp-rule-btn{border:1px solid #e9edef;background:#fff;border-radius:8px;padding:5px 10px;font-size:11px;font-weight:700;cursor:pointer;color:#54656f}',
      '.asp-rule-btn.danger{color:#ef4444;border-color:#fecaca}',
      '.asp-rule-btn.on{color:#25d366;border-color:#bbf7d0}',
      '.asp-eng-label{display:block;font-size:11px;font-weight:800;text-transform:uppercase;color:#8696a0;margin:0 0 6px}',
      '.asp-eng-input,.asp-eng-textarea{width:100%;box-sizing:border-box;border:1px solid #e9edef;border-radius:10px;padding:10px 12px;font-size:13px;margin-bottom:10px}',
      '.asp-eng-textarea{min-height:72px;resize:vertical}',
      '.asp-eng-save{width:100%;border:none;border-radius:10px;padding:12px;font-weight:700;cursor:pointer;color:#fff;margin-top:4px}',
      '.asp-eng-close{margin-top:16px;width:100%;border:none;border-radius:10px;padding:12px;font-weight:700;cursor:pointer;background:#f0f2f5;color:#54656f}',
      '.asp-eng-hint{font-size:11px;color:#8696a0;line-height:1.45;margin:0 0 12px}',
      '.asp-ar-wrap{max-width:1100px;margin:0 auto;padding:8px 16px 32px}',
      '.asp-ar-hero{border-radius:16px;padding:20px 24px;margin-bottom:24px;background:linear-gradient(135deg,#f8f9fa 0%,#fff 100%);border:1px solid #e9edef}',
      '.asp-ar-hero h3{margin:0 0 6px;font-size:20px;font-weight:800;color:#111b21}',
      '.asp-ar-hero p{margin:0;font-size:13px;color:#54656f;line-height:1.5}',
      '.asp-ar-stats{display:flex;gap:12px;margin-top:14px;flex-wrap:wrap}',
      '.asp-ar-stat{background:#fff;border:1px solid #e9edef;border-radius:10px;padding:10px 16px;font-size:12px;color:#54656f}',
      '.asp-ar-stat strong{color:#111b21;font-size:18px;display:block}',
      '.asp-ar-layout{display:grid;grid-template-columns:1fr 380px;gap:24px;align-items:start}',
      '@media(max-width:900px){.asp-ar-layout{grid-template-columns:1fr}}',
      '.asp-ar-list h4,.asp-ar-form h4{margin:0 0 14px;font-size:12px;font-weight:900;text-transform:uppercase;letter-spacing:.08em;color:#8696a0}',
      '.asp-ar-empty{text-align:center;padding:48px 24px;border:2px dashed #e9edef;border-radius:16px;color:#8696a0;font-size:14px}',
      '.asp-ar-rule{border:1px solid #e9edef;border-radius:14px;padding:16px;margin-bottom:12px;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.04)}',
      '.asp-ar-rule.editing{border-color:#0084FF;box-shadow:0 0 0 2px rgba(0,132,255,.15)}',
      '.asp-ar-rule-head{display:flex;align-items:center;gap:8px;margin-bottom:10px}',
      '.asp-ar-rule-badge{font-size:10px;font-weight:800;text-transform:uppercase;padding:3px 8px;border-radius:6px}',
      '.asp-ar-rule-badge.on{background:#dcfce7;color:#166534}',
      '.asp-ar-rule-badge.off{background:#f3f4f6;color:#6b7280}',
      '.asp-ar-trigger{font-size:14px;font-weight:700;color:#111b21;margin:0 0 8px}',
      '.asp-ar-reply{font-size:13px;color:#54656f;margin:0;white-space:pre-wrap;line-height:1.5;background:#f8f9fa;border-radius:10px;padding:12px}',
      '.asp-ar-form{position:sticky;top:16px;border:1px solid #e9edef;border-radius:16px;padding:20px;background:#fff;box-shadow:0 4px 20px rgba(0,0,0,.06)}',
      '.asp-ar-form .asp-eng-label{margin-top:12px}',
      '.asp-ar-form .asp-eng-label:first-child{margin-top:0}',
      '.asp-ar-save{width:100%;border:none;border-radius:12px;padding:14px;font-weight:700;font-size:14px;cursor:pointer;color:#fff;margin-top:8px}',
      '.asp-ar-link{color:inherit;font-weight:700;text-decoration:underline;cursor:pointer;background:none;border:none;padding:0;font-size:inherit}',
      '.asp-ar-modes{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:16px}',
      '.asp-ar-mode{border:2px solid #e9edef;border-radius:12px;padding:12px 14px;background:#fff;cursor:pointer;text-align:left;transition:border-color .15s,background .15s}',
      '.asp-ar-mode.on{border-color:currentColor;background:#f8fafc}',
      '.asp-ar-mode-title{font-size:13px;font-weight:800;color:#111b21;margin:0 0 4px}',
      '.asp-ar-mode-desc{font-size:11px;color:#8696a0;margin:0;line-height:1.4}',
      '.asp-ar-type-badge{font-size:10px;font-weight:800;text-transform:uppercase;padding:3px 8px;border-radius:6px;background:#eff6ff;color:#1d4ed8;margin-right:6px}',
      '.asp-ar-type-badge.any{background:#fef3c7;color:#b45309}',
      '.asp-ar-keywords-wrap{margin-bottom:4px}',
      '.asp-ar-keywords-wrap.hidden{display:none}',
      '.asp-ar-kw-list{display:flex;flex-direction:column;gap:8px;margin-bottom:10px}',
      '.asp-ar-kw-row{display:flex;gap:8px;align-items:center}',
      '.asp-ar-kw-row .asp-eng-input{margin-bottom:0;flex:1}',
      '.asp-ar-kw-del{flex-shrink:0;width:36px;height:36px;border:1px solid #fecaca;background:#fff;color:#ef4444;border-radius:10px;cursor:pointer;font-size:14px;font-weight:700}',
      '.asp-ar-kw-del:hover{background:#fef2f2}',
      '.asp-ar-kw-add{width:100%;border:2px dashed #d1d7db;background:#f8f9fa;border-radius:10px;padding:10px;font-size:12px;font-weight:700;cursor:pointer;margin-bottom:4px}',
      '.asp-ar-kw-add:hover{border-color:#8696a0;background:#fff}',
      '.asp-ar-order{display:flex;align-items:center;gap:6px;margin-left:auto}',
      '.asp-ar-order-num{font-size:11px;font-weight:800;color:#8696a0;min-width:28px;text-align:center}',
      '.asp-ar-order-btn{width:32px;height:32px;border:1px solid #e9edef;background:#fff;border-radius:8px;cursor:pointer;font-size:14px;color:#54656f}',
      '.asp-ar-order-btn:hover{background:#f8f9fa;border-color:#8696a0}',
      '.asp-ar-order-btn:disabled{opacity:.35;cursor:not-allowed}',
      '.asp-ar-list-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px;flex-wrap:wrap}',
      '.asp-ar-list-head h4{margin:0}',
      '.asp-ar-master{display:inline-flex;align-items:center;gap:8px;border:none;border-radius:12px;padding:10px 16px;font-weight:800;font-size:13px;cursor:pointer;color:#fff;box-shadow:0 2px 8px rgba(0,0,0,.12);transition:transform .12s,opacity .12s,filter .12s}',
      '.asp-ar-master:hover{filter:brightness(1.05);transform:translateY(-1px)}',
      '.asp-ar-master:disabled{opacity:.55;cursor:wait;transform:none}',
      '.asp-ar-master.play{background:linear-gradient(135deg,#16a34a,#15803d)}',
      '.asp-ar-master.pause{background:linear-gradient(135deg,#dc2626,#b91c1c)}',
      '.asp-ar-master-ico{font-size:14px;line-height:1}',
      '.asp-ar-master-banner{display:flex;align-items:center;gap:10px;padding:10px 14px;border-radius:12px;margin-bottom:12px;font-size:12px;font-weight:600;line-height:1.4}',
      '.asp-ar-master-banner.on{background:#ecfdf5;color:#166534;border:1px solid #bbf7d0}',
      '.asp-ar-master-banner.off{background:#fef2f2;color:#991b1b;border:1px solid #fecaca}',
      '@media(max-width:480px){.asp-ar-master{width:100%;justify-content:center}.asp-ar-list-head{flex-direction:column;align-items:stretch}}',
      '.asp-feed{width:100%;max-width:none;margin:0;padding:0 0 40px;box-sizing:border-box}',
      '.asp-body.asp-body-feed{padding-left:0;padding-right:0;padding-top:0}',
      '.asp-month{margin:0 0 18px}',
      '.asp-month:first-child{margin-top:0}',
      '.asp-month-head{display:flex;align-items:baseline;justify-content:space-between;gap:12px;padding:14px 14px 10px;border-bottom:1px solid #efefef;background:#fff}',
      '.asp-month-title{margin:0;font-size:15px;font-weight:700;color:#111b21;text-transform:capitalize}',
      '.asp-month-count{font-size:12px;font-weight:600;color:#8696a0}',
      '.asp-ig-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:2px;width:100%;margin:0;padding:0}',
      '@media(max-width:520px){.asp-ig-grid{gap:1px}}',
      '.asp-ig-cell{position:relative;aspect-ratio:1;background:#f0f2f5;overflow:hidden;cursor:pointer;border:none;padding:0;display:block;width:100%;border-radius:0}',
      '.asp-ig-cell img,.asp-ig-cell video{width:100%;height:100%;object-fit:cover;display:block;pointer-events:none}',
      '.asp-ig-type{position:absolute;top:8px;right:8px;z-index:2;color:#fff;filter:drop-shadow(0 1px 2px rgba(0,0,0,.55));font-size:14px;line-height:1}',
      '.asp-ig-badge{position:absolute;top:8px;left:8px;z-index:2;font-size:9px;font-weight:800;text-transform:uppercase;letter-spacing:.04em;color:#fff;padding:3px 6px;border-radius:4px;background:rgba(0,0,0,.55)}',
      '.asp-ig-badge.live{background:#25d366}',
      '.asp-ig-badge.wait{background:#f59e0b}',
      '.asp-ig-badge.fail{background:#ef4444}',
      '.asp-ig-hover{position:absolute;inset:0;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;gap:18px;opacity:0;transition:opacity .15s ease;z-index:3;color:#fff;font-size:14px;font-weight:700}',
      '.asp-ig-cell:hover .asp-ig-hover,.asp-ig-cell:focus-visible .asp-ig-hover{opacity:1}',
      '.asp-ig-hover span{display:inline-flex;align-items:center;gap:6px}',
      '.asp-lightbox{position:fixed;inset:0;z-index:2147482200;background:rgba(0,0,0,.92);display:flex;align-items:stretch;justify-content:center;padding:0;box-sizing:border-box}',
      '.asp-lightbox-inner{position:relative;width:100%;height:100%;height:100dvh;max-height:100dvh;display:flex;flex-direction:column;background:#111;border-radius:0;overflow:hidden}',
      '.asp-lightbox-media{flex:0 0 auto;max-height:42dvh;min-height:180px;background:#000;display:flex;align-items:center;justify-content:center;position:relative}',
      '.asp-lightbox-media img,.asp-lightbox-media video{max-width:100%;max-height:42dvh;width:auto;height:auto;object-fit:contain}',
      '.asp-lightbox-side{flex:1 1 auto;width:100%;max-width:none;background:#fff;padding:16px 14px calc(16px + env(safe-area-inset-bottom,0px));overflow:auto;-webkit-overflow-scrolling:touch;box-sizing:border-box;min-height:0}',
      '.asp-lightbox-close{position:absolute;top:max(10px,env(safe-area-inset-top,0px));right:12px;z-index:5;border:none;background:rgba(0,0,0,.55);color:#fff;width:40px;height:40px;border-radius:999px;font-size:22px;cursor:pointer;line-height:1}',
      '.asp-lightbox-close:hover{background:rgba(0,0,0,.7)}',
      '.asp-lb-status{display:inline-block;font-size:10px;font-weight:800;text-transform:uppercase;color:#fff;padding:3px 8px;border-radius:4px;margin-right:6px}',
      '.asp-lb-date{font-size:13px;color:#54656f;margin:10px 0 0}',
      '.asp-lb-date strong{display:block;font-size:15px;color:#111b21;margin-bottom:2px}',
      '.asp-lb-stats{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:14px 0;padding:12px 0;border-top:1px solid #e9edef;border-bottom:1px solid #e9edef;font-size:14px;font-weight:700;color:#111b21}',
      '.asp-lb-stats .asp-lb-stat-num{font-size:24px;font-weight:800;display:block;line-height:1.1}',
      '.asp-lb-stats .asp-lb-stat-lbl{font-size:11px;font-weight:700;text-transform:uppercase;color:#8696a0}',
      '.asp-lb-caption{font-size:14px;color:#111b21;line-height:1.5;white-space:pre-wrap;margin:0}',
      '.asp-lb-actions{display:flex;flex-direction:column;gap:8px;margin-top:16px}',
      '.asp-lb-actions .asp-stats,.asp-lb-actions .asp-rule-btn,.asp-lb-actions .asp-retry{width:100%;box-sizing:border-box;min-height:44px;padding:12px;font-size:14px;border-radius:10px;text-align:center}',
      '.asp-lb-engagement{margin-top:16px;padding-top:14px;border-top:1px solid #e9edef}',
      '.asp-lb-engagement h4{margin:0 0 10px;font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:.06em;color:#54656f}',
      '.asp-lb-engagement .asp-eng-comment{border-bottom:1px solid #f0f2f5;padding:10px 0;font-size:13px;color:#111b21}',
      '.asp-lb-engagement .asp-eng-user{font-weight:700;color:#E4405F;font-size:12px}',
      '.asp-lb-engagement-hint{font-size:11px;color:#8696a0;line-height:1.45;margin:12px 0 0}',
      '@media(min-width:800px){.asp-lightbox{align-items:center;padding:16px}.asp-lightbox-inner{flex-direction:row;width:min(960px,100%);height:auto;max-height:92vh;min-height:min(80vh,720px);border-radius:12px}.asp-lightbox-media{flex:1;max-height:none;min-height:min(80vh,720px)}.asp-lightbox-media img,.asp-lightbox-media video{max-height:min(80vh,720px)}.asp-lightbox-side{width:340px;max-width:340px;flex:0 0 340px;padding:20px}.asp-lightbox-close{top:12px;right:16px;background:rgba(255,255,255,.12)}.asp-lb-actions{flex-direction:row;flex-wrap:wrap}.asp-lb-actions .asp-stats,.asp-lb-actions .asp-rule-btn,.asp-lb-actions .asp-retry{width:auto;flex:1 1 auto}}',
    ].join('');
    document.head.appendChild(st);
  }

  function root() {
    var el = document.getElementById(ROOT_ID);
    if (!el) {
      el = document.createElement('div');
      el.id = ROOT_ID;
      el.style.display = 'none';
      document.body.appendChild(el);
    }
    return el;
  }

  function revokePreview() {
    if (state.mediaPreview && state.mediaPreview.indexOf('blob:') === 0) {
      try { URL.revokeObjectURL(state.mediaPreview); } catch (e) {}
    }
  }

  /** Panel React gemelo / otros inputs file de la app; en página pública los desactivamos. */
  function suppressReactTwin() {
    try {
      var all = document.body ? document.body.querySelectorAll('div') : [];
      for (var i = 0; i < all.length; i++) {
        var n = all[i];
        if (!n || n.id === ROOT_ID) continue;
        if (n.closest && n.closest('#' + ROOT_ID)) continue;
        if (n.getAttribute('data-apli-react-publish-suppressed') === '1') continue;
        var cls = String(n.className || '');
        var looksFull = cls.indexOf('inset-0') !== -1 || cls.indexOf('absolute') !== -1;
        if (!looksFull) continue;
        if (!n.querySelector('input[type="file"]')) continue;
        var txt = n.textContent || '';
        if (txt.indexOf('Programar en') === -1) continue;
        n.setAttribute('data-apli-react-publish-suppressed', '1');
        n.style.setProperty('display', 'none', 'important');
        n.style.setProperty('pointer-events', 'none', 'important');
        n.style.setProperty('visibility', 'hidden', 'important');
        n.querySelectorAll('input[type="file"]').forEach(function (f) {
          try {
            f.disabled = true;
            if (f.parentNode) f.parentNode.removeChild(f);
          } catch (e2) {}
        });
      }
    } catch (e) {}
  }

  function neutralizeForeignFileInputs() {
    try {
      document.querySelectorAll('input[type="file"]').forEach(function (f) {
        if (!f || f.getAttribute('data-asp-temp') === '1') return;
        try {
          if (f.parentNode) f.parentNode.removeChild(f);
        } catch (e2) {
          try {
            f.disabled = true;
            f.style.pointerEvents = 'none';
            f.removeAttribute('id');
          } catch (e3) {}
        }
      });
    } catch (e) {}
  }

  // Bloqueo global v10: ningún file dialog mientras el panel está abierto (salvo Elegir archivo).
  (function installFileClickGuard() {
    var prev = HTMLInputElement.prototype.click;
    HTMLInputElement.prototype.click = function () {
      if (String(this.type || '').toLowerCase() === 'file') {
        try {
          if (window.__apliAspState && window.__apliAspState.open && !window.__apliAspState.allowFilePick) {
            return;
          }
        } catch (e) {}
      }
      return prev.apply(this, arguments);
    };
    if (typeof window.showOpenFilePicker === 'function' && !window.__apliAspSopGuardV10) {
      window.__apliAspSopGuardV10 = true;
      var _sop = window.showOpenFilePicker.bind(window);
      window.showOpenFilePicker = function () {
        try {
          if (window.__apliAspState && window.__apliAspState.open && !window.__apliAspState.allowFilePick) {
            return Promise.reject(new DOMException('Aborted', 'AbortError'));
          }
        } catch (e) {}
        return _sop.apply(window, arguments);
      };
    }
    if (!window.__apliAspPointerGuardV10) {
      window.__apliAspPointerGuardV10 = true;
      function blockForeignFileEvent(e) {
        try {
          if (!window.__apliAspState || !window.__apliAspState.open || window.__apliAspState.allowFilePick) return;
          var t = e.target;
          if (!t) return;
          if (String(t.type || '').toLowerCase() === 'file' && t.getAttribute('data-asp-temp') !== '1') {
            e.preventDefault();
            e.stopPropagation();
            if (e.stopImmediatePropagation) e.stopImmediatePropagation();
            return;
          }
          var label = t.closest ? t.closest('label') : null;
          if (label) {
            var control = label.control || (label.htmlFor && document.getElementById(label.htmlFor));
            if (control && String(control.type || '').toLowerCase() === 'file') {
              e.preventDefault();
              e.stopPropagation();
              if (e.stopImmediatePropagation) e.stopImmediatePropagation();
            }
          }
        } catch (err) {}
      }
      document.addEventListener('pointerdown', blockForeignFileEvent, true);
      document.addEventListener('mousedown', blockForeignFileEvent, true);
      document.addEventListener('click', blockForeignFileEvent, true);
      document.addEventListener('touchstart', blockForeignFileEvent, { capture: true, passive: false });
    }
  })();
  window.__apliAspState = state;

  function armPickLater(ms) {
    state.pickReady = false;
    state.allowFilePick = false;
    state.blockPickUntil = Date.now() + (ms || 1500);
    if (state.pickUnlockTimer) clearTimeout(state.pickUnlockTimer);
    state.pickUnlockTimer = setTimeout(function () {
      state.blockPickUntil = 0;
      state.pickReady = true;
      if (state.open && state.tab === 'compose') render();
    }, ms || 1500);
  }

  function openFilePickerTrusted() {
    if (!state.pickReady) return;
    if (state.blockPickUntil && Date.now() < state.blockPickUntil) return;
    var input = document.createElement('input');
    input.type = 'file';
    input.accept = acceptForType(state.postType);
    input.setAttribute('data-asp-temp', '1');
    input.style.cssText = 'position:fixed;left:-10000px;top:0;width:0;height:0;opacity:0;pointer-events:none';
    input.onchange = function () {
      var f = input.files && input.files[0];
      state.allowFilePick = false;
      try {
        if (input.parentNode) input.parentNode.removeChild(input);
      } catch (e) {}
      revokePreview();
      if (!f) {
        state.mediaFile = null;
        state.mediaPreview = '';
        render();
        return;
      }
      state.mediaFile = f;
      state.mediaPreview = URL.createObjectURL(f);
      render();
    };
    document.body.appendChild(input);
    state.allowFilePick = true;
    try {
      input.click();
    } finally {
      setTimeout(function () {
        state.allowFilePick = false;
      }, 0);
    }
    setTimeout(function () {
      try {
        if (input.parentNode) input.parentNode.removeChild(input);
      } catch (e) {}
    }, 60000);
  }

  async function submitPost(publishNow) {
    if (!state.mediaFile) {
      window.alert('Selecciona una imagen o video para publicar.');
      return;
    }
    var scheduledAt;
    if (publishNow) {
      scheduledAt = new Date().toISOString();
    } else {
      if (!state.scheduledDate || !state.scheduledTime) {
        window.alert('Indica fecha y hora de publicación, o usa "Publicar ahora".');
        return;
      }
      scheduledAt = new Date(state.scheduledDate + 'T' + state.scheduledTime).toISOString();
      if (isNaN(new Date(scheduledAt).getTime())) {
        window.alert('Fecha u hora inválida.');
        return;
      }
      if (new Date(scheduledAt).getTime() <= Date.now()) {
        window.alert('La fecha programada debe ser futura. Usa "Publicar ahora" para publicar de inmediato.');
        return;
      }
    }
    state.saving = true;
    render();
    try {
      var tokenBlock = await checkInstagramReady();
      if (tokenBlock) {
        window.alert(tokenBlock);
        return;
      }
      var mediaUrl = await uploadMediaFile(state.mediaFile);
      var saved = await createPostOnApi({
        channel: state.channel,
        postType: state.postType,
        caption: (state.caption || '').trim(),
        mediaName: state.mediaFile.name,
        mediaUrl: mediaUrl,
        scheduledAt: scheduledAt,
      });
      state.posts = await loadPostsFromApi(state.channel);
      state.caption = '';
      revokePreview();
      state.mediaFile = null;
      state.mediaPreview = '';
      state.scheduledDate = '';
      state.scheduledTime = '';
      state.tab = 'scheduled';
      render();
      if (saved && saved.status === 'published') {
        window.alert('Publicado en Instagram.\n\nRevisa tu perfil en unos segundos.');
      } else if (saved && saved.status === 'failed') {
        alertPublishError(saved.publishError || 'Error desconocido');
      } else if (publishNow) {
        window.alert('Enviado. Si no aparece al instante, revisa Programadas en unos minutos.');
      } else {
        window.alert('Programado para ' + fmt(scheduledAt) + '.\n\nSe publicará automáticamente en Instagram a esa hora.');
      }
    } catch (e) {
      window.alert((e && e.message) || 'No se pudo guardar la publicación.');
    } finally {
      state.saving = false;
      render();
    }
  }

  function schedule() { submitPost(false); }
  function publishNow() { submitPost(true); }

  async function retryPost(id) {
    try {
      var tokenBlock = await checkInstagramReady();
      if (tokenBlock) {
        window.alert(tokenBlock);
        return;
      }
      var res = await fetch(API_BASE + '/social-publish/posts/' + encodeURIComponent(id) + '/retry?channel=' + encodeURIComponent(state.channel), {
        method: 'POST',
        headers: getAuthHeaders(false),
      });
      var data = await res.json().catch(function () { return {}; });
      if (!res.ok) throw new Error(data.error || 'Error al reintentar');
      state.posts = await loadPostsFromApi(state.channel);
      render();
      if (data.post && data.post.status === 'published') {
        window.alert('Publicado en Instagram.\n\nRevisa tu perfil en unos segundos.');
      } else if (data.post && data.post.status === 'failed') {
        alertPublishError(data.post.publishError || data.message);
      }
    } catch (e) {
      window.alert((e && e.message) || 'Error al reintentar');
    }
  }

  function postIsLiveOnNetwork(p) {
    return p.status === 'published' || Boolean(String(p.publishedMediaId || '').trim());
  }

  function postStatusMeta(p) {
    if (postIsLiveOnNetwork(p)) return { text: 'Publicado', color: '#25d366', kind: 'live' };
    if (p.status === 'failed') return { text: 'Falló', color: '#ef4444', kind: 'fail' };
    if (p.status === 'publishing') return { text: 'Publicando…', color: '#f59e0b', kind: 'wait' };
    return { text: 'Programado', color: '#8696a0', kind: 'wait' };
  }

  function postDateIso(p) {
    return String(p.publishedAt || p.scheduledAt || p.createdAt || '').trim();
  }

  function monthKeyFromIso(iso) {
    var d = new Date(iso);
    if (Number.isNaN(d.getTime())) return 'unknown';
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
  }

  function monthLabelFromKey(key) {
    if (key === 'unknown') return 'Sin fecha';
    var parts = String(key).split('-');
    var y = parseInt(parts[0], 10);
    var m = parseInt(parts[1], 10) - 1;
    try {
      return new Date(y, m, 1).toLocaleDateString('es-PE', { month: 'long', year: 'numeric' });
    } catch (e) {
      return key;
    }
  }

  function fmtDateOnly(iso) {
    try {
      return new Date(iso).toLocaleDateString('es-PE', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });
    } catch (e) {
      return iso || '';
    }
  }

  function fmtTimeOnly(iso) {
    try {
      return new Date(iso).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });
    } catch (e) {
      return '';
    }
  }

  function typeIcon(postType) {
    var t = String(postType || '').toLowerCase();
    if (t === 'reel' || t === 'video') return '▶';
    if (t === 'carousel') return '⧉';
    return '';
  }

  function groupPostsByMonth(posts) {
    var map = {};
    (posts || []).forEach(function (p) {
      var key = monthKeyFromIso(postDateIso(p));
      if (!map[key]) map[key] = [];
      map[key].push(p);
    });
    Object.keys(map).forEach(function (k) {
      map[k].sort(function (a, b) {
        return new Date(postDateIso(b)).getTime() - new Date(postDateIso(a)).getTime();
      });
    });
    return Object.keys(map)
      .sort(function (a, b) {
        if (a === 'unknown') return 1;
        if (b === 'unknown') return -1;
        return a < b ? 1 : a > b ? -1 : 0;
      })
      .map(function (key) {
        return { key: key, label: monthLabelFromKey(key), posts: map[key] };
      });
  }

  function statsForPost(id) {
    return state.postStats[id] || null;
  }

  function formatStatNum(n) {
    if (n == null || n === '') return '—';
    var v = Number(n);
    if (!Number.isFinite(v)) return '—';
    if (v >= 1000000) return (v / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
    if (v >= 1000) return (v / 1000).toFixed(1).replace(/\.0$/, '') + 'K';
    return String(Math.round(v));
  }

  async function fetchPostStats(id) {
    if (!id) return null;
    if (state.postStats[id] && state.postStats[id].loaded) return state.postStats[id];
    state.postStats[id] = Object.assign({}, state.postStats[id] || {}, { loading: true });
    try {
      var res = await fetch(
        API_BASE +
          '/social-publish/posts/' +
          encodeURIComponent(id) +
          '/engagement?channel=' +
          encodeURIComponent(state.channel),
        { headers: getAuthHeaders(false) }
      );
      var data = await res.json().catch(function () {
        return {};
      });
      if (!res.ok) {
        state.postStats[id] = {
          likesCount: null,
          commentsCount: null,
          loaded: true,
          loading: false,
          error: true,
        };
        return state.postStats[id];
      }
      var stats = data.stats || data || {};
      state.postStats[id] = {
        likesCount: stats.likesCount != null ? stats.likesCount : 0,
        commentsCount: stats.commentsCount != null ? stats.commentsCount : 0,
        recentComments: stats.recentComments || [],
        loaded: true,
        loading: false,
      };
      return state.postStats[id];
    } catch (e) {
      state.postStats[id] = {
        likesCount: null,
        commentsCount: null,
        loaded: true,
        loading: false,
        error: true,
      };
      return state.postStats[id];
    }
  }

  function prefetchVisiblePostStats() {
    var live = (state.posts || []).filter(postIsLiveOnNetwork).slice(0, 24);
    live.forEach(function (p) {
      if (state.postStats[p.id] && state.postStats[p.id].loaded) return;
      fetchPostStats(p.id).then(function () {
        if (!state.open || state.tab !== 'scheduled') return;
        var cell = document.querySelector('[data-post-open="' + p.id + '"]');
        if (!cell) return;
        var hover = cell.querySelector('.asp-ig-hover');
        if (!hover) return;
        var st = statsForPost(p.id);
        hover.innerHTML =
          '<span>♥ ' +
          formatStatNum(st && st.likesCount) +
          '</span><span>💬 ' +
          formatStatNum(st && st.commentsCount) +
          '</span>';
      });
    });
  }

  function closePostLightbox() {
    var m = document.getElementById('asp-post-lightbox');
    if (m) m.remove();
  }

  function showPostLightbox(postId) {
    var post = state.posts.find(function (p) {
      return p.id === postId;
    });
    if (!post) return;
    closePostLightbox();
    closeEngagementPanel();
    var meta = CHANNEL_META[state.channel] || CHANNEL_META.instagram;
    var st = postStatusMeta(post);
    var iso = postDateIso(post);
    var thumbUrl = post.mediaPreviewUrl || post.mediaUrl || '';
    var isImage = post.postType === 'image' || post.postType === 'post';
    var stats = statsForPost(post.id);
    var mediaHtml = thumbUrl
      ? isImage
        ? '<img src="' + thumbUrl + '" alt="">'
        : '<video src="' + thumbUrl + '" controls autoplay playsinline></video>'
      : '<div style="color:#8696a0;padding:40px;text-align:center">Sin vista previa</div>';

    var wrap = document.createElement('div');
    wrap.id = 'asp-post-lightbox';
    wrap.className = 'asp-lightbox';
    wrap.innerHTML =
      '<div class="asp-lightbox-inner">' +
      '<button type="button" class="asp-lightbox-close" aria-label="Cerrar">×</button>' +
      '<div class="asp-lightbox-media">' +
      mediaHtml +
      '</div>' +
      '<div class="asp-lightbox-side">' +
      '<div><span class="asp-lb-status" style="background:' +
      st.color +
      '">' +
      st.text +
      '</span>' +
      '<span class="asp-badge" style="background:' +
      meta.color +
      '">' +
      String(post.postType || 'post').toUpperCase() +
      '</span></div>' +
      '<div class="asp-lb-date"><strong>' +
      escapeHtml(fmtDateOnly(iso)) +
      '</strong>Hora: ' +
      escapeHtml(fmtTimeOnly(iso)) +
      '</div>' +
      '<div class="asp-lb-stats" id="asp-lb-stats">' +
      '<div><span class="asp-lb-stat-num" id="asp-lb-likes-n">' +
      formatStatNum(stats && stats.likesCount) +
      '</span><span class="asp-lb-stat-lbl">Me gusta</span></div>' +
      '<div><span class="asp-lb-stat-num" id="asp-lb-comments-n">' +
      formatStatNum(stats && stats.commentsCount) +
      '</span><span class="asp-lb-stat-lbl">Comentarios</span></div>' +
      '</div>' +
      '<p class="asp-lb-caption">' +
      escapeHtml(post.caption || post.mediaName || '') +
      '</p>' +
      '<div class="asp-lb-engagement" id="asp-lb-engagement" hidden></div>' +
      '<div class="asp-lb-actions">' +
      (postIsLiveOnNetwork(post)
        ? '<button type="button" class="asp-stats" id="asp-lb-comments" style="border-color:' +
          meta.color +
          ';color:' +
          meta.color +
          '">Ver comentarios</button>'
        : '') +
      (post.status === 'failed' && !postIsLiveOnNetwork(post)
        ? '<button type="button" class="asp-retry" id="asp-lb-retry" style="border:1px solid ' +
          meta.color +
          ';color:' +
          meta.color +
          '">Reintentar</button>'
        : '') +
      '<button type="button" class="asp-rule-btn danger" id="asp-lb-del">Eliminar</button>' +
      '</div></div></div>';

    wrap.onclick = function (e) {
      if (e.target === wrap) closePostLightbox();
    };
    wrap.querySelector('.asp-lightbox-close').onclick = closePostLightbox;
    var commentsBtn = wrap.querySelector('#asp-lb-comments');
    if (commentsBtn) {
      commentsBtn.onclick = function () {
        var panel = document.getElementById('asp-lb-engagement');
        if (panel && !panel.hidden && panel.getAttribute('data-loaded') === '1') {
          panel.hidden = true;
          commentsBtn.textContent = 'Ver comentarios';
          return;
        }
        openPostEngagement(post.id, true);
      };
    }
    var retryBtn = wrap.querySelector('#asp-lb-retry');
    if (retryBtn) {
      retryBtn.onclick = function () {
        closePostLightbox();
        retryPost(post.id);
      };
    }
    var delBtn = wrap.querySelector('#asp-lb-del');
    if (delBtn) {
      delBtn.onclick = function () {
        if (!window.confirm('¿Eliminar esta publicación de la lista?')) return;
        closePostLightbox();
        removePost(post.id);
      };
    }
    document.body.appendChild(wrap);

    if (postIsLiveOnNetwork(post)) {
      fetchPostStats(post.id).then(function (s) {
        if (!s) return;
        var likesN = document.getElementById('asp-lb-likes-n');
        var commentsN = document.getElementById('asp-lb-comments-n');
        if (likesN) likesN.textContent = formatStatNum(s.likesCount);
        if (commentsN) commentsN.textContent = formatStatNum(s.commentsCount);
      });
    }
  }

  function renderScheduledFeed(meta) {
    if (!state.posts.length) {
      return (
        '<div class="asp-empty"><p>No hay publicaciones todavia</p><button type="button" id="asp-goto-compose" style="margin-top:16px;background:none;border:none;color:' +
        meta.color +
        ';font-weight:600;cursor:pointer">Crear la primera</button></div>'
      );
    }
    var groups = groupPostsByMonth(state.posts);
    var html = '<div class="asp-feed">';
    groups.forEach(function (g) {
      var publishedInMonth = g.posts.filter(postIsLiveOnNetwork).length;
      html +=
        '<section class="asp-month"><div class="asp-month-head"><h3 class="asp-month-title">' +
        escapeHtml(g.label) +
        '</h3><span class="asp-month-count">' +
        g.posts.length +
        (g.posts.length === 1 ? ' publicacion' : ' publicaciones') +
        (publishedInMonth
          ? ' · ' + publishedInMonth + (publishedInMonth === 1 ? ' publicada' : ' publicadas')
          : '') +
        '</span></div><div class="asp-ig-grid">';
      g.posts.forEach(function (p) {
        var thumbUrl = p.mediaPreviewUrl || p.mediaUrl || '';
        var isImage = p.postType === 'image' || p.postType === 'post';
        var thumb = thumbUrl
          ? isImage
            ? '<img src="' + thumbUrl + '" alt="">'
            : '<video src="' + thumbUrl + '" muted playsinline preload="metadata"></video>'
          : '<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;color:#8696a0;font-size:12px">Sin media</div>';
        var st = postStatusMeta(p);
        var stats = statsForPost(p.id);
        var icon = typeIcon(p.postType);
        html +=
          '<button type="button" class="asp-ig-cell" data-post-open="' +
          p.id +
          '" title="' +
          escapeHtml(st.text + ' · ' + fmt(postDateIso(p))) +
          '">' +
          thumb +
          '<span class="asp-ig-badge ' +
          st.kind +
          '">' +
          st.text +
          '</span>' +
          (icon ? '<span class="asp-ig-type" aria-hidden="true">' + icon + '</span>' : '') +
          '<span class="asp-ig-hover"><span>♥ ' +
          formatStatNum(stats && stats.likesCount) +
          '</span><span>💬 ' +
          formatStatNum(stats && stats.commentsCount) +
          '</span></span></button>';
      });
      html += '</div></section>';
    });
    html += '</div>';
    return html;
  }

  async function removePost(id) {
    try {
      await deletePostOnApi(id, state.channel);
      state.posts = await loadPostsFromApi(state.channel);
      savePosts(state.channel, state.posts);
      render();
    } catch (e) {
      window.alert((e && e.message) || 'No se pudo eliminar.');
    }
  }

  async function loadAutoRepliesFromApi() {
    if (state.channel !== 'instagram' && state.channel !== 'messenger') {
      state.autoReplyRules = [];
      state.autoReplyPublishedCount = 0;
      state.autoReplyMasterEnabled = true;
      return;
    }
    state.autoReplyLoading = true;
    try {
      var res = await fetch(
        API_BASE + '/social-publish/auto-replies?channel=' + encodeURIComponent(state.channel),
        { headers: getAuthHeaders(false) }
      );
      var data = await res.json().catch(function () {
        return {};
      });
      if (!res.ok) throw new Error(data.error || 'No se pudieron cargar las reglas');
      state.autoReplyRules = Array.isArray(data.rules) ? data.rules : [];
      state.autoReplyPublishedCount = Number(data.publishedPostsCount) || 0;
      state.autoReplyMasterEnabled = data.masterEnabled !== false;
    } catch (e) {
      console.warn('[auto-replies] load failed', e);
      state.autoReplyRules = [];
      state.autoReplyPublishedCount = 0;
      state.autoReplyMasterEnabled = true;
    } finally {
      state.autoReplyLoading = false;
    }
  }

  async function toggleAutoReplyMaster() {
    if (state.autoReplyMasterBusy) return;
    var next = !state.autoReplyMasterEnabled;
    state.autoReplyMasterBusy = true;
    render();
    try {
      var res = await fetch(API_BASE + '/social-publish/auto-replies/master', {
        method: 'PUT',
        headers: getAuthHeaders(true),
        body: JSON.stringify({ channel: state.channel, enabled: next }),
      });
      var data = await res.json().catch(function () {
        return {};
      });
      if (!res.ok) throw new Error(data.error || 'No se pudo actualizar');
      state.autoReplyMasterEnabled = data.masterEnabled !== false;
      await loadAutoRepliesFromApi();
      render();
    } catch (e) {
      window.alert((e && e.message) || 'Error al actualizar el interruptor');
      state.autoReplyMasterBusy = false;
      render();
    } finally {
      state.autoReplyMasterBusy = false;
    }
  }

  function escapeHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function ruleMatchType(r) {
    return r && r.matchType === 'any' ? 'any' : 'keywords';
  }

  function escapeAttr(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/</g, '&lt;');
  }

  function parseTriggerParts(trigger) {
    return String(trigger || '')
      .split(/[\n,;|]+/)
      .map(function (s) {
        return s.trim();
      })
      .filter(Boolean);
  }

  function ruleTriggerLabel(r) {
    if (ruleMatchType(r) === 'any') return 'Cualquier comentario entrante';
    var parts = parseTriggerParts(r.trigger);
    if (!parts.length) return 'Palabras clave';
    if (parts.length === 1) return 'Si comentan: «' + escapeHtml(parts[0]) + '»';
    return (
      'Si comentan: ' +
      parts
        .map(function (p) {
          return '«' + escapeHtml(p) + '»';
        })
        .join(' <span style="color:#8696a0;font-weight:400">o</span> ')
    );
  }

  function collectKeywordInputsFromForm(el) {
    if (!el) return;
    var inputs = el.querySelectorAll('.asp-ar-kw-input');
    if (!inputs.length) return;
    state.autoReplyKeywords = Array.prototype.map.call(inputs, function (inp) {
      return inp.value;
    });
  }

  function renderKeywordBoxes(color) {
    var kws =
      state.autoReplyKeywords && state.autoReplyKeywords.length ? state.autoReplyKeywords : [''];
    return (
      '<div class="asp-ar-kw-list" id="asp-ar-kw-list">' +
      kws
        .map(function (kw, idx) {
          return (
            '<div class="asp-ar-kw-row">' +
            '<input class="asp-eng-input asp-ar-kw-input" type="text" value="' +
            escapeAttr(kw) +
            '" placeholder="Palabra o frase ' +
            (idx + 1) +
            ' — Ej: Hola, quiero información">' +
            (kws.length > 1
              ? '<button type="button" class="asp-ar-kw-del" data-kw-del="' + idx + '" title="Quitar">✕</button>'
              : '') +
            '</div>'
          );
        })
        .join('') +
      '</div>' +
      '<button type="button" class="asp-ar-kw-add" data-kw-add style="border-color:' +
      color +
      ';color:' +
      color +
      '">+ Agregar palabra clave</button>'
    );
  }

  function startEditAutoReply(ruleId) {
    var rule = state.autoReplyRules.find(function (r) {
      return r.id === ruleId;
    });
    if (!rule) return;
    state.autoReplyEditingId = rule.id;
    state.autoReplyMatchType = ruleMatchType(rule);
    state.autoReplyKeywords =
      state.autoReplyMatchType === 'keywords'
        ? (function () {
            var parts = parseTriggerParts(rule.trigger);
            return parts.length ? parts : [''];
          })()
        : [''];
    state.autoReplyEditReply = rule.replyMessage || '';
    state.autoReplyMentionUser = rule.mentionUser !== false;
    render();
    var form = document.querySelector('.asp-ar-form');
    if (form) form.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function cancelEditAutoReply() {
    state.autoReplyEditingId = null;
    state.autoReplyEditReply = '';
    state.autoReplyKeywords = [''];
    state.autoReplyMatchType = 'keywords';
    state.autoReplyMentionUser = true;
    render();
  }

  async function saveAutoReplyOrder() {
    var res = await fetch(API_BASE + '/social-publish/auto-replies/reorder', {
      method: 'PUT',
      headers: getAuthHeaders(true),
      body: JSON.stringify({
        channel: state.channel,
        ruleIds: state.autoReplyRules.map(function (r) {
          return r.id;
        }),
      }),
    });
    var data = await res.json().catch(function () {
      return {};
    });
    if (!res.ok) throw new Error(data.error || 'No se pudo guardar el orden');
    if (Array.isArray(data.rules)) state.autoReplyRules = data.rules;
  }

  async function moveAutoReplyRule(ruleId, direction) {
    var idx = state.autoReplyRules.findIndex(function (r) {
      return r.id === ruleId;
    });
    if (idx < 0) return;
    var next = direction === 'up' ? idx - 1 : idx + 1;
    if (next < 0 || next >= state.autoReplyRules.length) return;
    var copy = state.autoReplyRules.slice();
    var tmp = copy[idx];
    copy[idx] = copy[next];
    copy[next] = tmp;
    state.autoReplyRules = copy;
    render();
    try {
      await saveAutoReplyOrder();
    } catch (e) {
      await loadAutoRepliesFromApi();
      render();
      window.alert((e && e.message) || 'No se pudo cambiar el orden');
    }
  }

  function renderAutoReplyRulesList(color) {
    if (state.autoReplyLoading) {
      return '<div class="asp-ar-empty">Cargando reglas...</div>';
    }
    if (!state.autoReplyRules.length) {
      return '<div class="asp-ar-empty">Aún no tienes respuestas automáticas.<br>Crea la primera en el formulario de la derecha.</div>';
    }
    return state.autoReplyRules
      .map(function (r, index) {
        var type = ruleMatchType(r);
        var total = state.autoReplyRules.length;
        return (
          '<div class="asp-ar-rule' +
          (state.autoReplyEditingId === r.id ? ' editing' : '') +
          '" data-ar-rule="' +
          r.id +
          '"><div class="asp-ar-rule-head"><span class="asp-ar-order-num">' +
          (index + 1) +
          'º</span><span class="asp-ar-type-badge' +
          (type === 'any' ? ' any' : '') +
          '">' +
          (type === 'any' ? 'Cualquier mensaje' : 'Palabras clave') +
          '</span><span class="asp-ar-rule-badge ' +
          (r.enabled ? 'on' : 'off') +
          '">' +
          (r.enabled ? 'Activa' : 'Pausada') +
          '</span>' +
          (total > 1
            ? '<div class="asp-ar-order"><button type="button" class="asp-ar-order-btn" data-ar-up="' +
              r.id +
              '"' +
              (index === 0 ? ' disabled' : '') +
              ' title="Subir">↑</button><button type="button" class="asp-ar-order-btn" data-ar-down="' +
              r.id +
              '"' +
              (index === total - 1 ? ' disabled' : '') +
              ' title="Bajar">↓</button></div>'
            : '') +
          '</div><p class="asp-ar-trigger">' +
          ruleTriggerLabel(r) +
          '</p><p class="asp-ar-reply">' +
          escapeHtml(r.replyMessage) +
          '</p><div class="asp-rule-actions" style="margin-top:12px"><button type="button" class="asp-rule-btn" data-ar-edit="' +
          r.id +
          '" style="border-color:' +
          color +
          ';color:' +
          color +
          '">Editar</button><button type="button" class="asp-rule-btn' +
          (r.enabled ? ' on' : '') +
          '" data-ar-toggle="' +
          r.id +
          '">' +
          (r.enabled ? 'Pausar' : 'Activar') +
          '</button><button type="button" class="asp-rule-btn danger" data-ar-del="' +
          r.id +
          '">Eliminar</button></div></div>'
        );
      })
      .join('');
  }

  function renderAutoReplyModePicker(color) {
    var kw = state.autoReplyMatchType === 'keywords';
    return (
      '<label class="asp-eng-label">Tipo de activación</label>' +
      '<div class="asp-ar-modes">' +
      '<button type="button" class="asp-ar-mode' +
      (kw ? ' on' : '') +
      '" data-ar-mode="keywords" style="' +
      (kw ? 'border-color:' + color + ';color:' + color : '') +
      '"><p class="asp-ar-mode-title">Palabras clave</p><p class="asp-ar-mode-desc">Estilo Dialogflow: se activa si el comentario contiene el texto indicado.</p></button>' +
      '<button type="button" class="asp-ar-mode' +
      (!kw ? ' on' : '') +
      '" data-ar-mode="any" style="' +
      (!kw ? 'border-color:' + color + ';color:' + color : '') +
      '"><p class="asp-ar-mode-title">Cualquier mensaje</p><p class="asp-ar-mode-desc">Responde a todo comentario entrante, sin importar el texto.</p></button></div>'
    );
  }

  function renderAutoRepliesTab(meta) {
    var color = meta.color;
    var activeCount = state.autoReplyRules.filter(function (r) {
      return r.enabled;
    }).length;
    var masterOn = state.autoReplyMasterEnabled !== false;
    var masterLabel = masterOn ? 'Pausar todas' : 'Play / Run';
    var masterIco = masterOn ? '❚❚' : '▶';
    var masterCls = masterOn ? 'pause' : 'play';
    var bannerHtml = masterOn
      ? '<div class="asp-ar-master-banner on">▶ Respuestas en automático <strong>activas</strong> — se envían cuando alguien comenta.</div>'
      : '<div class="asp-ar-master-banner off">❚❚ Respuestas en <strong>pausa</strong> — no se responde a ningún comentario hasta que pulses Play.</div>';
    return (
      '<div class="asp-ar-wrap">' +
      '<div class="asp-ar-hero" style="border-left:4px solid ' +
      color +
      '">' +
      '<h3>Respuestas en automático — ' +
      meta.label +
      '</h3>' +
      '<p>Configura mensajes fijos (sin IA) que se envían <strong>automáticamente</strong> cuando alguien comenta. Si varias reglas coinciden, se envían <strong>todas en el orden de la lista</strong> (usa ↑ ↓ para cambiar el orden).</p>' +
      '<div class="asp-ar-stats">' +
      '<div class="asp-ar-stat"><strong>' +
      activeCount +
      '</strong>reglas activas</div>' +
      '<div class="asp-ar-stat"><strong>' +
      state.autoReplyPublishedCount +
      '</strong>publicaciones cubiertas</div>' +
      '<div class="asp-ar-stat"><strong>' +
      (masterOn ? 'ON' : 'OFF') +
      '</strong>interruptor general</div>' +
      '</div></div>' +
      '<div class="asp-ar-layout">' +
      '<div class="asp-ar-list">' +
      '<div class="asp-ar-list-head">' +
      '<h4>Tus respuestas (' +
      state.autoReplyRules.length +
      ')</h4>' +
      '<button type="button" class="asp-ar-master ' +
      masterCls +
      '" id="asp-ar-master-btn" ' +
      (state.autoReplyMasterBusy ? 'disabled' : '') +
      ' title="' +
      (masterOn ? 'Pausar todas las respuestas automáticas' : 'Activar (Play) todas las respuestas') +
      '">' +
      '<span class="asp-ar-master-ico">' +
      masterIco +
      '</span>' +
      '<span>' +
      (state.autoReplyMasterBusy ? 'Guardando…' : masterLabel) +
      '</span></button></div>' +
      bannerHtml +
      (state.autoReplyRules.length > 1
        ? '<p class="asp-eng-hint" style="margin:-6px 0 12px">Por cada comentario se envían todas las activas en orden (1º arriba → 2º → 3º…), una sola vez.</p>'
        : '') +
      renderAutoReplyRulesList(color) +
      '</div>' +
      '<div class="asp-ar-form"><h4>' +
      (state.autoReplyEditingId ? 'Editar respuesta automática' : 'Nueva respuesta automática') +
      '</h4>' +
      renderAutoReplyModePicker(color) +
      '<div class="asp-ar-keywords-wrap' +
      (state.autoReplyMatchType === 'any' ? ' hidden' : '') +
      '" id="asp-ar-keywords-wrap">' +
      '<label class="asp-eng-label">Palabras o frases clave</label>' +
      renderKeywordBoxes(color) +
      '<p class="asp-eng-hint">Cada cuadro es una palabra o frase distinta. Si el comentario contiene cualquiera de ellas, se activa la respuesta.</p></div>' +
      '<label class="asp-eng-label">Responder con este mensaje</label>' +
      '<textarea class="asp-eng-textarea" id="asp-ar-reply" placeholder="Ej: {{nombre}} Hola, escríbenos al WhatsApp 907 651 245" style="min-height:100px">' +
      escapeHtml(state.autoReplyEditReply || '') +
      '</textarea>' +
      '<label style="display:flex;align-items:center;gap:8px;margin:12px 0 4px;font-size:13px;color:#54656f;cursor:pointer">' +
      '<input type="checkbox" id="asp-ar-mention"' +
      (state.autoReplyMentionUser !== false ? ' checked' : '') +
      ' style="width:16px;height:16px"> Etiquetar al usuario (@nombre)</label>' +
      '<p class="asp-eng-hint">Usa <strong>{{nombre}}</strong> para etiquetar al comentarista en Facebook (notificación real). Si activas etiquetar sin {{nombre}}, se antepone la mención automáticamente.</p>' +
      '<button type="button" class="asp-ar-save" id="asp-ar-save" style="background:' +
      color +
      '">' +
      (state.autoReplyEditingId ? 'Guardar cambios' : 'Guardar respuesta automática') +
      '</button>' +
      (state.autoReplyEditingId
        ? '<button type="button" class="asp-ar-cancel" id="asp-ar-cancel" style="margin-top:8px;width:100%;border:1px solid #e9edef;background:#fff;border-radius:12px;padding:12px;font-weight:700;font-size:14px;cursor:pointer;color:#54656f">Cancelar edición</button>'
        : '') +
      '</div></div></div>'
    );
  }

  function bindAutoRepliesTab(el, meta) {
    var color = meta.color;

    el.querySelectorAll('[data-ar-mode]').forEach(function (btn) {
      btn.onclick = function () {
        collectKeywordInputsFromForm(el);
        state.autoReplyMatchType = btn.getAttribute('data-ar-mode') === 'any' ? 'any' : 'keywords';
        render();
      };
    });

    var addKw = el.querySelector('[data-kw-add]');
    if (addKw) {
      addKw.onclick = function () {
        collectKeywordInputsFromForm(el);
        state.autoReplyKeywords.push('');
        render();
      };
    }

    el.querySelectorAll('[data-kw-del]').forEach(function (btn) {
      btn.onclick = function () {
        collectKeywordInputsFromForm(el);
        var idx = parseInt(btn.getAttribute('data-kw-del'), 10);
        if (!isNaN(idx)) state.autoReplyKeywords.splice(idx, 1);
        if (!state.autoReplyKeywords.length) state.autoReplyKeywords = [''];
        render();
      };
    });

    var saveBtn = el.querySelector('#asp-ar-save');
    if (saveBtn) {
      saveBtn.onclick = async function () {
        var matchType = state.autoReplyMatchType === 'any' ? 'any' : 'keywords';
        var trigger = '';
        if (matchType === 'keywords') {
          trigger = Array.prototype.map
            .call(el.querySelectorAll('.asp-ar-kw-input'), function (inp) {
              return (inp.value || '').trim();
            })
            .filter(Boolean)
            .join('\n');
        }
        var replyMessage = (el.querySelector('#asp-ar-reply') && el.querySelector('#asp-ar-reply').value || '').trim();
        var mentionEl = el.querySelector('#asp-ar-mention');
        var mentionUser = mentionEl ? mentionEl.checked : state.autoReplyMentionUser;
        if (matchType === 'keywords' && !trigger) {
          window.alert('Agrega al menos una palabra o frase clave.');
          return;
        }
        if (!replyMessage) {
          window.alert('Escribe el mensaje de respuesta.');
          return;
        }
        saveBtn.disabled = true;
        saveBtn.textContent = 'Guardando...';
        try {
          var isEdit = Boolean(state.autoReplyEditingId);
          var url = isEdit
            ? API_BASE + '/social-publish/comment-rules/' + encodeURIComponent(state.autoReplyEditingId)
            : API_BASE + '/social-publish/auto-replies';
          var res = await fetch(url, {
            method: isEdit ? 'PUT' : 'POST',
            headers: getAuthHeaders(true),
            body: JSON.stringify({
              channel: state.channel,
              matchType: matchType,
              trigger: trigger,
              replyMessage: replyMessage,
              mentionUser: mentionUser,
            }),
          });
          var data = await res.json().catch(function () {
            return {};
          });
          if (!res.ok) throw new Error(data.error || 'No se pudo guardar');
          state.autoReplyEditingId = null;
          state.autoReplyEditReply = '';
          state.autoReplyKeywords = [''];
          state.autoReplyMatchType = 'keywords';
          state.autoReplyMentionUser = true;
          await loadAutoRepliesFromApi();
          render();
        } catch (e) {
          window.alert((e && e.message) || 'Error al guardar');
        } finally {
          saveBtn.disabled = false;
          saveBtn.textContent = state.autoReplyEditingId ? 'Guardar cambios' : 'Guardar respuesta automática';
        }
      };
    }

    el.querySelectorAll('[data-ar-edit]').forEach(function (btn) {
      btn.onclick = function () {
        startEditAutoReply(btn.getAttribute('data-ar-edit'));
      };
    });

    el.querySelectorAll('[data-ar-up]').forEach(function (btn) {
      btn.onclick = function () {
        moveAutoReplyRule(btn.getAttribute('data-ar-up'), 'up');
      };
    });

    el.querySelectorAll('[data-ar-down]').forEach(function (btn) {
      btn.onclick = function () {
        moveAutoReplyRule(btn.getAttribute('data-ar-down'), 'down');
      };
    });

    var cancelBtn = el.querySelector('#asp-ar-cancel');
    if (cancelBtn) {
      cancelBtn.onclick = function () {
        cancelEditAutoReply();
      };
    }

    var masterBtn = el.querySelector('#asp-ar-master-btn');
    if (masterBtn) {
      masterBtn.onclick = function () {
        toggleAutoReplyMaster();
      };
    }

    el.querySelectorAll('[data-ar-toggle]').forEach(function (btn) {
      btn.onclick = async function () {
        var ruleId = btn.getAttribute('data-ar-toggle');
        var rule = state.autoReplyRules.find(function (r) {
          return r.id === ruleId;
        });
        if (!rule) return;
        btn.disabled = true;
        try {
          var res = await fetch(API_BASE + '/social-publish/comment-rules/' + encodeURIComponent(ruleId), {
            method: 'PUT',
            headers: getAuthHeaders(true),
            body: JSON.stringify({ enabled: !rule.enabled }),
          });
          var data = await res.json().catch(function () {
            return {};
          });
          if (!res.ok) throw new Error(data.error || 'No se pudo actualizar');
          await loadAutoRepliesFromApi();
          render();
        } catch (e) {
          window.alert((e && e.message) || 'Error al actualizar');
        } finally {
          btn.disabled = false;
        }
      };
    });

    el.querySelectorAll('[data-ar-del]').forEach(function (btn) {
      btn.onclick = async function () {
        if (!window.confirm('¿Eliminar esta respuesta automática?')) return;
        var ruleId = btn.getAttribute('data-ar-del');
        btn.disabled = true;
        try {
          var res = await fetch(API_BASE + '/social-publish/comment-rules/' + encodeURIComponent(ruleId), {
            method: 'DELETE',
            headers: getAuthHeaders(false),
          });
          var data = await res.json().catch(function () {
            return {};
          });
          if (!res.ok) throw new Error(data.error || 'No se pudo eliminar');
          await loadAutoRepliesFromApi();
          render();
        } catch (e) {
          window.alert((e && e.message) || 'Error al eliminar');
        } finally {
          btn.disabled = false;
        }
      };
    });
  }

  function closeEngagementPanel() {
    var m = document.getElementById('asp-eng-modal');
    if (m) m.remove();
    var inline = document.getElementById('asp-lb-engagement');
    if (inline) {
      inline.hidden = true;
      inline.innerHTML = '';
      inline.removeAttribute('data-loaded');
    }
    var btn = document.getElementById('asp-lb-comments');
    if (btn) btn.textContent = 'Ver comentarios';
  }

  function channelLabel() {
    if (state.channel === 'messenger') return 'Facebook';
    if (state.channel === 'instagram') return 'Instagram';
    return '';
  }

  function renderCommentsHtml(stats) {
    if (!stats.recentComments || !stats.recentComments.length) {
      return '<p style="font-size:13px;color:#8696a0;margin:0">Aún no hay comentarios en esta publicación.</p>';
    }
    return stats.recentComments
      .map(function (c) {
        var user = c.username ? '@' + String(c.username).replace(/^@/, '') : 'Usuario';
        var when = c.timestamp
          ? new Date(c.timestamp).toLocaleString('es-PE', { dateStyle: 'short', timeStyle: 'short' })
          : '';
        return (
          '<div class="asp-eng-comment"><div class="asp-eng-user">' +
          user.replace(/</g, '&lt;') +
          (when ? ' <span style="color:#8696a0;font-weight:400">' + when + '</span>' : '') +
          '</div><div style="margin-top:4px">' +
          String(c.text || '').replace(/</g, '&lt;') +
          '</div></div>'
        );
      })
      .join('');
  }

  /** Muestra comentarios y reacciones EN el panel lateral del lightbox (sin modal flotante). */
  function showEngagementInline(post, panel) {
    closeEngagementPanel();
    var stats = panel.stats || {};
    var side = document.querySelector('#asp-post-lightbox .asp-lightbox-side');
    var box = document.getElementById('asp-lb-engagement');
    if (!side || !box) {
      // Si no hay lightbox abierto, abrirlo y reintentar.
      showPostLightbox(post.id);
      setTimeout(function () {
        showEngagementInline(post, panel);
      }, 0);
      return;
    }

    var likesN = document.getElementById('asp-lb-likes-n');
    var commentsN = document.getElementById('asp-lb-comments-n');
    if (likesN) likesN.textContent = String(stats.likesCount || 0);
    if (commentsN) commentsN.textContent = String(stats.commentsCount || 0);

    box.innerHTML =
      '<h4>Comentarios recientes</h4>' +
      renderCommentsHtml(stats) +
      '<p class="asp-lb-engagement-hint">Para respuestas automáticas usa <button type="button" class="asp-ar-link" id="asp-goto-auto-replies">Respuestas en automático</button>.</p>';
    box.hidden = false;
    box.setAttribute('data-loaded', '1');

    var commentsBtn = document.getElementById('asp-lb-comments');
    if (commentsBtn) commentsBtn.textContent = 'Ocultar comentarios';

    var gotoAr = box.querySelector('#asp-goto-auto-replies');
    if (gotoAr) {
      gotoAr.onclick = function () {
        closePostLightbox();
        state.tab = 'auto-replies';
        loadAutoRepliesFromApi().then(render);
      };
    }
  }

  async function openPostEngagement(id, keepOpen) {
    var post = state.posts.find(function (p) {
      return p.id === id;
    });
    if (!post) return;

    // Siempre mostrar en el lightbox lateral, nunca en modal flotante.
    if (!document.getElementById('asp-post-lightbox')) {
      showPostLightbox(post.id);
    }

    var btn = document.getElementById('asp-lb-comments') || document.querySelector('[data-engagement="' + id + '"]');
    if (btn) {
      btn.textContent = 'Cargando...';
      btn.disabled = true;
    }
    try {
      var res = await fetch(
        API_BASE +
          '/social-publish/posts/' +
          encodeURIComponent(id) +
          '/engagement?channel=' +
          encodeURIComponent(state.channel),
        { headers: getAuthHeaders(false) }
      );
      var data = await res.json().catch(function () {
        return {};
      });
      if (!res.ok) {
        if (res.status === 401) {
          if (data.needsReconnect || isMetaTokenError(data.error)) {
            alertMetaReconnect(
              data.error || 'Token de ' + channelLabel() + ' expirado.',
              data.channel || state.channel
            );
          } else {
            window.alert(
              (data && data.error) ||
                'Sesión no autorizada. Recarga la página o vuelve a iniciar sesión en Apli Chat.'
            );
          }
          return;
        }
        if (data.needsReconnect || isMetaTokenError(data.error)) {
          alertMetaReconnect(data.error, data.channel || state.channel);
          return;
        }
        throw new Error(data.error || 'No se pudo cargar comentarios');
      }
      showEngagementInline(post, data);
    } catch (e) {
      window.alert((e && e.message) || 'Error al cargar comentarios');
    } finally {
      if (btn) {
        var panel = document.getElementById('asp-lb-engagement');
        btn.textContent =
          panel && !panel.hidden && panel.getAttribute('data-loaded') === '1'
            ? 'Ocultar comentarios'
            : 'Ver comentarios';
        btn.disabled = false;
      }
    }
  }

  function render() {
    ensureStyle();
    if (state.open) {
      suppressReactTwin();
      neutralizeForeignFileInputs();
    }
    var el = root();
    if (!state.open) {
      el.style.display = 'none';
      el.innerHTML = '';
      return;
    }
    var meta = CHANNEL_META[state.channel] || CHANNEL_META.instagram;
    var types = postTypes(state.channel);
    var isImage = state.postType === 'image' || state.postType === 'post';
    var minDate = new Date().toISOString().slice(0, 10);

    var typesHtml = types.map(function (t) {
      return (
        '<div role="tab" tabindex="0" class="asp-type' +
        (state.postType === t.key ? ' on' : '') +
        '" data-asp-post-type="' +
        t.key +
        '" style="' +
        (state.postType === t.key ? 'background:' + meta.color : '') +
        '">' +
        t.label +
        '</div>'
      );
    }).join('');

    var guide = postTypeGuide(state.channel, state.postType);
    var guideBullets = guide && guide.bullets && guide.bullets.length
      ? '<ul>' + guide.bullets.map(function (b) { return '<li>' + b + '</li>'; }).join('') + '</ul>'
      : '';
    var guideHtml = guide
      ? '<div class="asp-guide" style="border-left-color:' +
        meta.color +
        '"><p class="asp-guide-title">' +
        guide.title +
        '</p><p class="asp-guide-where">' +
        guide.where +
        '</p>' +
        guideBullets +
        '<p class="asp-guide-formats"><strong>Formatos</strong> ' +
        guide.formats +
        '</p></div>'
      : '';

    var uploadHint = uploadHintForType(state.postType);
    var showPick = !!state.pickReady && !(state.blockPickUntil && Date.now() < state.blockPickUntil);
    var pickLabel = state.mediaPreview ? 'Cambiar archivo' : 'Seleccionar archivo';
    var pickHtml = showPick
      ? '<button type="button" class="asp-pick" id="asp-pick-file" style="background:' + meta.color + '">' + pickLabel + '</button>'
      : '<div class="asp-pick-hint" style="margin-top:12px">Completa el texto y la programación para habilitar el archivo.</div>';
    var mediaKind =
      state.postType === 'image' || state.postType === 'post'
        ? 'imagen'
        : state.postType === 'reel'
          ? 'Reel'
          : 'video';
    var uploadIcon =
      '<div class="asp-upload-icon" style="color:' +
      meta.color +
      '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 16V4"/><path d="m7 9 5-5 5 5"/><path d="M20 16v2a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2"/></svg></div>';
    var uploadInner = state.mediaPreview
      ? (isImage
          ? '<img src="' + state.mediaPreview + '" alt="">'
          : '<video src="' + state.mediaPreview + '" controls></video>') +
        '<div>' + pickHtml + '</div>'
      : uploadIcon +
        '<div style="color:#050505;font-size:14px;font-weight:700">Sube el archivo de ' +
        mediaKind +
        '</div>' +
        '<div class="asp-pick-hint">' +
        uploadHint.formats +
        '</div>' +
        pickHtml +
        (showPick ? '<div class="asp-pick-hint">También puedes escribir el caption y elegir fecha/hora primero.</div>' : '');

    var brandHero =
      meta.banner
        ? '<div class="asp-section asp-brand-hero-wrap"><img class="asp-brand-hero" src="' +
          meta.banner +
          '" alt="' +
          meta.label +
          '"></div>'
        : '';

    var compose = [
      '<div class="asp-inner">',
      brandHero,
      '<div class="asp-section">',
      '<div class="asp-section-head"><p class="asp-label">Tipo de contenido</p></div>',
      '<div class="asp-types" id="asp-types">' + typesHtml + '</div>',
      guideHtml,
      '</div>',
      '<div class="asp-section">',
      '<div class="asp-section-head"><p class="asp-label">Descripción / caption</p></div>',
      '<textarea class="asp-ta" id="asp-caption" placeholder="Escribe el texto de tu publicación...">' +
        (state.caption || '').replace(/</g, '&lt;') +
        '</textarea>',
      '</div>',
      '<div class="asp-section">',
      '<div class="asp-section-head"><p class="asp-label">Programación</p></div>',
      '<div class="asp-grid">',
      '<div><p class="asp-label" style="margin-bottom:8px">Fecha</p><input class="asp-input" type="date" id="asp-date" min="' +
        minDate +
        '" value="' +
        (state.scheduledDate || '') +
        '"></div>',
      '<div><p class="asp-label" style="margin-bottom:8px">Hora</p><input class="asp-input" type="time" id="asp-time" value="' +
        (state.scheduledTime || '') +
        '"></div>',
      '</div>',
      '<p class="asp-hint" style="margin-top:10px">Sin fecha y hora puedes publicar ahora. Con ambas, solo se habilita programar.</p>',
      '</div>',
      '<div class="asp-section">',
      '<div class="asp-section-head"><p class="asp-label">Archivo</p></div>',
      '<div class="asp-upload" id="asp-upload-zone">' + uploadInner + '</div>',
      state.mediaFile ? '<p class="asp-file-name">' + state.mediaFile.name + '</p>' : '',
      '</div>',
      '<div class="asp-section">',
      '<div class="asp-actions">',
      '<button type="button" class="asp-submit" id="asp-publish-now" style="background:' +
        meta.color +
        '"' +
        (state.saving || (state.scheduledDate && state.scheduledTime) ? ' disabled' : '') +
        '>' +
        (state.saving ? 'Publicando...' : 'Publicar ahora') +
        '</button>',
      '<button type="button" class="asp-submit asp-submit-outline" id="asp-schedule" style="border:1.5px solid ' +
        meta.color +
        ';color:' +
        meta.color +
        '"' +
        (state.saving ? ' disabled' : '') +
        '>Programar publicación</button>',
      '</div>',
      '</div>',
      '</div>',
    ].join('');

    var scheduledHtml = renderScheduledFeed(meta);

    var autoRepliesHtml =
      state.channel === 'instagram' || state.channel === 'messenger'
        ? renderAutoRepliesTab(meta)
        : '<div class="asp-empty"><p>Respuestas automáticas no disponibles para este canal.</p></div>';

    var bodyHtml =
      state.tab === 'compose' ? compose : state.tab === 'auto-replies' ? autoRepliesHtml : scheduledHtml;

    var showAutoTab = state.channel === 'instagram' || state.channel === 'messenger';
    var autoTabBtn = showAutoTab
      ? '<button type="button" class="asp-tab' +
        (state.tab === 'auto-replies' ? ' on' : '') +
        '" data-tab="auto-replies"' +
        (state.tab === 'auto-replies' ? ' style="background:' + meta.color + '"' : '') +
        '>Respuestas en automático</button>'
      : '';

    var brandIconHtml =
      meta.icon && state.tab !== 'auto-replies'
        ? '<img class="asp-brand-icon' +
          (state.channel === 'messenger' ? ' round' : '') +
          '" src="' +
          meta.icon +
          '" alt="' +
          meta.label +
          '">'
        : '';

    el.innerHTML = [
      '<div class="asp-panel">',
      '<div class="asp-head" style="border-top:3px solid ' + meta.color + '">',
      '<div class="asp-head-top">',
      '<button type="button" class="asp-back" id="asp-close" aria-label="Cerrar">←</button>',
      brandIconHtml,
      '<div class="asp-head-text"><h2 class="asp-title">' +
      (state.tab === 'auto-replies' ? 'Respuestas en automático' : 'Programar en ' + meta.label) +
      '</h2><p class="asp-sub">' +
      (state.tab === 'auto-replies'
        ? 'Las respuestas activas se envían en orden (1º, 2º, 3º…) una sola vez por cada comentario. Usa {{nombre}} para etiquetar.'
        : meta.subtitle) +
      '</p></div></div>',
      '<div class="asp-tabs"><button type="button" class="asp-tab' +
      (state.tab === 'compose' ? ' on' : '') +
      '" data-tab="compose"' +
      (state.tab === 'compose' ? ' style="background:' + meta.color + '"' : '') +
      '>Crear</button><button type="button" class="asp-tab' +
      (state.tab === 'scheduled' ? ' on' : '') +
      '" data-tab="scheduled"' +
      (state.tab === 'scheduled' ? ' style="background:' + meta.color + '"' : '') +
      '>Publicaciones (' +
      state.posts.length +
      ')</button>' +
      autoTabBtn +
      '</div>',
      '</div>',
      '<div class="asp-body' +
      (state.tab === 'scheduled' ? ' asp-body-feed' : '') +
      '">' +
      bodyHtml +
      '</div>',
      '</div>',
    ].join('');
    el.style.display = 'block';

    el.querySelector('#asp-close').onclick = close;
    el.querySelectorAll('[data-tab]').forEach(function (btn) {
      btn.onclick = function () {
        var next = btn.getAttribute('data-tab');
        state.tab = next;
        if (next === 'auto-replies') {
          loadAutoRepliesFromApi().then(render);
        } else {
          render();
          if (next === 'scheduled') prefetchVisiblePostStats();
        }
      };
    });
    var typesRow = el.querySelector('#asp-types');
    if (typesRow) {
      function switchPostType(e) {
        var btn = e.target && e.target.closest ? e.target.closest('[data-asp-post-type]') : null;
        if (!btn || !typesRow.contains(btn)) return;
        if (e) {
          e.preventDefault();
          e.stopPropagation();
          if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();
        }
        // Primero matar cualquier input file ajeno; luego solo cambiar el panel.
        state.allowFilePick = false;
        neutralizeForeignFileInputs();
        var next = btn.getAttribute('data-asp-post-type');
        if (!next || next === state.postType) return;
        state.postType = next;
        revokePreview();
        state.mediaFile = null;
        state.mediaPreview = '';
        armPickLater(2000);
        render();
      }
      // pointerdown: el cambio ocurre ANTES de que otro código abra el explorador.
      typesRow.addEventListener('pointerdown', switchPostType, true);
      typesRow.addEventListener(
        'click',
        function (e) {
          if (e.target && e.target.closest && e.target.closest('[data-asp-post-type]')) {
            e.preventDefault();
            e.stopPropagation();
            if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();
          }
        },
        true
      );
    }
    var pickBtn = el.querySelector('#asp-pick-file');
    if (pickBtn) {
      pickBtn.onclick = function (e) {
        if (e) {
          e.preventDefault();
          e.stopPropagation();
        }
        openFilePickerTrusted();
      };
    }
    suppressReactTwin();
    neutralizeForeignFileInputs();
    var cap = el.querySelector('#asp-caption');
    if (cap) cap.oninput = function () { state.caption = cap.value; };
    var d = el.querySelector('#asp-date');
    var t = el.querySelector('#asp-time');
    var pn = el.querySelector('#asp-publish-now');
    function syncPublishNowButton() {
      if (!pn || state.saving) return;
      var hasSchedule = !!(state.scheduledDate && state.scheduledTime);
      pn.disabled = hasSchedule;
    }
    if (d) {
      d.onchange = function () {
        state.scheduledDate = d.value;
        syncPublishNowButton();
      };
      d.oninput = function () {
        state.scheduledDate = d.value;
        syncPublishNowButton();
      };
    }
    if (t) {
      t.onchange = function () {
        state.scheduledTime = t.value;
        syncPublishNowButton();
      };
      t.oninput = function () {
        state.scheduledTime = t.value;
        syncPublishNowButton();
      };
    }
    syncPublishNowButton();
    var sch = el.querySelector('#asp-schedule');
    if (sch) sch.onclick = schedule;
    if (pn) pn.onclick = publishNow;
    var gc = el.querySelector('#asp-goto-compose');
    if (gc) gc.onclick = function () { state.tab = 'compose'; render(); };
    el.querySelectorAll('[data-del]').forEach(function (btn) {
      btn.onclick = function () { removePost(btn.getAttribute('data-del')); };
    });
    el.querySelectorAll('[data-retry]').forEach(function (btn) {
      btn.onclick = function () { retryPost(btn.getAttribute('data-retry')); };
    });
    el.querySelectorAll('[data-reconnect-ig]').forEach(function (btn) {
      btn.onclick = function () { goReconnectInstagram(); };
    });
    el.querySelectorAll('[data-engagement]').forEach(function (btn) {
      btn.onclick = function () { openPostEngagement(btn.getAttribute('data-engagement')); };
    });
    el.querySelectorAll('[data-post-open]').forEach(function (btn) {
      btn.onclick = function () {
        showPostLightbox(btn.getAttribute('data-post-open'));
      };
    });
    if (state.tab === 'scheduled') prefetchVisiblePostStats();
    if (state.tab === 'auto-replies') bindAutoRepliesTab(el, meta);
  }

  function open(channel) {
    channel = String(channel || 'instagram').toLowerCase();
    if (!CHANNEL_META[channel]) channel = 'instagram';
    state.open = true;
    state.channel = channel;
    state.tab = 'compose';
    state.postType = defaultType(channel);
    state.posts = [];
    state.postStats = {};
    state.caption = '';
    revokePreview();
    state.mediaFile = null;
    state.mediaPreview = '';
    state.scheduledDate = '';
    state.scheduledTime = '';
    state.pickReady = true;
    state.blockPickUntil = 0;
    suppressReactTwin();
    render();
    setTimeout(suppressReactTwin, 50);
    setTimeout(suppressReactTwin, 300);
    loadPostsFromApi(channel).then(function (posts) {
      if (state.open && state.channel === channel) {
        state.posts = posts;
        render();
      }
    });
  }

  function close() {
    state.open = false;
    closeEngagementPanel();
    closePostLightbox();
    revokePreview();
    render();
  }

  window.addEventListener('open_social_publish', function (e) {
    var ch = (e && e.detail && e.detail.channel) || 'instagram';
    open(ch);
  });

  window.ApliSocialPublish = { open: open, close: close };
})();
