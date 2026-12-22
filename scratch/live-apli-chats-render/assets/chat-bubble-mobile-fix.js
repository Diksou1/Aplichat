/*! Apli Chat — hotfix burbujas móvil: delega a chat-width-lock (no-op legacy) */
(function () {
  try {
    var old = document.getElementById('apli-chat-bubble-mobile-fix-css');
    if (old) old.remove();
  } catch (e) {}
})();
