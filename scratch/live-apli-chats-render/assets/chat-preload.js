/**
 * Durante la pantalla de carga, pide en segundo plano el historial
 * de la primera red, empezando por los chats más recientes.
 * Si el usuario ya subió en el chat, no lo empuja hacia abajo.
 */
(function () {
  if (window.__apliChatPreloadV1) return;
  window.__apliChatPreloadV1 = true;

  var cache = new Map();
  var served = Object.create(null);
  var preloadedChannel = '';
  var orig = window.fetch;

  function urlOf(input) {
    if (typeof input === 'string') return input;
    if (input && typeof input.url === 'string') return input.url;
    return '';
  }

  function methodOf(input, init) {
    if (init && init.method) return String(init.method).toUpperCase();
    if (input && input.method) return String(input.method).toUpperCase();
    return 'GET';
  }

  function msgInfo(url) {
    var m = String(url).match(/\/conversations\/([^/?]+)\/messages\?([^#]*)/);
    if (!m) return null;
    var q = new URLSearchParams(m[2]);
    var channel = q.get('channel');
    if (!channel) return null;
    return { id: decodeURIComponent(m[1]), channel: channel };
  }

  function remember(key, body, lastAt) {
    cache.set(key, { at: Date.now(), body: body, lastAt: lastAt || 'none' });
  }

  function cachedResponse(hit) {
    return new Response(hit.body, {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'X-Last-Message-At': hit.lastAt || 'none',
      },
    });
  }

  function preload(listUrl, data) {
    var convs = (data && data.conversations) || [];
    var chMatch = String(listUrl).match(/[?&]channel=([^&]+)/);
    var channel = chMatch ? decodeURIComponent(chMatch[1]) : '';
    if (!channel || !convs.length) return;
    if (preloadedChannel && preloadedChannel !== channel) return;
    preloadedChannel = channel;
    var base = String(listUrl).split('/conversations?')[0];
    var ids = [];
    for (var i = 0; i < convs.length; i++) {
      if (convs[i] && convs[i].id) ids.push(String(convs[i].id));
    }
    var cursor = 0;
    var active = 0;
    function pump() {
      while (active < 2 && cursor < ids.length) {
        var id = ids[cursor++];
        var key = channel + '|' + id;
        if (cache.has(key)) continue;
        active++;
        var msgUrl =
          base +
          '/conversations/' +
          encodeURIComponent(id) +
          '/messages?channel=' +
          encodeURIComponent(channel) +
          '&limit=100';
        orig(msgUrl)
          .then(function (res) {
            if (!res || !res.ok) return null;
            var lastAt = res.headers.get('X-Last-Message-At') || 'none';
            return res.text().then(function (body) {
              return { body: body, lastAt: lastAt };
            });
          })
          .then(function (pack) {
            if (pack && pack.body) remember(key, pack.body, pack.lastAt);
          })
          .catch(function () {})
          .then(function () {
            active--;
            pump();
          });
      }
    }
    pump();
  }

  window.fetch = function (input, init) {
    var url = urlOf(input);
    var method = methodOf(input, init);
    var info = method === 'GET' ? msgInfo(url) : null;
    if (info) {
      var key = info.channel + '|' + info.id;
      var hit = cache.get(key);
      if (hit && !served[key] && Date.now() - hit.at < 180000) {
        served[key] = true;
        return Promise.resolve(cachedResponse(hit));
      }
    }
    return Promise.resolve(orig.apply(this, arguments)).then(function (res) {
      if (info && res && res.ok) {
        var key = info.channel + '|' + info.id;
        var lastAt = res.headers.get('X-Last-Message-At') || 'none';
        res
          .clone()
          .text()
          .then(function (body) {
            remember(key, body, lastAt);
          })
          .catch(function () {});
      }
      if (
        method === 'GET' &&
        res &&
        res.ok &&
        /\/conversations\?/.test(url) &&
        url.indexOf('/messages') === -1
      ) {
        res
          .clone()
          .json()
          .then(function (data) {
            preload(url, data);
          })
          .catch(function () {});
      }
      return res;
    });
  };
})();
