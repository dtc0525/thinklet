// Render notifications on the notifications.html page
document.addEventListener('DOMContentLoaded', () => {
  const listEl = document.getElementById('notificationsList');
  const markAllBtn = document.getElementById('markAllReadBtn');
  const headerEl = document.querySelector('.notifications-header');

  // ensure UI exists
  if (!listEl) {
    console.warn('notifications-page: #notificationsList not found');
    return;
  }

  // Add a selector so we can pick which user's notifications to view (uses localStorage.currentUserId by default)
  let userSelector = document.getElementById('notifUserSelector');
  if (!userSelector && headerEl) {
    userSelector = document.createElement('select');
    userSelector.id = 'notifUserSelector';
    userSelector.style.marginLeft = '12px';
    userSelector.style.padding = '6px 8px';
    userSelector.style.borderRadius = '6px';
    userSelector.style.border = '1px solid #ddd';
    headerEl.querySelector('.notifications-actions')?.prepend(userSelector);
  }

  // small context element showing which account we display notifications for
  let contextSpan = document.getElementById('notificationsContext');
  if (!contextSpan && headerEl) {
    contextSpan = document.createElement('div');
    contextSpan.id = 'notificationsContext';
    contextSpan.style.fontSize = '13px';
    contextSpan.style.color = '#666';
    contextSpan.style.marginTop = '6px';
    headerEl.appendChild(contextSpan);
  }

  // populate selector from users and fallback recipients
  function populateUserSelector() {
    if (!userSelector) return;
    const users = JSON.parse(localStorage.getItem('users') || '{}');
    const raw = JSON.parse(localStorage.getItem('notifications') || '[]');
    const recipients = new Set(Object.keys(users || {}));
    (raw || []).forEach(n => { if (n && n.to) recipients.add(n.to); });

    userSelector.innerHTML = '';
    // option: use logged-in first
    const logged = localStorage.getItem('currentUserId');
    if (logged) {
      const opt = document.createElement('option');
      opt.value = logged;
      opt.textContent = `(Logged) ${logged}`;
      userSelector.appendChild(opt);
    }
    // then all recipients
    Array.from(recipients).forEach(id => {
      if (!id) return;
      const opt = document.createElement('option');
      opt.value = id;
      const label = (users[id]?.displayName) ? `${users[id].displayName} (@${id})` : id;
      opt.textContent = label;
      // avoid duplicate logged option
      if (logged && id === logged) opt.selected = true;
      userSelector.appendChild(opt);
    });

    // if selector empty, add placeholder
    if (!userSelector.options.length) {
      const opt = document.createElement('option');
      opt.value = '';
      opt.textContent = 'No users / recipients';
      userSelector.appendChild(opt);
    }
  }

  // helper to determine which user to display (selector value > localStorage > fallback)
  function getDisplayUserId() {
    if (userSelector && userSelector.value) return userSelector.value;
    const cur = localStorage.getItem('currentUserId');
    if (cur) return cur;
    const users = JSON.parse(localStorage.getItem('users') || '{}');
    const first = Object.keys(users || {})[0];
    if (first) return first;
    // fallback to first recipient in notifications
    const raw = JSON.parse(localStorage.getItem('notifications') || '[]');
    return raw && raw.length ? raw[0].to : null;
  }

  // helper to render single notification row HTML
  function renderNotificationRow(n) {
    const users = JSON.parse(localStorage.getItem('users') || '{}');
    const actor = users[n.from] || { displayName: n.from, profilePic: 'images/def-profile.png', id: n.from };
    const when = new Date(n.ts).toLocaleString();
    let message = '';
    let extraHTML = ''; // for post reactors/commenters/followers

    // Get post details if this is a like/comment
    let post = null;
    if (n.type === 'like' || n.type === 'comment') {
      const recipient = users[n.to];
      if (recipient && recipient.posts) {
        post = recipient.posts.find(p => String(p.timestamp) === String(n.postId));
      }
      // Fallback: also check the unified posts array
      if (!post) {
        const allPosts = JSON.parse(localStorage.getItem('posts') || '[]');
        post = allPosts.find(p => String(p.timestamp) === String(n.postId) && p.userId === n.to);
      }
    }

    // Build the notification message and extra details
    if (n.type === 'follow') {
      message = `<div class="title"><strong>${actor.displayName}</strong> <small style="color:#666">@${actor.id || n.from}</small></div><div class="body">started following you</div>`;
      
      // Show follower count and list
      const recipient = users[n.to];
      if (recipient && recipient.followers) {
        const followerCount = recipient.followers.length;
        const followerNames = (recipient.followers || []).slice(0, 3).map(id => {
          const follower = users[id];
          return follower ? `@${follower.id}` : `@${id}`;
        }).join(', ');
        const more = followerCount > 3 ? ` +${followerCount - 3} more` : '';
        extraHTML = `<div style="margin-top:8px; font-size:12px; color:#666;"><strong>${followerCount}</strong> follower${followerCount !== 1 ? 's' : ''}<br>Followers: <strong>${followerNames}${more}</strong></div>`;
      }
    }
    
    if (n.type === 'like') {
      message = `<div class="title"><strong>${actor.displayName}</strong> <small style="color:#666">@${actor.id || n.from}</small></div><div class="body">liked your post${n.postSnippet ? `: "${escapeHtml(n.postSnippet)}"` : ''}</div>`;
      
      // Show who liked this post
      if (post && post.likedBy && post.likedBy.length > 0) {
        const likerNames = post.likedBy.slice(0, 3).map(id => {
          const liker = users[id];
          return liker ? `@${liker.id}` : `@${id}`;
        }).join(', ');
        const more = post.likedBy.length > 3 ? ` +${post.likedBy.length - 3} more` : '';
        extraHTML = `<div style="margin-top:8px; font-size:12px; color:#666;">Liked by: <strong>${likerNames}${more}</strong></div>`;
      }
    }
    
    if (n.type === 'comment') {
      message = `<div class="title"><strong>${actor.displayName}</strong> <small style="color:#666">@${actor.id || n.from}</small></div><div class="body">commented: "${escapeHtml(n.commentText)}"</div>`;
      
      // Show who commented on this post
      if (post && post.comments && post.comments.length > 0) {
        const commenterNames = post.comments.slice(0, 3).map(c => {
          const commenter = users[c.userId];
          return commenter ? `@${commenter.id}` : `@${c.userId}`;
        }).join(', ');
        const more = post.comments.length > 3 ? ` +${post.comments.length - 3} more` : '';
        extraHTML = `<div style="margin-top:8px; font-size:12px; color:#666;">Comments: <strong>${commenterNames}${more}</strong></div>`;
      }
    }

    return `<div class="notif-card ${n.read ? 'read' : 'unread'}" data-id="${n.id}">
      <div class="avatar"><img src="${actor.profilePic || 'images/def-profile.png'}" onerror="this.src='images/def-profile.png'"></div>
      <div class="content">
        ${message}
        <div class="meta">${when}</div>
        ${extraHTML}
      </div>
      <div class="actions">
        <button class="mark-read" data-id="${n.id}" title="Mark read"><i class="fas fa-check"></i></button>
        <button class="dots" data-id="${n.id}" title="More"><i class="fas fa-ellipsis-h"></i></button>
      </div>
    </div>`;
  }

  // helper to generate synthetic notifications from current posts/followers
  function generateSyntheticNotifications(displayId) {
    const users = JSON.parse(localStorage.getItem('users') || '{}');
    const unifiedPosts = JSON.parse(localStorage.getItem('posts') || '[]');
    const out = [];

    // 1) Followers -> follow notifications
    const recipient = users[displayId];
    if (recipient && Array.isArray(recipient.followers)) {
      recipient.followers.slice().reverse().forEach(fId => {
        const follower = users[fId] || { id: fId, displayName: fId, profilePic: 'images/def-profile.png' };
        out.push({
          id: `synth-follow-${displayId}-${fId}`,
          to: displayId,
          from: fId,
          type: 'follow',
          ts: new Date().toISOString(), // synthetic: show as now
          read: true // synthetic displays as read by default
        });
      });
    }

    // 2) Likes and comments on any posts owned by displayId
    // Check both users[displayId].posts and unified posts
    const candidatePosts = [];
    if (recipient && Array.isArray(recipient.posts)) {
      recipient.posts.forEach(p => candidatePosts.push({ ...p, userId: displayId }));
    }
    unifiedPosts.forEach(p => { if (String(p.userId) === String(displayId)) candidatePosts.push(p); });

    candidatePosts.forEach(post => {
      // likes (likedBy array)
      const likedBy = post.likedBy || [];
      likedBy.slice().reverse().forEach(userId => {
        // skip if same as owner
        if (String(userId) === String(displayId)) return;
        out.push({
          id: `synth-like-${post.timestamp}-${userId}`,
          to: displayId,
          from: userId,
          type: 'like',
          postId: post.timestamp || post.id || null,
          postSnippet: (post.text || '').slice(0,120),
          ts: post.timestamp || new Date().toISOString(),
          read: true
        });
      });

      // comments
      const comments = post.comments || [];
      comments.slice().reverse().forEach(c => {
        const commenterId = c.userId || c.author || c.from || null;
        if (!commenterId || String(commenterId) === String(displayId)) return;
        out.push({
          id: `synth-comment-${post.timestamp}-${Math.random().toString(36).slice(2,8)}`,
          to: displayId,
          from: commenterId,
          type: 'comment',
          postId: post.timestamp || post.id || null,
          commentText: c.text || '',
          postSnippet: (post.text || '').slice(0,120),
          ts: post.timestamp || new Date().toISOString(),
          read: true
        });
      });
    });

    // sort synthetic items newest-first by ts
    out.sort((a,b) => new Date(b.ts) - new Date(a.ts));
    return out;
  }

  function renderList() {
    if (!listEl) return;
    populateUserSelector();
    const displayId = getDisplayUserId();
    if (!displayId) {
      listEl.innerHTML = '<div class="empty-state">No notifications or users found. Create a user and generate activity to see notifications.</div>';
      if (contextSpan) contextSpan.textContent = '';
      return;
    }
    // context text
    const users = JSON.parse(localStorage.getItem('users') || '{}');
    if (contextSpan) contextSpan.textContent = users[displayId]?.displayName ? `Viewing notifications for ${users[displayId].displayName} (@${displayId})` : `Viewing notifications for ${displayId}`;

    // try helper
    let items = [];
    try {
      if (typeof getNotificationsForUserPublic === 'function') {
        items = getNotificationsForUserPublic(displayId) || [];
      }
    } catch (e) { console.warn('notifications-page: helper failed', e); }

    // fallback to raw storage
    if (!items || items.length === 0) {
      const raw = JSON.parse(localStorage.getItem('notifications') || '[]');
      items = (raw || []).filter(n => n.to === displayId).sort((a,b) => new Date(b.ts) - new Date(a.ts));
    }

    // If still empty, synthesize display notifications from posts/followers so user sees who reacted/followed
    if ((!items || items.length === 0) ) {
      const synthetic = generateSyntheticNotifications(displayId);
      if (synthetic && synthetic.length > 0) {
        console.info('notifications-page: using synthetic notifications for display', synthetic.length);
        items = synthetic;
      }
    }

    if (!items || items.length === 0) {
      listEl.innerHTML = '<div class="empty-state">No notifications yet</div>';
      updateBellBadge(0);
      return;
    }

    updateBellBadge(items.filter(i => !i.read).length);

    listEl.innerHTML = items.map(n => renderNotificationRow(n)).join('');

    // attach handlers
    listEl.querySelectorAll('.mark-read').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = btn.getAttribute('data-id');
        if (typeof markNotificationRead === 'function') markNotificationRead(id);
        renderList();
      });
    });
    listEl.querySelectorAll('.dots').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const row = btn.closest('.notif-card');
        const popup = row.querySelector('.menu-popup');
        if (popup) popup.classList.toggle('show');
        else {
          const newPop = document.createElement('div');
          newPop.className = 'menu-popup show';
          newPop.innerHTML = `<div style="padding:4px 8px;cursor:pointer;" onclick="javascript:alert('Not implemented')">Open</div>`;
          row.appendChild(newPop);
        }
      });
    });
  }

  // Insert and highlight new notification in real time
  function prependAndHighlightNotification(n) {
    if (!listEl) return;
    const displayId = getDisplayUserId();
    if (!displayId || n.to !== displayId) return;
    const html = renderNotificationRow(n);
    const wrapper = document.createElement('div');
    wrapper.innerHTML = html;
    const newNode = wrapper.firstChild;
    if (!newNode) return;
    newNode.classList.add('highlight');
    listEl.insertBefore(newNode, listEl.firstChild);
    // attach handlers for this single node
    newNode.querySelector('.mark-read')?.addEventListener('click', (e) => {
      const id = e.target.closest('[data-id]')?.getAttribute('data-id');
      if (typeof markNotificationRead === 'function') markNotificationRead(id);
      renderList();
    });
    newNode.querySelector('.dots')?.addEventListener('click', (e) => {
      const row = e.target.closest('.notif-card');
      const popup = row.querySelector('.menu-popup');
      if (popup) popup.classList.toggle('show');
    });
    setTimeout(() => newNode.classList.remove('highlight'), 2200);
    updateBellBadge((JSON.parse(localStorage.getItem('notifications') || '[]').filter(i => i.to === displayId && !i.read)).length);
  }

  function updateBellBadge(count) {
    const badge = document.getElementById('notificationsBadge');
    if (badge) badge.textContent = count>0 ? String(count) : '';
  }

  // when selector changes, re-render for selected user
  if (userSelector) {
    userSelector.addEventListener('change', () => {
      renderList();
    });
  }

  if (markAllBtn) {
    markAllBtn.addEventListener('click', () => {
      const displayId = getDisplayUserId();
      if (!displayId) return;
      if (typeof markAllNotificationsRead === 'function') {
        markAllNotificationsRead(displayId);
        renderList();
      }
    });
  }

  function escapeHtml(s){ return (s||'').replace(/[&<>"']/g, c=>({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c])); }

  // initial render (with console diagnostics)
  console.info('notifications-page: rendering list');
  renderList();

  // re-render when storage changes (other tabs)
  window.addEventListener('storage', () => {
    console.info('notifications-page: storage event, re-render');
    populateUserSelector();
    renderList();
  });

  // realtime insertion for same-window updates
  window.addEventListener('notifications-updated', (e) => {
    const n = e?.detail;
    console.info('notifications-page: notifications-updated event', n);
    if (!n) return;
    prependAndHighlightNotification(n);
  });

  // other changes (mark read etc.)
  window.addEventListener('notifications-changed', (e) => {
    console.info('notifications-page: notifications-changed event', e?.detail);
    renderList();
  });

  // ensure dropdown/button badge initialized if library exposes it
  if (window._notifications_internal && typeof window._notifications_internal.render === 'function') {
    try { window._notifications_internal.render(); } catch(e){ console.warn(e); }
  }
});
