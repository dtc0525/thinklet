// =====================================================
// Thinklet Homepage - Integrated with Profile System
// =====================================================

// Constants matching profile.js
const LS_USERS = 'users';
const LS_CURRENT = 'currentUserId';

// ---- Helper Functions (same as profile.js) ----
function readUsers() { 
  return JSON.parse(localStorage.getItem(LS_USERS) || '{}'); 
}

function writeUsers(u) { 
  localStorage.setItem(LS_USERS, JSON.stringify(u)); 
}

function getCurrentId() { 
  return localStorage.getItem(LS_CURRENT) || null; 
}

function getUser(id) { 
  return readUsers()[id] || null; 
}

function getCurrentUser() { 
  return getUser(getCurrentId()); 
}

// ---- DOM Elements ----
const postForm = document.getElementById("postForm");
const postText = document.getElementById("postText");
const postImageInput = document.getElementById("postImage");
const postsContainer = document.getElementById("postsContainer");
const categoryButtons = document.querySelectorAll(".cat-btn");
const categoryMenu = document.getElementById("categoryMenu");

let selectedCategory = "Latest";

// Debug: Check if elements exist
console.log("Post Form:", postForm);
console.log("Post Text:", postText);
console.log("Post Image Input:", postImageInput);
console.log("Posts Container:", postsContainer);
console.log("Category Buttons:", categoryButtons);
console.log("Category Menu:", categoryMenu);

// =====================================================
// INITIALIZATION
// =====================================================
document.addEventListener("DOMContentLoaded", async () => {
  console.log("Homepage loaded");

  // Ensure admin avatar and related posts are normalized before loading UI
  try {
    enforceAdminAvatar();
  } catch (err) {
    console.error("Error enforcing admin avatar:", err);
  }

  const currentUser = getCurrentUser();
  
  if (!currentUser) {
    console.log("No current user, but allowing access");
  }

  console.log("Current user:", currentUser ? currentUser.displayName : "None");
  
  // Migrate old comments (text-only) to new format {userId, text}
  migrateCommentsToObjects();

  addConstantPost();
  loadPostsFromStorage();
});

// =====================================================
// Admin avatar enforcement (single source of truth)
// =====================================================
/**
 * Ensures the thinklet_admin user exists and uses the canonical
 * avatar at images/thinklet-admin.png. Also updates any existing
 * posts to use that avatar so the homepage and profile are consistent.
 */
function enforceAdminAvatar() {
  const ADMIN_ID = 'thinklet_admin';
  const ADMIN_PIC = 'images/thinklet-admin.png';

  const users = readUsers();

  // ensure admin user exists
  if (!users[ADMIN_ID]) {
    users[ADMIN_ID] = {
      id: ADMIN_ID,
      displayName: 'Thinklet Admin',
      bio: 'Welcome to Thinklet!',
      coverColor: '#f7c943',
      followers: [],
      posts: []
    };
  }

  // enforce profilePic
  users[ADMIN_ID].profilePic = ADMIN_PIC;
  writeUsers(users);

  // update unified posts collection (if used)
  const posts = JSON.parse(localStorage.getItem("posts") || "[]");
  let changed = false;
  for (let p of posts) {
    if (p.userId === ADMIN_ID) {
      if (p.userPic !== ADMIN_PIC) {
        p.userPic = ADMIN_PIC;
        changed = true;
      }
      // also ensure userName is consistent
      if (p.userName !== users[ADMIN_ID].displayName) {
        p.userName = users[ADMIN_ID].displayName;
        changed = true;
      }
    }
  }
  if (changed) localStorage.setItem("posts", JSON.stringify(posts));

  // update any existing posts inside each user's posts array
  const allUsers = readUsers();
  let innerChanged = false;
  Object.values(allUsers).forEach(u => {
    if (!u.posts) return;
    u.posts.forEach(post => {
      if (post && post.userId === ADMIN_ID) {
        // historical posts that store author info inside post
        if (post.userPic !== ADMIN_PIC) {
          post.userPic = ADMIN_PIC;
          innerChanged = true;
        }
        if (post.userName !== users[ADMIN_ID].displayName) {
          post.userName = users[ADMIN_ID].displayName;
          innerChanged = true;
        }
      }
    });
  });
  if (innerChanged) writeUsers(allUsers);
}

/* -------------------------
   Replace older addConstantPost / duplicates
   with a single deterministic implementation.
   ------------------------- */
function addConstantPost() {
  const ADMIN_ID = 'thinklet_admin';
  const ADMIN_PIC = 'images/thinklet-admin.png';
  const users = readUsers();

  if (!users[ADMIN_ID]) {
    users[ADMIN_ID] = {
      id: ADMIN_ID,
      displayName: 'Thinklet Admin',
      bio: 'Welcome to Thinklet!',
      coverColor: '#f7c943',
      followers: [],
      posts: []
    };
  }

  users[ADMIN_ID].profilePic = ADMIN_PIC;

  // Add welcome post if missing
  const hasWelcome = Object.values(users).some(u => (u.posts || []).some(p => p && p.isWelcome));
  if (!hasWelcome) {
    const welcomePost = {
      text: "✨ Welcome to Thinklet — Share your thoughts, ideas, and creativity with everyone!",
      category: "Announcements",
      images: [],
      likes: 2,
      comments: ["Excited to be here!", "Let's make this community great!"],
      timestamp: new Date().toISOString(),
      isWelcome: true
    };
    users[ADMIN_ID].posts = users[ADMIN_ID].posts || [];
    users[ADMIN_ID].posts.unshift(welcomePost);

    writeUsers(users);

    // keep unified posts in sync
    const posts = JSON.parse(localStorage.getItem("posts") || "[]");
    posts.unshift({
      ...welcomePost,
      userId: ADMIN_ID,
      userName: users[ADMIN_ID].displayName,
      userPic: ADMIN_PIC
    });
    localStorage.setItem("posts", JSON.stringify(posts));
  } else {
    // ensure persisted profilePic is correct
    writeUsers(users);
  }
}

// -----------------------------
// Replace admin image / welcome post logic
// -----------------------------
/* removed: pickAdminImage() and duplicate addConstantPost implementations */

// New single addConstantPost that always uses images/thinklet-admin.png
function addConstantPost() {
	// Ensure users map exists
	const users = readUsers();
	if (!users['thinklet_admin']) {
		users['thinklet_admin'] = {
			id: 'thinklet_admin',
			displayName: 'Thinklet Admin',
			bio: 'Welcome to Thinklet!',
			coverColor: '#f7c943',
			followers: [],
			posts: []
		};
	}

	// Use the chosen admin image from images folder
	const adminPic = 'images/thinklet-admin.png';
	users['thinklet_admin'].profilePic = adminPic;

	// Check whether a welcome post already exists anywhere
	const hasWelcome = Object.values(users).some(u => (u.posts || []).some(p => p && p.isWelcome));
	if (!hasWelcome) {
		const welcomePost = {
			text: "✨ Welcome to Thinklet — Share your thoughts, ideas, and creativity with everyone!",
			category: "Announcements",
			images: [],
			likes: 2,
			comments: ["Excited to be here!", "Let's make this community great!"],
			timestamp: new Date().toISOString(),
			isWelcome: true
		};

		// Add to admin's posts
		users['thinklet_admin'].posts = users['thinklet_admin'].posts || [];
		users['thinklet_admin'].posts.unshift(welcomePost);

		// Persist users
		writeUsers(users);

		// Also add to unified posts array (if your app uses it)
		const posts = JSON.parse(localStorage.getItem("posts") || "[]");
		posts.unshift({
			...welcomePost,
			userId: 'thinklet_admin',
			userName: users['thinklet_admin'].displayName,
			userPic: adminPic
		});
		if (typeof safeSet === 'function') safeSet('posts', posts);
		else localStorage.setItem("posts", JSON.stringify(posts));

		// If displayPost is available, show immediately
		if (typeof displayPost === 'function') displayPost(posts[0], true);
	} else {
		// Ensure admin profilePic saved in storage if welcome already exists
		writeUsers(users);
	}
}

// =====================================================
// Migrate old comments to {userId, text} format
// =====================================================
function migrateCommentsToObjects() {
  const users = readUsers();
  let updated = false;

  Object.values(users).forEach(user => {
    if (!user.posts) return;
    user.posts.forEach(post => {
      if (!post.comments) return;
      post.comments = post.comments.map(c => {
        if (typeof c === 'string') {
          updated = true;
          return { userId: 'thinklet_admin', text: c }; // fallback user for old comments
        }
        return c;
      });
    });
  });

  if (updated) writeUsers(users);
}

// =====================================================
// Add Welcome Post (only once)
// =====================================================
function addConstantPost() {
  const users = readUsers();
  
  // Check if any admin post already exists
  const hasWelcomePost = Object.values(users).some(u => 
    u.posts && u.posts.some(p => p.isWelcome)
  );

  if (!hasWelcomePost) {
    // Create admin user if doesn't exist
    if (!users['thinklet_admin']) {
      users['thinklet_admin'] = {
        id: 'thinklet_admin',
        displayName: 'Thinklet Admin',
        username: 'thinklet_admin',
        profilePic: 'images/thinklet-admin.png',
        coverColor: '#f7c943',
        bio: 'Welcome to Thinklet!',
        followers: [],
        posts: []
      };
    }

    // Add welcome post
    users['thinklet_admin'].posts.unshift({
      text: '✨ Welcome to Thinklet — Share your thoughts, ideas, and creativity with everyone!',
      category: 'Announcements',
      images: [],
      likes: 2,
      comments: ['Excited to be here!', 'Lets make this community great!'],
      timestamp: new Date().toISOString(),
      isWelcome: true
    });

    writeUsers(users);
  }
}

// =====================================================
// Category Selection (Form)
// =====================================================
if (categoryButtons && categoryButtons.length > 0) {
  categoryButtons.forEach(btn => {
    btn.addEventListener("click", () => {
      categoryButtons.forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      selectedCategory = btn.textContent.trim();
    });
  });
}

// =====================================================
// Handle New Post Submission
// =====================================================
if (postForm) {
  // Image preview for post form
const imagePreview = document.createElement('div');
imagePreview.className = 'image-preview';
postImageInput?.parentNode?.insertBefore(imagePreview, postImageInput.nextSibling);

let uploadedImages = [];
postImageInput?.addEventListener('change', function() {
  uploadedImages = [];
  imagePreview.innerHTML = '';
  const files = Array.from(postImageInput.files).slice(0, 4);
  files.forEach(file => {
    const reader = new FileReader();
    reader.onload = function(e) {
      uploadedImages.push(e.target.result);
      const img = document.createElement('img');
      img.src = e.target.result;
      img.style.maxWidth = '120px';
      img.style.margin = '6px';
      imagePreview.appendChild(img);
    };
    reader.readAsDataURL(file);
  });
});

// Category selection for post form
let selectedPostCategory = "";
categoryButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    categoryButtons.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    selectedPostCategory = btn.textContent.trim();
  });
});
// Default to first category
if (categoryButtons.length > 0) {
  selectedPostCategory = categoryButtons[0].textContent.trim();
  categoryButtons[0].classList.add('active');
}

  postForm.addEventListener("submit", async e => {
    e.preventDefault();
    const text = postText.value.trim();
    if (!text) {
      alert("Please enter some text for your post.");
      return;
    }
    const images = uploadedImages.slice(0, 4);
    const category = selectedPostCategory || "Latest";
    saveNewPost(images, text, category);
    postText.value = "";
    postImageInput.value = "";
    imagePreview.innerHTML = "";
    uploadedImages = [];
    categoryButtons.forEach(b => b.classList.remove('active'));
    if (categoryButtons.length > 0) {
      categoryButtons[0].classList.add('active');
      selectedPostCategory = categoryButtons[0].textContent.trim();
    }
    loadPostsFromStorage();
  });
}

// =====================================================
// Read File as Base64 with Compression
// =====================================================
function readFileAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;
        
        // Reduce dimensions significantly
        const maxWidth = 600;
        const maxHeight = 600;
        
        if (width > maxWidth) {
          height = (height * maxWidth) / width;
          width = maxWidth;
        }
        if (height > maxHeight) {
          width = (width * maxHeight) / height;
          height = maxHeight;
        }
        
        canvas.width = width;
        canvas.height = height;
        
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        
        // Compress heavily to JPEG with 50% quality
        const compressed = canvas.toDataURL('image/jpeg', 0.5);
        console.log("Image compressed to smaller size");
        resolve(compressed);
      };
      img.onerror = () => reject(new Error("Failed to load image"));
      img.src = e.target.result;
    };
    reader.onerror = (err) => {
      console.error("Error reading file:", err);
      reject(err);
    };
    reader.readAsDataURL(file);
  });
}

// =====================================================
// Save New Post Function
// =====================================================
function saveNewPost(images, text, category) {
  try {
    console.log("Saving post with " + (images?.length || 0) + " images");
    
    const users = readUsers();
    const userId = getCurrentId();
    
    if (!users[userId]) {
      console.error("User not found");
      alert('User not found');
      return;
    }

    if (!users[userId].posts) {
      users[userId].posts = [];
    }

    // use 'timestamp' consistently (ISO string)
    const ts = new Date().toISOString();
    const newPost = {
      text: text,
      category: category || "Uncategorized",
      images: images || [],
      likes: 0,
      likedBy: [], // track who liked
      comments: [],
      timestamp: ts,
      userId: userId
    };

    // add to user's post list
    users[userId].posts.unshift(newPost);
    writeUsers(users);

    // persist to global unified posts array as well (keeps both in sync)
    const posts = JSON.parse(localStorage.getItem("posts") || "[]");
    posts.unshift({
      ...newPost,
      userName: users[userId].displayName || userId,
      userPic: users[userId].profilePic || 'images/def-profile.png'
    });
    if (typeof safeSet === 'function') safeSet('posts', posts);
    else localStorage.setItem("posts", JSON.stringify(posts));

    // emit event so profile page (and other UI) reloads immediately
    try { window.dispatchEvent(new CustomEvent('posts-changed', { detail: newPost })); } catch(e){}

    console.log("Post saved successfully");

    // Reset form UI if present
    try { postForm?.reset(); } catch(e){}
    if (postText) postText.value = "";
    try { postImageInput.value = ""; } catch(e){}
    categoryButtons.forEach(b => b.classList.remove("active"));
    selectedCategory = "Latest";

    // Refresh posts display
    if (postsContainer) {
      postsContainer.innerHTML = "";
      loadPostsFromStorage();
    }
    
    alert("Post created successfully with " + (images?.length || 0) + " image(s)!");
  } catch (error) {
    console.error("Error saving post:", error);
    alert("Error saving post: " + error.message);
  }
}

// =====================================================
// Load and Display All Posts
// =====================================================
function loadPostsFromStorage() {
  if (!postsContainer) {
    console.warn("postsContainer not found");
    return;
  }

  const users = readUsers();
  let allPosts = [];

  // Gather all posts from all users and normalize timestamp/date
  Object.keys(users).forEach(userId => {
    const user = users[userId];
    if (user.posts && Array.isArray(user.posts)) {
      user.posts.forEach((post, postIndex) => {
        // normalize legacy 'date' to 'timestamp' if necessary
        const ts = post.timestamp || post.date || post.ts || new Date().toISOString();
        allPosts.push({
          ...post,
          timestamp: ts,
          likedBy: post.likedBy || [],
          likes: (post.likedBy && post.likedBy.length) || (post.likes || 0),
          userId: userId,
          postIndex: postIndex,
          userName: user.displayName || user.id,
          userPic: user.profilePic || 'images/def-profile.png'
        });
      });
    }
  });

  // Also include unified global posts if any (avoid duplicates by timestamp+userId)
  const unified = JSON.parse(localStorage.getItem("posts") || "[]");
  unified.forEach(p => {
    const pTs = p.timestamp || p.date || p.ts || null;
    const exists = allPosts.some(ap => ap.userId === p.userId && (ap.timestamp === pTs));
    if (!exists) {
      allPosts.push({
        ...p,
        timestamp: pTs || new Date().toISOString(),
        likedBy: p.likedBy || [],
        likes: (p.likedBy && p.likedBy.length) || (p.likes || 0),
        userId: p.userId,
        postIndex: p.postIndex || 0,
        userName: p.userName || p.displayName || p.userId,
        userPic: p.userPic || 'images/def-profile.png'
      });
    }
  });

  // Sort by date (newest first) using normalized timestamp
  allPosts.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

  // Apply category filter
  const activeCategory = document.querySelector('.category-btn.active');
  const selectedFilter = activeCategory ? activeCategory.dataset.category : 'All';
  
  const filteredPosts = selectedFilter === 'All' || selectedFilter === 'Latest'
    ? allPosts 
    : allPosts.filter(p => p.category === selectedFilter);

  postsContainer.innerHTML = "";
  filteredPosts.forEach(post => displayPost(post));
}

// =====================================================
// Display Single Post
// =====================================================
function displayPost(post) {
  const postEl = document.createElement("div");
  postEl.className = "post";
  postEl.dataset.id = `${post.userId}-${post.timestamp}`;

  const currentUser = getCurrentUser();
  const isOwnPost = post.userId === getCurrentId();
  const timeAgo = getTimeAgo(new Date(post.timestamp));

  // Images HTML
  let imgHTML = "";
  if (post.images && post.images.length > 0) {
    imgHTML = `<div class="post-image">
      ${post.images.map(img => `<img src="${img}" alt="Post image">`).join("")}
    </div>`;
  } else if (post.image) {
    imgHTML = `<div class="post-image"><img src="${post.image}" alt="Post image"></div>`;
  }

  // Comments HTML - show username
  let commentHTML = "";
  if (post.comments && post.comments.length > 0) {
    commentHTML = post.comments.map(c => {
      const commenter = getUser(c.userId);
      const username = commenter ? `@${commenter.id}` : '@unknown';
      return `<div class="comment"><strong>${username}</strong>: ${c.text}</div>`;
    }).join("");
  }

  // Liked-by HTML (show up to 3 usernames)
  let likedByHTML = "";
  const likedBy = post.likedBy || [];
  if (likedBy.length > 0) {
    const users = readUsers();
    const names = likedBy.map(id => (users[id]?.displayName ? `@${users[id].id}` : `@${id}`));
    const show = names.slice(0,3).join(', ');
    const more = likedBy.length > 3 ? ` +${likedBy.length - 3} more` : '';
    likedByHTML = `<div class="liked-by">Liked by ${show}${more}</div>`;
  }

  postEl.innerHTML = `
    <div class="post-head">
      <div class="post-left">
        <img src="${post.userPic}" class="post-avatar" onerror="this.src='images/def-profile.png'">
        <div>
          <div class="post-meta">
            <strong>${post.userName}</strong> · <span>${timeAgo}</span>
          </div>
          ${post.category ? `<div class="post-category">${post.category}</div>` : ''}
        </div>
      </div>
      <div class="menu-options">
        ${isOwnPost ? `
          <button class="menu-dot">⋯</button>
          <div class="menu-popup">
            <button class="delete-btn">Delete Post</button>
          </div>
        ` : ''}
      </div>
    </div>

    <div class="post-body">${post.text}</div>
    ${imgHTML}

    <div class="post-actions">
      <button class="like-btn" data-likes="${post.likes || 0}">❤️ ${post.likes || 0}</button>
      <button class="comment-btn">💬 Comment</button>
    </div>
    ${likedByHTML}
    <div class="comment-area" style="display: none;">
      ${commentHTML}
      <input type="text" class="comment-input" placeholder="Write a comment...">
    </div>
  `;

  // Like button
  const likeBtn = postEl.querySelector(".like-btn");
  likeBtn.addEventListener("click", () => {
    likePost(post.userId, post.postIndex);
  });

  // Comment toggle
  const commentBtn = postEl.querySelector(".comment-btn");
  const commentArea = postEl.querySelector(".comment-area");
  const commentInput = postEl.querySelector(".comment-input");

  commentBtn.addEventListener("click", () => {
    commentArea.style.display = commentArea.style.display === "block" ? "none" : "block";
    if (commentArea.style.display === "block") commentInput.focus();
  });

  // Add comment
  commentInput.addEventListener("keypress", e => {
    if (e.key === "Enter" && commentInput.value.trim()) {
      addComment(post.userId, post.postIndex, commentInput.value.trim());
      commentInput.value = "";
      postsContainer.innerHTML = "";
      loadPostsFromStorage();
    }
  });

  // Delete post (only own posts)
  if (isOwnPost) {
    const menuDot = postEl.querySelector(".menu-dot");
    const popup = postEl.querySelector(".menu-popup");
    const deleteBtn = postEl.querySelector(".delete-btn");

    menuDot.addEventListener("click", (e) => {
      e.stopPropagation();
      popup.style.display = popup.style.display === "block" ? "none" : "block";
    });

    document.addEventListener("click", e => {
      if (!menuDot.contains(e.target) && !popup.contains(e.target)) {
        popup.style.display = "none";
      }
    });

    deleteBtn.addEventListener("click", () => {
      if (confirm("Delete this post?")) {
        deletePost(post.userId, post.postIndex);
      }
    });
  }

  postsContainer.appendChild(postEl);
}

// =====================================================
// Like Post (toggle who liked)
// =====================================================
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

  post.likes = post.likedBy.length; // keep numeric count in sync

  writeUsers(users);
  postsContainer.innerHTML = "";
  loadPostsFromStorage();

  // notify post owner only when newly liked
  if (createdNotif && actor && actor !== userId) {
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

// =====================================================
// Add Comment
// =====================================================
function addComment(userId, postIndex, commentText) {
  const users = readUsers();
  if (!users[userId]?.posts?.[postIndex]) return;

  const post = users[userId].posts[postIndex];
  if (!post.comments) post.comments = [];

  post.comments.push({ userId: getCurrentId(), text: commentText });

  writeUsers(users);

  // notify post owner (skip if commenter is owner)
  const actor = getCurrentId();
  if (actor && actor !== userId) {
    try {
      addNotification({
        to: userId,
        from: actor,
        type: 'comment',
        postId: post.timestamp || null,
        postSnippet: post.text || '',
        commentText
      });
    } catch(e){ console.warn('notifications not available', e); }
  }
}

// =====================================================
// Delete Post
// =====================================================
function deletePost(userId, postIndex) {
  const users = readUsers();
  if (!users[userId]?.posts?.[postIndex]) return;

  users[userId].posts.splice(postIndex, 1);
  writeUsers(users);

  postsContainer.innerHTML = "";
  loadPostsFromStorage();
}

// =====================================================
// Category Filtering (Sidebar)
// =====================================================
if (categoryMenu) {
  categoryMenu.querySelectorAll(".category-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      categoryMenu.querySelectorAll(".category-btn").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      loadPostsFromStorage();
    });
  });
}

// =====================================================
// Helper: Get Time Ago
// =====================================================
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

// =====================================================
// Search Functionality (Added)
// =====================================================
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
          <img src="${u.profilePic || 'images/def-profile.png'}" style="width:40px;height:40px;border-radius:50%;">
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

// Hide search results when clicking outside
document.addEventListener('click', (e) => {
  const searchContainer = document.querySelector('.search-container');
  const results = document.getElementById("searchResults");
  if (searchContainer && results && !searchContainer.contains(e.target)) {
    results.classList.remove("active");
  }
});

// =====================================================
// Toggle Sidebar
// =====================================================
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

// --- replace simple storage writes with safe helpers ---
function safeSet(key, valueObj) {
	// valueObj may be the final object (will JSON.stringify here)
	const str = JSON.stringify(valueObj);
	try {
		localStorage.setItem(key, str);
		return;
	} catch (err) {
		// attempt to free space by pruning large base64 images (data: URIs)
		console.warn('safeSet: quota error while saving', key, err);
		try {
			const clone = JSON.parse(JSON.stringify(valueObj)); // deep clone
			const MAX_LEN = 2000; // keep only reasonably sized data URLs
			// helper to prune images inside a post/user object
			function pruneObj(o) {
				if (!o || typeof o !== 'object') return;
				// profilePic
				if (o.profilePic && typeof o.profilePic === 'string' && o.profilePic.startsWith('data:') && o.profilePic.length > MAX_LEN) {
					o.profilePic = 'images/def-profile.png';
				}
				// posts array
				if (Array.isArray(o.posts)) {
					o.posts.forEach(post => {
						if (post.images && Array.isArray(post.images)) {
							post.images = post.images.filter(img => !(typeof img === 'string' && img.startsWith('data:') && img.length > MAX_LEN));
							// if images become empty, set to []
							if (!post.images.length) post.images = [];
						}
						// also prune comments images if any legacy field
						if (post.image && typeof post.image === 'string' && post.image.startsWith('data:') && post.image.length > MAX_LEN) {
							delete post.image;
						}
					});
				}
			}
			// If top-level is users map
			if (key === 'users') {
				Object.values(clone).forEach(u => pruneObj(u));
			} else if (Array.isArray(clone)) {
				clone.forEach(item => pruneObj(item));
			} else {
				pruneObj(clone);
			}
			// try again
			localStorage.setItem(key, JSON.stringify(clone));
			alert('Storage was full; large images were removed to free space. Try your action again.');
			console.warn('safeSet: saved after pruning large images for key', key);
			return;
		} catch (e2) {
			console.error('safeSet: failed to save after pruning', e2);
			alert('Unable to save data: browser storage full. Please clear local storage or remove large images.');
			throw e2;
		}
	}
}

// replace writeUsers to use safeSet
function writeUsers(u) {
	try {
		safeSet(LS_USERS, u);
	} catch (e) {
		// already handled inside safeSet with user-facing alert
	}
}

// Update places where posts are saved, replace localStorage.setItem("posts", ...) with safeSet
// Example replacements inside file (search and replace in this file):
// localStorage.setItem("posts", JSON.stringify(posts));
// -> safeSet('posts', posts);

// react to posts created on profile page (same window)
window.addEventListener('posts-changed', (e) => {
  try {
    if (postsContainer) {
      postsContainer.innerHTML = "";
      loadPostsFromStorage();
    }
  } catch (err) {
    console.warn('homepage: posts-changed handler failed', err);
  }
});
