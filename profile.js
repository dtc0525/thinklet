// Constants and helper functions
const LS_USERS = 'users';
const LS_CURRENT = 'currentUserId';

function readUsers() { return JSON.parse(localStorage.getItem(LS_USERS) || '{}'); }
function writeUsers(u) { localStorage.setItem(LS_USERS, JSON.stringify(u)); }
function getCurrentId() { return localStorage.getItem(LS_CURRENT) || null; }
function getUser(id) { return readUsers()[id] || null; }
function getCurrentUser() { return getUser(getCurrentId()); }

function getProfileUserId() {
  const urlParams = new URLSearchParams(window.location.search);
  return urlParams.get('user') || getCurrentId();
}

function loadCurrentProfile() {
  const userId = getProfileUserId();
  const user = getUser(userId);
  if (!user) {
    alert('User not found.');
    window.location.href = 'login.html';
    return;
  }

  document.getElementById("displayName").textContent = user.displayName;
  document.getElementById("displayUsername").textContent = '@' + user.id;
  document.getElementById("displayBio").textContent = user.bio || 'This is your bio. You can edit it anytime.';
  document.getElementById("cover").style.background = user.coverColor || '#f7c943';
  
  if (user.profilePic) {
    document.getElementById("profilePic").src = user.profilePic;
  }

  document.getElementById("followersCount").textContent = user.followers?.length || 0;

  // Show Edit vs Follow button
  const isOwnProfile = userId === getCurrentId();
  const editBtn = document.getElementById("editProfileBtn");
  const followBtn = document.getElementById("followBtn");

  if (isOwnProfile) {
    if (editBtn) editBtn.style.display = "block";
    if (followBtn) followBtn.style.display = "none";
  } else {
    if (editBtn) editBtn.style.display = "none";
    if (followBtn) followBtn.style.display = "block";

    const currentUser = getCurrentUser();
    const isFollowing = currentUser?.following?.includes(userId) || false;
    if (followBtn) followBtn.textContent = isFollowing ? "Unfollow" : "Follow";
  }
}

// Follow/Unfollow functionality
const followBtnEl = document.getElementById("followBtn");
if (followBtnEl) {
  followBtnEl.addEventListener("click", () => {
    const profileId = getProfileUserId();
    const currentId = getCurrentId();
    if (!profileId || !currentId) return;

    const users = readUsers();
    const currentUser = users[currentId];
    const profileUser = users[profileId];

    if (!currentUser || !profileUser) return;

    currentUser.following = currentUser.following || [];
    profileUser.followers = profileUser.followers || [];

    let didFollow = false;
    if (currentUser.following.includes(profileId)) {
      currentUser.following = currentUser.following.filter(f => f !== profileId);
      profileUser.followers = profileUser.followers.filter(f => f !== currentId);
    } else {
      currentUser.following.push(profileId);
      profileUser.followers.push(currentId);
      didFollow = true;
    }

    writeUsers(users);
    loadCurrentProfile();

    // if just followed, create notification to profile owner
    if (didFollow && currentId !== profileId) {
      try {
        addNotification({
          to: profileId,
          from: currentId,
          type: 'follow'
        });
      } catch(e){ console.warn('notifications not available', e); }
    }
  });
}

// Edit profile modal logic
const editPopup = document.getElementById("editPopup");
const cover = document.getElementById("cover");
const headerColorInput = document.getElementById("coverColor");
let originalCoverColor = '';

const editBtnEl = document.getElementById("editProfileBtn");
if (editBtnEl) {
  editBtnEl.addEventListener("click", () => {
    if (getProfileUserId() !== getCurrentId()) return;
    if (!editPopup) return;
    editPopup.style.display = "flex";

    const user = getCurrentUser();
    if (user) {
      const nameInput = document.getElementById("nameInput");
      const usernameInput = document.getElementById("usernameInput");
      const bioInput = document.getElementById("bioInput");
      if (nameInput) nameInput.value = user.displayName || "";
      if (usernameInput) usernameInput.value = user.id || "";
      if (bioInput) bioInput.value = user.bio || "";
      if (headerColorInput) headerColorInput.value = user.coverColor || "#d6a925";
      
      const modalPic = document.getElementById('profile-pic');
      if (modalPic) modalPic.src = user.profilePic || 'images/default-profile.png';
      originalCoverColor = user.coverColor || '#f7c943';
      const modalHeader = document.querySelector(".edit-profile-modal .header");
      if (modalHeader) modalHeader.style.backgroundColor = headerColorInput.value;
    }
  });
}

const closePopupBtnAlt = document.getElementById("closePopupBtnAlt");
if (closePopupBtnAlt) closePopupBtnAlt.addEventListener("click", () => {
  if (editPopup) editPopup.style.display = "none";
});

// Live header preview
if (headerColorInput) {
  headerColorInput.addEventListener("input", () => {
    const color = headerColorInput.value;
    const modalHeader = document.querySelector(".edit-profile-modal .header");
    if (modalHeader) modalHeader.style.backgroundColor = color;
  });
}

// Save profile
const saveBtn = document.getElementById("saveProfileBtn") || document.querySelector(".save");
if (saveBtn) {
  saveBtn.addEventListener("click", function(e) {
    if (e) e.preventDefault();

    const name = document.getElementById("nameInput")?.value.trim() || "";
    const username = document.getElementById("usernameInput")?.value.trim() || "";
    const bio = document.getElementById("bioInput")?.value.trim() || "";
    const coverColor = headerColorInput?.value;
    const imageFile = document.getElementById("upload")?.files?.[0];

    const users = readUsers();
    const currentId = getCurrentId();
    if (!currentId || !users[currentId]) {
      alert('No user logged in');
      return;
    }

    const user = users[currentId];
    let needsRefresh = false;

    const saveAndRefresh = (profilePicData) => {
      if (name) user.displayName = name;
      if (bio) user.bio = bio;
      if (coverColor) user.coverColor = coverColor;
      if (profilePicData) user.profilePic = profilePicData;

      let newUserId = currentId;
      if (username && username !== currentId) {
        if (users[username]) {
          alert('Username already taken');
          return;
        }
        user.id = username;
        users[username] = user;
        delete users[currentId];
        localStorage.setItem(LS_CURRENT, username);
        newUserId = username;
        needsRefresh = true;
      }

      writeUsers(users);

      // Update posts with new user info
      const posts = JSON.parse(localStorage.getItem("posts") || "[]");
      posts.forEach(post => {
        if (post.userId === currentId || post.userId === newUserId) {
          post.userId = newUserId;
          post.userName = user.displayName;
          post.userPic = user.profilePic;
        }
      });
      localStorage.setItem("posts", JSON.stringify(posts));

      loadCurrentProfile();
      refreshSwitcher?.();
      loadPosts?.();
      if (editPopup) editPopup.style.display = "none";
      alert('Profile updated successfully!');

      if (needsRefresh) setTimeout(() => location.reload(), 500);
    };

    if (imageFile) {
      const reader = new FileReader();
      reader.onload = (ev) => saveAndRefresh(ev.target.result);
      reader.readAsDataURL(imageFile);
    } else {
      saveAndRefresh(null);
    }
  });
}

// Live modal profile pic preview
const uploadEl = document.getElementById('upload');
if (uploadEl) {
  uploadEl.addEventListener('change', function(event) {
    const file = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = function(e) {
        const el = document.getElementById('profile-pic');
        if (el) el.src = e.target.result;
      };
      reader.readAsDataURL(file);
    }
  });
}

// Post handling: image upload preview inside profile page
let selectedCategory = "Latest";
let uploadedImage = "";

const imageUpload = document.getElementById("imageUpload");
const imagePreview = document.getElementById("imagePreview");
if (imageUpload) {
  imageUpload.addEventListener("change", function() {
    const file = this.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = e => {
        uploadedImage = e.target.result;
        if (imagePreview) imagePreview.innerHTML = `<img src="${uploadedImage}" alt="Preview">`;
      };
      reader.readAsDataURL(file);
    }
  });
}

// Submit new post (profile page) — ensure likedBy is initialized
const submitPostBtn = document.getElementById("submitPost");
if (submitPostBtn) {
  submitPostBtn.addEventListener("click", () => {
    const text = document.getElementById("postText").value.trim();
    if (!text && !uploadedImage) return alert("Write something or upload an image!");

    const currentId = getCurrentId();
    if (!currentId) {
      alert('Please log in first');
      return;
    }

    const users = readUsers();
    if (!users[currentId]) return;

    const posts = JSON.parse(localStorage.getItem("posts")) || [];
    const user = users[currentId];

    const newPost = {
      id: Date.now(),
      text,
      images: uploadedImage ? [uploadedImage] : [],
      category: selectedCategory || "Uncategorized",
      likes: 0,
      likedBy: [], // track who liked
      comments: [],
      userId: currentId,
      userName: user.displayName,
      userPic: user.profilePic,
      timestamp: new Date().toISOString()
    };

    posts.unshift(newPost);
    localStorage.setItem("posts", JSON.stringify(posts));

    if (!users[currentId].posts) users[currentId].posts = [];
    users[currentId].posts.unshift(newPost);
    writeUsers(users);

    // Reset UI
    document.getElementById("postText").value = "";
    if (imagePreview) imagePreview.innerHTML = "";
    uploadedImage = "";
    selectedCategory = "Latest";
    document.querySelectorAll('.cat-btn').forEach(b => b.classList.remove('active'));
    
    loadPosts();
    alert('Post shared successfully!');
  });
}

// Load and display posts (profile-specific) — include likedBy & show likers
function loadPosts() {
  const container = document.getElementById("postsContainer");
  if (!container) return;
  
  const posts = JSON.parse(localStorage.getItem("posts")) || [];
  const users = readUsers();
  const selectedCategoryBtn = document.querySelector('.category-btn.active');
  const selectedCategoryLocal = selectedCategoryBtn?.textContent.trim() || 'Latest';
  const profileUserId = getProfileUserId();

  const enriched = posts.map(post => {
    const u = users[post.userId];
    return {
      ...post,
      userName: u?.displayName || post.userName,
      userPic: u?.profilePic || post.userPic
    };
  });

  const filtered = enriched
    .filter(p => p.userId === profileUserId)
    .filter(p => selectedCategoryLocal === "Latest" || p.category === selectedCategoryLocal)
    .sort((a,b) => new Date(b.timestamp) - new Date(a.timestamp));

  container.innerHTML = "";
  filtered.forEach((post, idx) => {
    // build liked-by preview
    const likedBy = post.likedBy || [];
    let likedByText = '';
    if (likedBy.length) {
      const names = likedBy.map(id => (users[id]?.displayName ? `@${users[id].id}` : `@${id}`));
      likedByText = `<div class="liked-by">Liked by ${names.slice(0,3).join(', ')}${likedBy.length>3 ? ' +'+(likedBy.length-3)+' more' : ''}</div>`;
    }

    const postEl = document.createElement("div");
    postEl.className = "post";
    const timeString = post.timestamp ? getTimeAgo(new Date(post.timestamp)) : "Just now";
    const isOwnPost = post.userId === getCurrentId();
    postEl.innerHTML = `
      <div class="post-header">
        <div style="display:flex; align-items:center; gap:10px;">
          <img src="${post.userPic || 'images/default-profile.png'}" alt="Profile">
          <div>
            <div style="display:flex; align-items:center; gap:10px;">
              <h4>${post.userName}</h4>
              ${post.category ? `<span class="post-category">${post.category}</span>` : ''}
            </div>
            <span class="time">${timeString}</span>
          </div>
        </div>
        ${isOwnPost ? `<div class="menu" id="menu-${idx}">
          <i class="fas fa-ellipsis-h menu-icon" onclick="toggleMenu(${idx})"></i>
          <button class="delete-btn" onclick="deletePost('${post.userId}', '${post.timestamp}')">Delete</button>
        </div>` : ''}
      </div>
      <div class="post-text">${post.text}</div>
      ${post.images && post.images.length ? `<div class="post-image"><img src="${post.images[0]}" alt="Post image"></div>` : ''}
      <div class="like-comment">
        <button onclick="likePost('${post.userId}', ${idx})">❤️ ${post.likes || 0}</button>
        <button onclick="toggleComments(${idx})">💬 ${post.comments?.length || 0}</button>
      </div>
      ${likedByText}
      <div class="comments" id="comments-${idx}" style="display:none;">${(post.comments||[]).map(c => {
        const commenter = users[c.userId];
        const username = commenter ? `@${commenter.id}` : '@unknown';
        return `<div class='comment'><strong>${username}</strong>: ${c.text}</div>`;
      }).join('')}<input type="text" placeholder="Write a comment..." onkeypress="addComment(event, '${post.userId}', ${idx})"></div>
    `;
    container.appendChild(postEl);
  });
}

// Like handling on profile page — toggle likedBy (same logic)
function likePost(userId, postIndex) {
  const users = readUsers();
  if (!users[userId]?.posts?.[postIndex]) return;
  const post = users[userId].posts[postIndex];
  post.likedBy = post.likedBy || [];
  const actor = getCurrentId();
  if (!actor) return;
  const already = post.likedBy.indexOf(actor);
  let createdNotif = false;
  if (already === -1) {
    post.likedBy.unshift(actor);
    createdNotif = true;
  } else {
    post.likedBy.splice(already, 1);
  }
  post.likes = post.likedBy.length;
  writeUsers(users);
  loadPosts();

  if (createdNotif && actor !== userId) {
    try {
      addNotification({
        to: userId,
        from: actor,
        type: 'like',
        postId: post.timestamp || null,
        postSnippet: post.text || ''
      });
    } catch(e){ console.warn('notifications not available', e); }
  }
}

// Utility functions used above
function toggleMenu(index) {
  const menu = document.getElementById(`menu-${index}`);
  if (menu) menu.classList.toggle('active');
}

function deletePost(userId, postTimestamp) {
  if (!confirm("Delete this post?")) return;
  const users = readUsers();
  const userPosts = users[userId]?.posts;
  if (!userPosts) return;
  const index = userPosts.findIndex(p => p.timestamp === postTimestamp);
  if (index === -1) return;
  userPosts.splice(index, 1);
  writeUsers(users);
  loadPosts();
}

function likePost(userId, postIndex) {
  const users = readUsers();
  if (!users[userId]?.posts?.[postIndex]) return;
  const post = users[userId].posts[postIndex];
  post.likes = (post.likes || 0) + 1;
  writeUsers(users);
  loadPosts();

  // notify post owner (don't notify if actor likes own post)
  const actor = getCurrentId();
  try {
    if (actor && actor !== userId) {
      addNotification({
        to: userId,
        from: actor,
        type: 'like',
        postId: post.timestamp || null,
        postSnippet: post.text || ''
      });
    }
  } catch (e) {
    console.warn('notifications not available', e);
  }
}

function toggleComments(i) {
  const el = document.getElementById(`comments-${i}`);
  if (el) el.style.display = el.style.display === "none" ? "block" : "none";
}

function addComment(e, userId, postIndex) {
  if (e.key === "Enter") {
    const commentText = e.target.value.trim();
    if (!commentText) return;
    const users = readUsers();
    if (!users[userId]?.posts?.[postIndex]) return;
    const post = users[userId].posts[postIndex];
    if (!post.comments) post.comments = [];
    post.comments.push({ userId: getCurrentId(), text: commentText });
    writeUsers(users);
    e.target.value = "";
    loadPosts();

    // notify post owner (skip if commenter is owner)
    const actor = getCurrentId();
    try {
      if (actor && actor !== userId) {
        addNotification({
          to: userId,
          from: actor,
          type: 'comment',
          postId: post.timestamp || null,
          postSnippet: post.text || '',
          commentText
        });
      }
    } catch (err) {
      console.warn('notifications not available', err);
    }
  }
}

function getTimeAgo(date) {
  const seconds = Math.floor((new Date() - date) / 1000);
  let interval = seconds / 31536000;
  if (interval > 1) return Math.floor(interval) + " years ago";
  interval = seconds / 2592000;
  if (interval > 1) return Math.floor(interval) + " months ago";
  interval = seconds / 86400;
  if (interval > 1) return Math.floor(interval) + " days ago";
  interval = seconds / 3600;
  if (interval > 1) return Math.floor(interval) + " hours ago";
  interval = seconds / 60;
  if (interval > 1) return Math.floor(interval) + " minutes ago";
  return "Just now";
}

// Account switcher and search
const accountSwitcher = document.getElementById("accountSwitcher");
if (accountSwitcher) {
  accountSwitcher.addEventListener("change", (e) => {
    const newUser = e.target.value;
    if (newUser === "add_account") {
      window.location.href = "login.html";
    } else {
      localStorage.setItem(LS_CURRENT, newUser);
      location.reload();
    }
  });
}

function refreshSwitcher() {
  const switcher = document.getElementById("accountSwitcher");
  if (!switcher) return;
  const users = readUsers();
  const currentId = getCurrentId();
  switcher.innerHTML = "";
  Object.keys(users).forEach(id => {
    const option = document.createElement("option");
    option.value = id;
    option.textContent = users[id].displayName + ` (@${id})`;
    if (id === currentId) option.selected = true;
    switcher.appendChild(option);
  });
}

function searchUsers(keyword) {
  const users = readUsers();
  const term = keyword.toLowerCase().trim();
  return Object.values(users).filter(u =>
    u.displayName.toLowerCase().includes(term) ||
    u.id.toLowerCase().includes(term)
  );
}

function runSearch() {
  const keyword = document.getElementById("searchInput")?.value || '';
  const resultBox = document.getElementById("searchResults");
  if (!resultBox) return;
  resultBox.innerHTML = "";
  if (!keyword.trim()) { resultBox.classList.remove("active"); return; }
  const results = searchUsers(keyword);
  if (results.length === 0) {
    resultBox.innerHTML = "<p>No users found.</p>";
    resultBox.classList.add("active");
    return;
  }
  results.forEach(u => {
    const div = document.createElement("div");
    div.classList.add("search-result");
    div.innerHTML = `
      <a href="profile.html?user=${u.id}" style="text-decoration: none; color: inherit; display: block;">
        <div style="display:flex; align-items:center; gap:10px;">
          <img src="${u.profilePic || 'default-profile.png'}" style="width:40px;height:40px;border-radius:50%;object-fit:cover;">
          <div>
            <strong>${u.displayName}</strong> <br>
            <small>@${u.id}</small>
          </div>
        </div>
      </a>
    `;
    resultBox.appendChild(div);
  });
  resultBox.classList.add("active");
}

document.addEventListener('click', (e) => {
  const searchContainer = document.querySelector('.search-container');
  const results = document.getElementById("searchResults");
  if (searchContainer && results && !searchContainer.contains(e.target)) {
    results.classList.remove("active");
  }
});

// Realtime notification handler for profile page
function handleRealtimeNotificationProfile(n) {
  if (!n) return;
  const users = readUsers();

  // If follow notification targeted to profile currently viewed, update followers count
  const profileId = getProfileUserId();
  if (n.type === 'follow' && n.to === profileId) {
    const profileUser = users[profileId];
    if (profileUser) {
      const countEl = document.getElementById('followersCount');
      if (countEl) countEl.textContent = (profileUser.followers || []).length;
    }
  }

  // If like/comment on a post of this profile page, update the post element
  const postEl = document.querySelector(`[data-id="${n.to}-${n.postId}"]`);
  if (postEl) {
    const author = users[n.to];
    const post = (author.posts || []).find(p => String(p.timestamp) === String(n.postId));
    if (post) {
      const likeBtn = postEl.querySelector('button[onclick^="likePost"]') || postEl.querySelector('.like-btn');
      if (likeBtn) likeBtn.textContent = `❤️ ${post.likes || 0}`;
      const commentBtn = postEl.querySelector('button[onclick^="toggleComments"]') || postEl.querySelector('.comment-btn');
      if (commentBtn) commentBtn.textContent = `💬 ${post.comments?.length || 0}`;

      if (n.type === 'comment' && n.commentText) {
        const commentsContainer = postEl.querySelector('.comments');
        if (commentsContainer) {
          const actor = users[n.from] || { displayName: n.from, id: n.from };
          const preview = document.createElement('div');
          preview.className = 'comment';
          preview.innerHTML = `<strong>@${actor.id || actor.displayName}</strong>: ${n.commentText}`;
          // insert before input
          const input = commentsContainer.querySelector('input[type="text"]');
          commentsContainer.insertBefore(preview, input || null);
        }
      }
    }
  }
}

// register listeners
window.addEventListener('notifications-updated', (e) => { try { handleRealtimeNotificationProfile(e.detail); } catch(err){ console.warn(err); } });
window.addEventListener('notifications-changed', () => { loadPosts(); loadCurrentProfile(); });

// Init
document.addEventListener('DOMContentLoaded', () => {
  refreshSwitcher();
  loadCurrentProfile();
  loadPosts();
  document.querySelectorAll('.category-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.category-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      loadPosts();
    });
  });

  document.querySelectorAll('.cat-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.cat-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      selectedCategory = btn.textContent.trim();
    });
  });

  document.getElementById("searchInput")?.addEventListener("input", runSearch);
});

// Sidebar toggle
const logoToggle = document.getElementById("logoToggle");
const sidebar = document.querySelector("aside.sidebar");
if (logoToggle && sidebar) {
  logoToggle.addEventListener("click", (e) => {
    if (window.innerWidth <= 768) {
      sidebar.classList.toggle("active");
      e.stopPropagation();
    }
  });

  document.addEventListener("click", (e) => {
    if (!sidebar.contains(e.target) && !logoToggle.contains(e.target)) {
      sidebar.classList.remove("active");
    }
  });
}
