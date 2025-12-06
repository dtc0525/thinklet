(function(){
  const LS_NOTIFS = 'notifications';

  function readNotifs() {
    return JSON.parse(localStorage.getItem(LS_NOTIFS) || '[]');
  }
  function writeNotifs(arr) {
    localStorage.setItem(LS_NOTIFS, JSON.stringify(arr));
  }

  // add notification
  window.addNotification = function({to, from, type, postId = null, postSnippet = '', commentText = ''}) {
    console.log('addNotification called:', {to, from, type}); // DEBUG
    if(!to) return;
    const id = Date.now() + '-' + Math.random().toString(36).slice(2,8);
    const n = {
      id,
      to,
      from,
      type,
      postId,
      postSnippet: postSnippet ? postSnippet.slice(0,120) : '',
      commentText: commentText ? commentText.slice(0,240) : '',
      ts: new Date().toISOString(),
      read: false
    };
    const all = readNotifs();
    all.unshift(n);
    writeNotifs(all);
    console.log('Notification saved. Total:', all.length); // DEBUG

    // Dispatch custom event so notifications-page.js can update
    window.dispatchEvent(new CustomEvent('notifications-updated', { detail: n }));
  };

  window.getNotificationsForUserPublic = function(userId) {
    const all = readNotifs();
    return (all || []).filter(n => n.to === userId);
  };

  window.markAllNotificationsRead = function(userId) {
    const all = readNotifs();
    let changed = false;
    all.forEach(n => { if (n.to === userId && !n.read) { n.read = true; changed = true; } });
    if (changed) {
      writeNotifs(all);
      window.dispatchEvent(new CustomEvent('notifications-changed', { detail: { type: 'markAllRead', userId } }));
    }
  };

  window.markNotificationRead = function(notificationId) {
    const all = readNotifs();
    const n = all.find(x => x.id === notificationId);
    if (n && !n.read) {
      n.read = true;
      writeNotifs(all);
      window.dispatchEvent(new CustomEvent('notifications-changed', { detail: { type: 'markOne', id: notificationId } }));
    }
  };
})();
