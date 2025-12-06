// Constants and helper functions
const LS_USERS = 'users';
const LS_CURRENT = 'currentUserId';

function readUsers() { return JSON.parse(localStorage.getItem(LS_USERS) || '{}'); }
function writeUsers(u) { localStorage.setItem(LS_USERS, JSON.stringify(u)); }
function getCurrentId() { return localStorage.getItem(LS_CURRENT) || null; }
function getUser(id) { return readUsers()[id] || null; }
function getCurrentUser() { return getUser(getCurrentId()); }

// Get user ID from URL query parameter (e.g., ?user=john_doe)
function getProfileUserId() {
  const urlParams = new URLSearchParams(window.location.search);
  return urlParams.get('user') || getCurrentId();
}

// Load profile for a specific user (or current if none specified)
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

  // Update followers count
  document.getElementById("followersCount").textContent = user.followers?.length || 0;

  // ✅ Show Edit vs Follow button
  const isOwnProfile = userId === getCurrentId();
  const editBtn = document.getElementById("editProfileBtn");
  const followBtn = document.getElementById("followBtn");

  if (isOwnProfile) {
    editBtn.style.display = "block";
    followBtn.style.display = "none";
  } else {
    editBtn.style.display = "none";
    followBtn.style.display = "block";

    // Update follow/unfollow button text
    const currentUser = getCurrentUser();
    const isFollowing = currentUser?.following?.includes(userId) || false;
    followBtn.textContent = isFollowing ? "Unfollow" : "Follow";
  }
}

// Follow/Unfollow functionality
document.getElementById("followBtn").addEventListener("click", () => {
  const profileId = getProfileUserId();
  const currentId = getCurrentId();
  if (!profileId || !currentId) return;

  const users = readUsers();
  const currentUser = users[currentId];
  const profileUser = users[profileId];

  if (!currentUser || !profileUser) return;

  currentUser.following = currentUser.following || [];
  profileUser.followers = profileUser.followers || [];

  if (currentUser.following.includes(profileId)) {
    // Unfollow
    currentUser.following = currentUser.following.filter(f => f !== profileId);
    profileUser.followers = profileUser.followers.filter(f => f !== currentId);
  } else {
    // Follow
    currentUser.following.push(profileId);
    profileUser.followers.push(currentId);
  }

  writeUsers(users);
  loadCurrentProfile();
});

// Edit profile functionality
const editPopup = document.getElementById("editPopup");
const cover = document.getElementById("cover");
const headerColorInput = document.getElementById("coverColor");
let originalCoverColor = '';

// Open modal (only if viewing own profile)
document.getElementById("editProfileBtn").onclick = () => {
  if (getProfileUserId() !== getCurrentId()) return;
  editPopup.style.display = "flex";

  const user = getCurrentUser();
  if (user) {
    document.querySelector(".edit-profile-modal input[placeholder='Display Name']").value = user.displayName || "";
    document.querySelector(".edit-profile-modal input[placeholder='@username']").value = user.id || "";
    document.querySelector(".edit-profile-modal textarea").value = user.bio || "";
    headerColorInput.value = user.coverColor || "#d6a925";
    document.getElementById('profile-pic').src = user.profilePic || 'images/default-profile.png';
    originalCoverColor = user.coverColor || '#f7c943';
    document.querySelector(".edit-profile-modal .header").style.backgroundColor = headerColorInput.value;
  }
};

const accountSwitcher = document.getElementById('accountSwitcher');
accountSwitcher.addEventListener('change', function() {
  if (this.value === "add_account") {
    window.location.href = "login.html";
  }
});

// Close modal
function closeEditModal() {
  editPopup.style.display = "none";
  cover.style.backgroundColor = originalCoverColor;
}
document.getElementById("closePopupBtnAlt").onclick = closeEditModal;

// Live header color preview
headerColorInput.addEventListener("input", () => {
  const color = headerColorInput.value;
  document.querySelector(".edit-profile-modal .header").style.backgroundColor = color;
});

// Save profile
document.querySelector(".save").onclick = () => {
  const name = document.querySelector(".edit-profile-modal input[placeholder='Display Name']").value.trim();
  const username = document.querySelector(".edit-profile-modal input[placeholder='@username']").value.trim();
  const bio = document.querySelector(".edit-profile-modal textarea").value.trim();
  const coverColor = headerColorInput.value;
  const imageFile = document.getElementById("upload").files[0];

  const users = readUsers();
  const currentId = getCurrentId();
  if (!currentId || !users[currentId]) return;
  const user = users[currentId];

  const saveAndRefresh = (profilePicData) => {
    if (name) user.displayName = name;
    if (bio) user.bio = bio;
    if (coverColor) user.coverColor = coverColor;
    if (profilePicData) user.profilePic = profilePicData;

    if (username && username !== currentId) {
      if (users[username]) { alert('Username already taken'); return; }
      user.id = username;
      users[username] = user;
      delete users[currentId];
      localStorage.setItem(LS_CURRENT, username);
    }

    writeUsers(users);
    loadCurrentProfile();
    if (typeof refreshSwitcher === 'function') refreshSwitcher();
    editPopup.style.display = "none";
  };

  if (imageFile) {
    const reader = new FileReader();
    reader.onload = e => saveAndRefresh(e.target.result);
    reader.readAsDataURL(imageFile);
  } else {
    saveAndRefresh();
  }
};

// Live profile picture preview
document.getElementById('upload').addEventListener('change', function(event) {
  const file = event.target.files[0];
  if (file) {
    const reader = new FileReader();
    reader.onload = function(e) {
      document.getElementById('profile-pic').src = e.target.result;
    };
    reader.readAsDataURL(file);
  }
});

// Post handling (unchanged from original script)
let selectedCategory = "Latest";
let uploadedImage = "";

const imageUpload = document.getElementById("imageUpload");
const imagePreview = document.getElementById("imagePreview");

imageUpload.addEventListener("change", function() {
  const file = this.files[0];
  if (file) {
    const reader = new FileReader();
    reader.onload = e => {
      uploadedImage = e.target.result;
      imagePreview.innerHTML = `<img src="${uploadedImage}" alt="Preview">`;
    };
    reader.readAsDataURL(file);
  }
});

// Post functions
function toggleMenu(index) {
  const menu = document.getElementById(`menu-${index}`);
  menu.classList.toggle('active');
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
}

function toggleComments(i) {
  const el = document.getElementById(`comments-${i}`);
  el.style.display = el.style.display === "none" ? "block" : "none";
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
  }
}

// Submit new post
document.getElementById("submitPost").addEventListener("click", () => {
  const text = document.getElementById("postText").value.trim();
  if (!text && !uploadedImage) return alert("Write something or upload an image!");

  const users = readUsers();
  const currentId = getCurrentId();
  if (!currentId || !users[currentId]) return;

  if (!users[currentId].posts) users[currentId].posts = [];

  users[currentId].posts.unshift({
    text,
    image: uploadedImage,
    category: selectedCategory,
    likes: 0,
    comments: [],
    timestamp: new Date().toISOString()
  });

  writeUsers(users);
  
  // Reset form
  document.getElementById("postText").value = "";
  imagePreview.innerHTML = "";
  uploadedImage = "";
  selectedCategory = "Latest";
  document.querySelectorAll('.cat-btn').forEach(b => b.classList.remove('active'));
  
  loadPosts();
});

// Load and display posts
function loadPosts() {
  const container = document.getElementById("postsContainer");
  if (!container) return;
  
  const users = readUsers();
  const selectedCategory = document.querySelector('.category-btn.active')?.textContent.trim() || 'Latest';
  const profileUserId = getProfileUserId();
  
  let allPosts = [];
  Object.values(users).forEach(user => {
    if (user.posts) {
      user.posts.forEach(post => {
        allPosts.push({
          ...post,
          userId: user.id,
          userName: user.displayName,
          userPic: user.profilePic
        });
      });
    }
  });

  allPosts.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  const filteredPosts = allPosts.filter(post => 
    post.userId === profileUserId &&
    (selectedCategory === "Latest" || post.category === selectedCategory)
  );

  container.innerHTML = "";
  
  filteredPosts.forEach((post, index) => {
    const userPosts = users[post.userId]?.posts || [];
    const postIndexInUser = userPosts.findIndex(p => p.timestamp === post.timestamp);
    if (postIndexInUser === -1) return;
    
    const postEl = document.createElement("div");
    postEl.classList.add("post");
    
    const timeString = post.timestamp ? getTimeAgo(new Date(post.timestamp)) : "Just now";
    const isOwnPost = post.userId === getCurrentId();
    
    postEl.innerHTML = `
  <div class="post-header">
    <div style="display:flex; align-items:center; gap:10px;">
      <img src="${post.userPic || "default-profile.png"}" alt="Profile">
      <div>
        <div style="display: flex; align-items: center; gap: 10px;">
          <h4>${post.userName}</h4>
          ${post.category ? `<span class="post-category">${post.category}</span>` : ""}
        </div>
        <span class="time">${timeString}</span>
      </div>
    </div>

   ${isOwnPost ? `
  <div class="menu" id="menu-${index}">
    <i class="fas fa-ellipsis-h menu-icon" onclick="toggleMenu(${index})"></i>
    <button class="delete-btn" onclick="deletePost('${post.userId}', '${post.timestamp}')">Delete</button>
  </div>
` : ''}


  </div>

  <div class="post-text">${post.text}</div>
  ${post.image ? `<div class="post-image"><img src="${post.image}" alt="Post image"></div>` : ""}
  <div class="like-comment">
    <button onclick="likePost('${post.userId}', ${postIndexInUser})">❤️ ${post.likes || 0}</button>
    <button onclick="toggleComments(${index})">💬 ${post.comments?.length || 0}</button>
  </div>
  <div class="comments" id="comments-${index}" style="display:none;">
    ${post.comments?.map(c => {
      const commenter = users[c.userId];
      const username = commenter ? `@${commenter.id}` : '@unknown';
      return `<div class='comment'><strong>${username}</strong>: ${c.text}</div>`;
    }).join("") || ""}
    <input type="text" placeholder="Write a comment..." onkeypress="addComment(event, '${post.userId}', ${postIndexInUser})">
  </div>
`;

    container.appendChild(postEl);
  });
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

// Account switcher, search, sidebar, categories, logo toggle (unchanged) ...
document.getElementById("accountSwitcher").addEventListener("change", (e) => {
  const newUser = e.target.value;
  localStorage.setItem(LS_CURRENT, newUser);
  alert(`Switched login/register to @${newUser}`);
})

function refreshSwitcher() {
  const switcher = document.getElementById("accountSwitcher");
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

document.addEventListener('DOMContentLoaded', refreshSwitcher);
document.getElementById("searchInput").addEventListener("input", runSearch);

function searchUsers(keyword) {
  const users = readUsers();
  const term = keyword.toLowerCase().trim();
  return Object.values(users).filter(u =>
    u.displayName.toLowerCase().includes(term) ||
    u.id.toLowerCase().includes(term)
  );
}

function runSearch() {
  const keyword = document.getElementById("searchInput").value;
  const resultBox = document.getElementById("searchResults");
  resultBox.innerHTML = "";
  
  if (!keyword.trim()) {
    resultBox.classList.remove("active");
    return;
  }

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
          <img src="${u.profilePic || 'default-profile.png'}" style="width:40px;height:40px;border-radius:50%;">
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
  if (!searchContainer.contains(e.target)) {
    results.classList.remove("active");
  }
});

document.addEventListener('DOMContentLoaded', () => {
  loadCurrentProfile();
  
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

  loadPosts();
});

const logoToggle = document.getElementById("logoToggle");
const sidebar = document.querySelector("aside.sidebar");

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
