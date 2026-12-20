/*! Apli Chat — Popup builder (SendPulse-style) — surgical patch */
(function () {
  if (window.__apliPopupBuilder39) return;
  window.__apliPopupBuilder39 = true;
  window.__apliPopupBuilder = true;
  window.__apliPopupsUi = true;
  window.__apliPopupsUiV2 = true;

  var STYLE_ID = 'apli-popups-ui-style';
  var ROOT_ID = 'apli-popups-ui-root';
  var BUILDER_VER = 40;
  var state = {
    tab: 'popups',
    filter: 'popular',
    view: 'urls', // urls | gallery | builder
    urlsMode: 'list', // list | create | edit | push
    builderTab: 'elements', // elements | style
    videoRightTab: 'style', // style | config
    openAnimSelect: null, // animIn | animOut | null
    coverUploading: false,
    draft: null,
    destinationUrl: '',
    ctaUrl: '',
    pushTitle: '',
    pushBody: '',
    pushUrl: '',
    projects: [],
    activeProjectId: null,
    projectForm: { name: '', destinationUrl: '' },
    projectsLoaded: false,
    savedPopups: [],
    savedPopupsLoading: false,
  };

  var API_BASE = (function () {
    var h = window.location.hostname;
    if (h === 'localhost' || h === '127.0.0.1') return 'https://iconos-crm-backend-678007643078.southamerica-east1.run.app/api';
    return 'https://iconos-crm-backend-678007643078.southamerica-east1.run.app/api';
  })();

  function isAbsoluteHttpUrl(value) {
    if (!value || typeof value !== 'string') return false;
    var t = value.trim();
    if (!t) return false;
    try {
      var u = new URL(t);
      return u.protocol === 'http:' || u.protocol === 'https:';
    } catch (e) {
      return false;
    }
  }

  function getCompanyCatalogUrl() {
    try {
      var auth = JSON.parse(localStorage.getItem('crm_auth') || 'null');
      if (!auth) return '';
      var id =
        (auth.company && (auth.company.id || auth.company.company_id || auth.company.companyId)) ||
        auth.companyId ||
        auth.company_id ||
        '';
      id = String(id || '').trim();
      if (id) return 'https://apli-catalogo.web.app/catalogo/' + id;
    } catch (e) {}
    return '';
  }

  function getCompanyId() {
    try {
      var auth = JSON.parse(localStorage.getItem('crm_auth') || 'null');
      if (!auth) return '';
      return String(
        (auth.company && (auth.company.id || auth.company.company_id || auth.company.companyId)) ||
          auth.companyId ||
          auth.company_id ||
          ''
      ).trim();
    } catch (e) {
      return '';
    }
  }

  function projectsStorageKey() {
    var id = getCompanyId() || 'default';
    return 'apli_popup_link_projects_v1_' + id;
  }

  function normalizeDestUrl(value) {
    if (!value || typeof value !== 'string') return '';
    try {
      var u = new URL(value.trim());
      return (u.origin + (u.pathname.replace(/\/$/, '') || '')).toLowerCase();
    } catch (e) {
      return String(value).trim().toLowerCase();
    }
  }

  function loadProjectsFromStorage() {
    try {
      var raw = localStorage.getItem(projectsStorageKey());
      var list = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(list)) return [];
      return list
        .filter(function (p) {
          return p && p.id && isAbsoluteHttpUrl(p.destinationUrl);
        })
        .map(function (p, i) {
          return {
            id: String(p.id),
            name: String(p.name || ('ENLACE ' + (i + 1))),
            destinationUrl: String(p.destinationUrl).trim(),
            createdAt: p.createdAt || new Date().toISOString(),
            updatedAt: p.updatedAt || p.createdAt || new Date().toISOString(),
          };
        });
    } catch (e) {
      return [];
    }
  }

  function persistProjects() {
    try {
      localStorage.setItem(projectsStorageKey(), JSON.stringify(state.projects || []));
    } catch (e) {}
  }

  function nextEnlaceName(list) {
    var used = {};
    (list || []).forEach(function (p) {
      used[String(p.name || '').trim().toUpperCase()] = true;
    });
    var n = 1;
    while (used['ENLACE ' + n]) n++;
    return 'ENLACE ' + n;
  }

  function getActiveProject() {
    if (!state.activeProjectId) return null;
    return (state.projects || []).filter(function (p) {
      return p.id === state.activeProjectId;
    })[0] || null;
  }

  function ensureProjectForUrl(destinationUrl, nameHint) {
    var url = String(destinationUrl || '').trim();
    if (!isAbsoluteHttpUrl(url)) return null;
    var norm = normalizeDestUrl(url);
    var found = (state.projects || []).filter(function (p) {
      return normalizeDestUrl(p.destinationUrl) === norm;
    })[0];
    if (found) {
      state.activeProjectId = found.id;
      state.destinationUrl = found.destinationUrl;
      return found;
    }
    var project = {
      id: 'link_' + Date.now() + '_' + Math.floor(Math.random() * 9999),
      name: String(nameHint || '').trim() || nextEnlaceName(state.projects),
      destinationUrl: url,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    state.projects = [project].concat(state.projects || []);
    persistProjects();
    state.activeProjectId = project.id;
    state.destinationUrl = project.destinationUrl;
    return project;
  }

  function mergeProjectsFromUrls(urls) {
    var changed = false;
    (urls || []).forEach(function (url) {
      if (!isAbsoluteHttpUrl(url)) return;
      var norm = normalizeDestUrl(url);
      var exists = (state.projects || []).some(function (p) {
        return normalizeDestUrl(p.destinationUrl) === norm;
      });
      if (!exists) {
        state.projects.push({
          id: 'link_' + Date.now() + '_' + Math.floor(Math.random() * 9999),
          name: nextEnlaceName(state.projects),
          destinationUrl: String(url).trim(),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
        changed = true;
      }
    });
    if (changed) persistProjects();
  }

  function syncProjectsFromServer() {
    return fetch(API_BASE + '/catalog/popups', { method: 'GET', headers: getJsonHeaders() })
      .then(function (res) {
        return res.json().then(function (data) {
          return { ok: res.ok, data: data };
        }).catch(function () {
          return { ok: false, data: null };
        });
      })
      .then(function (result) {
        var urls = [];
        if (result.ok && result.data && result.data.success && result.data.data) {
          var popups = Array.isArray(result.data.data.popups) ? result.data.data.popups : [];
          var pushes = Array.isArray(result.data.data.pushes) ? result.data.data.pushes : [];
          popups.forEach(function (p) {
            if (p && p.destinationUrl) urls.push(p.destinationUrl);
          });
          pushes.forEach(function (p) {
            if (p && p.destinationUrl) urls.push(p.destinationUrl);
          });
        }
        mergeProjectsFromUrls(urls);
        state.projectsLoaded = true;
        return state.projects;
      })
      .catch(function () {
        state.projectsLoaded = true;
        return state.projects;
      });
  }

  function countPopupsForProject(project) {
    // Best-effort from local drafts; server counts refreshed on open
    var norm = normalizeDestUrl(project && project.destinationUrl);
    var n = 0;
    try {
      var drafts = JSON.parse(localStorage.getItem('apli_popup_drafts') || '[]');
      if (Array.isArray(drafts)) {
        drafts.forEach(function (d) {
          if (d && normalizeDestUrl(d.destinationUrl) === norm) n++;
        });
      }
    } catch (e) {}
    return n;
  }

  function hostLabel(url) {
    try {
      var u = new URL(url);
      var path = u.pathname.replace(/\/$/, '') || '/';
      if (path.length > 42) path = path.slice(0, 40) + '…';
      return u.host + path;
    } catch (e) {
      return String(url || '');
    }
  }

  function savedPopupToDemo(p) {
    if (!p) return null;
    return {
      id: p.id,
      filter: 'mine',
      saved: true,
      kind: p.kind || 'modal',
      title: p.title || 'Popup',
      msg: p.message || '',
      cta: p.ctaLabel || 'Ver más',
      bg: p.bg || p.accent || '#6d28d9',
      color: p.color || '#ffffff',
      ctaBg: p.ctaBg || '#ffffff',
      ctaColor: p.ctaColor || p.bg || '#6d28d9',
      accent: p.accent || p.bg || '#6d28d9',
      position: p.position || (p.kind === 'horizontal' ? 'top' : 'center'),
      productImage: p.imageUrl || '',
      dark: !!p.dark,
      destinationUrl: p.destinationUrl || '',
      ctaUrl: p.ctaUrl || '',
      border: !!p.border,
      shadow: p.shadow !== false,
      radius: p.radius,
      showName: !!p.showName,
      showEmail: !!p.showEmail,
      namePlaceholder: p.namePlaceholder || 'Your name',
      emailPlaceholder: p.emailPlaceholder || 'Your email',
      width: p.width,
      padding: p.padding,
      youtubeUrl: p.youtubeUrl || '',
      videoFormat: p.videoFormat || 'vertical',
      videoPlay: p.videoPlay || 'autoplay',
      videoAction: p.videoAction || 'cta',
      preview: p.kind === 'floating' ? 'float-panel' : '',
    };
  }

  function loadSavedPopupsForActiveLink() {
    state.savedPopupsLoading = true;
    return fetch(API_BASE + '/catalog/popups', { method: 'GET', headers: getJsonHeaders() })
      .then(function (res) {
        return res.json().then(function (data) {
          return { ok: res.ok, data: data };
        }).catch(function () {
          return { ok: false, data: null };
        });
      })
      .then(function (result) {
        var all = [];
        if (result.ok && result.data && result.data.success && result.data.data) {
          all = Array.isArray(result.data.data.popups) ? result.data.data.popups : [];
        }
        var dest = normalizeDestUrl(state.destinationUrl);
        state.savedPopups = all.filter(function (p) {
          if (!p || !p.id || !p.title) return false;
          if (p.active === false) return false;
          if (!dest) return true;
          return normalizeDestUrl(p.destinationUrl) === dest;
        });
        state.savedPopupsLoading = false;
        return state.savedPopups;
      })
      .catch(function () {
        state.savedPopupsLoading = false;
        state.savedPopups = state.savedPopups || [];
        return state.savedPopups;
      });
  }

  function openSavedPopup(popupId) {
    var raw = (state.savedPopups || []).filter(function (p) {
      return p.id === popupId;
    })[0];
    if (!raw) {
      alert('No se encontró ese popup guardado.');
      return;
    }
    var demo = savedPopupToDemo(raw);
    openBuilder(demo);
    if (state.draft) {
      state.draft.id = raw.id;
      state.draft.ctaUrl = raw.ctaUrl || state.ctaUrl || '';
      state.draft.destinationUrl = raw.destinationUrl || state.destinationUrl || '';
      state.ctaUrl = state.draft.ctaUrl;
    }
  }

  function getUploadHeaders() {
    var headers = {};
    try {
      var auth = JSON.parse(localStorage.getItem('crm_auth') || 'null');
      if (auth && auth.token) headers['Authorization'] = 'Bearer ' + auth.token;
      if (auth && auth.company && auth.company.id) headers['x-company-id'] = String(auth.company.id);
    } catch (e) {}
    headers['x-slot-id'] = localStorage.getItem('activeSlotId') || 'slot-1';
    return headers;
  }

  function getJsonHeaders() {
    var headers = getUploadHeaders();
    headers['Content-Type'] = 'application/json';
    return headers;
  }

  function clearLauncherCoverLocal() {
    if (!state.draft) return;
    if (state.draft._coverBlobUrl) {
      try { URL.revokeObjectURL(state.draft._coverBlobUrl); } catch (e) {}
      state.draft._coverBlobUrl = '';
    }
    state.draft.coverImage = '';
    state.draft.coverTitle = '';
    state.draft.coverDeleteUrl = '';
    state.draft.showCover = false;
  }

  function deleteLauncherCover() {
    if (!state.draft) return;
    var deleteUrl = state.draft.coverDeleteUrl || '';
    var img = state.draft.coverImage || '';
    var isRemote = img && img.indexOf('blob:') !== 0 && img.indexOf('data:') !== 0 && /ibb\.co|imgbb\.com/i.test(img);

    if (!deleteUrl || !isRemote) {
      clearLauncherCoverLocal();
      render();
      return;
    }

    state.coverUploading = true;
    render();
    fetch(API_BASE + '/catalog/delete-image', {
      method: 'POST',
      headers: getJsonHeaders(),
      body: JSON.stringify({ delete_url: deleteUrl }),
    })
      .then(function (res) {
        return res.json().then(function (data) {
          return { ok: res.ok, data: data };
        }).catch(function () {
          return { ok: false, data: { error: 'Respuesta inválida del servidor' } };
        });
      })
      .then(function (result) {
        state.coverUploading = false;
        clearLauncherCoverLocal();
        render();
        if (!result.ok || !result.data || result.data.success === false) {
          alert('Portada quitada del editor. No se pudo borrar en ImgBB: ' + ((result.data && result.data.error) || 'error'));
        }
      })
      .catch(function (err) {
        state.coverUploading = false;
        clearLauncherCoverLocal();
        render();
        alert('Portada quitada del editor. Error de red al borrar en ImgBB: ' + (err && err.message ? err.message : 'error'));
      });
  }

  var DEMOS = [
    { id: 'scratch', scratch: true },
    { id: 'gift', filter: 'popular', kind: 'modal', title: 'Members-only gifts', msg: 'Únete y recibe un regalo.', cta: 'Join our club', accent: '#ec4899', emoji: '🎁' },
    { id: 'discount', filter: 'popular', kind: 'modal', title: 'Unlock your discount!', msg: 'Deja tu correo y libera el cupón.', cta: 'Get discount', accent: '#f97316', emoji: '💥' },
    { id: 'hbar-gs', filter: 'horizontal', kind: 'horizontal', title: 'Global Sources Hong Kong Shows', msg: 'Register for sourcing events', cta: 'Register Now', bg: '#6d28d9', ctaBg: '#fff', ctaColor: '#6d28d9' },
    { id: 'hbar-bonus', filter: 'horizontal', kind: 'horizontal', title: 'Weekly bonuses', msg: '', cta: 'Get started', bg: '#1e3a8a', ctaBg: '#3b82f6', ctaColor: '#fff', showName: true, showEmail: true },
    { id: 'hbar-news', filter: 'horizontal', kind: 'horizontal', title: "We're sharing the latest market news", msg: '', cta: 'Join us!', bg: '#0a0a0a', ctaBg: '#2563eb', ctaColor: '#fff', showName: true, showEmail: true },
    { id: 'hbar-xmas', filter: 'horizontal', kind: 'horizontal', title: 'Christmas discounts are around the corner!', msg: 'Limited seasonal offers', cta: 'Get the discount', bg: 'linear-gradient(90deg,#1d4ed8,#38bdf8)', ctaBg: '#fff', ctaColor: '#1d4ed8' },
    { id: 'hbar-cookie', filter: 'horizontal', kind: 'horizontal', title: 'We use cookies', msg: 'to give you the best online experience.', cta: 'Got it', bg: '#ffffff', color: '#111111', ctaBg: '#2563eb', ctaColor: '#fff', border: true, shadow: true },
    { id: 'hbar-ship', filter: 'horizontal', kind: 'horizontal', title: 'Free shipping on orders over S/ 99', msg: 'Lima & Callao · next business day', cta: 'Shop now', bg: '#0f172a', ctaBg: '#fff', ctaColor: '#0f172a' },
    { id: 'hbar-flash', filter: 'horizontal', kind: 'horizontal', title: 'Flash sale ends soon', msg: 'Extra 15% with code FLASH15', cta: 'Use code', bg: '#dc2626', ctaBg: '#fff', ctaColor: '#dc2626' },
    { id: 'hbar-white', filter: 'horizontal', kind: 'horizontal', title: 'Aa', msg: 'Tu mensaje aquí', cta: 'Continuar', bg: '#ffffff', color: '#111111', ctaBg: '#2563eb', ctaColor: '#fff', border: true, shadow: true, radius: 4 },
    { id: 'social', filter: 'flotante', kind: 'floating', preview: 'float-panel', position: 'bottom-right', title: 'Contáctanos', msg: 'WhatsApp · Instagram · Messenger', cta: 'Abrir chat', bg: '#ffffff', color: '#111', ctaBg: '#25d366', ctaColor: '#fff', accent: '#25d366', showName: false, showEmail: false, socials: ['wa', 'ig', 'ms'], productImage: 'https://images.unsplash.com/photo-1611162617474-5b21e11e011f?auto=format&fit=crop&w=500&q=80', radius: 16, width: 300, padding: 16 },
    { id: 'float-gift', filter: 'flotante', kind: 'floating', preview: 'float-panel', position: 'bottom-right', title: "Hey there! We've got an amazing gift for you", msg: 'From our course speakers', cta: 'Get gift', bg: '#111827', color: '#fff', ctaBg: '#ffffff', ctaColor: '#111827', accent: '#a855f7', showName: true, showEmail: true, socials: ['wa', 'ms', 'tg'], productImage: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=500&q=80', radius: 16, width: 300, padding: 16 },
    { id: 'float-bot', filter: 'flotante', kind: 'floating', preview: 'float-panel', position: 'bottom-right', title: "You've been reading about chatbots for 2 minutes", msg: '¿Quieres seguir con un experto?', cta: 'Direct', bg: '#ffffff', color: '#111', ctaBg: '#ec4899', ctaColor: '#fff', accent: '#ec4899', showName: true, showEmail: true, socials: ['ms'], productImage: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=500&q=80', radius: 16, width: 300, padding: 16 },
    { id: 'float-members', filter: 'flotante', kind: 'floating', preview: 'float-panel', position: 'bottom-right', title: 'Members-only gifts', msg: 'Subscribe and get a welcome gift', cta: 'Join our club', bg: '#ffffff', color: '#111', ctaBg: '#2563eb', ctaColor: '#fff', accent: '#2563eb', showName: true, showEmail: false, socials: [], productImage: 'https://images.unsplash.com/photo-1513885535751-8b9238bd345a?auto=format&fit=crop&w=500&q=80', radius: 16, width: 300, padding: 16 },
    { id: 'float-webinar', filter: 'flotante', kind: 'floating', preview: 'float-panel', position: 'bottom-right', title: 'All webinar attendees receive 50% OFF', msg: 'Our full course starts soon', cta: 'Contact via Messenger', bg: '#ffffff', color: '#111', ctaBg: '#2563eb', ctaColor: '#fff', accent: '#f59e0b', showName: false, showEmail: true, socials: ['ms'], productImage: 'https://images.unsplash.com/photo-1516280440614-6697288d5d38?auto=format&fit=crop&w=500&q=80', radius: 16, width: 300, padding: 16 },
    { id: 'float-travel', filter: 'flotante', kind: 'floating', preview: 'float-panel', position: 'bottom-right', title: 'Discover 10 exciting tours', msg: 'Departing this season', cta: 'See tours', bg: '#ffffff', color: '#111', ctaBg: '#ea580c', ctaColor: '#fff', accent: '#ea580c', showName: true, showEmail: true, socials: [], productImage: 'https://images.unsplash.com/photo-1436491865332-7a61a109cc05?auto=format&fit=crop&w=500&q=80', radius: 16, width: 300, padding: 16 },
    { id: 'float-rome', filter: 'flotante', kind: 'floating', preview: 'float-panel', position: 'bottom-right', title: 'Weekend in Rome', msg: 'City breaks from S/ 499', cta: 'Book now', bg: '#ffffff', color: '#111', ctaBg: '#0ea5e9', ctaColor: '#fff', accent: '#0ea5e9', showName: true, showEmail: true, socials: ['wa'], productImage: 'https://images.unsplash.com/photo-1552832230-c0197dd311b5?auto=format&fit=crop&w=500&q=80', radius: 16, width: 300, padding: 16 },
    { id: 'float-halloween', filter: 'flotante', kind: 'floating', preview: 'float-panel', position: 'bottom-right', title: 'Halloween deals!', msg: 'Trick or treat yourself', cta: 'Shop spooky', bg: '#111827', color: '#fff', ctaBg: '#f97316', ctaColor: '#fff', accent: '#f97316', showName: false, showEmail: true, socials: [], productImage: 'https://images.unsplash.com/photo-1509557965875-b88c97052f0e?auto=format&fit=crop&w=500&q=80', radius: 16, width: 300, padding: 16 },
    { id: 'float-lucky', filter: 'flotante', kind: 'floating', preview: 'float-panel', position: 'bottom-right', title: 'You got lucky!', msg: 'Unlock an exclusive coupon', cta: 'Claim code', bg: '#ffffff', color: '#111', ctaBg: '#16a34a', ctaColor: '#fff', accent: '#16a34a', showName: true, showEmail: true, socials: [], productImage: 'https://images.unsplash.com/photo-1596838132731-3301c3fd4311?auto=format&fit=crop&w=500&q=80', radius: 16, width: 300, padding: 16 },
    { id: 'float-sale', filter: 'flotante', kind: 'floating', preview: 'float-panel', position: 'bottom-right', title: 'Flash sale ends in 2 hours', msg: 'Extra 20% with code FLASH20', cta: 'Shop now', bg: '#ffffff', color: '#111', ctaBg: '#dc2626', ctaColor: '#fff', accent: '#dc2626', showName: false, showEmail: true, socials: ['wa', 'ig'], productImage: 'https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?auto=format&fit=crop&w=500&q=80', radius: 16, width: 300, padding: 16 },
    { id: 'float-support', filter: 'flotante', kind: 'floating', preview: 'float-panel', position: 'bottom-right', title: 'Need help choosing?', msg: 'Talk with our advisors', cta: 'WhatsApp', bg: '#ffffff', color: '#111', ctaBg: '#25d366', ctaColor: '#fff', accent: '#25d366', showName: true, showEmail: false, socials: ['wa', 'tg', 'ms'], productImage: 'https://images.unsplash.com/photo-1556745753-b2904692b3cd?auto=format&fit=crop&w=500&q=80', radius: 16, width: 300, padding: 16 },
    { id: 'float-food', filter: 'flotante', kind: 'floating', preview: 'float-panel', position: 'bottom-right', title: 'Hungry? Order now', msg: 'Delivery in 30 minutes', cta: 'Pedir ya', bg: '#ffffff', color: '#111', ctaBg: '#ea580c', ctaColor: '#fff', accent: '#ea580c', showName: true, showEmail: false, socials: ['wa'], productImage: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=500&q=80', radius: 16, width: 300, padding: 16 },
    { id: 'video', filter: 'video', kind: 'video', title: 'Mira lo nuevo', msg: 'Video de 15s', cta: 'Enlace personalizado', accent: '#dc2626', emoji: '▶️', position: 'right', videoFormat: 'vertical', videoPlay: 'autoplay', videoAction: 'cta' },
    { id: 'wheel', filter: 'gamified', kind: 'modal', title: 'Gira y gana', msg: 'Prueba suerte', cta: 'Girar', accent: '#8b5cf6', emoji: '🎡' },
    { id: 'cookies', filter: 'cookies', kind: 'horizontal', title: 'We use cookies', msg: 'to give you the best online experience.', cta: 'Got it', bg: '#ffffff', color: '#111', ctaBg: '#2563eb', ctaColor: '#fff', border: true, shadow: true },
    { id: 'newsletter', filter: 'newsletter', kind: 'modal', title: 'Suscríbete', msg: 'Novedades a tu correo', cta: 'Suscribirme', accent: '#22c55e', emoji: '✉️' },
    { id: 'phone', filter: 'phone', kind: 'modal', title: 'Te llamamos', msg: 'Déjanos tu número', cta: 'Enviar', accent: '#0ea5e9', emoji: '📞' },
    { id: 'festivo', filter: 'festivo', kind: 'modal', title: '¡Feliz Navidad!', msg: 'Hasta 30% off', cta: 'Ver regalos', accent: '#16a34a', emoji: '🎄' },
    { id: 'chat', filter: 'chat', kind: 'modal', title: '¿Necesitas ayuda?', msg: 'WhatsApp al instante', cta: 'Abrir chat', accent: '#25d366', emoji: '🤖' },
    { id: 'cta-top', filter: 'cta', kind: 'horizontal', preview: 'cta-top', position: 'top', title: 'Seasonal sale!', msg: 'Hurry up to catch your size', cta: 'Shop now', bg: '#facc15', color: '#111', ctaBg: '#2563eb', ctaColor: '#fff', emoji: '💣' },
    { id: 'cta-bomb', filter: 'cta', kind: 'floating', preview: 'cta-float-sq', position: 'bottom-right', title: 'Seasonal sale!', msg: 'Hurry up to catch your size', cta: 'Shop now', bg: '#ffffff', color: '#111', ctaBg: '#2563eb', ctaColor: '#fff', accent: '#2563eb', emoji: '💣', productImage: '', radius: 12, width: 280, padding: 16 },
    { id: 'cta-watch', filter: 'cta', kind: 'floating', preview: 'cta-float-row', position: 'bottom-right', title: "Guardo Men's Accessories", msg: 'Relojes premium', cta: 'Learn more', bg: '#ffffff', color: '#111', ctaBg: '#2563eb', ctaColor: '#fff', accent: '#2563eb', productImage: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=400&q=80', radius: 12, width: 360, padding: 12 },
    { id: 'cta-bag', filter: 'cta', kind: 'floating', preview: 'cta-float-sq', position: 'bottom-right', title: 'New arrivals', msg: 'Carteras y accesorios', cta: 'Shop now', bg: '#ffffff', color: '#111', ctaBg: '#2563eb', ctaColor: '#fff', accent: '#2563eb', badge: 'NEW', productImage: 'https://images.unsplash.com/photo-1584917865442-de89df76accf?auto=format&fit=crop&w=400&q=80', radius: 12, width: 260, padding: 14 },
    { id: 'cta-xmas', filter: 'cta', kind: 'horizontal', preview: 'cta-bottom', position: 'bottom', title: 'Discounts on Christmas gifts!', msg: 'Ofertas por tiempo limitado', cta: 'Check the prices', bg: '#ea580c', color: '#fff', ctaBg: '#2563eb', ctaColor: '#fff', emoji: '🎆' },
    { id: 'cta-backpack', filter: 'cta', kind: 'modal', preview: 'cta-tall-dark', title: 'Top Trending Products', msg: 'Mochilas y travel gear', cta: 'Find out more', bg: '#1f2937', color: '#fff', ctaBg: '#2563eb', ctaColor: '#fff', accent: '#2563eb', productImage: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=600&q=80', dark: true, radius: 14, width: 320, padding: 0 },
    { id: 'cta-gifts', filter: 'cta', kind: 'floating', preview: 'cta-float-sq', position: 'bottom-right', title: 'Pick a gift', msg: 'Ofertas especiales', cta: 'Check the prices', bg: '#ffffff', color: '#111', ctaBg: '#2563eb', ctaColor: '#fff', accent: '#2563eb', productImage: 'https://images.unsplash.com/photo-1513885535751-8b9238bd345a?auto=format&fit=crop&w=400&q=80', radius: 12, width: 260, padding: 14 },
    { id: 'cta-sneakers', filter: 'cta', kind: 'floating', preview: 'cta-float-sq', position: 'bottom-right', title: 'Step into style', msg: 'Envío gratis hoy', cta: 'Buy now', bg: '#ffffff', color: '#111', ctaBg: '#16a34a', ctaColor: '#fff', accent: '#16a34a', productImage: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=400&q=80', radius: 12, width: 260, padding: 14 },
    { id: 'cta-beauty', filter: 'cta', kind: 'floating', preview: 'cta-float-row', position: 'bottom-right', title: 'Glow up today', msg: 'Skincare picks for you', cta: 'Shop now', bg: '#ffffff', color: '#111', ctaBg: '#ec4899', ctaColor: '#fff', accent: '#ec4899', productImage: 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=400&q=80', radius: 12, width: 360, padding: 12 },
    { id: 'cta-tech', filter: 'cta', kind: 'modal', preview: 'cta-tall-dark', title: 'Tech you need', msg: 'Auriculares · gadgets', cta: 'Ver ofertas', bg: '#0f172a', color: '#fff', ctaBg: '#2563eb', ctaColor: '#fff', accent: '#2563eb', productImage: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=600&q=80', dark: true, radius: 14, width: 320, padding: 0 },
    { id: 'launcher-demo', filter: 'lanzador', kind: 'launcher', title: '', bg: '#ffffff', shadow: true },
  ];

  var FILTERS = [
    { key: 'mine', label: 'Mis popups' },
    { key: 'popular', label: 'Popular' },
    { key: 'flotante', label: 'Flotante' },
    { key: 'horizontal', label: 'Horizontal' },
    { key: 'video', label: 'Video' },
    { key: 'lanzador', label: 'Lanzador' },
    { key: 'gamified', label: 'Gamificado' },
    { key: 'cookies', label: 'Cookies' },
    { key: 'cta', label: 'Llamada a la acción' },
    { key: 'chat', label: 'Chat' },
    { key: 'newsletter', label: 'Boletín' },
    { key: 'phone', label: 'Teléfono' },
    { key: 'festivo', label: 'Festivo' },
  ];

  var ELEMENTS = [
    { id: 'input', label: 'Campo de entrada', icon: '▭' },
    { id: 'dropdown', label: 'Lista desplegable', icon: '▾' },
    { id: 'text', label: 'Texto', icon: 'Aa' },
    { id: 'button', label: 'Botón', icon: '▮' },
    { id: 'messaging', label: 'App de mensajería', icon: '✈' },
    { id: 'image', label: 'Imagen', icon: '🖼' },
    { id: 'checkbox', label: 'Casilla', icon: '☑' },
    { id: 'radio', label: 'Botón de opción', icon: '◉' },
    { id: 'multiselect', label: 'Selección múltiple', icon: '☰' },
    { id: 'spacer', label: 'Espaciador', icon: '⇔' },
    { id: 'gallery', label: 'Galería', icon: '▦' },
    { id: 'video', label: 'Video', icon: '▶' },
    { id: 'upload', label: 'Subir archivo', icon: '⬆' },
    { id: 'countdown', label: 'Cuenta regresiva', icon: '⏱' },
    { id: 'accordion', label: 'Acordeón', icon: '≡' },
    { id: 'nps', label: 'Encuesta NPS', icon: '☆' },
  ];

  var ANIM_IN_GROUPS = [
    {
      label: 'Entradas de reversa',
      items: [
        { v: 'slide-in-down', l: 'Desde arriba' },
        { v: 'slide-in-left', l: 'Desde la izquierda' },
        { v: 'slide-in-right', l: 'Desde la derecha' },
        { v: 'slide-in-up', l: 'Desde abajo' },
      ],
    },
    {
      label: 'Entradas de rebote',
      items: [
        { v: 'bounce-in', l: 'Rebote al entrar' },
        { v: 'bounce-in-down', l: 'Rebotar desde arriba' },
        { v: 'bounce-in-left', l: 'Rebotar desde la izquierda' },
        { v: 'bounce-in-right', l: 'Rebotar desde la derecha' },
        { v: 'bounce-in-up', l: 'Rebotar desde abajo' },
      ],
    },
    {
      label: 'Entradas de desvanecimiento',
      items: [
        { v: 'fade-in', l: 'Aparecer' },
        { v: 'fade-in-down', l: 'Aparecer hacia abajo' },
        { v: 'fade-in-down-big', l: 'Aparecer hacia abajo prolongado' },
        { v: 'fade-in-left', l: 'Aparecer hacia la izquierda' },
        { v: 'fade-in-left-big', l: 'Aparecer hacia la izquierda prolongado' },
        { v: 'fade-in-right', l: 'Aparecer hacia la derecha' },
        { v: 'fade-in-right-big', l: 'Aparecer hacia la derecha prolongado' },
        { v: 'fade-in-up', l: 'Aparecer hacia arriba' },
        { v: 'fade-in-up-big', l: 'Aparecer hacia arriba prolongado' },
        { v: 'fade-in-top-left', l: 'Aparecer desde arriba izquierda' },
        { v: 'fade-in-top-right', l: 'Aparecer desde arriba derecha' },
        { v: 'fade-in-bottom-left', l: 'Aparecer desde abajo izquierda' },
        { v: 'fade-in-bottom-right', l: 'Aparecer desde abajo derecha' },
      ],
    },
    {
      label: 'Entradas de zoom',
      items: [
        { v: 'zoom-in', l: 'Zoom al entrar' },
        { v: 'zoom-in-down', l: 'Zoom desde arriba' },
        { v: 'zoom-in-left', l: 'Zoom desde la izquierda' },
        { v: 'zoom-in-right', l: 'Zoom desde la derecha' },
        { v: 'zoom-in-up', l: 'Zoom desde abajo' },
      ],
    },
    {
      label: 'Entradas de rotación',
      items: [
        { v: 'rotate-in', l: 'Rotar al entrar' },
        { v: 'rotate-in-down-left', l: 'Rotar desde abajo izquierda' },
        { v: 'rotate-in-down-right', l: 'Rotar desde abajo derecha' },
        { v: 'rotate-in-up-left', l: 'Rotar desde arriba izquierda' },
        { v: 'rotate-in-up-right', l: 'Rotar desde arriba derecha' },
      ],
    },
    {
      label: 'Entradas de volteo',
      items: [
        { v: 'flip-in-x', l: 'Volteo horizontal' },
        { v: 'flip-in-y', l: 'Volteo vertical' },
      ],
    },
    {
      label: 'Entradas especiales',
      items: [
        { v: 'light-speed-in-right', l: 'Velocidad de la luz (derecha)' },
        { v: 'light-speed-in-left', l: 'Velocidad de la luz (izquierda)' },
        { v: 'roll-in', l: 'Rodar al entrar' },
        { v: 'jack-in-the-box', l: 'Caja sorpresa' },
        { v: 'back-in-down', l: 'Entrada atrás desde arriba' },
        { v: 'back-in-left', l: 'Entrada atrás desde izquierda' },
        { v: 'back-in-right', l: 'Entrada atrás desde derecha' },
        { v: 'back-in-up', l: 'Entrada atrás desde abajo' },
      ],
    },
    {
      label: 'Llamadas de atención',
      items: [
        { v: 'pulse', l: 'Pulso' },
        { v: 'rubber-band', l: 'Banda elástica' },
        { v: 'shake-x', l: 'Sacudir horizontal' },
        { v: 'shake-y', l: 'Sacudir vertical' },
        { v: 'swing', l: 'Balanceo' },
        { v: 'tada', l: 'Ta-da' },
        { v: 'wobble', l: 'Tambaleo' },
        { v: 'jello', l: 'Gelatina' },
        { v: 'heart-beat', l: 'Latido' },
        { v: 'flash', l: 'Destello' },
        { v: 'head-shake', l: 'Negación (cabeza)' },
      ],
    },
  ];

  var ANIM_OUT_GROUPS = [
    {
      label: 'Salidas de reversa',
      items: [
        { v: 'slide-out-up', l: 'Hacia arriba' },
        { v: 'slide-out-left', l: 'Hacia la izquierda' },
        { v: 'slide-out-right', l: 'Hacia la derecha' },
        { v: 'slide-out-down', l: 'Hacia abajo' },
      ],
    },
    {
      label: 'Salidas de rebote',
      items: [
        { v: 'bounce-out', l: 'Rebote al salir' },
        { v: 'bounce-out-down', l: 'Rebotar hacia abajo' },
        { v: 'bounce-out-left', l: 'Rebotar hacia la izquierda' },
        { v: 'bounce-out-right', l: 'Rebotar hacia la derecha' },
        { v: 'bounce-out-up', l: 'Rebotar hacia arriba' },
      ],
    },
    {
      label: 'Salidas de desvanecimiento',
      items: [
        { v: 'fade-out', l: 'Desvanecer' },
        { v: 'fade-out-down', l: 'Desvanecer hacia abajo' },
        { v: 'fade-out-down-big', l: 'Desvanecer hacia abajo prolongado' },
        { v: 'fade-out-left', l: 'Desvanecer hacia la izquierda' },
        { v: 'fade-out-left-big', l: 'Desvanecer hacia la izquierda prolongado' },
        { v: 'fade-out-right', l: 'Desvanecer hacia la derecha' },
        { v: 'fade-out-right-big', l: 'Desvanecer hacia la derecha prolongado' },
        { v: 'fade-out-up', l: 'Desvanecer hacia arriba' },
        { v: 'fade-out-up-big', l: 'Desvanecer hacia arriba prolongado' },
        { v: 'fade-out-top-left', l: 'Desvanecer arriba izquierda' },
        { v: 'fade-out-top-right', l: 'Desvanecer arriba derecha' },
        { v: 'fade-out-bottom-left', l: 'Desvanecer abajo izquierda' },
        { v: 'fade-out-bottom-right', l: 'Desvanecer abajo derecha' },
      ],
    },
    {
      label: 'Salidas de zoom',
      items: [
        { v: 'zoom-out', l: 'Zoom al salir' },
        { v: 'zoom-out-down', l: 'Zoom hacia abajo' },
        { v: 'zoom-out-left', l: 'Zoom hacia la izquierda' },
        { v: 'zoom-out-right', l: 'Zoom hacia la derecha' },
        { v: 'zoom-out-up', l: 'Zoom hacia arriba' },
      ],
    },
    {
      label: 'Salidas de rotación',
      items: [
        { v: 'rotate-out', l: 'Rotar al salir' },
        { v: 'rotate-out-down-left', l: 'Rotar hacia abajo izquierda' },
        { v: 'rotate-out-down-right', l: 'Rotar hacia abajo derecha' },
        { v: 'rotate-out-up-left', l: 'Rotar hacia arriba izquierda' },
        { v: 'rotate-out-up-right', l: 'Rotar hacia arriba derecha' },
      ],
    },
    {
      label: 'Salidas de volteo',
      items: [
        { v: 'flip-out-x', l: 'Volteo horizontal' },
        { v: 'flip-out-y', l: 'Volteo vertical' },
      ],
    },
    {
      label: 'Salidas especiales',
      items: [
        { v: 'light-speed-out-right', l: 'Velocidad de la luz (derecha)' },
        { v: 'light-speed-out-left', l: 'Velocidad de la luz (izquierda)' },
        { v: 'roll-out', l: 'Rodar al salir' },
        { v: 'back-out-down', l: 'Salida atrás hacia abajo' },
        { v: 'back-out-left', l: 'Salida atrás hacia izquierda' },
        { v: 'back-out-right', l: 'Salida atrás hacia derecha' },
        { v: 'back-out-up', l: 'Salida atrás hacia arriba' },
        { v: 'hinge', l: 'Bisagra' },
      ],
    },
  ];

  function animLabel(groups, value) {
    if (!value) return 'Selecciona un efecto de animación';
    for (var gi = 0; gi < groups.length; gi++) {
      var items = groups[gi].items;
      for (var ii = 0; ii < items.length; ii++) {
        if (items[ii].v === value) return items[ii].l;
      }
    }
    return value;
  }

  function animSelectHtml(key, groups, current) {
    var open = state.openAnimSelect === key;
    var label = animLabel(groups, current);
    var html = '<div class="fld cs-wrap' + (open ? ' cs-open' : '') + '" data-cs="' + key + '">';
    html += '<label>' + (key === 'animIn' ? 'Animación de entrada' : 'Animación de salida') + '</label>';
    html += '<button type="button" class="cs-btn" data-cs-toggle="' + key + '"><span class="cs-val">' + esc(label) + '</span><i class="cs-caret">▾</i></button>';
    html += '<div class="cs-list">';
    html += '<button type="button" class="cs-opt' + (!current ? ' active' : '') + '" data-cs-pick="' + key + '" data-v="">Selecciona un efecto de animación</button>';
    groups.forEach(function (g) {
      html += '<div class="cs-grp">' + esc(g.label) + '</div>';
      g.items.forEach(function (item) {
        html += '<button type="button" class="cs-opt' + (current === item.v ? ' active' : '') + '" data-cs-pick="' + key + '" data-v="' + item.v + '">' + esc(item.l) + '</button>';
      });
    });
    html += '</div></div>';
    return html;
  }

  function positionOpenAnimSelect() {
    var root = document.getElementById(ROOT_ID);
    if (!root || !state.openAnimSelect) return;
    var wrap = root.querySelector('[data-cs="' + state.openAnimSelect + '"]');
    if (!wrap) return;
    var btn = wrap.querySelector('.cs-btn');
    var list = wrap.querySelector('.cs-list');
    if (!btn || !list) return;
    var r = btn.getBoundingClientRect();
    var maxH = Math.max(120, window.innerHeight - r.bottom - 16);
    list.style.position = 'fixed';
    list.style.top = (r.bottom + 4) + 'px';
    list.style.left = r.left + 'px';
    list.style.width = r.width + 'px';
    list.style.right = 'auto';
    list.style.maxHeight = Math.min(320, maxH) + 'px';
    list.style.zIndex = '2147483100';
  }

  function esc(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function attrUrl(url) {
    return esc(String(url || ''));
  }

  function parseYoutubeId(url) {
    if (!url) return '';
    var s = String(url).trim();
    var m = s.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/);
    if (m) return m[1];
    m = s.match(/^([\w-]{11})$/);
    return m ? m[1] : '';
  }

  function youtubeEmbedSrc(d) {
    var id = parseYoutubeId(d.youtubeUrl);
    if (!id) return '';
    var autoplay = d.videoPlay === 'autoplay' ? 1 : 0;
    return 'https://www.youtube.com/embed/' + id + '?autoplay=' + autoplay + '&mute=1&controls=1&rel=0&modestbranding=1&playsinline=1';
  }

  function youtubeEmbedHtml(d) {
    var src = youtubeEmbedSrc(d);
    if (!src) return '';
    return (
      '<div class="video-embed">' +
      '<iframe src="' + esc(src) + '" title="YouTube video" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe>' +
      '</div>'
    );
  }

  function videoStageInnerHtml(d, blocksHtml) {
    var yt = youtubeEmbedHtml(d);
    if (yt) return yt;
    var inner = '';
    if (d.blocks && d.blocks.length) inner = '<div class="video-blocks">' + blocksHtml + '</div>';
    return '<div class="video-wave"></div>' + inner;
  }

  function buildAnimCss() {
    var R = ROOT_ID;
    var lines = [];
    var dur = '0.7s';
    var bounce = 'cubic-bezier(.215,.61,.355,1)';
    function reg(name, kf, d, ease) {
      lines.push('@keyframes apu-' + name + '{' + kf + '}');
      lines.push('#' + R + ' .apu-play-' + name + '{animation:apu-' + name + ' ' + (d || dur) + ' ' + (ease || 'ease') + ' both;}');
    }

    reg('slide-in-down', 'from{opacity:0;transform:translate3d(0,-100%,0)}to{opacity:1;transform:none}');
    reg('slide-in-up', 'from{opacity:0;transform:translate3d(0,100%,0)}to{opacity:1;transform:none}');
    reg('slide-in-left', 'from{opacity:0;transform:translate3d(-100%,0,0)}to{opacity:1;transform:none}');
    reg('slide-in-right', 'from{opacity:0;transform:translate3d(100%,0,0)}to{opacity:1;transform:none}');
    reg('slide-out-up', 'from{opacity:1;transform:none}to{opacity:0;transform:translate3d(0,-100%,0)}');
    reg('slide-out-down', 'from{opacity:1;transform:none}to{opacity:0;transform:translate3d(0,100%,0)}');
    reg('slide-out-left', 'from{opacity:1;transform:none}to{opacity:0;transform:translate3d(-100%,0,0)}');
    reg('slide-out-right', 'from{opacity:1;transform:none}to{opacity:0;transform:translate3d(100%,0,0)}');

    reg('bounce-in', '0%{opacity:0;transform:scale3d(.3,.3,.3)}20%{transform:scale3d(1.1,1.1,1.1)}40%{transform:scale3d(.9,.9,.9)}60%{opacity:1;transform:scale3d(1.03,1.03,1.03)}80%{transform:scale3d(.97,.97,.97)}100%{transform:scale3d(1,1,1)}', dur, bounce);
    reg('bounce-in-down', '0%{opacity:0;transform:translate3d(0,-300px,0)}60%{opacity:1;transform:translate3d(0,25px,0)}75%{transform:translate3d(0,-10px,0)}90%{transform:translate3d(0,5px,0)}100%{transform:none}', dur, bounce);
    reg('bounce-in-left', '0%{opacity:0;transform:translate3d(-300px,0,0)}60%{opacity:1;transform:translate3d(25px,0,0)}75%{transform:translate3d(-10px,0,0)}90%{transform:translate3d(5px,0,0)}100%{transform:none}', dur, bounce);
    reg('bounce-in-right', '0%{opacity:0;transform:translate3d(300px,0,0)}60%{opacity:1;transform:translate3d(-25px,0,0)}75%{transform:translate3d(10px,0,0)}90%{transform:translate3d(-5px,0,0)}100%{transform:none}', dur, bounce);
    reg('bounce-in-up', '0%{opacity:0;transform:translate3d(0,300px,0)}60%{opacity:1;transform:translate3d(0,-25px,0)}75%{transform:translate3d(0,10px,0)}90%{transform:translate3d(0,-5px,0)}100%{transform:none}', dur, bounce);
    reg('bounce-out', '20%{transform:scale3d(.9,.9,.9)}50%,55%{opacity:1;transform:scale3d(1.1,1.1,1.1)}100%{opacity:0;transform:scale3d(.3,.3,.3)}', dur, bounce);
    reg('bounce-out-down', '20%{transform:translate3d(0,10px,0)}40%,45%{opacity:1;transform:translate3d(0,-20px,0)}100%{opacity:0;transform:translate3d(0,200px,0)}', dur, bounce);
    reg('bounce-out-left', '20%{transform:translate3d(10px,0,0)}40%,45%{opacity:1;transform:translate3d(-20px,0,0)}100%{opacity:0;transform:translate3d(-200px,0,0)}', dur, bounce);
    reg('bounce-out-right', '20%{transform:translate3d(-10px,0,0)}40%,45%{opacity:1;transform:translate3d(20px,0,0)}100%{opacity:0;transform:translate3d(200px,0,0)}', dur, bounce);
    reg('bounce-out-up', '20%{transform:translate3d(0,-10px,0)}40%,45%{opacity:1;transform:translate3d(0,20px,0)}100%{opacity:0;transform:translate3d(0,-200px,0)}', dur, bounce);

    reg('fade-in', 'from{opacity:0}to{opacity:1}');
    reg('fade-out', 'from{opacity:1}to{opacity:0}');
    reg('fade-in-down', 'from{opacity:0;transform:translate3d(0,100%,0)}to{opacity:1;transform:none}');
    reg('fade-in-down-big', 'from{opacity:0;transform:translate3d(0,2000px,0)}to{opacity:1;transform:none}');
    reg('fade-in-left', 'from{opacity:0;transform:translate3d(-100%,0,0)}to{opacity:1;transform:none}');
    reg('fade-in-left-big', 'from{opacity:0;transform:translate3d(-2000px,0,0)}to{opacity:1;transform:none}');
    reg('fade-in-right', 'from{opacity:0;transform:translate3d(100%,0,0)}to{opacity:1;transform:none}');
    reg('fade-in-right-big', 'from{opacity:0;transform:translate3d(2000px,0,0)}to{opacity:1;transform:none}');
    reg('fade-in-up', 'from{opacity:0;transform:translate3d(0,-100%,0)}to{opacity:1;transform:none}');
    reg('fade-in-up-big', 'from{opacity:0;transform:translate3d(0,-2000px,0)}to{opacity:1;transform:none}');
    reg('fade-in-top-left', 'from{opacity:0;transform:translate3d(-100%,-100%,0)}to{opacity:1;transform:none}');
    reg('fade-in-top-right', 'from{opacity:0;transform:translate3d(100%,-100%,0)}to{opacity:1;transform:none}');
    reg('fade-in-bottom-left', 'from{opacity:0;transform:translate3d(-100%,100%,0)}to{opacity:1;transform:none}');
    reg('fade-in-bottom-right', 'from{opacity:0;transform:translate3d(100%,100%,0)}to{opacity:1;transform:none}');
    reg('fade-out-down', 'from{opacity:1;transform:none}to{opacity:0;transform:translate3d(0,100%,0)}');
    reg('fade-out-down-big', 'from{opacity:1;transform:none}to{opacity:0;transform:translate3d(0,2000px,0)}');
    reg('fade-out-left', 'from{opacity:1;transform:none}to{opacity:0;transform:translate3d(-100%,0,0)}');
    reg('fade-out-left-big', 'from{opacity:1;transform:none}to{opacity:0;transform:translate3d(-2000px,0,0)}');
    reg('fade-out-right', 'from{opacity:1;transform:none}to{opacity:0;transform:translate3d(100%,0,0)}');
    reg('fade-out-right-big', 'from{opacity:1;transform:none}to{opacity:0;transform:translate3d(2000px,0,0)}');
    reg('fade-out-up', 'from{opacity:1;transform:none}to{opacity:0;transform:translate3d(0,-100%,0)}');
    reg('fade-out-up-big', 'from{opacity:1;transform:none}to{opacity:0;transform:translate3d(0,-2000px,0)}');
    reg('fade-out-top-left', 'from{opacity:1;transform:none}to{opacity:0;transform:translate3d(-100%,-100%,0)}');
    reg('fade-out-top-right', 'from{opacity:1;transform:none}to{opacity:0;transform:translate3d(100%,-100%,0)}');
    reg('fade-out-bottom-left', 'from{opacity:1;transform:none}to{opacity:0;transform:translate3d(-100%,100%,0)}');
    reg('fade-out-bottom-right', 'from{opacity:1;transform:none}to{opacity:0;transform:translate3d(100%,100%,0)}');

    reg('zoom-in', 'from{opacity:0;transform:scale3d(.3,.3,.3)}50%{opacity:1}to{transform:scale3d(1,1,1)}');
    reg('zoom-in-down', 'from{opacity:0;transform:scale3d(.1,.1,.1) translate3d(0,-1000px,0)}60%{opacity:1;transform:scale3d(.475,.475,.475) translate3d(0,60px,0)}to{transform:scale3d(1,1,1) translate3d(0,0,0)}');
    reg('zoom-in-left', 'from{opacity:0;transform:scale3d(.1,.1,.1) translate3d(-1000px,0,0)}60%{opacity:1;transform:scale3d(.475,.475,.475) translate3d(10px,0,0)}to{transform:scale3d(1,1,1) translate3d(0,0,0)}');
    reg('zoom-in-right', 'from{opacity:0;transform:scale3d(.1,.1,.1) translate3d(1000px,0,0)}60%{opacity:1;transform:scale3d(.475,.475,.475) translate3d(-10px,0,0)}to{transform:scale3d(1,1,1) translate3d(0,0,0)}');
    reg('zoom-in-up', 'from{opacity:0;transform:scale3d(.1,.1,.1) translate3d(0,1000px,0)}60%{opacity:1;transform:scale3d(.475,.475,.475) translate3d(0,-60px,0)}to{transform:scale3d(1,1,1) translate3d(0,0,0)}');
    reg('zoom-out', 'from{opacity:1}50%{opacity:0;transform:scale3d(.3,.3,.3)}to{opacity:0}');
    reg('zoom-out-down', '40%{opacity:1;transform:scale3d(.475,.475,.475) translate3d(0,-60px,0)}to{opacity:0;transform:scale3d(.1,.1,.1) translate3d(0,2000px,0)}');
    reg('zoom-out-left', '40%{opacity:1;transform:scale3d(.475,.475,.475) translate3d(42px,0,0)}to{opacity:0;transform:scale3d(.1,.1,.1) translate3d(-2000px,0,0)}');
    reg('zoom-out-right', '40%{opacity:1;transform:scale3d(.475,.475,.475) translate3d(-42px,0,0)}to{opacity:0;transform:scale3d(.1,.1,.1) translate3d(2000px,0,0)}');
    reg('zoom-out-up', '40%{opacity:1;transform:scale3d(.475,.475,.475) translate3d(0,60px,0)}to{opacity:0;transform:scale3d(.1,.1,.1) translate3d(0,-2000px,0)}');

    reg('rotate-in', 'from{opacity:0;transform:rotate3d(0,0,1,-200deg)}to{opacity:1;transform:none}');
    reg('rotate-in-down-left', 'from{opacity:0;transform:rotate3d(0,0,1,-45deg) translate3d(-100%,100%,0)}to{opacity:1;transform:none}');
    reg('rotate-in-down-right', 'from{opacity:0;transform:rotate3d(0,0,1,45deg) translate3d(100%,100%,0)}to{opacity:1;transform:none}');
    reg('rotate-in-up-left', 'from{opacity:0;transform:rotate3d(0,0,1,45deg) translate3d(-100%,-100%,0)}to{opacity:1;transform:none}');
    reg('rotate-in-up-right', 'from{opacity:0;transform:rotate3d(0,0,1,-90deg) translate3d(100%,-100%,0)}to{opacity:1;transform:none}');
    reg('rotate-out', 'from{opacity:1;transform:none}to{opacity:0;transform:rotate3d(0,0,1,200deg)}');
    reg('rotate-out-down-left', 'from{opacity:1;transform:none}to{opacity:0;transform:rotate3d(0,0,1,45deg) translate3d(-100%,100%,0)}');
    reg('rotate-out-down-right', 'from{opacity:1;transform:none}to{opacity:0;transform:rotate3d(0,0,1,-45deg) translate3d(100%,100%,0)}');
    reg('rotate-out-up-left', 'from{opacity:1;transform:none}to{opacity:0;transform:rotate3d(0,0,1,-45deg) translate3d(-100%,-100%,0)}');
    reg('rotate-out-up-right', 'from{opacity:1;transform:none}to{opacity:0;transform:rotate3d(0,0,1,90deg) translate3d(100%,-100%,0)}');

    reg('flip-in-x', 'from{opacity:0;transform:perspective(400px) rotate3d(1,0,0,90deg)}40%{transform:perspective(400px) rotate3d(1,0,0,-20deg)}60%{opacity:1;transform:perspective(400px) rotate3d(1,0,0,10deg)}80%{transform:perspective(400px) rotate3d(1,0,0,-5deg)}to{transform:perspective(400px)}');
    reg('flip-in-y', 'from{opacity:0;transform:perspective(400px) rotate3d(0,1,0,90deg)}40%{transform:perspective(400px) rotate3d(0,1,0,-20deg)}60%{opacity:1;transform:perspective(400px) rotate3d(0,1,0,10deg)}80%{transform:perspective(400px) rotate3d(0,1,0,-5deg)}to{transform:perspective(400px)}');
    reg('flip-out-x', 'from{opacity:1;transform:perspective(400px)}30%{opacity:1;transform:perspective(400px) rotate3d(1,0,0,-20deg)}to{opacity:0;transform:perspective(400px) rotate3d(1,0,0,90deg)}');
    reg('flip-out-y', 'from{opacity:1;transform:perspective(400px)}30%{opacity:1;transform:perspective(400px) rotate3d(0,1,0,-15deg)}to{opacity:0;transform:perspective(400px) rotate3d(0,1,0,90deg)}');

    reg('light-speed-in-right', 'from{opacity:0;transform:translate3d(100%,0,0) skewX(-30deg)}60%{opacity:1;transform:skewX(20deg)}80%{transform:skewX(-5deg)}to{transform:none}');
    reg('light-speed-in-left', 'from{opacity:0;transform:translate3d(-100%,0,0) skewX(30deg)}60%{opacity:1;transform:skewX(-20deg)}80%{transform:skewX(5deg)}to{transform:none}');
    reg('light-speed-out-right', 'from{opacity:1;transform:none}to{opacity:0;transform:translate3d(100%,0,0) skewX(30deg)}');
    reg('light-speed-out-left', 'from{opacity:1;transform:none}to{opacity:0;transform:translate3d(-100%,0,0) skewX(-30deg)}');
    reg('roll-in', 'from{opacity:0;transform:translate3d(-100%,0,0) rotate3d(0,0,1,-120deg)}to{opacity:1;transform:none}');
    reg('roll-out', 'from{opacity:1;transform:none}to{opacity:0;transform:translate3d(100%,0,0) rotate3d(0,0,1,120deg)}');
    reg('jack-in-the-box', 'from{opacity:0;transform:scale(.1) rotate(30deg);transform-origin:center bottom}50%{transform:rotate(-10deg)}70%{transform:rotate(3deg)}to{opacity:1;transform:scale(1)}');
    reg('back-in-down', '0%{opacity:.7;transform:translateY(-1200px) scale(.7)}80%{opacity:.7;transform:translateY(0) scale(.7)}100%{opacity:1;transform:scale(1)}');
    reg('back-in-left', '0%{opacity:.7;transform:translateX(-2000px) scale(.7)}80%{opacity:.7;transform:translateX(0) scale(.7)}100%{opacity:1;transform:scale(1)}');
    reg('back-in-right', '0%{opacity:.7;transform:translateX(2000px) scale(.7)}80%{opacity:.7;transform:translateX(0) scale(.7)}100%{opacity:1;transform:scale(1)}');
    reg('back-in-up', '0%{opacity:.7;transform:translateY(1200px) scale(.7)}80%{opacity:.7;transform:translateY(0) scale(.7)}100%{opacity:1;transform:scale(1)}');
    reg('back-out-down', '0%{transform:scale(1);opacity:1}20%{opacity:.7;transform:translateY(0) scale(.7)}100%{opacity:.7;transform:translateY(700px) scale(.7)}');
    reg('back-out-left', '0%{transform:scale(1);opacity:1}20%{opacity:.7;transform:translateX(0) scale(.7)}100%{opacity:.7;transform:translateX(-2000px) scale(.7)}');
    reg('back-out-right', '0%{transform:scale(1);opacity:1}20%{opacity:.7;transform:translateX(0) scale(.7)}100%{opacity:.7;transform:translateX(2000px) scale(.7)}');
    reg('back-out-up', '0%{transform:scale(1);opacity:1}20%{opacity:.7;transform:translateY(0) scale(.7)}100%{opacity:.7;transform:translateY(-700px) scale(.7)}');
    reg('hinge', '0%{transform-origin:top left}20%,60%{transform:rotate3d(0,0,1,80deg);transform-origin:top left}40%,80%{opacity:1;transform:rotate3d(0,0,1,60deg);transform-origin:top left}100%{opacity:0;transform:translate3d(0,700px,0)}', '2s', 'ease-in-out');

    reg('pulse', '0%{transform:scale3d(1,1,1)}50%{transform:scale3d(1.05,1.05,1.05)}100%{transform:scale3d(1,1,1)}', '1s');
    reg('rubber-band', '0%{transform:scale3d(1,1,1)}30%{transform:scale3d(1.25,.75,1)}40%{transform:scale3d(.75,1.25,1)}50%{transform:scale3d(1.15,.85,1)}65%{transform:scale3d(.95,1.05,1)}75%{transform:scale3d(1.05,.95,1)}100%{transform:scale3d(1,1,1)}', '1s');
    reg('shake-x', '0%,100%{transform:translate3d(0,0,0)}10%,30%,50%,70%,90%{transform:translate3d(-10px,0,0)}20%,40%,60%,80%{transform:translate3d(10px,0,0)}', '1s');
    reg('shake-y', '0%,100%{transform:translate3d(0,0,0)}10%,30%,50%,70%,90%{transform:translate3d(0,-10px,0)}20%,40%,60%,80%{transform:translate3d(0,10px,0)}', '1s');
    reg('swing', '20%{transform:rotate3d(0,0,1,15deg)}40%{transform:rotate3d(0,0,1,-10deg)}60%{transform:rotate3d(0,0,1,5deg)}80%{transform:rotate3d(0,0,1,-5deg)}100%{transform:rotate3d(0,0,1,0deg)}', '1s');
    reg('tada', '0%{transform:scale3d(1,1,1)}10%,20%{transform:scale3d(.9,.9,.9) rotate3d(0,0,1,-3deg)}30%,50%,70%,90%{transform:scale3d(1.1,1.1,1.1) rotate3d(0,0,1,3deg)}40%,60%,80%{transform:scale3d(1.1,1.1,1.1) rotate3d(0,0,1,-3deg)}100%{transform:scale3d(1,1,1)}', '1s');
    reg('wobble', '0%{transform:none}15%{transform:translate3d(-25%,0,0) rotate3d(0,0,1,-5deg)}30%{transform:translate3d(20%,0,0) rotate3d(0,0,1,3deg)}45%{transform:translate3d(-15%,0,0) rotate3d(0,0,1,-3deg)}60%{transform:translate3d(10%,0,0) rotate3d(0,0,1,2deg)}75%{transform:translate3d(-5%,0,0) rotate3d(0,0,1,-1deg)}100%{transform:none}', '1s');
    reg('jello', '0%,100%{transform:none}11.1%{transform:none}22.2%{transform:skewX(-12.5deg) skewY(-12.5deg)}33.3%{transform:skewX(6.25deg) skewY(6.25deg)}44.4%{transform:skewX(-3.125deg) skewY(-3.125deg)}55.5%{transform:skewX(1.5625deg) skewY(1.5625deg)}66.6%{transform:skewX(-.78125deg) skewY(-.78125deg)}77.7%{transform:skewX(.390625deg) skewY(.390625deg)}88.8%{transform:skewX(-.1953125deg) skewY(-.1953125deg)}', '1s');
    reg('heart-beat', '0%{transform:scale(1)}14%{transform:scale(1.3)}28%{transform:scale(1)}42%{transform:scale(1.3)}70%{transform:scale(1)}', '1.3s');
    reg('flash', '0%,50%,100%{opacity:1}25%,75%{opacity:0}', '1s');
    reg('head-shake', '0%{transform:translateX(0)}6.5%{transform:translateX(-6px) rotateY(-9deg)}18.5%{transform:translateX(5px) rotateY(7deg)}31.5%{transform:translateX(-3px) rotateY(-5deg)}43.5%{transform:translateX(2px) rotateY(3deg)}50%{transform:translateX(0)}', '1s');

    return lines.join('');
  }

  function getPreviewCard() {
    var root = document.getElementById(ROOT_ID);
    if (!root) return null;
    return root.querySelector('.apu-preview-card');
  }

  function resetPreviewCard(card) {
    if (!card) return;
    Array.prototype.slice.call(card.classList).forEach(function (c) {
      if (c.indexOf('apu-play-') === 0) card.classList.remove(c);
    });
    card.style.animation = 'none';
    card.style.opacity = '';
    card.style.transform = '';
    void card.offsetWidth;
    card.style.animation = '';
  }

  function playPopupAnimation(animKey) {
    if (!state.draft) return;
    var anim = animKey === 'animOut' ? state.draft.animOut : state.draft.animIn;
    if (!anim) return;
    var card = getPreviewCard();
    if (!card) return;
    resetPreviewCard(card);
    void card.offsetWidth;
    var cls = 'apu-play-' + anim;
    card.classList.add(cls);
    var onEnd = function () {
      card.removeEventListener('animationend', onEnd);
      card.classList.remove(cls);
      if (animKey === 'animOut') {
        resetPreviewCard(card);
        if (state.draft.animIn) {
          setTimeout(function () { playPopupAnimation('animIn'); }, 120);
        }
      }
    };
    card.addEventListener('animationend', onEnd);
  }

  function isCompactKind(kind) {
    return kind === 'video' || kind === 'launcher';
  }

  function launcherHasCover(d) {
    return !!(d && d.coverImage);
  }

  function launcherCardClass(d) {
    var cls = 'launcher-sq apu-preview-card selected';
    if (d.position === 'left') cls += ' left';
    if (d.launcherSize === 'S') cls += ' size-s';
    else if (d.launcherSize === 'L') cls += ' size-l';
    if (launcherHasCover(d)) {
      cls += ' has-cover';
      if (!d.launcherText) cls += ' cover-only';
    }
    return cls;
  }

  function launcherCardInner(d) {
    var html = '';
    if (d.coverImage) {
      html += '<img class="launcher-cover-img" src="' + attrUrl(d.coverImage) + '" alt="" referrerpolicy="no-referrer" loading="eager"/>';
    }
    var text = d.launcherText || '';
    if (text) {
      html += '<span class="launcher-txt">' + esc(text).replace(/\n/g, '<br>') + '</span>';
    }
    return html;
  }

  function launcherCoverFieldHtml(d) {
    var fileInput = '<input type="file" accept="image/*" data-cover-file="1" style="display:none"/>';
    if (state.coverUploading) {
      return '<div class="cover-item-row" style="opacity:.75;justify-content:center;font-size:12px;color:#6b7280">Procesando imagen...</div>' + fileInput;
    }
    if (d.coverImage) {
      var title = d.coverTitle || 'Portada';
      return '<div class="cover-item-row">' +
        '<img class="cover-item-thumb" src="' + attrUrl(d.coverImage) + '" alt="" referrerpolicy="no-referrer"/>' +
        '<span class="cover-item-title">' + esc(title) + '</span>' +
        '<div class="cover-item-actions">' +
        '<button type="button" data-cover-edit="1" title="Editar">✏</button>' +
        '<button type="button" data-cover-del="1" title="Eliminar">🗑</button>' +
        '</div></div>' + fileInput;
    }
    return '<button type="button" class="cover-btn" data-add-cover="1">✏ Agregar portada</button>' + fileInput;
  }

  function applyLauncherKindDefaults(d) {
    if (!d) return;
    d.kind = 'launcher';
    d.bg = '#ffffff';
    d.radius = 0;
    d.launcherSize = d.launcherSize || 'default';
    d.position = d.position === 'left' ? 'left' : 'right';
    d.blocks = [];
    d.showClose = false;
    d.shadow = d.shadow !== false;
    d.empty = true;
  }

  function defaultDraft(from) {
    var kind = (from && from.kind) || 'horizontal';
    if (from && from.scratch) kind = 'horizontal';
    return {
      id: 'draft_' + Date.now(),
      kind: kind,
      position: kind === 'horizontal' ? 'top' : (kind === 'messaging' || kind === 'launcher' || kind === 'video' || kind === 'floating' ? 'right' : 'center'),
      layout: 'left',
      title: '',
      msg: '',
      cta: kind === 'video' ? 'Enlace personalizado' : 'Continuar',
      bg: kind === 'horizontal' ? '#2F80ED' : (kind === 'modal' || kind === 'overlay' ? '#2F80ED' : '#2F80ED'),
      color: '#ffffff',
      ctaBg: '#ffffff',
      ctaColor: '#2F80ED',
      radius: 4,
      shadow: true,
      border: false,
      width: 360,
      padding: 24,
      fieldSize: 'M',
      showName: false,
      showEmail: false,
      namePlaceholder: 'Your name',
      emailPlaceholder: 'Your email',
      showButton: false,
      socials: [],
      showClose: true,
      showCover: false,
      coverImage: '',
      coverTitle: '',
      coverDeleteUrl: '',
      welcomeMsg: false,
      animIn: '',
      animOut: '',
      youtubeUrl: '',
      videoFormat: 'vertical',
      videoPlay: 'autoplay',
      videoAction: 'cta',
      launcherAction: 'open-popup',
      launcherPopup: '',
      launcherSize: 'default',
      launcherText: '',
      showBgImage: false,
      productImage: '',
      badge: '',
      preview: '',
      font: 'System Font',
      blocks: [],
      empty: true,
      ctaUrl: state.ctaUrl || '',
      destinationUrl: state.destinationUrl || '',
    };
  }

  var staleRoot = document.getElementById(ROOT_ID);
  if (staleRoot) staleRoot.remove();

  function ensureStyle() {
    var old = document.getElementById(STYLE_ID);
    if (old) old.remove();
    var css = document.createElement('style');
    css.id = STYLE_ID;
    css.textContent = [
      '#' + ROOT_ID + '{position:fixed;inset:0;z-index:2147483000;display:none;font-family:Inter,Segoe UI,system-ui,sans-serif;color:#111;}',
      '#' + ROOT_ID + '.open{display:flex;}',
      '#' + ROOT_ID + ' .apu-backdrop{position:absolute;inset:0;background:rgba(15,23,42,.55);}',
      '#' + ROOT_ID + ' .apu-shell{position:relative;margin:auto;width:min(1280px,98vw);height:min(880px,96vh);background:#f3f4f6;border-radius:16px;overflow:hidden;display:flex;flex-direction:column;box-shadow:0 30px 100px rgba(0,0,0,.35);}',
      '#' + ROOT_ID + ' .apu-top{height:52px;background:#fff;border-bottom:1px solid #e5e7eb;display:flex;align-items:center;gap:8px;padding:0 12px;}',
      '#' + ROOT_ID + ' .apu-top h1{margin:0;font-size:15px;font-weight:800;flex:1;}',
      '#' + ROOT_ID + ' .apu-tab,#' + ROOT_ID + ' .apu-btn{border:0;background:#f3f4f6;color:#374151;padding:8px 12px;border-radius:999px;font-weight:700;font-size:12px;cursor:pointer;}',
      '#' + ROOT_ID + ' .apu-tab.active,#' + ROOT_ID + ' .apu-btn.primary{background:#111;color:#fff;}',
      '#' + ROOT_ID + ' .apu-btn.red{background:#dc2626;color:#fff;}',
      '#' + ROOT_ID + ' .apu-close{width:34px;height:34px;border:0;border-radius:10px;background:#f3f4f6;cursor:pointer;font-size:18px;}',
      '#' + ROOT_ID + ' .apu-main{flex:1;min-height:0;display:flex;}',
      '#' + ROOT_ID + ' .apu-side{width:200px;background:#fff;border-right:1px solid #e5e7eb;overflow:auto;padding:10px;flex-shrink:0;}',
      '#' + ROOT_ID + ' .apu-side button.f{width:100%;text-align:left;border:0;background:transparent;padding:8px 10px;border-radius:10px;font-size:13px;color:#4b5563;cursor:pointer;margin-bottom:2px;}',
      '#' + ROOT_ID + ' .apu-side button.f.active{background:#fee2e2;color:#b91c1c;font-weight:700;}',
      '#' + ROOT_ID + ' .lbl{font-size:10px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#9ca3af;padding:8px 10px 6px;}',
      '#' + ROOT_ID + ' .apu-content{flex:1;overflow:auto;padding:16px;}',
      '#' + ROOT_ID + ' .apu-content h2{margin:0 0 12px;font-size:20px;font-weight:800;}',
      '#' + ROOT_ID + ' .apu-urls{max-width:720px;margin:20px auto;background:#fff;border:1px solid #e5e7eb;border-radius:16px;padding:22px 24px;box-shadow:0 8px 30px rgba(15,23,42,.06);}',
      '#' + ROOT_ID + ' .apu-urls h2{margin:0 0 8px;font-size:22px;font-weight:800;}',
      '#' + ROOT_ID + ' .apu-urls .hint{color:#6b7280;font-size:13px;margin:0 0 18px;line-height:1.45;}',
      '#' + ROOT_ID + ' .apu-urls .fld{margin-bottom:14px;}',
      '#' + ROOT_ID + ' .apu-urls label{display:block;font-size:12px;font-weight:700;color:#374151;margin-bottom:6px;}',
      '#' + ROOT_ID + ' .apu-urls input,#' + ROOT_ID + ' .apu-urls textarea{width:100%;box-sizing:border-box;border:1px solid #e5e7eb;border-radius:10px;padding:10px 12px;font-size:13px;}',
      '#' + ROOT_ID + ' .apu-urls .row{display:flex;gap:8px;align-items:stretch;}',
      '#' + ROOT_ID + ' .apu-urls .row input{flex:1;}',
      '#' + ROOT_ID + ' .apu-urls .mini{border:1px solid #e5e7eb;background:#f9fafb;border-radius:10px;padding:0 12px;font-size:12px;font-weight:700;cursor:pointer;white-space:nowrap;}',
      '#' + ROOT_ID + ' .apu-urls .err{color:#b91c1c;font-size:12px;margin-top:8px;min-height:18px;}',
      '#' + ROOT_ID + ' .apu-urls .actions{display:flex;gap:8px;margin-top:16px;flex-wrap:wrap;}',
      '#' + ROOT_ID + ' .apu-urls .actions .apu-btn{border-radius:10px;padding:10px 14px;}',
      '#' + ROOT_ID + ' .apu-urls .actions .apu-btn:disabled{opacity:.45;cursor:not-allowed;}',
      '#' + ROOT_ID + ' .apu-proj-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:18px;}',
      '#' + ROOT_ID + ' .apu-proj-head .sub{margin:6px 0 0;color:#6b7280;font-size:13px;line-height:1.45;max-width:46ch;}',
      '#' + ROOT_ID + ' .apu-proj-list{display:flex;flex-direction:column;gap:10px;}',
      '#' + ROOT_ID + ' .apu-proj{display:flex;align-items:center;gap:12px;width:100%;text-align:left;border:1px solid #e5e7eb;background:#fff;border-radius:14px;padding:14px 14px;cursor:pointer;transition:border-color .15s,box-shadow .15s,background .15s;}',
      '#' + ROOT_ID + ' .apu-proj:hover{border-color:#fca5a5;box-shadow:0 8px 22px rgba(220,38,38,.08);background:#fffafa;}',
      '#' + ROOT_ID + ' .apu-proj .badge{width:42px;height:42px;border-radius:12px;background:linear-gradient(145deg,#111827,#374151);color:#fff;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:12px;flex-shrink:0;letter-spacing:.02em;}',
      '#' + ROOT_ID + ' .apu-proj .meta{min-width:0;flex:1;}',
      '#' + ROOT_ID + ' .apu-proj .meta .name{font-size:14px;font-weight:800;color:#111827;margin:0 0 3px;}',
      '#' + ROOT_ID + ' .apu-proj .meta .url{font-size:12px;color:#6b7280;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
      '#' + ROOT_ID + ' .apu-proj .meta .chip{display:inline-block;margin-top:6px;font-size:10px;font-weight:700;color:#b91c1c;background:#fee2e2;border-radius:999px;padding:2px 8px;}',
      '#' + ROOT_ID + ' .apu-proj .go{font-size:18px;color:#9ca3af;flex-shrink:0;}',
      '#' + ROOT_ID + ' .apu-proj-actions{display:flex;gap:6px;flex-shrink:0;}',
      '#' + ROOT_ID + ' .apu-proj-actions button{border:1px solid #e5e7eb;background:#f9fafb;border-radius:9px;padding:7px 10px;font-size:11px;font-weight:700;cursor:pointer;color:#374151;}',
      '#' + ROOT_ID + ' .apu-proj-actions button.danger{color:#b91c1c;background:#fff;}',
      '#' + ROOT_ID + ' .apu-empty{border:1px dashed #d1d5db;border-radius:14px;padding:28px 18px;text-align:center;color:#6b7280;background:#fafafa;}',
      '#' + ROOT_ID + ' .apu-empty strong{display:block;color:#111827;font-size:15px;margin-bottom:6px;}',
      '#' + ROOT_ID + ' .apu-active-bar{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:12px;background:#111827;color:#fff;margin-bottom:14px;}',
      '#' + ROOT_ID + ' .apu-active-bar .t{font-size:12px;font-weight:800;flex:1;min-width:0;}',
      '#' + ROOT_ID + ' .apu-active-bar .u{font-size:11px;opacity:.75;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
      '#' + ROOT_ID + ' .apu-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:14px;}',
      '#' + ROOT_ID + ' .apu-grid.hz{grid-template-columns:repeat(auto-fill,minmax(300px,1fr));}',
      '#' + ROOT_ID + ' .apu-demo{border:1px solid #e5e7eb;background:#fff;border-radius:12px;overflow:hidden;cursor:pointer;text-align:left;padding:0;aspect-ratio:3/4;display:flex;flex-direction:column;}',
      '#' + ROOT_ID + ' .apu-demo.hz-card{aspect-ratio:16/10;}',
      '#' + ROOT_ID + ' .apu-demo:hover{box-shadow:0 10px 24px rgba(0,0,0,.08);}',
      '#' + ROOT_ID + ' .apu-scratch{border:2px dashed #d1d5db;align-items:center;justify-content:center;gap:8px;color:#6b7280;}',
      '#' + ROOT_ID + ' .site-mock{flex:1;background:#eef2ff;display:flex;flex-direction:column;}',
      '#' + ROOT_ID + ' .site-mock .page{flex:1;margin:8px;border-radius:6px;border:1px solid #e5e7eb;background:#fff;}',
      '#' + ROOT_ID + ' .hbar{display:flex;align-items:center;gap:10px;padding:12px 14px;min-height:56px;color:#fff;font-size:12px;box-sizing:border-box;width:100%;}',
      '#' + ROOT_ID + ' .hbar.live{min-height:64px;padding:14px 16px;font-size:13px;}',
      '#' + ROOT_ID + ' .hbar .txt{flex:1;font-weight:700;line-height:1.3;min-width:0;}',
      '#' + ROOT_ID + ' .hbar .sub{display:block;font-weight:500;opacity:.85;font-size:11px;margin-top:2px;}',
      '#' + ROOT_ID + ' .hbar .fi{height:30px;min-width:88px;border-radius:999px;border:1px solid rgba(255,255,255,.35);background:rgba(255,255,255,.12);font-size:11px;display:flex;align-items:center;padding:0 12px;color:rgba(255,255,255,.9);box-sizing:border-box;white-space:nowrap;}',
      '#' + ROOT_ID + ' .hbar.light .fi{border-color:#d1d5db;background:#fff;color:#9ca3af;}',
      '#' + ROOT_ID + ' .hbar .pill{height:30px;padding:0 14px;border-radius:999px;font-size:11px;font-weight:800;display:flex;align-items:center;white-space:nowrap;flex-shrink:0;}',
      '#' + ROOT_ID + ' .hbar .xx{width:20px;height:20px;border-radius:999px;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.12);flex-shrink:0;}',
      '#' + ROOT_ID + ' .mini{flex:1;display:flex;flex-direction:column;}',
      '#' + ROOT_ID + ' .mini-hero{height:70px;display:flex;align-items:center;justify-content:center;font-size:28px;}',
      '#' + ROOT_ID + ' .mini-hero.product{height:118px;font-size:42px;}',
      '#' + ROOT_ID + ' .mini-body{padding:10px;flex:1;display:flex;flex-direction:column;gap:6px;}',
      '#' + ROOT_ID + ' .mini-body.dark{background:#111827;color:#f9fafb;}',
      '#' + ROOT_ID + ' .mini-body.dark .mini-msg{color:#9ca3af;}',
      '#' + ROOT_ID + ' .mini-title{font-size:12px;font-weight:800;line-height:1.25;}',
      '#' + ROOT_ID + ' .mini-msg{font-size:11px;color:#6b7280;line-height:1.3;}',
      '#' + ROOT_ID + ' .mini-cta{margin-top:auto;align-self:stretch;text-align:center;padding:8px 10px;border-radius:8px;color:#fff;font-size:11px;font-weight:800;}',
      '#' + ROOT_ID + ' .mini-title{font-size:13px;font-weight:800;}',
      '#' + ROOT_ID + ' .mini-msg{font-size:11px;color:#6b7280;}',
      '#' + ROOT_ID + ' .mini-cta{margin-top:auto;height:30px;border-radius:8px;color:#fff;font-size:11px;font-weight:700;display:flex;align-items:center;justify-content:center;}',
      '#' + ROOT_ID + ' .cta-mock{position:relative;flex:1;background:#e8edf3;overflow:hidden;min-height:0;}',
      '#' + ROOT_ID + ' .cta-mock .cta-page{position:absolute;inset:10px;border-radius:6px;background:#fff;border:1px solid #e5e7eb;box-shadow:inset 0 0 0 1px rgba(255,255,255,.6);}',
      '#' + ROOT_ID + ' .cta-mock .cta-lines{position:absolute;left:18px;right:40%;top:22px;display:flex;flex-direction:column;gap:6px;opacity:.35;}',
      '#' + ROOT_ID + ' .cta-mock .cta-lines i{display:block;height:6px;border-radius:4px;background:#cbd5e1;}',
      '#' + ROOT_ID + ' .cta-card{position:absolute;background:#fff;border-radius:10px;box-shadow:0 10px 28px rgba(15,23,42,.18);overflow:hidden;z-index:2;}',
      '#' + ROOT_ID + ' .cta-card.sq{right:14px;bottom:14px;width:118px;padding:10px;text-align:center;}',
      '#' + ROOT_ID + ' .cta-card.row{right:12px;bottom:14px;width:168px;padding:8px;display:flex;gap:8px;align-items:center;text-align:left;}',
      '#' + ROOT_ID + ' .cta-card.tall{left:50%;top:50%;transform:translate(-50%,-50%);width:118px;background:#1f2937;color:#fff;}',
      '#' + ROOT_ID + ' .cta-card.bar-top{left:10px;right:10px;top:10px;display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:0 0 8px 8px;}',
      '#' + ROOT_ID + ' .cta-card.bar-bot{left:10px;right:10px;bottom:10px;display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:8px 8px 0 0;}',
      '#' + ROOT_ID + ' .cta-ph{width:100%;height:62px;object-fit:cover;border-radius:6px;display:block;background:#f1f5f9;}',
      '#' + ROOT_ID + ' .cta-card.row .cta-ph{width:52px;height:52px;flex-shrink:0;border-radius:6px;}',
      '#' + ROOT_ID + ' .cta-card.tall .cta-ph{height:88px;border-radius:0;}',
      '#' + ROOT_ID + ' .cta-ph.emoji{display:flex;align-items:center;justify-content:center;font-size:34px;background:linear-gradient(160deg,#f8fafc,#e2e8f0);}',
      '#' + ROOT_ID + ' .cta-card .t{font-size:9px;font-weight:800;line-height:1.2;margin-top:6px;color:#111;}',
      '#' + ROOT_ID + ' .cta-card .m{font-size:8px;color:#6b7280;line-height:1.25;margin-top:2px;}',
      '#' + ROOT_ID + ' .cta-card.tall .t,#' + ROOT_ID + ' .cta-card.tall .m{padding:0 8px;color:#fff;}',
      '#' + ROOT_ID + ' .cta-card.tall .m{color:#9ca3af;}',
      '#' + ROOT_ID + ' .cta-card .b{margin-top:7px;height:22px;border-radius:6px;background:#2563eb;color:#fff;font-size:8px;font-weight:800;display:flex;align-items:center;justify-content:center;}',
      '#' + ROOT_ID + ' .cta-card.row .cta-meta{min-width:0;flex:1;}',
      '#' + ROOT_ID + ' .cta-card.row .t{margin-top:0;}',
      '#' + ROOT_ID + ' .cta-card.row .b{margin-top:5px;}',
      '#' + ROOT_ID + ' .cta-card.tall .b{margin:8px;}',
      '#' + ROOT_ID + ' .cta-card.bar-top .t,#' + ROOT_ID + ' .cta-card.bar-bot .t{flex:1;margin:0;font-size:10px;color:inherit;}',
      '#' + ROOT_ID + ' .cta-card.bar-top .b,#' + ROOT_ID + ' .cta-card.bar-bot .b{margin:0;padding:0 10px;flex-shrink:0;}',
      '#' + ROOT_ID + ' .cta-badge{position:absolute;top:8px;left:8px;background:#7c3aed;color:#fff;font-size:8px;font-weight:800;padding:2px 6px;border-radius:4px;z-index:3;}',
      '#' + ROOT_ID + ' .modal-product-img{width:100%;height:160px;object-fit:cover;display:block;border-radius:10px 10px 0 0;margin:0 0 12px;}',
      '#' + ROOT_ID + ' .float-product-img{width:100%;height:120px;object-fit:cover;display:block;border-radius:8px;margin:0 0 10px;}',
      '#' + ROOT_ID + ' .float-product-row{display:flex;gap:12px;align-items:center;}',
      '#' + ROOT_ID + ' .float-product-row img{width:84px;height:84px;object-fit:cover;border-radius:8px;flex-shrink:0;}',
      '#' + ROOT_ID + ' .float-product-row .float-copy{min-width:0;flex:1;}',
      '#' + ROOT_ID + ' .cta-badge-live{display:inline-block;background:#7c3aed;color:#fff;font-size:10px;font-weight:800;padding:2px 7px;border-radius:4px;margin-bottom:6px;}',
      '#' + ROOT_ID + ' .float-panel{position:absolute;right:12px;bottom:12px;width:132px;border-radius:14px;background:#fff;box-shadow:0 14px 36px rgba(15,23,42,.22);overflow:hidden;z-index:2;text-align:left;}',
      '#' + ROOT_ID + ' .float-panel.dark{background:#111827;color:#fff;}',
      '#' + ROOT_ID + ' .float-panel .fp-hero{height:72px;width:100%;object-fit:cover;display:block;background:#e2e8f0;}',
      '#' + ROOT_ID + ' .float-panel .fp-body{padding:8px;}',
      '#' + ROOT_ID + ' .float-panel .fp-t{font-size:9px;font-weight:800;line-height:1.25;}',
      '#' + ROOT_ID + ' .float-panel .fp-m{font-size:8px;opacity:.7;margin-top:2px;line-height:1.25;}',
      '#' + ROOT_ID + ' .float-panel .fp-in{height:16px;border:1px solid #e5e7eb;border-radius:5px;background:#fff;margin-top:5px;font-size:7px;color:#9ca3af;display:flex;align-items:center;padding:0 5px;}',
      '#' + ROOT_ID + ' .float-panel.dark .fp-in{background:#1f2937;border-color:#374151;color:#9ca3af;}',
      '#' + ROOT_ID + ' .float-panel .fp-btn{margin-top:6px;height:20px;border-radius:6px;display:flex;align-items:center;justify-content:center;font-size:8px;font-weight:800;color:#fff;}',
      '#' + ROOT_ID + ' .float-panel .fp-socials{display:flex;gap:4px;margin-top:6px;}',
      '#' + ROOT_ID + ' .float-panel .fp-socials span{width:18px;height:18px;border-radius:999px;display:flex;align-items:center;justify-content:center;font-size:8px;font-weight:800;color:#fff;}',
      '#' + ROOT_ID + ' .social-row{display:flex;gap:8px;margin-top:10px;}',
      '#' + ROOT_ID + ' .social-row span{width:34px;height:34px;border-radius:999px;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:800;color:#fff;}',
      '#' + ROOT_ID + ' .fld-in-live{height:34px;border:1px solid #d1d5db;border-radius:8px;background:#fff;color:#9ca3af;display:flex;align-items:center;padding:0 10px;font-size:12px;margin-top:8px;}',
      '#' + ROOT_ID + ' .bld{flex:1;min-height:0;display:flex;background:#eceff3;}',
      '#' + ROOT_ID + ' .bld-left,#' + ROOT_ID + ' .bld-right{width:250px;background:#fff;flex-shrink:0;min-height:0;display:flex;flex-direction:column;}',
      '#' + ROOT_ID + ' .bld-left{overflow:auto;border-right:1px solid #e5e7eb;}',
      '#' + ROOT_ID + ' .bld.video-mode .bld-left,#' + ROOT_ID + ' .bld.compact-mode .bld-left{display:none;}',
      '#' + ROOT_ID + ' .bld.video-mode .bld-center,#' + ROOT_ID + ' .bld.compact-mode .bld-center{border-left:0;}',
      '#' + ROOT_ID + ' .canvas.video-space{background:#eef1f4;background-image:radial-gradient(#c5cbd3 1px,transparent 1px);background-size:14px 14px;border-style:solid;border-color:#d1d5db;}',
      '#' + ROOT_ID + ' .tog{display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:13px;color:#374151;margin:14px 0;font-weight:600;}',
      '#' + ROOT_ID + ' .fld-row{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px;}',
      '#' + ROOT_ID + ' .fld-row>label{display:block;font-size:13px;color:#374151;font-weight:600;margin:0;}',
      '#' + ROOT_ID + ' .switch{position:relative;display:inline-block;width:44px;height:26px;flex-shrink:0;}',
      '#' + ROOT_ID + ' .switch input{position:absolute;opacity:0;width:0;height:0;margin:0;padding:0;pointer-events:none;}',
      '#' + ROOT_ID + ' .switch-ui{position:absolute;inset:0;background:#cbd5e1;border-radius:999px;cursor:pointer;transition:background .15s;box-shadow:inset 0 0 0 1px rgba(0,0,0,.06);}',
      '#' + ROOT_ID + ' .switch-ui::before{content:"";position:absolute;width:20px;height:20px;left:3px;top:3px;background:#fff;border-radius:999px;transition:transform .15s;box-shadow:0 1px 3px rgba(0,0,0,.25);}',
      '#' + ROOT_ID + ' .switch input:checked+.switch-ui{background:#22c55e;}',
      '#' + ROOT_ID + ' .switch input:checked+.switch-ui::before{transform:translateX(18px);}',
      '#' + ROOT_ID + ' .bld-right{border-left:1px solid #e5e7eb;padding:0;overflow:hidden;max-height:100%;}',
      '#' + ROOT_ID + ' .bld-right-inner{flex:1 1 auto;min-height:0;overflow-x:hidden;overflow-y:auto;padding:12px 12px 40px;-webkit-overflow-scrolling:touch;}',
      '#' + ROOT_ID + ' .cs-wrap{position:relative;z-index:1;}',
      '#' + ROOT_ID + ' .cs-wrap.cs-open{z-index:20;}',
      '#' + ROOT_ID + ' .cs-btn{width:100%;height:36px;border:1px solid #e5e7eb;border-radius:8px;background:#fff;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:0 10px;font-size:13px;color:#111;cursor:pointer;}',
      '#' + ROOT_ID + ' .cs-val{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-align:left;}',
      '#' + ROOT_ID + ' .cs-caret{font-style:normal;color:#6b7280;font-size:12px;}',
      '#' + ROOT_ID + ' .cs-list{display:none;background:#fff;border:1px solid #e5e7eb;border-radius:8px;box-shadow:0 14px 36px rgba(15,23,42,.16);overflow-y:auto;}',
      '#' + ROOT_ID + ' .cs-open .cs-list{display:block;}',
      '#' + ROOT_ID + ' .cs-grp{padding:8px 10px 4px;font-size:11px;font-weight:800;color:#9ca3af;text-transform:uppercase;letter-spacing:.04em;background:#f9fafb;position:sticky;top:0;z-index:1;}',
      '#' + ROOT_ID + ' .cs-opt{width:100%;border:0;background:#fff;text-align:left;padding:8px 12px;font-size:13px;color:#374151;cursor:pointer;display:block;}',
      '#' + ROOT_ID + ' .cs-opt:hover{background:#eff6ff;color:#2563eb;}',
      '#' + ROOT_ID + ' .cs-opt.active{background:#dbeafe;color:#2563eb;font-weight:700;}',
      '#' + ROOT_ID + ' .bld-rtabs{display:flex;border-bottom:1px solid #e5e7eb;background:#fff;flex-shrink:0;}',
      '#' + ROOT_ID + ' .bld-rtab{flex:1;display:flex;align-items:center;justify-content:center;gap:6px;height:44px;border:0;border-bottom:2px solid transparent;background:transparent;color:#6b7280;font-size:12px;font-weight:700;cursor:pointer;}',
      '#' + ROOT_ID + ' .bld-rtab.active{color:#2563eb;border-bottom-color:#2563eb;background:#f8fafc;}',
      '#' + ROOT_ID + ' .bld-rtab-ic{font-size:14px;line-height:1;}',
      '#' + ROOT_ID + ' .seg{display:flex;gap:0;border:1px solid #e5e7eb;border-radius:8px;overflow:hidden;}',
      '#' + ROOT_ID + ' .seg button{flex:1;height:36px;border:0;background:#fff;color:#374151;font-size:12px;font-weight:600;cursor:pointer;}',
      '#' + ROOT_ID + ' .seg button.active{background:#2563eb;color:#fff;}',
      '#' + ROOT_ID + ' .video-stage.has-video{background:#000;}',
      '#' + ROOT_ID + ' .video-stage.has-video .video-wave{display:none;}',
      '#' + ROOT_ID + ' .video-embed{position:absolute;inset:0;z-index:2;background:#000;}',
      '#' + ROOT_ID + ' .video-embed iframe{width:100%;height:100%;border:0;display:block;}',
      '#' + ROOT_ID + ' .video-card.horiz{width:320px;height:180px;}',
      '#' + ROOT_ID + ' .bld-center{flex:1;min-width:0;display:flex;flex-direction:column;padding:16px;overflow:auto;}',
      '#' + ROOT_ID + ' .bld-tabs{display:flex;gap:6px;padding:10px;border-bottom:1px solid #e5e7eb;}',
      '#' + ROOT_ID + ' .el{width:calc(50% - 4px);display:inline-flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;border:1px solid #e5e7eb;border-radius:10px;padding:12px 6px;margin:4px;background:#fff;cursor:pointer;font-size:11px;color:#374151;}',
      '#' + ROOT_ID + ' .el:hover{border-color:#93c5fd;background:#eff6ff;}',
      '#' + ROOT_ID + ' .el i{font-style:normal;font-size:16px;font-weight:700;}',
      '#' + ROOT_ID + ' .canvas{flex:1;background:#dbe3ea;border-radius:8px;border:1px dashed #94a3b8;position:relative;min-height:420px;overflow:hidden;}',
      '#' + ROOT_ID + ' .canvas.hz-canvas{overflow:visible;}',
      '#' + ROOT_ID + ' .canvas.soft{background:#e8eef3;border-style:solid;display:flex;align-items:center;justify-content:center;}',
      '#' + ROOT_ID + ' .canvas.dim{background:rgba(15,23,42,.35);}',
      '#' + ROOT_ID + ' .canvas-page{position:absolute;inset:70px 24px 24px;background:repeating-linear-gradient(0deg,#fff,#fff 12px,#f8fafc 12px,#f8fafc 24px);border-radius:6px;opacity:.95;border:1px solid #cbd5e1;}',
      '#' + ROOT_ID + ' .canvas.hz-canvas .canvas-page{top:96px;}',
      '#' + ROOT_ID + ' .canvas.hz-canvas.has-fields .canvas-page{top:108px;}',
      '#' + ROOT_ID + ' .hz-frame{position:absolute;left:0;right:0;z-index:3;box-sizing:border-box;}',
      '#' + ROOT_ID + ' .hz-frame.top{top:0;}',
      '#' + ROOT_ID + ' .hz-frame.bottom{bottom:0;top:auto;}',
      '#' + ROOT_ID + ' .hz-frame.selected{outline:2px solid #60a5fa;outline-offset:0;}',
      '#' + ROOT_ID + ' .hz-inner{flex:1;min-width:0;display:flex;align-items:center;gap:10px;flex-wrap:wrap;}',
      '#' + ROOT_ID + ' .selected{outline:2px solid #60a5fa;outline-offset:-2px;}',
      '#' + ROOT_ID + ' .hz-frame.selected.selected{outline-offset:0;}',
      '#' + ROOT_ID + ' .dropzone{flex:1;min-height:44px;border:1px dashed rgba(255,255,255,.55);border-radius:8px;background:rgba(255,255,255,.92);color:#64748b;display:flex;align-items:center;justify-content:center;gap:10px;padding:10px 14px;}',
      '#' + ROOT_ID + ' .drop-aa{width:28px;height:28px;border-radius:6px;background:#e2e8f0;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:12px;color:#334155;}',
      '#' + ROOT_ID + ' .drop-txt{font-size:13px;font-weight:600;}',
      '#' + ROOT_ID + ' .vol{display:flex;align-items:center;gap:10px;}',
      '#' + ROOT_ID + ' .vol input[type=range]{flex:1;accent-color:#2563eb;height:4px;cursor:pointer;}',
      '#' + ROOT_ID + ' .vol input[type=number]{width:72px;flex-shrink:0;height:36px;border:1px solid #e5e7eb;border-radius:8px;padding:0 8px;font-size:13px;box-sizing:border-box;}',
      '#' + ROOT_ID + ' .canvas.float-space{display:block;background:#eef1f4;background-image:radial-gradient(#c5cbd3 1px,transparent 1px);background-size:14px 14px;border-style:solid;border-color:#d1d5db;}',
      '#' + ROOT_ID + ' .float-card{position:absolute !important;z-index:2;max-width:calc(100% - 48px);margin:0;}',
      '#' + ROOT_ID + ' .float-card.pos-bottom-left{left:24px;right:auto;top:auto;bottom:24px;transform:none;}',
      '#' + ROOT_ID + ' .float-card.pos-bottom-right{right:24px;left:auto;top:auto;bottom:24px;transform:none;}',
      '#' + ROOT_ID + ' .float-card.pos-bottom-center{left:50%;right:auto;top:auto;bottom:24px;transform:translateX(-50%);}',
      '#' + ROOT_ID + ' .float-card.pos-left{left:24px;right:auto;top:50%;bottom:auto;transform:translateY(-50%);}',
      '#' + ROOT_ID + ' .float-card.pos-right{right:24px;left:auto;top:50%;bottom:auto;transform:translateY(-50%);}',
      '#' + ROOT_ID + ' .float-card.pos-center{left:50%;right:auto;top:50%;bottom:auto;transform:translate(-50%,-50%);}',
      '#' + ROOT_ID + ' .float-card.pos-top-left{left:24px;right:auto;top:24px;bottom:auto;transform:none;}',
      '#' + ROOT_ID + ' .float-card.pos-top-right{right:24px;left:auto;top:24px;bottom:auto;transform:none;}',
      '#' + ROOT_ID + ' .float-card.pos-top-center{left:50%;right:auto;top:24px;bottom:auto;transform:translateX(-50%);}',
      '#' + ROOT_ID + ' .modal-card{position:relative;max-width:min(92%,100%);box-sizing:border-box;}',
      '#' + ROOT_ID + ' .float-card{box-sizing:border-box;}',
      '#' + ROOT_ID + ' .modal-body{display:flex;flex-direction:column;gap:10px;}',
      '#' + ROOT_ID + ' .apu-preview-card{will-change:transform,opacity;}',
      '#' + ROOT_ID + ' .video-card{position:absolute;right:28px;bottom:28px;width:196px;height:348px;overflow:hidden;display:flex;flex-direction:column;border-radius:12px;background:#0b5cff;}',
      '#' + ROOT_ID + ' .video-card.left{right:auto;left:28px;}',
      '#' + ROOT_ID + ' .video-stage{flex:1;min-height:0;position:relative;background:linear-gradient(165deg,#0d9488 0%,#0ea5e9 42%,#1d4ed8 100%);overflow:hidden;}',
      '#' + ROOT_ID + ' .video-wave{position:absolute;inset:0;opacity:.55;background:' +
        'radial-gradient(ellipse 80% 45% at 20% 75%,rgba(255,255,255,.35),transparent 60%),' +
        'radial-gradient(ellipse 70% 40% at 85% 35%,rgba(255,255,255,.22),transparent 55%),' +
        'repeating-linear-gradient(115deg,transparent 0 14px,rgba(255,255,255,.07) 14px 16px);}',
      '#' + ROOT_ID + ' .video-stage .dropzone{position:absolute;left:10px;right:10px;top:42%;transform:translateY(-50%);min-height:40px;opacity:.95;}',
      '#' + ROOT_ID + ' .video-stage .video-blocks{position:absolute;inset:12px;display:flex;flex-direction:column;gap:8px;align-items:flex-start;justify-content:flex-start;z-index:1;}',
      '#' + ROOT_ID + ' .video-bar{flex-shrink:0;height:54px;background:#0b1220;display:flex;align-items:center;justify-content:center;padding:0 10px;position:relative;}',
      '#' + ROOT_ID + ' .video-link{height:32px;padding:0 12px;border:0;border-radius:6px;background:#14b8a6;color:#fff;font-weight:700;font-size:12px;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
      '#' + ROOT_ID + ' .video-bolt{position:absolute;left:50%;bottom:-1px;transform:translateX(-50%);width:22px;height:14px;display:flex;align-items:flex-end;justify-content:center;font-size:12px;line-height:1;color:#facc15;pointer-events:none;}',
      '#' + ROOT_ID + ' .video-card .frame-x{top:8px;right:8px;background:rgba(15,23,42,.35);}',
      '#' + ROOT_ID + ' .launcher{position:absolute;right:28px;bottom:28px;width:56px;height:56px;border-radius:999px;background:#fff;display:flex;align-items:center;justify-content:center;font-size:22px;color:#2563eb;border:1px solid #e5e7eb;}',
      '#' + ROOT_ID + ' .launcher.left{right:auto;left:28px;}',
      '#' + ROOT_ID + ' .launcher-sq{position:absolute;right:28px;bottom:28px;width:56px;height:56px;border:1px solid #e5e7eb;background:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;overflow:hidden;box-sizing:border-box;}',
      '#' + ROOT_ID + ' .launcher-sq.left{right:auto;left:28px;}',
      '#' + ROOT_ID + ' .launcher-sq:not(.has-cover).size-s{width:44px;height:44px;}',
      '#' + ROOT_ID + ' .launcher-sq:not(.has-cover).size-l{width:72px;height:72px;}',
      '#' + ROOT_ID + ' .launcher-sq.has-cover{width:80px;height:auto !important;min-height:80px;padding:6px 6px 8px;align-items:stretch;justify-content:flex-start;}',
      '#' + ROOT_ID + ' .launcher-sq.has-cover.size-s{width:64px !important;min-height:64px;padding:4px;}',
      '#' + ROOT_ID + ' .launcher-sq.has-cover.size-l{width:100px !important;min-height:100px;padding:8px;}',
      '#' + ROOT_ID + ' .launcher-sq.has-cover.cover-only{width:56px !important;height:56px !important;min-height:56px;padding:0;}',
      '#' + ROOT_ID + ' .launcher-sq.has-cover.cover-only.size-s{width:44px !important;height:44px !important;min-height:44px;}',
      '#' + ROOT_ID + ' .launcher-sq.has-cover.cover-only.size-l{width:72px !important;height:72px !important;min-height:72px;}',
      '#' + ROOT_ID + ' .launcher-cover-img{width:100%;aspect-ratio:1;object-fit:cover;border-radius:2px;display:block;flex-shrink:0;margin-bottom:4px;min-height:40px;background:#f3f4f6;}',
      '#' + ROOT_ID + ' .launcher-sq.cover-only .launcher-cover-img{margin:0;border-radius:0;aspect-ratio:unset;height:100%;min-height:100%;}',
      '#' + ROOT_ID + ' .launcher-txt{font-size:9px;font-weight:600;color:#374151;text-align:center;padding:0 2px;line-height:1.25;word-break:break-word;width:100%;}',
      '#' + ROOT_ID + ' .cover-item-row{display:flex;align-items:center;gap:8px;padding:8px 10px;border:1px solid #e5e7eb;border-radius:8px;margin-bottom:12px;background:#fff;}',
      '#' + ROOT_ID + ' .cover-item-thumb{width:40px;height:40px;object-fit:cover;border-radius:4px;flex-shrink:0;border:1px solid #e5e7eb;}',
      '#' + ROOT_ID + ' .cover-item-title{flex:1;font-size:12px;font-weight:600;color:#374151;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0;}',
      '#' + ROOT_ID + ' .cover-item-actions{display:flex;gap:4px;flex-shrink:0;}',
      '#' + ROOT_ID + ' .cover-item-actions button{width:30px;height:30px;border:0;border-radius:6px;background:#f3f4f6;cursor:pointer;font-size:14px;display:flex;align-items:center;justify-content:center;}',
      '#' + ROOT_ID + ' .cover-item-actions button:hover{background:#e5e7eb;}',
      '#' + ROOT_ID + ' .cover-btn{width:100%;height:36px;border:1px solid #e5e7eb;border-radius:8px;background:#fff;color:#374151;font-size:13px;font-weight:600;cursor:pointer;margin-bottom:12px;display:flex;align-items:center;justify-content:center;gap:8px;}',
      '#' + ROOT_ID + ' .frame-x{position:absolute;top:8px;right:8px;width:26px;height:26px;border:0;border-radius:999px;background:rgba(0,0,0,.15);color:#fff;cursor:default;z-index:3;}',
      '#' + ROOT_ID + ' .frame-x.corner{position:absolute;right:18px;bottom:58px;top:auto;}',
      '#' + ROOT_ID + ' .bld-tools{display:flex;align-items:center;gap:8px;margin-bottom:10px;}',
      '#' + ROOT_ID + ' .dev{width:32px;height:32px;border-radius:8px;background:#fff;border:1px solid #e5e7eb;display:flex;align-items:center;justify-content:center;}',
      '#' + ROOT_ID + ' .blk{flex-shrink:0;}',
      '#' + ROOT_ID + ' .canvas-bar{position:absolute;left:0;right:0;top:0;display:flex;align-items:center;gap:10px;padding:10px 14px;z-index:2;}',
      '#' + ROOT_ID + ' .canvas-bar.selected{outline:2px solid #60a5fa;outline-offset:-2px;}',
      '#' + ROOT_ID + ' .fld{margin-bottom:12px;}',
      '#' + ROOT_ID + ' .fld label{display:block;font-size:12px;color:#6b7280;margin-bottom:4px;font-weight:600;}',
      '#' + ROOT_ID + ' .fld input[type=text],#' + ROOT_ID + ' .fld input[type=number],#' + ROOT_ID + ' .fld select{width:100%;height:36px;border:1px solid #e5e7eb;border-radius:8px;padding:0 10px;font-size:13px;box-sizing:border-box;}',
      '#' + ROOT_ID + ' .fld input[type=color]{width:100%;height:36px;border:1px solid #e5e7eb;border-radius:8px;padding:2px;background:#fff;}',
      '#' + ROOT_ID + ' .row2{display:grid;grid-template-columns:1fr 1fr;gap:8px;}',
      '#' + ROOT_ID + ' .chk{display:flex;align-items:center;gap:8px;font-size:13px;color:#374151;margin:8px 0;}',
      '#' + ROOT_ID + ' .layouts{display:flex;gap:6px;}',
      '#' + ROOT_ID + ' .layouts button{flex:1;height:36px;border:1px solid #e5e7eb;border-radius:8px;background:#fff;cursor:pointer;}',
      '#' + ROOT_ID + ' .layouts button.active{border-color:#2563eb;background:#dbeafe;}',
      // Tablet/móvil: la lista de categorías pasa de columna lateral a tira de chips
      // horizontal para no perder los filtros al reducir el ancho.
      '@media (max-width:900px){#' + ROOT_ID + ' .bld-left{display:none;} #' + ROOT_ID + ' .bld-right{width:210px;}',
      '#' + ROOT_ID + ' .apu-main{flex-direction:column;}',
      '#' + ROOT_ID + ' .apu-side{width:auto;flex-shrink:0;display:flex;gap:6px;overflow-x:auto;overflow-y:hidden;border-right:0;border-bottom:1px solid #e5e7eb;padding:8px 10px;-webkit-overflow-scrolling:touch;scrollbar-width:none;}',
      '#' + ROOT_ID + ' .apu-side::-webkit-scrollbar{display:none;}',
      '#' + ROOT_ID + ' .apu-side .lbl{display:none;}',
      '#' + ROOT_ID + ' .apu-side button.f{width:auto;flex:0 0 auto;white-space:nowrap;background:#f3f4f6;padding:7px 12px;margin:0;font-size:12px;font-weight:600;}}',
      '@media (max-width:640px){#' + ROOT_ID + ' .apu-shell{width:100vw;height:100vh;height:100dvh;border-radius:0;}',
      '#' + ROOT_ID + ' .apu-top{height:auto;min-height:52px;flex-wrap:wrap;padding:8px 10px;gap:6px;}',
      '#' + ROOT_ID + ' .apu-top h1{order:-1;flex:1 1 100%;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
      '#' + ROOT_ID + ' .apu-top .apu-close{margin-left:auto;}',
      '#' + ROOT_ID + ' .apu-tab,#' + ROOT_ID + ' .apu-btn{padding:7px 10px;font-size:11px;}',
      '#' + ROOT_ID + ' .apu-content{padding:12px 10px 20px;}',
      '#' + ROOT_ID + ' .apu-content h2{font-size:17px;margin-bottom:10px;}',
      '#' + ROOT_ID + ' .apu-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;}',
      '#' + ROOT_ID + ' .apu-grid.hz{grid-template-columns:minmax(0,1fr);}',
      '#' + ROOT_ID + ' .apu-empty{padding:22px 14px;}',
      '#' + ROOT_ID + ' .apu-urls{margin:0;padding:16px 14px;border-radius:12px;}',
      '#' + ROOT_ID + ' .apu-urls .row{flex-direction:column;}',
      '#' + ROOT_ID + ' .apu-urls .mini{padding:10px 12px;}',
      '#' + ROOT_ID + ' .apu-proj-head{flex-direction:column;align-items:stretch;}',
      '#' + ROOT_ID + ' .apu-proj-actions{flex-wrap:wrap;}}',
      buildAnimCss()
    ].join('');
    document.head.appendChild(css);
  }

  function hbarHtml(d, compact) {
    var light = (d.bg === '#ffffff' || d.bg === '#fff' || (d.color && d.color.indexOf('#1') === 0 && d.bg.indexOf('#fff') === 0));
    light = d.bg === '#ffffff' || d.bg === '#fff' || d.bg === '#fff7ed';
    var style = 'background:' + d.bg + ';color:' + (d.color || '#fff') + ';';
    if (d.border) style += 'border-bottom:1px solid #e5e7eb;';
    if (d.shadow) style += 'box-shadow:0 2px 10px rgba(0,0,0,.12);';
    if (d.radius != null) style += 'border-radius:0 0 ' + d.radius + 'px ' + d.radius + 'px;';
    var namePh = d.namePlaceholder || 'Your name';
    var emailPh = d.emailPlaceholder || 'Your email';
    var fields = '';
    if (d.showName) fields += '<div class="fi">' + esc(namePh) + '</div>';
    if (d.showEmail) fields += '<div class="fi">' + esc(emailPh) + '</div>';
    if (fields) fields = '<div style="display:flex;gap:6px;flex-shrink:0">' + fields + '</div>';
    var sub = d.msg ? '<span class="sub">' + esc(d.msg) + '</span>' : '';
    var btn = d.showButton !== false ? '<div class="pill" style="background:' + d.ctaBg + ';color:' + d.ctaColor + ';border-radius:' + (d.radius || 4) + 'px">' + esc(d.cta) + '</div>' : '';
    var xx = d.showClose !== false ? '<div class="xx">×</div>' : '';
    return '<div class="hbar' + (light ? ' light' : '') + (compact ? '' : ' live') + '" style="' + style + '"><div class="txt">' + esc(d.title) + sub + '</div>' + fields + btn + xx + '</div>';
  }

  function socialChipsHtml(socials, mini) {
    var map = {
      wa: { l: 'W', bg: '#25d366' },
      ig: { l: 'I', bg: '#E1306C' },
      ms: { l: 'M', bg: '#0084ff' },
      tg: { l: 'T', bg: '#229ED9' },
    };
    var list = Array.isArray(socials) ? socials : [];
    if (!list.length) return '';
    var cls = mini ? 'fp-socials' : 'social-row';
    return '<div class="' + cls + '">' + list.map(function (k) {
      var s = map[k] || { l: '•', bg: '#64748b' };
      return '<span style="background:' + s.bg + '">' + s.l + '</span>';
    }).join('') + '</div>';
  }

  function floatPreviewHtml(d) {
    var dark = (d.bg && (d.bg === '#111827' || d.bg === '#0f172a' || String(d.bg).indexOf('#1') === 0 && d.color === '#fff'));
    var hero = d.productImage
      ? '<img class="fp-hero" src="' + attrUrl(d.productImage) + '" alt="" loading="lazy"/>'
      : '<div class="fp-hero" style="display:flex;align-items:center;justify-content:center;font-size:28px;background:linear-gradient(160deg,#e2e8f0,#cbd5e1)">' + esc(d.emoji || '✨') + '</div>';
    var inputs = '';
    if (d.showName) inputs += '<div class="fp-in">' + esc(d.namePlaceholder || 'Name') + '</div>';
    if (d.showEmail) inputs += '<div class="fp-in">' + esc(d.emailPlaceholder || 'Email') + '</div>';
    var pop =
      '<div class="float-panel' + (dark ? ' dark' : '') + '" style="background:' + (d.bg || '#fff') + ';color:' + (d.color || '#111') + '">' +
      hero +
      '<div class="fp-body">' +
      '<div class="fp-t">' + esc(d.title) + '</div>' +
      (d.msg ? '<div class="fp-m">' + esc(d.msg) + '</div>' : '') +
      inputs +
      '<div class="fp-btn" style="background:' + (d.ctaBg || d.accent || '#2563eb') + ';color:' + (d.ctaColor || '#fff') + '">' + esc(d.cta || 'Continuar') + '</div>' +
      socialChipsHtml(d.socials, true) +
      '</div></div>';
    return (
      '<div class="cta-mock">' +
      '<div class="cta-page"></div>' +
      '<div class="cta-lines"><i style="width:70%"></i><i style="width:55%"></i><i style="width:62%"></i><i style="width:40%"></i></div>' +
      pop +
      '</div>'
    );
  }

  function ctaPreviewHtml(d) {
    var img = d.productImage
      ? '<img class="cta-ph" src="' + attrUrl(d.productImage) + '" alt="" loading="lazy"/>'
      : '<div class="cta-ph emoji">' + esc(d.emoji || '✨') + '</div>';
    var badge = d.badge ? '<span class="cta-badge">' + esc(d.badge) + '</span>' : '';
    var btn = '<div class="b" style="background:' + (d.ctaBg || d.accent || '#2563eb') + ';color:' + (d.ctaColor || '#fff') + '">' + esc(d.cta || 'Shop now') + '</div>';
    var pop = '';
    var preview = d.preview || 'cta-float-sq';
    if (preview === 'cta-top') {
      pop =
        '<div class="cta-card bar-top" style="background:' + (d.bg || '#facc15') + ';color:' + (d.color || '#111') + '">' +
        '<div class="t">' + esc(d.title) + '</div>' + btn +
        '</div>';
    } else if (preview === 'cta-bottom') {
      pop =
        '<div class="cta-card bar-bot" style="background:' + (d.bg || '#ea580c') + ';color:' + (d.color || '#fff') + '">' +
        '<span style="font-size:18px">' + esc(d.emoji || '🎆') + '</span>' +
        '<div class="t">' + esc(d.title) + '</div>' + btn +
        '</div>';
    } else if (preview === 'cta-float-row') {
      pop =
        '<div class="cta-card row">' + badge + img +
        '<div class="cta-meta"><div class="t">' + esc(d.title) + '</div><div class="m">' + esc(d.msg) + '</div>' + btn + '</div></div>';
    } else if (preview === 'cta-tall-dark') {
      pop =
        '<div class="cta-card tall" style="background:' + (d.bg || '#1f2937') + '">' + img +
        '<div class="t" style="margin-top:8px">' + esc(d.title) + '</div><div class="m">' + esc(d.msg) + '</div>' + btn +
        '</div>';
    } else {
      pop =
        '<div class="cta-card sq">' + badge + img +
        '<div class="t">' + esc(d.title) + '</div><div class="m">' + esc(d.msg) + '</div>' + btn +
        '</div>';
    }
    return (
      '<div class="cta-mock">' +
      '<div class="cta-page"></div>' +
      '<div class="cta-lines"><i style="width:70%"></i><i style="width:55%"></i><i style="width:62%"></i><i style="width:40%"></i></div>' +
      pop +
      '</div>'
    );
  }

  function miniCard(d) {
    if (d.scratch) {
      return '<button type="button" class="apu-demo apu-scratch' + (state.filter === 'horizontal' ? ' hz-card' : '') + '" data-demo="scratch"><div style="font-size:28px">+</div><div><b>Nuevo pop-up</b><div style="font-size:12px;margin-top:4px">Crear desde cero</div></div></button>';
    }
    var openAttr = d.saved ? ('data-saved-id="' + esc(d.id) + '"') : ('data-demo="' + d.id + '"');
    if (d.filter === 'cta' || (d.preview && String(d.preview).indexOf('cta-') === 0)) {
      return '<button type="button" class="apu-demo" ' + openAttr + '>' + ctaPreviewHtml(d) + '</button>';
    }
    if (d.filter === 'flotante' || d.preview === 'float-panel') {
      return '<button type="button" class="apu-demo" ' + openAttr + '>' + floatPreviewHtml(d) + '</button>';
    }
    if (d.kind === 'horizontal') {
      return '<button type="button" class="apu-demo hz-card" ' + openAttr + '><div class="site-mock">' + hbarHtml(d, true) + '<div class="page"></div></div></button>';
    }
    if (d.kind === 'launcher') {
      return '<button type="button" class="apu-demo" ' + openAttr + '><div class="mini" style="position:relative;min-height:120px;background:#f3f4f6"><span style="position:absolute;right:12px;bottom:12px;width:48px;padding:4px;border:1px solid #e5e7eb;background:#fff;box-shadow:0 4px 12px rgba(0,0,0,.12);border-radius:0;display:flex;flex-direction:column;align-items:center;gap:2px"><span style="width:100%;aspect-ratio:1;background:linear-gradient(135deg,#dbeafe,#dcfce7)"></span><span style="font-size:7px;font-weight:700;color:#374151">Hola</span></span></div></button>';
    }
    if (d.kind === 'floating') {
      return '<button type="button" class="apu-demo" ' + openAttr + '>' + floatPreviewHtml(d) + '</button>';
    }
    var heroBg = d.heroBg || ('linear-gradient(135deg,' + (d.accent || '#dc2626') + '33,' + (d.accent || '#dc2626') + '11)');
    var heroCls = 'mini-hero' + (d.layout === 'product' ? ' product' : '');
    var bodyCls = 'mini-body' + (d.dark ? ' dark' : '');
    var badge = d.saved ? '<div style="position:absolute;top:8px;left:8px;background:#111;color:#fff;font-size:9px;font-weight:800;padding:3px 7px;border-radius:6px;z-index:2">Guardado</div>' : '';
    return '<button type="button" class="apu-demo" style="position:relative" ' + openAttr + '>' + badge + '<div class="mini"><div class="' + heroCls + '" style="background:' + heroBg + '">' + esc(d.emoji || '✨') + '</div><div class="' + bodyCls + '"><div class="mini-title">' + esc(d.title) + '</div><div class="mini-msg">' + esc(d.msg) + '</div><div class="mini-cta" style="background:' + (d.accent || '#dc2626') + '">' + esc(d.cta) + '</div></div></div></button>';
  }

  function galleryHtml() {
    var side = FILTERS.map(function (f) {
      return '<button type="button" class="f' + (state.filter === f.key ? ' active' : '') + '" data-filter="' + f.key + '">' + esc(f.label) + '</button>';
    }).join('');

    var list = [];
    var heading = 'Seleccionar plantilla';
    var empty = '';

    if (state.filter === 'mine') {
      heading = 'Mis popups';
      list = (state.savedPopups || []).map(savedPopupToDemo).filter(Boolean);
      if (state.savedPopupsLoading) {
        empty = '<div class="apu-empty"><strong>Cargando…</strong>Buscando popups guardados de este enlace.</div>';
      } else if (!list.length) {
        empty =
          '<div class="apu-empty"><strong>Aún no hay popups guardados</strong>Elige una plantilla, personalízala y pulsa Guardar. Aquí aparecerán los de este enlace.</div>';
      }
    } else {
      list = DEMOS.filter(function (d) {
        if (d.scratch) return true;
        return state.filter === 'popular' ? d.filter === 'popular' : d.filter === state.filter;
      });
    }

    var gridClass =
      'apu-grid' +
      (state.filter === 'horizontal' || state.filter === 'cookies' || (state.filter === 'mine' && list.some(function (d) { return d.kind === 'horizontal'; }))
        ? ' hz'
        : '');

    return (
      '<div class="apu-main"><aside class="apu-side"><div class="lbl">Plantillas</div>' +
      side +
      '</aside><section class="apu-content"><h2>' +
      esc(heading) +
      '</h2>' +
      (empty || '<div class="' + gridClass + '">' + list.map(miniCard).join('') + '</div>') +
      '</section></div>'
    );
  }

  function urlsHtml() {
    var isPush = state.tab === 'push';
    var catalog = getCompanyCatalogUrl();
    var mode = state.urlsMode || 'list';

    if (mode === 'create' || mode === 'edit') {
      var form = state.projectForm || { name: '', destinationUrl: '' };
      var dest = form.destinationUrl || '';
      var name = form.name || '';
      var destOk = isAbsoluteHttpUrl(dest);
      var nameOk = String(name).trim().length > 0;
      var canSave = destOk && nameOk;
      var err = '';
      if (dest && !destOk) err = 'La URL debe ser http/https absoluta.';
      else if (!nameOk) err = 'Pon un nombre al enlace (ej. ENLACE 1).';
      else if (!canSave) err = 'Completa nombre y URL para guardar el proyecto.';
      return (
        '<div class="apu-content"><div class="apu-urls">' +
        '<h2>' + (mode === 'edit' ? 'Editar enlace' : 'Nuevo enlace / proyecto') + '</h2>' +
        '<p class="hint">Cada URL es un proyecto. Al entrar podrás personalizar cómo se ve el popup y a dónde lleva el botón.</p>' +
        '<div class="fld"><label>Nombre del proyecto</label><input type="text" data-k-proj="name" value="' + esc(name) + '" placeholder="ENLACE 1"/></div>' +
        '<div class="fld"><label>Página donde se muestra</label><div class="row"><input type="url" data-k-proj="destinationUrl" value="' + esc(dest) + '" placeholder="https://apli-catalogo.web.app/catalogo/..."/><button type="button" class="mini" data-use-catalog="1"' + (catalog ? '' : ' disabled') + '>Usar catálogo</button></div>' +
        '<div style="font-size:11px;color:#9ca3af;margin-top:6px">URL pública del catálogo u otra página https.</div></div>' +
        '<div class="err">' + esc(err) + '</div>' +
        '<div class="actions">' +
        '<button type="button" class="apu-btn" data-proj-cancel="1">Cancelar</button>' +
        '<button type="button" class="apu-btn red" data-proj-save="1"' + (canSave ? '' : ' disabled') + '>' +
        (mode === 'edit' ? 'Guardar cambios' : 'Crear y abrir') +
        '</button>' +
        '</div></div></div>'
      );
    }

    if (mode === 'push' && state.activeProjectId) {
      var proj = getActiveProject();
      var destP = (proj && proj.destinationUrl) || state.destinationUrl || '';
      var clickUrl = state.pushUrl || '';
      var destOkP = isAbsoluteHttpUrl(destP);
      var clickOk = isAbsoluteHttpUrl(clickUrl);
      var pushOk = String(state.pushTitle || '').trim() && String(state.pushBody || '').trim();
      var canContinue = destOkP && clickOk && pushOk;
      var errP = '';
      if (!destOkP) errP = 'Este proyecto no tiene una URL válida.';
      else if (clickUrl && !clickOk) errP = 'La URL al hacer clic debe ser http/https absoluta.';
      else if (!pushOk) errP = 'Completa título y cuerpo del push.';
      else if (!canContinue) errP = 'Completa la URL al clic y el contenido para guardar.';
      return (
        '<div class="apu-content"><div class="apu-urls">' +
        '<div class="apu-active-bar"><div class="t">' + esc((proj && proj.name) || 'Proyecto') +
        '<div class="u">' + esc(hostLabel(destP)) + '</div></div></div>' +
        '<h2>Push para este enlace</h2>' +
        '<p class="hint">Se mostrará en la página del proyecto. Configura el mensaje y a dónde lleva el clic.</p>' +
        '<div class="fld"><label>URL al hacer clic</label><input type="url" data-k-state="pushUrl" value="' + esc(clickUrl) + '" placeholder="https://..."/></div>' +
        '<div class="fld"><label>Título del push</label><input type="text" data-k-state="pushTitle" value="' + esc(state.pushTitle || '') + '" placeholder="Nueva oferta"/></div>' +
        '<div class="fld"><label>Cuerpo</label><textarea data-k-state="pushBody" rows="3" placeholder="Descripción corta">' + esc(state.pushBody || '') + '</textarea></div>' +
        '<div class="err">' + esc(errP) + '</div>' +
        '<div class="actions">' +
        '<button type="button" class="apu-btn" data-proj-cancel="1">← Enlaces</button>' +
        '<button type="button" class="apu-btn red" data-save-push="1"' + (canContinue ? '' : ' disabled') + '>Guardar push</button>' +
        '</div></div></div>'
      );
    }

    var list = state.projects || [];
    var cards = list
      .map(function (p, idx) {
        var num = String(idx + 1).padStart(2, '0');
        return (
          '<div class="apu-proj" data-proj-open="' + esc(p.id) + '">' +
          '<div class="badge">' + esc(num) + '</div>' +
          '<div class="meta">' +
          '<div class="name">' + esc(p.name) + '</div>' +
          '<div class="url">' + esc(hostLabel(p.destinationUrl)) + '</div>' +
          '<span class="chip">Proyecto popup</span>' +
          '</div>' +
          '<div class="apu-proj-actions">' +
          '<button type="button" data-proj-edit="' + esc(p.id) + '">Editar</button>' +
          '<button type="button" class="danger" data-proj-del="' + esc(p.id) + '">Eliminar</button>' +
          '</div>' +
          '<div class="go">→</div>' +
          '</div>'
        );
      })
      .join('');

    var empty =
      '<div class="apu-empty"><strong>Aún no tienes enlaces</strong>Crea tu primer proyecto (ENLACE 1) con la URL donde quieres mostrar popups.</div>';

    return (
      '<div class="apu-content"><div class="apu-urls">' +
      '<div class="apu-proj-head">' +
      '<div><h2 style="margin:0">Tus enlaces</h2><p class="sub">' +
      (isPush
        ? 'Elige un proyecto para configurar el push en esa página.'
        : 'Cada URL es un proyecto. Entra para elegir plantilla y personalizar el popup.') +
      '</p></div>' +
      '<button type="button" class="apu-btn red" data-proj-new="1">+ Nuevo enlace</button>' +
      '</div>' +
      (list.length ? '<div class="apu-proj-list">' + cards + '</div>' : empty) +
      '</div></div>'
    );
  }

  function builderHtml() {
    var d = state.draft;
    var isVideo = d.kind === 'video';
    var isLauncher = d.kind === 'launcher';
    var isCompact = isCompactKind(d.kind);
    var els = ELEMENTS.map(function (e) {
      return '<button type="button" class="el" data-add="' + e.id + '"><i>' + e.icon + '</i><span>' + esc(e.label) + '</span></button>';
    }).join('');

    var drop =
      '<div class="dropzone">' +
      '<div class="drop-aa">Aa</div>' +
      '<div class="drop-txt">Arrastra y suelta los elementos necesarios</div>' +
      '</div>';

    var blocksHtml = '';
    if (d.blocks && d.blocks.length) {
      blocksHtml = d.blocks.map(function (b, idx) {
        if (b === 'text') return '<div class="blk" data-bi="' + idx + '" style="font-weight:700;font-size:14px;color:' + (d.color || '#111') + '">' + esc(d.title || 'Texto') + (d.msg ? '<div style="font-weight:500;opacity:.8;margin-top:4px;font-size:12px">' + esc(d.msg) + '</div>' : '') + '</div>';
        if (b === 'button') return '<button type="button" class="blk" style="height:34px;padding:0 14px;border:0;border-radius:' + d.radius + 'px;background:' + d.ctaBg + ';color:' + d.ctaColor + ';font-weight:800">' + esc(d.cta || 'Botón') + '</button>';
        if (b === 'input' || b === 'email') return '<div class="blk" style="height:34px;min-width:120px;border:1px solid #d1d5db;border-radius:' + d.radius + 'px;background:#fff;color:#9ca3af;display:flex;align-items:center;padding:0 10px;font-size:12px">' + esc(d.emailPlaceholder || 'Your email') + '</div>';
        if (b === 'name') return '<div class="blk" style="height:34px;min-width:120px;border:1px solid #d1d5db;border-radius:' + d.radius + 'px;background:#fff;color:#9ca3af;display:flex;align-items:center;padding:0 10px;font-size:12px">' + esc(d.namePlaceholder || 'Your name') + '</div>';
        if (b === 'countdown') return '<div class="blk" style="font-weight:800;font-size:13px">02 : 14 : 33</div>';
        if (b === 'image' || b === 'gallery' || b === 'video') return '<div class="blk" style="width:48px;height:36px;border-radius:6px;background:rgba(255,255,255,.25);display:flex;align-items:center;justify-content:center">🖼</div>';
        if (b === 'messaging') return '<div class="blk" style="width:36px;height:36px;border-radius:999px;background:#229ED9;color:#fff;display:flex;align-items:center;justify-content:center">✈</div>';
        return '<div class="blk" style="opacity:.7;font-size:12px">' + esc(b) + '</div>';
      }).join('');
    }

    var inner = (d.blocks && d.blocks.length) ? blocksHtml : drop;
    var closeBtn = d.showClose !== false ? '<button type="button" class="frame-x">×</button>' : '';
    var frame = '';

    if (d.kind === 'horizontal') {
      var top = d.position !== 'bottom';
      var hasFields = !!(d.showName || d.showEmail);
      frame =
        '<div class="canvas hz-canvas' + (hasFields ? ' has-fields' : '') + '">' +
        '<div class="hz-frame' + (top ? ' top' : ' bottom') + ' selected">' +
        hbarHtml(d, false) +
        '</div><div class="canvas-page"></div></div>';
    } else if (d.kind === 'launcher') {
      var lRad = d.radius != null ? d.radius : 0;
      var lBg = d.bg || '#ffffff';
      var lShadow = d.shadow !== false ? 'box-shadow:0 8px 24px rgba(15,23,42,.16);' : '';
      var lBgImg = d.showBgImage ? 'background-image:linear-gradient(135deg,#e0f2fe 0%,#f0fdf4 100%);background-size:cover;' : '';
      frame =
        '<div class="canvas soft video-space">' +
        '<div class="' + launcherCardClass(d) + '" style="border-radius:' + lRad + 'px;background-color:' + lBg + ';' + lBgImg + lShadow + '">' +
        launcherCardInner(d) +
        '</div></div>';
    } else if (d.kind === 'messaging') {
      var mLeft = d.position === 'left';
      frame =
        '<div class="canvas soft video-space">' +
        '<div class="launcher apu-preview-card' + (mLeft ? ' left' : '') + '" style="' + (d.shadow !== false ? 'box-shadow:0 8px 24px rgba(0,0,0,.18);' : '') + '">' +
        '✈' +
        '</div></div>';
    } else if (d.kind === 'video') {
      var vLeft = d.position === 'left';
      var vRadius = 12;
      var vShadow = d.shadow !== false ? 'box-shadow:0 18px 42px rgba(15,23,42,.32);' : '';
      var vHoriz = d.videoFormat === 'horizontal';
      var hasYt = !!parseYoutubeId(d.youtubeUrl);
      var vStage =
        '<div class="video-stage' + (hasYt ? ' has-video' : '') + '">' +
        videoStageInnerHtml(d, blocksHtml) +
        '</div>';
      frame =
        '<div class="canvas soft video-space">' +
        '<div class="video-card apu-preview-card selected' + (vLeft ? ' left' : '') + (vHoriz ? ' horiz' : '') + '" style="border-radius:' + vRadius + 'px;' + vShadow + '">' +
        vStage +
        '<div class="video-bar">' +
        '<button type="button" class="video-link">' + esc(d.cta || 'Enlace personalizado') + '</button>' +
        '<span class="video-bolt">⚡</span>' +
        '</div>' +
        closeBtn +
        '</div></div>';
    } else if (d.kind === 'floating') {
      var fw = d.width || 360;
      var fpad = d.padding != null ? d.padding : 24;
      var fpos = d.position || 'right';
      var posStyle = {
        'bottom-left': 'left:24px;bottom:24px;right:auto;top:auto;transform:none;',
        'bottom-right': 'right:24px;bottom:24px;left:auto;top:auto;transform:none;',
        'bottom-center': 'left:50%;bottom:24px;right:auto;top:auto;transform:translateX(-50%);',
        'left': 'left:24px;top:50%;right:auto;bottom:auto;transform:translateY(-50%);',
        'right': 'right:24px;top:50%;left:auto;bottom:auto;transform:translateY(-50%);',
        'center': 'left:50%;top:50%;right:auto;bottom:auto;transform:translate(-50%,-50%);',
        'top-left': 'left:24px;top:24px;right:auto;bottom:auto;transform:none;',
        'top-right': 'right:24px;top:24px;left:auto;bottom:auto;transform:none;',
        'top-center': 'left:50%;top:24px;right:auto;bottom:auto;transform:translateX(-50%);',
      }[fpos] || 'right:24px;top:50%;left:auto;bottom:auto;transform:translateY(-50%);';
      var floatInner = '';
      if (d.preview === 'float-panel' || (d.productImage && d.kind === 'floating' && (d.showName || d.showEmail || (d.socials && d.socials.length)))) {
        var floatHero = d.productImage
          ? '<img src="' + attrUrl(d.productImage) + '" alt="" style="width:100%;height:140px;object-fit:cover;border-radius:10px;display:block;margin-bottom:12px;"/>'
          : '';
        floatInner =
          floatHero +
          '<div style="font-weight:800;font-size:16px;line-height:1.3;color:' + (d.color || '#111') + '">' + esc(d.title || '') + '</div>' +
          (d.msg ? '<div style="font-size:12px;opacity:.75;margin-top:6px;color:' + (d.color || '#111') + '">' + esc(d.msg) + '</div>' : '') +
          (d.showName ? '<div class="fld-in-live">' + esc(d.namePlaceholder || 'Your name') + '</div>' : '') +
          (d.showEmail ? '<div class="fld-in-live">' + esc(d.emailPlaceholder || 'Your email') + '</div>' : '') +
          '<button type="button" style="margin-top:12px;width:100%;height:38px;border:0;border-radius:10px;background:' + (d.ctaBg || '#2563eb') + ';color:' + (d.ctaColor || '#fff') + ';font-weight:800;font-size:13px">' + esc(d.cta || 'Continuar') + '</button>' +
          socialChipsHtml(d.socials, false);
      } else if (d.productImage || d.preview === 'cta-float-sq' || d.preview === 'cta-float-row') {
        var badgeLive = d.badge ? '<div class="cta-badge-live">' + esc(d.badge) + '</div>' : '';
        var media = d.productImage
          ? '<img class="' + (d.preview === 'cta-float-row' ? '' : 'float-product-img') + '" src="' + attrUrl(d.productImage) + '" alt="" style="' + (d.preview === 'cta-float-row' ? 'width:84px;height:84px;object-fit:cover;border-radius:8px;flex-shrink:0;' : '') + '"/>'
          : '<div class="' + (d.preview === 'cta-float-row' ? '' : 'float-product-img') + '" style="display:flex;align-items:center;justify-content:center;font-size:48px;background:#f1f5f9;' + (d.preview === 'cta-float-row' ? 'width:84px;height:84px;border-radius:8px;flex-shrink:0;' : '') + '">' + esc(d.emoji || '✨') + '</div>';
        var copy =
          badgeLive +
          '<div style="font-weight:800;font-size:15px;line-height:1.25;color:' + (d.color || '#111') + '">' + esc(d.title || '') + '</div>' +
          (d.msg ? '<div style="font-size:12px;opacity:.75;margin-top:4px;color:' + (d.color || '#111') + '">' + esc(d.msg) + '</div>' : '') +
          '<button type="button" style="margin-top:10px;height:34px;padding:0 14px;border:0;border-radius:8px;background:' + (d.ctaBg || '#2563eb') + ';color:' + (d.ctaColor || '#fff') + ';font-weight:800;font-size:12px">' + esc(d.cta || 'Shop now') + '</button>';
        if (d.preview === 'cta-float-row') {
          floatInner = '<div class="float-product-row">' + media + '<div class="float-copy">' + copy + '</div></div>';
        } else {
          floatInner = media + copy;
        }
      } else {
        floatInner = d.blocks && d.blocks.length ? '<div class="modal-body">' + inner + '</div>' : drop;
      }
      frame =
        '<div class="canvas float-space">' +
        '<div class="float-card apu-preview-card selected pos-' + fpos + '" style="position:absolute;width:' + fw + 'px;padding:' + fpad + 'px;background:' + d.bg + ';color:' + (d.color || '#fff') + ';border-radius:' + Math.max(8, d.radius) + 'px;' + (d.shadow !== false ? 'box-shadow:0 20px 50px rgba(0,0,0,.28);' : '') + posStyle + '">' +
        floatInner +
        closeBtn +
        '</div></div>';
    } else {
      // modal / overlay
      var w = d.width || 360;
      var pad = d.padding != null ? d.padding : 24;
      var modalInner = '';
      if (d.productImage || d.preview === 'cta-tall-dark') {
        var mPad = d.padding === 0 ? '0' : pad + 'px';
        var mImg = d.productImage
          ? '<img class="modal-product-img" src="' + attrUrl(d.productImage) + '" alt="" style="' + (d.padding === 0 ? 'border-radius:' + Math.max(8, d.radius) + 'px ' + Math.max(8, d.radius) + 'px 0 0;margin:0;' : '') + '"/>'
          : '';
        modalInner =
          mImg +
          '<div style="padding:' + (d.padding === 0 ? '16px' : '0') + '">' +
          '<div style="font-weight:800;font-size:18px;line-height:1.25">' + esc(d.title || '') + '</div>' +
          (d.msg ? '<div style="font-size:13px;opacity:.8;margin-top:6px">' + esc(d.msg) + '</div>' : '') +
          '<button type="button" style="margin-top:14px;width:100%;height:40px;border:0;border-radius:8px;background:' + (d.ctaBg || '#2563eb') + ';color:' + (d.ctaColor || '#fff') + ';font-weight:800">' + esc(d.cta || 'Shop now') + '</button>' +
          '</div>';
        frame =
          '<div class="canvas soft' + (d.kind === 'overlay' ? ' dim' : '') + '">' +
          '<div class="modal-card apu-preview-card selected" style="width:' + w + 'px;padding:' + mPad + ';overflow:hidden;background:' + d.bg + ';color:' + (d.color || '#fff') + ';border-radius:' + Math.max(8, d.radius) + 'px;' + (d.shadow !== false ? 'box-shadow:0 20px 50px rgba(0,0,0,.28);' : '') + '">' +
          modalInner +
          closeBtn +
          '</div></div>';
      } else {
        frame =
          '<div class="canvas soft' + (d.kind === 'overlay' ? ' dim' : '') + '">' +
          '<div class="modal-card apu-preview-card selected" style="width:' + w + 'px;padding:' + pad + 'px;background:' + d.bg + ';color:' + (d.color || '#fff') + ';border-radius:' + Math.max(8, d.radius) + 'px;' + (d.shadow ? 'box-shadow:0 20px 50px rgba(0,0,0,.28);' : '') + '">' +
          (d.blocks && d.blocks.length ? '<div class="modal-body">' + inner + '</div>' : drop) +
          closeBtn +
          '<div style="text-align:center;margin-top:10px;font-size:10px;opacity:.7">Desarrollado por Apli</div>' +
          '</div></div>';
      }
    }

    var kindOpts = [
      ['floating', 'Flotante'],
      ['modal', 'Ventana modal'],
      ['overlay', 'Superposición'],
      ['horizontal', 'Horizontalmente'],
      ['video', 'Video'],
      ['launcher', 'Lanzador'],
      ['messaging', 'Widget de app de mensajería'],
    ].map(function (o) {
      return '<option value="' + o[0] + '"' + (d.kind === o[0] ? ' selected' : '') + '>' + o[1] + '</option>';
    }).join('');

    var posField = '';
    function volField(label, key, val, min, max) {
      return '<div class="fld"><label>' + label + '</label><div class="vol"><input type="range" min="' + min + '" max="' + max + '" data-k="' + key + '" value="' + val + '"/><input type="number" min="' + min + '" max="' + max + '" data-k="' + key + '" value="' + val + '"/></div></div>';
    }
    function floatPosOpts() {
      var opts = [
        ['bottom-left', 'Abajo a la izquierda'],
        ['bottom-right', 'Abajo a la derecha'],
        ['bottom-center', 'Abajo al centro'],
        ['left', 'Izquierda'],
        ['right', 'Derecha'],
        ['center', 'Centro'],
        ['top-left', 'Arriba a la izquierda'],
        ['top-right', 'Arriba a la derecha'],
        ['top-center', 'Arriba al centro'],
      ];
      var cur = d.position || 'right';
      return opts.map(function (o) {
        return '<option value="' + o[0] + '"' + (cur === o[0] ? ' selected' : '') + '>' + o[1] + '</option>';
      }).join('');
    }
    if (d.kind === 'horizontal') {
      posField = '<div class="fld"><label>Ubicación</label><select data-k="position"><option value="top"' + (d.position === 'top' ? ' selected' : '') + '>Arriba</option><option value="bottom"' + (d.position === 'bottom' ? ' selected' : '') + '>Abajo</option></select></div>' +
        '<div class="fld"><label>Diseño de elementos</label><div class="layouts"><button type="button" class="' + (d.layout === 'left' ? 'active' : '') + '" data-layout="left">☰</button><button type="button" class="' + (d.layout === 'center' ? 'active' : '') + '" data-layout="center">☰☰</button><button type="button" class="' + (d.layout === 'spread' ? 'active' : '') + '" data-layout="spread">☰ ☰</button></div></div>';
    } else if (d.kind === 'messaging') {
      posField = '<div class="fld"><label>Ubicación</label><select data-k="position"><option value="right"' + (d.position === 'right' ? ' selected' : '') + '>Derecha</option><option value="left"' + (d.position === 'left' ? ' selected' : '') + '>Izquierda</option></select></div>';
    } else if (d.kind === 'floating') {
      posField =
        '<div class="fld"><label>Ubicación</label><select data-k="position">' + floatPosOpts() + '</select></div>' +
        volField('Ancho', 'width', d.width || 360, 220, 720) +
        volField('Relleno interior', 'padding', d.padding != null ? d.padding : 24, 0, 64);
    } else if (d.kind !== 'video') {
      posField =
        volField('Ancho', 'width', d.width || 360, 220, 720) +
        volField('Relleno interior', 'padding', d.padding != null ? d.padding : 24, 0, 64);
    }

    var leftPane = state.builderTab === 'elements'
      ? '<div class="lbl">Elementos</div><div style="padding:4px">' + els + '</div><div class="lbl" style="margin-top:8px">Juegos</div><div style="padding:4px"><button type="button" class="el" data-add="roulette"><i>🎡</i><span>Ruleta</span></button><button type="button" class="el" data-add="scratchgame"><i>🎫</i><span>Raspa y gana</span></button><button type="button" class="el" data-add="giftpick"><i>🎁</i><span>Elige un regalo</span></button></div>'
      : '<div style="padding:12px;color:#6b7280;font-size:12px">Configura el estilo en el panel derecho.</div>';

    var rightPane;
    if (isCompact) {
      var vTab = state.videoRightTab || 'style';
      var shadowToggle =
        '<div class="fld-row"><label>Sombra</label><label class="switch"><input type="checkbox" data-k="shadow"' + (d.shadow !== false ? ' checked' : '') + '/><span class="switch-ui"></span></label></div>';
      var stylePane;
      if (isLauncher) {
        stylePane =
          '<div class="fld"><label>Tipo de pop-up</label><select data-k="kind">' + kindOpts + '</select></div>' +
          launcherCoverFieldHtml(d) +
          '<div class="fld-row"><label>Imagen de fondo</label><label class="switch"><input type="checkbox" data-k="showBgImage"' + (d.showBgImage ? ' checked' : '') + '/><span class="switch-ui"></span></label></div>' +
          shadowToggle +
          animSelectHtml('animIn', ANIM_IN_GROUPS, d.animIn) +
          animSelectHtml('animOut', ANIM_OUT_GROUPS, d.animOut);
      } else {
        stylePane =
          '<div class="fld"><label>Tipo de pop-up</label><select data-k="kind">' + kindOpts + '</select></div>' +
          shadowToggle +
          animSelectHtml('animIn', ANIM_IN_GROUPS, d.animIn) +
          animSelectHtml('animOut', ANIM_OUT_GROUPS, d.animOut);
      }
      var configPane;
      if (isLauncher) {
        configPane =
          '<div class="fld"><label>Acción objetivo</label><select data-k="launcherAction"><option value="open-popup"' + (d.launcherAction !== 'link' ? ' selected' : '') + '>Abrir un pop-up</option><option value="link"' + (d.launcherAction === 'link' ? ' selected' : '') + '>Abrir enlace</option></select></div>' +
          '<div class="fld"><label>Pop-up para mostrar</label><select data-k="launcherPopup"><option value="">Seleccionar pop-up</option><option value="modal"' + (d.launcherPopup === 'modal' ? ' selected' : '') + '>Ventana modal</option><option value="floating"' + (d.launcherPopup === 'floating' ? ' selected' : '') + '>Flotante</option><option value="horizontal"' + (d.launcherPopup === 'horizontal' ? ' selected' : '') + '>Horizontal</option></select></div>' +
          '<div class="fld"><label>Color de fondo</label><input type="color" data-k="bg" value="' + (String(d.bg || '#ffffff').indexOf('linear') === 0 ? '#ffffff' : (d.bg || '#ffffff')) + '"/></div>' +
          '<div class="fld"><label>Esquema</label><div class="row2"><input type="number" min="0" max="24" data-k="radius" value="' + (d.radius != null ? d.radius : 0) + '" title="Redondeo"/><select data-k="styleMode"><option>Sólido</option><option>Degradado</option></select></div></div>' +
          '<div class="fld"><label>Ubicación</label><select data-k="position"><option value="right"' + (d.position !== 'left' ? ' selected' : '') + '>Derecha</option><option value="left"' + (d.position === 'left' ? ' selected' : '') + '>Izquierda</option></select></div>' +
          '<div class="fld"><label>Tamaño</label><div class="seg"><button type="button" class="' + (d.launcherSize === 'default' || !d.launcherSize ? 'active' : '') + '" data-lsize="default">Por defecto</button><button type="button" class="' + (d.launcherSize === 'S' ? 'active' : '') + '" data-lsize="S">S</button><button type="button" class="' + (d.launcherSize === 'M' ? 'active' : '') + '" data-lsize="M">M</button><button type="button" class="' + (d.launcherSize === 'L' ? 'active' : '') + '" data-lsize="L">L</button></div></div>' +
          '<div class="fld"><label>Texto del lanzador</label><textarea data-k="launcherText" rows="4" placeholder="Añadir texto" style="width:100%;min-height:72px;border:1px solid #e5e7eb;border-radius:8px;padding:8px 10px;font-size:13px;box-sizing:border-box;resize:vertical;font-family:inherit;">' + esc(d.launcherText || '') + '</textarea></div>';
      } else {
        configPane =
          '<div class="fld"><label>Enlace a video de YouTube</label><input type="text" data-k="youtubeUrl" value="' + esc(d.youtubeUrl || '') + '" placeholder="https://www.youtube.com/watch?v=..."/></div>' +
          '<div class="fld"><label>Formato de video</label><div class="seg"><button type="button" class="' + (d.videoFormat === 'horizontal' ? 'active' : '') + '" data-vfmt="horizontal">Horizontal</button><button type="button" class="' + (d.videoFormat !== 'horizontal' ? 'active' : '') + '" data-vfmt="vertical">Verticalmente</button></div></div>' +
          '<div class="fld"><label>Reproducción de video</label><select data-k="videoPlay"><option value="autoplay"' + (d.videoPlay !== 'click' ? ' selected' : '') + '>Reproducción automática</option><option value="click"' + (d.videoPlay === 'click' ? ' selected' : '') + '>Reproducir al hacer clic</option></select></div>' +
          '<div class="fld"><label>Ubicación</label><select data-k="position"><option value="right"' + (d.position !== 'left' ? ' selected' : '') + '>Derecha</option><option value="left"' + (d.position === 'left' ? ' selected' : '') + '>Izquierda</option></select></div>' +
          '<div class="fld"><label>Acción objetivo</label><select data-k="videoAction"><option value="cta"' + (d.videoAction !== 'close' ? ' selected' : '') + '>Llamada a la acción</option><option value="close"' + (d.videoAction === 'close' ? ' selected' : '') + '>Cerrar popup</option></select></div>' +
          '<div class="fld"><label>Texto del botón</label><input type="text" data-k="cta" value="' + esc(d.cta || 'Enlace personalizado') + '"/></div>' +
          '<div style="font-size:11px;color:#9ca3af;margin-top:-4px">Al hacer clic en el botón: ' + (d.videoAction === 'close' ? 'Cierra la ventana modal' : 'Abre el enlace configurado') + '</div>';
      }
      rightPane =
        '<div class="bld-rtabs">' +
        '<button type="button" class="bld-rtab' + (vTab === 'style' ? ' active' : '') + '" data-vtab="style"><span class="bld-rtab-ic">🎨</span> Estilo</button>' +
        '<button type="button" class="bld-rtab' + (vTab === 'config' ? ' active' : '') + '" data-vtab="config"><span class="bld-rtab-ic">⚙</span> Configuración</button>' +
        '</div>' +
        '<div class="bld-right-inner">' +
        (vTab === 'config' ? configPane : stylePane) +
        '<div class="lbl">Enlaces</div>' +
        '<div class="fld"><label>Página donde se muestra</label><input type="url" data-k="destinationUrl" value="' + esc(d.destinationUrl || state.destinationUrl || '') + '" placeholder="https://apli-catalogo.web.app/catalogo/..."/></div>' +
        '<div class="fld"><label>URL del botón / clic</label><input type="url" data-k="ctaUrl" value="' + esc(d.ctaUrl || state.ctaUrl || '') + '" placeholder="https://..."/></div>' +
        '</div>';
    } else {
      rightPane =
        '<div class="bld-right-inner">' +
        '<div class="lbl">Estilo</div>' +
        '<div class="fld"><label>Tipo de pop-up</label><select data-k="kind">' + kindOpts + '</select></div>' +
        posField +
        '<div class="fld"><label>Estilo</label><select data-k="styleMode"><option>Coloreado</option><option>Claro</option><option>Oscuro</option></select></div>' +
        '<div class="fld"><label>Color de fondo</label><input type="color" data-k="bg" value="' + (String(d.bg).indexOf('linear') === 0 ? '#2F80ED' : d.bg) + '"/></div>' +
        '<div class="fld"><label>Familia tipográfica</label><select data-k="font"><option>System Font</option><option>Arial</option><option>Georgia</option></select></div>' +
        '<div class="fld"><label>Tamaño del campo</label><div class="layouts"><button type="button" class="' + (d.fieldSize === 'S' ? 'active' : '') + '" data-fsize="S">S</button><button type="button" class="' + (d.fieldSize === 'M' ? 'active' : '') + '" data-fsize="M">M</button><button type="button" class="' + (d.fieldSize === 'L' ? 'active' : '') + '" data-fsize="L">L</button></div></div>' +
        '<div class="fld"><label>Redondeo de elementos</label><input type="number" min="0" max="24" data-k="radius" value="' + d.radius + '"/></div>' +
        '<label class="chk"><input type="checkbox" data-k="shadow"' + (d.shadow ? ' checked' : '') + '/> Sombra</label>' +
        '<label class="chk"><input type="checkbox" data-k="showClose"' + (d.showClose !== false ? ' checked' : '') + '/> Icono de cierre</label>' +
        (d.kind === 'launcher' || d.kind === 'messaging' ? '<label class="chk"><input type="checkbox" data-k="welcomeMsg"' + (d.welcomeMsg ? ' checked' : '') + '/> Mostrar un mensaje de bienvenida</label>' : '') +
        animSelectHtml('animIn', ANIM_IN_GROUPS, d.animIn) +
        animSelectHtml('animOut', ANIM_OUT_GROUPS, d.animOut) +
        '<div class="lbl">Contenido</div>' +
        '<div class="fld"><label>Título / texto</label><input type="text" data-k="title" value="' + esc(d.title) + '" placeholder="Escribe aquí"/></div>' +
        '<div class="fld"><label>Subtexto</label><input type="text" data-k="msg" value="' + esc(d.msg) + '"/></div>' +
        '<div class="fld"><label>Texto del botón</label><input type="text" data-k="cta" value="' + esc(d.cta) + '"/></div>' +
        '<div class="lbl">Campos del formulario</div>' +
        '<label class="chk"><input type="checkbox" data-k="showName"' + (d.showName ? ' checked' : '') + '/> Campo nombre</label>' +
        (d.showName
          ? '<div class="fld"><label>Placeholder nombre</label><input type="text" data-k="namePlaceholder" value="' + esc(d.namePlaceholder || 'Your name') + '" placeholder="Your name / Nombre"/></div>'
          : '') +
        '<label class="chk"><input type="checkbox" data-k="showEmail"' + (d.showEmail ? ' checked' : '') + '/> Campo correo</label>' +
        (d.showEmail
          ? '<div class="fld"><label>Placeholder correo</label><input type="text" data-k="emailPlaceholder" value="' + esc(d.emailPlaceholder || 'Your email') + '" placeholder="Your email / Correo"/></div>'
          : '') +
        '<div class="lbl">Enlaces</div>' +
        '<div class="fld"><label>Página donde se muestra</label><input type="url" data-k="destinationUrl" value="' + esc(d.destinationUrl || state.destinationUrl || '') + '" placeholder="https://apli-catalogo.web.app/catalogo/..."/></div>' +
        '<div class="fld"><label>URL del botón / clic</label><input type="url" data-k="ctaUrl" value="' + esc(d.ctaUrl || state.ctaUrl || '') + '" placeholder="https://..."/></div>' +
        '</div>';
    }

    return (
      '<div class="bld' + (isCompact ? ' compact-mode video-mode' : '') + '">' +
      (isCompact ? '' : '<aside class="bld-left"><div class="bld-tabs"><button type="button" class="apu-tab' + (state.builderTab === 'elements' ? ' active' : '') + '" data-btab="elements">Elementos</button><button type="button" class="apu-tab' + (state.builderTab === 'style' ? ' active' : '') + '" data-btab="style">Estilo</button></div>' + leftPane + '</aside>') +
      '<section class="bld-center">' +
      '<div class="bld-tools"><button type="button" class="apu-btn">✨ Crea un pop-up usando IA</button><span style="flex:1"></span><button type="button" class="apu-btn red" data-save="1">Guardar</button></div>' +
      frame +
      '</section>' +
      '<aside class="bld-right">' + rightPane + '</aside></div>'
    );
  }

  function pushHtml() {
    return urlsHtml();
  }

  function ensureRoot() {
    var el = document.getElementById(ROOT_ID);
    if (el) return el;
    el = document.createElement('div');
    el.id = ROOT_ID;
    el.innerHTML = '<div class="apu-backdrop" data-apu-close="1"></div><div class="apu-shell"><div class="apu-top" data-top></div><div data-apu-body style="flex:1;min-height:0;display:flex;flex-direction:column"></div></div>';
    document.body.appendChild(el);
    el.addEventListener('click', onClick);
    el.addEventListener('input', onInput);
    el.addEventListener('change', onInput);
    return el;
  }

  function topHtml() {
    var active = getActiveProject();
    var projLabel = active ? active.name : '';
    if (state.view === 'builder') {
      var kindLabel = {
        horizontal: 'Horizontalmente',
        modal: 'Ventana modal',
        overlay: 'Superposición',
        floating: 'Flotante',
        video: 'Video',
        launcher: 'Lanzador',
        messaging: 'Widget mensajería',
      }[state.draft && state.draft.kind] || 'Popup';
      return '<button type="button" class="apu-btn" data-back="1">← Plantillas</button><h1>' + (projLabel ? esc(projLabel) + ' · ' : '') + 'Diseño · ' + kindLabel + '</h1><button type="button" class="apu-btn" data-tab="popups">Popups</button><button type="button" class="apu-btn" data-tab="push">Push</button><button type="button" class="apu-btn red" data-save="1">Guardar</button><button type="button" class="apu-close" data-apu-close="1">×</button>';
    }
    if (state.view === 'gallery') {
      return '<button type="button" class="apu-btn" data-back-urls="1">← Enlaces</button><h1>' + (projLabel ? esc(projLabel) + ' · ' : '') + 'Plantillas</h1><button type="button" class="apu-tab' + (state.tab === 'popups' ? ' active' : '') + '" data-tab="popups">Popups</button><button type="button" class="apu-tab' + (state.tab === 'push' ? ' active' : '') + '" data-tab="push">Push</button><button type="button" class="apu-close" data-apu-close="1">×</button>';
    }
    return '<h1>' + (state.tab === 'push' ? 'Push · Enlaces' : 'Popups · Enlaces') + '</h1><button type="button" class="apu-tab' + (state.tab === 'popups' ? ' active' : '') + '" data-tab="popups">Popups</button><button type="button" class="apu-tab' + (state.tab === 'push' ? ' active' : '') + '" data-tab="push">Push</button><button type="button" class="apu-close" data-apu-close="1">×</button>';
  }

  function render() {
    ensureStyle();
    var root = ensureRoot();
    root.classList.add('open');
    var top = root.querySelector('[data-top]');
    var body = root.querySelector('[data-apu-body]');
    if (top) top.innerHTML = topHtml();
    if (!body) return;
    if (state.tab === 'push') body.innerHTML = pushHtml();
    else if (state.view === 'builder') body.innerHTML = builderHtml();
    else if (state.view === 'gallery') body.innerHTML = galleryHtml();
    else body.innerHTML = urlsHtml();
    if (state.openAnimSelect) {
      requestAnimationFrame(positionOpenAnimSelect);
    } else if (state._playAnim) {
      var pk = state._playAnim;
      state._playAnim = null;
      requestAnimationFrame(function () { playPopupAnimation(pk); });
    }
  }

  function openBuilder(demo) {
    state.draft = defaultDraft(demo || { scratch: true });
    state.draft.ctaUrl = state.ctaUrl || '';
    state.draft.destinationUrl = state.destinationUrl || '';
    if (demo && !demo.scratch) {
      if (demo.id && demo.saved) state.draft.id = demo.id;
      state.draft.kind = demo.kind || state.draft.kind;
      state.draft.title = demo.title || '';
      state.draft.msg = demo.msg || '';
      state.draft.cta = demo.cta || 'Continuar';
      state.draft.bg = demo.bg || demo.accent || state.draft.bg;
      state.draft.color = demo.color || state.draft.color;
      state.draft.ctaBg = demo.ctaBg || state.draft.ctaBg;
      state.draft.ctaColor = demo.ctaColor || state.draft.ctaColor;
      state.draft.shadow = demo.shadow !== false;
      state.draft.border = !!demo.border;
      state.draft.position = demo.position || state.draft.position;
      state.draft.width = demo.width != null ? demo.width : state.draft.width;
      state.draft.padding = demo.padding != null ? demo.padding : state.draft.padding;
      state.draft.radius = demo.radius != null ? demo.radius : state.draft.radius;
      state.draft.productImage = demo.productImage || '';
      state.draft.badge = demo.badge || '';
      state.draft.preview = demo.preview || '';
      state.draft.emoji = demo.emoji || '';
      state.draft.showName = !!demo.showName;
      state.draft.showEmail = !!demo.showEmail;
      state.draft.namePlaceholder = demo.namePlaceholder || 'Your name';
      state.draft.emailPlaceholder = demo.emailPlaceholder || 'Your email';
      state.draft.youtubeUrl = demo.youtubeUrl || '';
      state.draft.videoFormat = demo.videoFormat || 'vertical';
      state.draft.videoPlay = demo.videoPlay || 'autoplay';
      state.draft.videoAction = demo.videoAction || 'cta';
      state.draft.animIn = demo.animIn || '';
      state.draft.animOut = demo.animOut || '';
      state.draft.socials = Array.isArray(demo.socials) ? demo.socials.slice() : [];
      state.draft.blocks = [];
      if (demo.preview === 'float-panel' || demo.filter === 'flotante') {
        if (demo.title) state.draft.blocks.push('text');
        if (demo.showName) state.draft.blocks.push('name');
        if (demo.showEmail) state.draft.blocks.push('input');
        if (demo.cta) state.draft.blocks.push('button');
      } else if (demo.productImage || demo.preview) {
        if (demo.title) state.draft.blocks.push('text');
        if (demo.cta) state.draft.blocks.push('button');
      } else {
        if (demo.title) state.draft.blocks.push('text');
        if (demo.showName) state.draft.blocks.push('name');
        if (demo.showEmail) state.draft.blocks.push('input');
        if (demo.cta) state.draft.blocks.push('button');
      }
      if (state.draft.kind === 'messaging') state.draft.blocks = ['messaging'];
      if (state.draft.kind === 'launcher') {
        applyLauncherKindDefaults(state.draft);
        state.videoRightTab = 'style';
      }
    }
    if (state.filter === 'lanzador' && (!demo || demo.scratch)) {
      state.draft.kind = 'launcher';
      applyLauncherKindDefaults(state.draft);
      state.videoRightTab = 'style';
    }
    if (state.filter === 'horizontal' && (!demo || demo.scratch)) {
      state.draft.kind = 'horizontal';
      state.draft.position = 'top';
      state.draft.bg = '#2F80ED';
    }
    if (state.filter === 'video' && (!demo || demo.scratch || demo.kind === 'video' || demo.filter === 'video')) {
      state.draft.kind = 'video';
      state.draft.position = state.draft.position === 'left' ? 'left' : 'right';
      state.draft.cta = state.draft.cta || 'Enlace personalizado';
      state.draft.videoFormat = state.draft.videoFormat || 'vertical';
      state.draft.videoPlay = state.draft.videoPlay || 'autoplay';
      state.draft.videoAction = state.draft.videoAction || 'cta';
      state.videoRightTab = 'style';
    }
    state.view = 'builder';
    state.builderTab = 'elements';
    render();
  }

  function saveDraft() {
    if (!state.draft) return;
    var destinationUrl = (state.draft.destinationUrl || state.destinationUrl || '').trim();
    var ctaUrl = (state.draft.ctaUrl || state.ctaUrl || '').trim();
    if (!isAbsoluteHttpUrl(destinationUrl)) {
      alert('Indica la página donde se muestra (URL http/https).');
      return;
    }
    var titleOk = String(state.draft.title || '').trim();
    var isVideoKind = state.draft.kind === 'video';
    if (isVideoKind) {
      if (!parseYoutubeId(state.draft.youtubeUrl)) {
        alert('Indica un enlace de YouTube válido en Configuración.');
        return;
      }
      if (!titleOk) {
        state.draft.title = 'Video';
        titleOk = 'Video';
      }
    } else if (!titleOk) {
      alert('Completa el título del popup.');
      return;
    }
    // Mensaje opcional (plantillas horizontales / video a veces van sin subtítulo)
    if (ctaUrl && !isAbsoluteHttpUrl(ctaUrl)) {
      alert('La URL del botón debe ser http/https absoluta, o déjala vacía.');
      return;
    }
    var ctaOk = isAbsoluteHttpUrl(ctaUrl);
    state.destinationUrl = destinationUrl;
    state.ctaUrl = ctaOk ? ctaUrl : '';
    state.draft.destinationUrl = destinationUrl;
    state.draft.ctaUrl = ctaOk ? ctaUrl : '';
    ensureProjectForUrl(destinationUrl);

    var popupItem = {
      id: state.draft.id || ('popup_' + Date.now()),
      title: state.draft.title || (isVideoKind ? 'Video' : 'Popup'),
      // Backend público histórico filtraba message vacío; siempre enviar algo visible/no vacío
      message: String(state.draft.msg || '').trim() || (isVideoKind ? 'Video' : ' '),
      ctaLabel: state.draft.cta || (isVideoKind ? 'Enlace personalizado' : 'Ver más'),
      ctaUrl: ctaOk ? ctaUrl : '',
      destinationUrl: destinationUrl,
      imageUrl: state.draft.productImage || state.draft.coverImage || undefined,
      active: true,
      delayMs: 800,
      createdAt: new Date().toISOString(),
      kind: state.draft.kind || 'modal',
      position: state.draft.position || (state.draft.kind === 'horizontal' ? 'top' : (isVideoKind ? 'right' : 'center')),
      bg: state.draft.bg || '#6d28d9',
      color: state.draft.color || '#ffffff',
      ctaBg: state.draft.ctaBg || (isVideoKind ? '#14b8a6' : '#ffffff'),
      ctaColor: state.draft.ctaColor || state.draft.bg || '#6d28d9',
      accent: state.draft.bg || state.draft.accent || '#6d28d9',
      dark: !!(state.draft.color === '#fff' || state.draft.color === '#ffffff' || state.draft.kind === 'horizontal' || isVideoKind),
      showName: !!state.draft.showName,
      showEmail: !!state.draft.showEmail,
      namePlaceholder: state.draft.namePlaceholder || 'Your name',
      emailPlaceholder: state.draft.emailPlaceholder || 'Your email',
      width: state.draft.width != null ? Number(state.draft.width) : undefined,
      padding: state.draft.padding != null ? Number(state.draft.padding) : undefined,
      radius: state.draft.radius != null ? Number(state.draft.radius) : undefined,
      shadow: state.draft.shadow !== false,
      youtubeUrl: state.draft.youtubeUrl || '',
      videoFormat: state.draft.videoFormat || 'vertical',
      videoPlay: state.draft.videoPlay || 'autoplay',
      videoAction: state.draft.videoAction || 'cta',
      animIn: state.draft.animIn || '',
      animOut: state.draft.animOut || '',
    };
    state.draft.id = popupItem.id;

    try {
      var key = 'apli_popup_drafts';
      var list = [];
      try { list = JSON.parse(localStorage.getItem(key) || '[]'); } catch (e) {}
      if (!Array.isArray(list)) list = [];
      list.unshift(state.draft);
      localStorage.setItem(key, JSON.stringify(list.slice(0, 30)));
    } catch (e) {}

    fetch(API_BASE + '/catalog/popups', { method: 'GET', headers: getJsonHeaders() })
      .then(function (res) {
        return res.json().then(function (data) {
          return { ok: res.ok, data: data };
        }).catch(function () {
          return { ok: false, data: null };
        });
      })
      .then(function (result) {
        var popups = (result.ok && result.data && result.data.success && Array.isArray(result.data.data && result.data.data.popups))
          ? result.data.data.popups.slice()
          : [];
        var pushes = (result.ok && result.data && result.data.success && Array.isArray(result.data.data && result.data.data.pushes))
          ? result.data.data.pushes.slice()
          : [];
        // Keep existing popups as-is; do not force-inactive when ctaUrl is empty.
        pushes = pushes.map(function (p) {
          if (p && p.active !== false && !isAbsoluteHttpUrl(p.url)) return Object.assign({}, p, { active: false });
          return p;
        });
        var existingIdx = -1;
        for (var i = 0; i < popups.length; i++) {
          if (popups[i] && popups[i].id === popupItem.id) {
            existingIdx = i;
            break;
          }
        }
        if (existingIdx >= 0) popups[existingIdx] = popupItem;
        else popups.unshift(popupItem);
        return fetch(API_BASE + '/catalog/popups', {
          method: 'PUT',
          headers: getJsonHeaders(),
          body: JSON.stringify({ popups: popups, pushes: pushes }),
        }).then(function (res) {
          return res.json().then(function (data) {
            return { ok: res.ok, data: data };
          }).catch(function () {
            return { ok: false, data: { error: 'Respuesta inválida' } };
          });
        });
      })
      .then(function (saveResult) {
        if (!saveResult.ok || !saveResult.data || saveResult.data.success === false) {
          alert('Guardado local OK, pero el servidor rechazó el popup: ' + ((saveResult.data && saveResult.data.error) || 'error'));
          return;
        }
        var note = ctaOk
          ? 'Popup guardado. Visible en el catálogo público.'
          : 'Popup guardado y activo. Nota: sin URL del botón, el CTA no navegará hasta que la configures.';
        alert(note);
        state.view = 'gallery';
        state.urlsMode = 'list';
        state.filter = 'mine';
        loadSavedPopupsForActiveLink().then(function () {
          render();
        });
        render();
      })
      .catch(function (err) {
        alert('Guardado local. Error de red al guardar en servidor: ' + (err && err.message ? err.message : 'error'));
        state.view = 'gallery';
        state.filter = 'mine';
        render();
      });
  }

  function savePushFromUrls() {
    var active = getActiveProject();
    var destinationUrl = ((active && active.destinationUrl) || state.destinationUrl || '').trim();
    var url = (state.pushUrl || '').trim();
    var title = String(state.pushTitle || '').trim();
    var body = String(state.pushBody || '').trim();
    if (!isAbsoluteHttpUrl(destinationUrl)) {
      alert('Indica la página donde se muestra (URL http/https).');
      return;
    }
    if (!isAbsoluteHttpUrl(url)) {
      alert('Indica la URL al hacer clic (http/https).');
      return;
    }
    if (!title || !body) {
      alert('Completa título y cuerpo del push.');
      return;
    }
    ensureProjectForUrl(destinationUrl);
    var pushItem = {
      id: 'push_' + Date.now(),
      title: title,
      body: body,
      url: url,
      destinationUrl: destinationUrl,
      active: true,
      createdAt: new Date().toISOString(),
    };
    try {
      var key = 'apli_push_drafts';
      var list = [];
      try { list = JSON.parse(localStorage.getItem(key) || '[]'); } catch (e) {}
      if (!Array.isArray(list)) list = [];
      list.unshift(pushItem);
      localStorage.setItem(key, JSON.stringify(list.slice(0, 30)));
    } catch (e) {}

    fetch(API_BASE + '/catalog/popups', { method: 'GET', headers: getJsonHeaders() })
      .then(function (res) {
        return res.json().then(function (data) {
          return { ok: res.ok, data: data };
        }).catch(function () {
          return { ok: false, data: null };
        });
      })
      .then(function (result) {
        var popups = (result.ok && result.data && result.data.success && Array.isArray(result.data.data && result.data.data.popups))
          ? result.data.data.popups.slice()
          : [];
        var pushes = (result.ok && result.data && result.data.success && Array.isArray(result.data.data && result.data.data.pushes))
          ? result.data.data.pushes.slice()
          : [];
        // Popups: ctaUrl optional — do not force inactive when empty.
        pushes = pushes.map(function (p) {
          if (p && p.active !== false && !isAbsoluteHttpUrl(p.url)) return Object.assign({}, p, { active: false });
          return p;
        });
        pushes.unshift(pushItem);
        return fetch(API_BASE + '/catalog/popups', {
          method: 'PUT',
          headers: getJsonHeaders(),
          body: JSON.stringify({ popups: popups, pushes: pushes }),
        }).then(function (res) {
          return res.json().then(function (data) {
            return { ok: res.ok, data: data };
          }).catch(function () {
            return { ok: false, data: { error: 'Respuesta inválida' } };
          });
        });
      })
      .then(function (saveResult) {
        if (!saveResult.ok || !saveResult.data || saveResult.data.success === false) {
          alert('No se pudo guardar el push: ' + ((saveResult.data && saveResult.data.error) || 'error'));
          return;
        }
        alert('Push guardado. Visible en el catálogo público.');
        state.pushTitle = '';
        state.pushBody = '';
        state.pushUrl = '';
        goToProjectList();
      })
      .catch(function (err) {
        alert('Error de red al guardar push: ' + (err && err.message ? err.message : 'error'));
      });
  }

  function updateVideoStage() {
    var root = document.getElementById(ROOT_ID);
    if (!root || !state.draft || state.draft.kind !== 'video') return;
    var stage = root.querySelector('.video-stage');
    if (!stage) return;
    var hasYt = !!parseYoutubeId(state.draft.youtubeUrl);
    stage.classList.toggle('has-video', hasYt);
    stage.innerHTML = videoStageInnerHtml(state.draft, '');
  }

  function applyLauncherPreview() {
    var root = document.getElementById(ROOT_ID);
    if (!root || !state.draft || state.draft.kind !== 'launcher') return;
    var d = state.draft;
    var card = root.querySelector('.launcher-sq');
    if (!card) return;
    card.className = launcherCardClass(d);
    card.style.backgroundColor = d.bg || '#ffffff';
    if (d.showBgImage) {
      card.style.backgroundImage = 'linear-gradient(135deg,#e0f2fe 0%,#f0fdf4 100%)';
      card.style.backgroundSize = 'cover';
    } else {
      card.style.backgroundImage = '';
    }
    card.style.borderRadius = (d.radius != null ? d.radius : 0) + 'px';
    card.style.boxShadow = d.shadow !== false ? '0 8px 24px rgba(15,23,42,.16)' : 'none';
    card.innerHTML = launcherCardInner(d);
  }

  function pickLauncherCover(file) {
    if (!file || !state.draft) return;
    if (!file.type || file.type.indexOf('image/') !== 0) {
      alert('Selecciona una imagen (JPG, PNG, WebP…)');
      return;
    }
    if (state.draft._coverBlobUrl) {
      try { URL.revokeObjectURL(state.draft._coverBlobUrl); } catch (e) {}
    }
    var blobUrl = URL.createObjectURL(file);
    state.draft._coverBlobUrl = blobUrl;
    state.draft.coverImage = blobUrl;
    state.draft.coverTitle = file.name || 'Portada';
    state.draft.showCover = true;
    state.coverUploading = true;
    render();

    var fd = new FormData();
    fd.append('file', file);
    fetch(API_BASE + '/catalog/upload-image', {
      method: 'POST',
      headers: getUploadHeaders(),
      body: fd,
    })
      .then(function (res) {
        return res.json().then(function (data) {
          return { ok: res.ok, status: res.status, data: data };
        }).catch(function () {
          return { ok: false, status: res.status, data: { error: 'Respuesta inválida del servidor' } };
        });
      })
      .then(function (result) {
        state.coverUploading = false;
        var imgUrl = result.data && (result.data.url || result.data.media_path);
        if (!result.ok || !result.data || result.data.success === false || !imgUrl) {
          var errMsg = (result.data && (result.data.error || result.data.details)) || ('Error ' + (result.status || ''));
          if (result.status === 401) errMsg = 'Sesión expirada. Vuelve a iniciar sesión.';
          alert('No se pudo guardar en ImgBB: ' + errMsg + '\n\nLa vista previa local se mantiene.');
          render();
          return;
        }
        if (state.draft._coverBlobUrl) {
          try { URL.revokeObjectURL(state.draft._coverBlobUrl); } catch (e) {}
          state.draft._coverBlobUrl = '';
        }
        state.draft.coverImage = imgUrl;
        state.draft.coverDeleteUrl = result.data.delete_url || '';
        state.draft.coverTitle = file.name || 'Portada';
        state.draft.showCover = true;
        render();
      })
      .catch(function (err) {
        state.coverUploading = false;
        alert('Error de red al subir a ImgBB: ' + (err && err.message ? err.message : 'error') + '\n\nLa vista previa local se mantiene.');
        render();
      });
  }

  function applyVideoPreview() {
    var root = document.getElementById(ROOT_ID);
    if (!root || !state.draft || state.draft.kind !== 'video') return;
    var d = state.draft;
    var card = root.querySelector('.video-card');
    if (!card) return;
    card.style.boxShadow = d.shadow !== false ? '0 18px 42px rgba(15,23,42,.32)' : 'none';
    card.classList.toggle('left', d.position === 'left');
    card.classList.toggle('horiz', d.videoFormat === 'horizontal');
    var link = root.querySelector('.video-link');
    if (link) link.textContent = d.cta || 'Enlace personalizado';
    updateVideoStage();
  }

  function applySizeToPreview() {
    var root = document.getElementById(ROOT_ID);
    if (!root || !state.draft) return;
    var d = state.draft;
    var card = root.querySelector('.float-card, .modal-card, .video-card');
    if (!card) return;
    if (d.width != null && !card.classList.contains('video-card')) {
      card.style.width = Number(d.width) + 'px';
    }
    if (d.padding != null && !card.classList.contains('video-card')) {
      card.style.padding = Number(d.padding) + 'px';
    }
    if (d.radius != null && !card.classList.contains('video-card')) {
      card.style.borderRadius = Math.max(8, Number(d.radius) || 0) + 'px';
    }
  }

  function syncLinkedInputs(key, value, except) {
    var root = document.getElementById(ROOT_ID);
    if (!root) return;
    var nodes = root.querySelectorAll('[data-k="' + key + '"]');
    for (var i = 0; i < nodes.length; i++) {
      if (nodes[i] === except) continue;
      nodes[i].value = value;
    }
  }

  function onInput(e) {
    var t = e.target;
    if (!t) return;

    if (t.hasAttribute && t.hasAttribute('data-cover-file') && t.files && t.files[0]) {
      if (!state.draft) return;
      pickLauncherCover(t.files[0]);
      t.value = '';
      return;
    }

    if (!t.getAttribute) return;
    var pk = t.getAttribute('data-k-proj');
    if (pk) {
      if (!state.projectForm) state.projectForm = { name: '', destinationUrl: '' };
      state.projectForm[pk] = t.value;
      if (state.view === 'urls') {
        var selStartP = typeof t.selectionStart === 'number' ? t.selectionStart : null;
        var selEndP = typeof t.selectionEnd === 'number' ? t.selectionEnd : null;
        render();
        var againProj = document.querySelector('#' + ROOT_ID + ' [data-k-proj="' + pk + '"]');
        if (againProj && typeof againProj.focus === 'function') {
          againProj.focus();
          if (againProj.setSelectionRange && selStartP != null) {
            try { againProj.setSelectionRange(selStartP, selEndP); } catch (err) {}
          }
        }
      }
      return;
    }

    var sk = t.getAttribute('data-k-state');
    if (sk) {
      state[sk] = t.value;
      if (state.view === 'urls' || state.tab === 'push') {
        var selStart = typeof t.selectionStart === 'number' ? t.selectionStart : null;
        var selEnd = typeof t.selectionEnd === 'number' ? t.selectionEnd : null;
        render();
        var againState = document.querySelector('#' + ROOT_ID + ' [data-k-state="' + sk + '"]');
        if (againState && typeof againState.focus === 'function') {
          againState.focus();
          if (againState.setSelectionRange && selStart != null) {
            try { againState.setSelectionRange(selStart, selEnd); } catch (err) {}
          }
        }
      }
      return;
    }

    if (!state.draft) return;
    var k = t.getAttribute('data-k');
    if (!k) return;
    if (t.type === 'checkbox') state.draft[k] = !!t.checked;
    else if (t.type === 'number' || t.type === 'range') state.draft[k] = Number(t.value) || 0;
    else state.draft[k] = t.value;
    if (k === 'ctaUrl') state.ctaUrl = t.value;
    if (k === 'destinationUrl') state.destinationUrl = t.value;

    if (k === 'showName' || k === 'showEmail') {
      if (!state.draft.blocks) state.draft.blocks = [];
      if (k === 'showName') {
        if (state.draft.showName) {
          if (state.draft.blocks.indexOf('name') < 0) state.draft.blocks.push('name');
          if (!state.draft.namePlaceholder) state.draft.namePlaceholder = 'Your name';
        } else {
          state.draft.blocks = state.draft.blocks.filter(function (b) { return b !== 'name'; });
        }
      }
      if (k === 'showEmail') {
        if (state.draft.showEmail) {
          if (state.draft.blocks.indexOf('input') < 0 && state.draft.blocks.indexOf('email') < 0) {
            state.draft.blocks.push('input');
          }
          if (!state.draft.emailPlaceholder) state.draft.emailPlaceholder = 'Your email';
        } else {
          state.draft.blocks = state.draft.blocks.filter(function (b) {
            return b !== 'input' && b !== 'email';
          });
        }
      }
    }

    // Width / padding / radius: live update without destroying the slider mid-drag
    if (k === 'width' || k === 'padding' || k === 'radius') {
      syncLinkedInputs(k, state.draft[k], t);
      if (state.draft.kind === 'launcher' && k === 'radius') {
        applyLauncherPreview();
        return;
      }
      applySizeToPreview();
      return;
    }

    if (k === 'shadow' && (state.draft.kind === 'video' || state.draft.kind === 'launcher')) {
      if (state.draft.kind === 'video') applyVideoPreview();
      else applyLauncherPreview();
      return;
    }

    if ((k === 'launcherText' || k === 'bg' || k === 'position' || k === 'showBgImage') && state.draft.kind === 'launcher') {
      applyLauncherPreview();
      return;
    }

    if (k === 'youtubeUrl' && state.draft.kind === 'video') {
      updateVideoStage();
      return;
    }

    if (k === 'videoPlay' && state.draft.kind === 'video') {
      updateVideoStage();
      return;
    }

    if ((k === 'cta' || k === 'position' || k === 'videoFormat' || k === 'videoAction') && state.draft.kind === 'video') {
      if (k === 'videoFormat' || k === 'position') applyVideoPreview();
      else if (k === 'cta') applyVideoPreview();
      if (k === 'videoAction') render();
      return;
    }

    if (k === 'kind') {
      if (t.value === 'horizontal') state.draft.position = 'top';
      else if (t.value === 'messaging' || t.value === 'launcher' || t.value === 'video') state.draft.position = 'right';
      else if (t.value === 'floating') state.draft.position = 'right';
      else state.draft.position = 'center';
      if (t.value === 'modal' || t.value === 'overlay' || t.value === 'floating') {
        state.draft.width = state.draft.width || 360;
        state.draft.padding = state.draft.padding || 24;
      }
      if (t.value === 'video' && (!state.draft.cta || state.draft.cta === 'Continuar')) {
        state.draft.cta = 'Enlace personalizado';
      }
      if (t.value === 'video' || t.value === 'launcher') state.videoRightTab = 'style';
      if (t.value === 'launcher') {
        applyLauncherKindDefaults(state.draft);
        state.videoRightTab = 'style';
      }
    }
    render();
    var again = document.querySelector('#' + ROOT_ID + ' [data-k="' + k + '"]');
    if (again && typeof again.focus === 'function' && t.type !== 'checkbox' && t.tagName !== 'SELECT') {
      again.focus();
      if (again.setSelectionRange && typeof t.selectionStart === 'number') {
        try { again.setSelectionRange(t.selectionStart, t.selectionEnd); } catch (err) {}
      }
    }
  }

  function openProject(projectId) {
    var project = (state.projects || []).filter(function (p) {
      return p.id === projectId;
    })[0];
    if (!project) return;
    state.activeProjectId = project.id;
    state.destinationUrl = project.destinationUrl;
    if (state.tab === 'push') {
      state.view = 'urls';
      state.urlsMode = 'push';
      render();
    } else {
      state.view = 'gallery';
      state.urlsMode = 'list';
      state.filter = state.filter || 'popular';
      render();
      loadSavedPopupsForActiveLink().then(function () {
        if (state.view === 'gallery') render();
      });
    }
  }

  function goToProjectList() {
    state.view = 'urls';
    state.urlsMode = 'list';
    state.activeProjectId = null;
    render();
  }

  function onClick(e) {
    var t = e.target;
    if (!t) return;
    var node = t.closest
      ? t.closest(
          '[data-apu-close],[data-tab],[data-filter],[data-demo],[data-saved-id],[data-back],[data-back-urls],[data-save],[data-save-push],[data-urls-continue],[data-use-catalog],[data-proj-new],[data-proj-save],[data-proj-cancel],[data-proj-open],[data-proj-edit],[data-proj-del],[data-btab],[data-vtab],[data-vfmt],[data-lsize],[data-add-cover],[data-cover-edit],[data-cover-del],[data-cs-toggle],[data-cs-pick],[data-layout],[data-add],[data-fsize]'
        )
      : t;
    if (!node || !node.getAttribute) {
      return;
    }
    if (node.getAttribute('data-apu-close')) { close(); return; }
    if (node.getAttribute('data-back-urls')) { goToProjectList(); return; }
    if (node.getAttribute('data-back')) { state.view = 'gallery'; render(); return; }
    if (node.getAttribute('data-save')) { saveDraft(); return; }
    if (node.getAttribute('data-save-push')) { savePushFromUrls(); return; }
    if (node.getAttribute('data-proj-cancel')) { goToProjectList(); return; }
    if (node.getAttribute('data-proj-new')) {
      state.urlsMode = 'create';
      state.activeProjectId = null;
      state.projectForm = {
        name: nextEnlaceName(state.projects),
        destinationUrl: getCompanyCatalogUrl() || '',
      };
      state.view = 'urls';
      render();
      return;
    }
    if (node.getAttribute('data-proj-save')) {
      var form = state.projectForm || {};
      var name = String(form.name || '').trim();
      var dest = String(form.destinationUrl || '').trim();
      if (!name || !isAbsoluteHttpUrl(dest)) {
        alert('Completa nombre y URL http/https del proyecto.');
        return;
      }
      if (state.urlsMode === 'edit' && state.activeProjectId) {
        state.projects = (state.projects || []).map(function (p) {
          if (p.id !== state.activeProjectId) return p;
          return {
            id: p.id,
            name: name,
            destinationUrl: dest,
            createdAt: p.createdAt,
            updatedAt: new Date().toISOString(),
          };
        });
        persistProjects();
        state.destinationUrl = dest;
        goToProjectList();
        return;
      }
      var created = ensureProjectForUrl(dest, name);
      if (created) {
        // rename if user chose a custom name
        state.projects = (state.projects || []).map(function (p) {
          if (p.id !== created.id) return p;
          return Object.assign({}, p, { name: name, updatedAt: new Date().toISOString() });
        });
        persistProjects();
        openProject(created.id);
      }
      return;
    }
    var editId = node.getAttribute('data-proj-edit');
    if (editId) {
      e.preventDefault();
      e.stopPropagation();
      var editProj = (state.projects || []).filter(function (p) { return p.id === editId; })[0];
      if (!editProj) return;
      state.activeProjectId = editProj.id;
      state.urlsMode = 'edit';
      state.projectForm = { name: editProj.name, destinationUrl: editProj.destinationUrl };
      state.view = 'urls';
      render();
      return;
    }
    var delId = node.getAttribute('data-proj-del');
    if (delId) {
      e.preventDefault();
      e.stopPropagation();
      if (!confirm('¿Eliminar este enlace/proyecto? Los popups ya guardados no se borran.')) return;
      state.projects = (state.projects || []).filter(function (p) { return p.id !== delId; });
      persistProjects();
      if (state.activeProjectId === delId) state.activeProjectId = null;
      goToProjectList();
      return;
    }
    var openId = node.getAttribute('data-proj-open');
    if (openId) {
      openProject(openId);
      return;
    }
    if (node.getAttribute('data-urls-continue')) {
      if (!isAbsoluteHttpUrl(state.destinationUrl)) {
        alert('Indica la página donde se muestra (URL http/https) antes de continuar.');
        return;
      }
      ensureProjectForUrl(state.destinationUrl);
      state.view = 'gallery';
      render();
      return;
    }
    if (node.getAttribute('data-use-catalog')) {
      var catalog = getCompanyCatalogUrl();
      if (catalog) {
        if (state.urlsMode === 'create' || state.urlsMode === 'edit') {
          if (!state.projectForm) state.projectForm = { name: '', destinationUrl: '' };
          state.projectForm.destinationUrl = catalog;
        } else {
          state.destinationUrl = catalog;
        }
        render();
      } else {
        alert('No se encontró el ID de empresa en la sesión.');
      }
      return;
    }
    var tab = node.getAttribute('data-tab');
    if (tab) {
      state.tab = tab;
      state.view = 'urls';
      state.urlsMode = 'list';
      state.activeProjectId = null;
      render();
      return;
    }
    var btab = node.getAttribute('data-btab');
    if (btab) { state.builderTab = btab; render(); return; }
    var vtab = node.getAttribute('data-vtab');
    if (vtab) { state.videoRightTab = vtab; state.openAnimSelect = null; render(); return; }
    var csToggle = node.getAttribute('data-cs-toggle');
    if (csToggle) {
      e.stopPropagation();
      state.openAnimSelect = state.openAnimSelect === csToggle ? null : csToggle;
      render();
      if (state.openAnimSelect) requestAnimationFrame(positionOpenAnimSelect);
      return;
    }
    var csPick = node.getAttribute('data-cs-pick');
    if (csPick && state.draft) {
      e.stopPropagation();
      var picked = node.getAttribute('data-v') || '';
      state.draft[csPick] = picked;
      state.openAnimSelect = null;
      state._playAnim = picked ? csPick : null;
      render();
      return;
    }
    var vfmt = node.getAttribute('data-vfmt');
    if (vfmt && state.draft) {
      state.draft.videoFormat = vfmt;
      applyVideoPreview();
      render();
      return;
    }
    var lsize = node.getAttribute('data-lsize');
    if (lsize && state.draft) {
      state.draft.launcherSize = lsize;
      applyLauncherPreview();
      render();
      return;
    }
    if (node.getAttribute('data-add-cover') || node.getAttribute('data-cover-edit')) {
      var root = document.getElementById(ROOT_ID);
      var fileIn = root && root.querySelector('[data-cover-file]');
      if (fileIn) fileIn.click();
      return;
    }
    if (node.getAttribute('data-cover-del') && state.draft) {
      deleteLauncherCover();
      return;
    }
    var filter = node.getAttribute('data-filter');
    if (filter) {
      state.filter = filter;
      render();
      if (filter === 'mine') {
        loadSavedPopupsForActiveLink().then(function () {
          if (state.view === 'gallery' && state.filter === 'mine') render();
        });
      }
      return;
    }
    var layout = node.getAttribute('data-layout');
    if (layout && state.draft) { state.draft.layout = layout; render(); return; }
    var add = node.getAttribute('data-add');
    if (add && state.draft) {
      if (!state.draft.blocks) state.draft.blocks = [];
      if (add === 'text') {
        state.draft.blocks.push('text');
        if (!state.draft.title) state.draft.title = 'Tu texto aquí';
      } else if (add === 'button') {
        state.draft.blocks.push('button');
        state.draft.showButton = true;
      } else if (add === 'input') {
        state.draft.blocks.push('input');
        state.draft.showEmail = true;
        if (!state.draft.emailPlaceholder) state.draft.emailPlaceholder = 'Your email';
      } else if (add === 'name') {
        state.draft.blocks.push('name');
        state.draft.showName = true;
        if (!state.draft.namePlaceholder) state.draft.namePlaceholder = 'Your name';
      } else if (add === 'messaging') {
        state.draft.blocks.push('messaging');
      } else if (add === 'countdown') {
        state.draft.blocks.push('countdown');
      } else if (add === 'image' || add === 'gallery' || add === 'video') {
        state.draft.blocks.push(add);
      } else {
        state.draft.blocks.push(add);
      }
      render();
      return;
    }
    var fsize = node.getAttribute('data-fsize');
    if (fsize && state.draft) {
      state.draft.fieldSize = fsize;
      render();
      return;
    }
    var savedId = node.getAttribute('data-saved-id');
    if (savedId) {
      openSavedPopup(savedId);
      return;
    }
    var demo = node.getAttribute('data-demo');
    if (demo) {
      if (demo === 'scratch') openBuilder({ scratch: true });
      else {
        var found = DEMOS.filter(function (d) { return d.id === demo; })[0];
        openBuilder(found || { scratch: true });
      }
    }
  }

  function show(tab) {
    state.tab = tab === 'push' ? 'push' : 'popups';
    state.view = 'urls';
    state.urlsMode = 'list';
    state.activeProjectId = null;
    if (tab !== 'push' && !state.filter) state.filter = 'popular';
    state.projects = loadProjectsFromStorage();
    render();
    syncProjectsFromServer().then(function () {
      if (state.view === 'urls' && state.urlsMode === 'list') render();
    });
  }

  function close() {
    state.openAnimSelect = null;
    var root = document.getElementById(ROOT_ID);
    if (root) root.classList.remove('open');
  }

  document.addEventListener('click', function (e) {
    if (!state.openAnimSelect) return;
    var root = document.getElementById(ROOT_ID);
    if (!root || !root.classList.contains('open')) return;
    var hit = e.target && e.target.closest ? e.target.closest('#' + ROOT_ID + ' .cs-wrap, #' + ROOT_ID + ' .cs-list') : null;
    if (hit) return;
    state.openAnimSelect = null;
    render();
  });
  window.addEventListener('resize', function () {
    if (state.openAnimSelect) positionOpenAnimSelect();
  });
  window.addEventListener('open_popups', function () { show('popups'); });
  window.addEventListener('open_push', function () { show('push'); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
})();
