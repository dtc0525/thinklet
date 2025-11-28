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

// =====================================================
// INITIALIZATION
// =====================================================
document.addEventListener("DOMContentLoaded", () => {
  const currentUser = getCurrentUser();
  
  if (!currentUser) {
    alert('Please log in first');
    window.location.href = 'login.html';
    return;
  }

  addConstantPost();
  loadPostsFromStorage();
});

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
    const users = readUsers();
    
    // Create admin user if doesn't exist
    if (!users['thinklet_admin']) {
      users['thinklet_admin'] = {
        id: 'thinklet_admin',
        displayName: 'Thinklet Admin',
        username: 'thinklet_admin',
        profilePic: 'https://i.pravatar.cc/48?u=thinklet-admin',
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
      image: '',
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
categoryButtons.forEach(btn => {
  btn.addEventListener("click", () => {
    categoryButtons.forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    selectedCategory = btn.textContent.trim();
  });
});

// =====================================================
// Handle New Post Submission
// =====================================================
postForm.addEventListener("submit", e => {
  e.preventDefault();

  const text = postText.value.trim();
  if (!text) return alert("Please write something before posting.");

  const currentUser = getCurrentUser();
  if (!currentUser) {
    alert('User session lost. Please log in again.');
    window.location.href = 'login.html';
    return;
  }

  const files = Array.from(postImageInput.files).slice(0, 4);
  const imagePromises = files.map(file => readFileAsDataURL(file));

  Promise.all(imagePromises).then(images => {
    // Save to user's posts array
    const users = readUsers();
    const userId = getCurrentId();
    
    if (!users[userId]) return;
    if (!users[userId].posts) users[userId].posts = [];

    const newPost = {
      text,
      category: selectedCategory || "Uncategorized",
      image: images[0] || "", // Store first image (or modify for multiple)
      likes: 0,
      comments: [],
      timestamp: new Date().toISOString()
    };

    users[userId].posts.unshift(newPost);
    writeUsers(users);

    // Refresh display
    postsContainer.innerHTML = "";
    loadPostsFromStorage();

    // Reset form
    postForm.reset();
    categoryButtons.forEach(b => b.classList.remove("active"));
    selectedCategory = "Latest";
  });
});

// =====================================================
// Read File as Base64
// =====================================================
function readFileAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = e => resolve(e.target.result);
    reader.onerror = err => reject(err);
    reader.readAsDataURL(file);
  });
}

// =====================================================
// Load and Display All Posts
// =====================================================
function loadPostsFromStorage() {
  const users = readUsers();
  let allPosts = [];

  // Gather all posts from all users
  Object.keys(users).forEach(userId => {
    const user = users[userId];
    if (user.posts && Array.isArray(user.posts)) {
      user.posts.forEach((post, postIndex) => {
        allPosts.push({
          ...post,
          userId: userId,
          postIndex: postIndex,
          userName: user.displayName || user.id,
          userPic: user.profilePic || 'images/def-profile.png'
        });
      });
    }
  });

  // Sort by date (newest first)
  allPosts.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

  // Apply category filter if needed
  const activeCategory = document.querySelector('.category-btn.active');
  const selectedFilter = activeCategory ? activeCategory.dataset.category : 'All';
  
  const filteredPosts = selectedFilter === 'All' 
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
  if (post.image) {
    imgHTML = `<div class="post-image"><img src="${post.image}" alt="Post image"></div>`;
  }

  // Comments HTML
  let commentHTML = "";
  if (post.comments && post.comments.length > 0) {
    commentHTML = post.comments.map(c => `<div class="comment">${c}</div>`).join("");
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
// Like Post
// =====================================================
function likePost(userId, postIndex) {
  const users = readUsers();
  if (!users[userId]?.posts?.[postIndex]) return;

  const post = users[userId].posts[postIndex];
  post.likes = (post.likes || 0) + 1;

  writeUsers(users);
  postsContainer.innerHTML = "";
  loadPostsFromStorage();
}

// =====================================================
// Add Comment
// =====================================================
function addComment(userId, postIndex, comment) {
  const users = readUsers();
  if (!users[userId]?.posts?.[postIndex]) return;

  const post = users[userId].posts[postIndex];
  if (!post.comments) post.comments = [];
  post.comments.push(comment);

  writeUsers(users);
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
      filterPostsByCategory(btn.dataset.category);
    });
  });
}

// =====================================================
// Filter Posts by Category
// =====================================================
function filterPostsByCategory(category) {
  const users = readUsers();
  let allPosts = [];

  // Gather all posts from all users
  Object.keys(users).forEach(userId => {
    const user = users[userId];
    if (user.posts && Array.isArray(user.posts)) {
      user.posts.forEach((post, postIndex) => {
        allPosts.push({
          ...post,
          userId: userId,
          postIndex: postIndex,
          userName: user.displayName || user.id,
          userPic: user.profilePic || 'images/def-profile.png'
        });
      });
    }
  });

  // Sort by date (newest first)
  allPosts.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

  // Filter by category
  const filteredPosts = category === 'All' 
    ? allPosts 
    : allPosts.filter(p => p.category === category);

  postsContainer.innerHTML = "";
  filteredPosts.forEach(post => displayPost(post));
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