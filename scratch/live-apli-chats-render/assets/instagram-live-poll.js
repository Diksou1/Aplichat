(function () {
  // Solo refresca la UI del CRM; el sync real lo hace el servidor (cada 2 min).
  // Evita bombardear Meta Graph API (rate limit en User/accounts).
  var LIVE_MS = 15000;

  function isLiveChannel() {
    var key =
      new URLSearchParams(location.search).get('integrationSelectedKey') ||
      localStorage.getItem('integrationSelectedKey') ||
      localStorage.getItem('activeIntegrationKey');
    return key === 'instagram' || key === 'messenger';
  }

  function tick() {
    if (document.hidden || !isLiveChannel()) return;
    window.dispatchEvent(new Event('chat_emptied'));
  }

  setInterval(tick, LIVE_MS);
  tick();
})();
