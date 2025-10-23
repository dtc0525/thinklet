// -------------------------------
// Thinklet Homepage Functionality
// -------------------------------

// DOM elements
const postForm = document.getElementById("postForm");
const postText = document.getElementById("postText");
const postImageInput = document.getElementById("postImage");
const postsContainer = document.getElementById("postsContainer");
const categoryButtons = document.querySelectorAll(".cat-btn");
const categoryMenu = document.getElementById("categoryMenu");
let selectedCategory = "Latest";

// ---------------
// Load on startup
// ---------------
document.addEventListener("DOMContentLoaded", () => {
  loadPostsFromStorage();
  addConstantPost();
});

// ---------------
// Add constant post (like the one in your image)
// ---------------
function addConstantPost() {
  const storedPosts = JSON.parse(localStorage.getItem("posts")) || [];
  if (storedPosts.length === 0) {
    const constantPost = {
      id: Date.now(),
      text: "✨ Welcome to Thinklet — Share your thoughts, ideas, and creativity with everyone!",
      category: "Announcements",
      images: [],
      likes: 2,
      comments: ["Excited to be here!", "Let's make this community great!"],
    };
    storedPosts.push(constantPost);
    localStorage.setItem("posts", JSON.stringify(storedPosts));
    displayPost(constantPost);
  }
}

// ---------------
// Category buttons (inside form)
// ---------------
categoryButtons.forEach(btn => {
  btn.addEventListener("click", () => {
    categoryButtons.forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    selectedCategory = btn.textContent.trim();
  });
});

// ---------------
// Handle new post
// ---------------
postForm.addEventListener("submit", e => {
  e.preventDefault();

  const text = postText.value.trim();
  if (!text) return alert("Please write something before posting.");

  const files = Array.from(postImageInput.files).slice(0, 4);
  const imagePromises = files.map(file => readFileAsDataURL(file));

  Promise.all(imagePromises).then(images => {
    const post = {
      id: Date.now(),
      text,
      category: selectedCategory || "Uncategorized",
      images,
      likes: 0,
      comments: [],
    };

    savePost(post);
    displayPost(post, true);
    postForm.reset();
    categoryButtons.forEach(b => b.classList.remove("active"));
    selectedCategory = "Latest";
  });
});

// ---------------
// Read file as base64
// ---------------
function readFileAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = e => resolve(e.target.result);
    reader.onerror = err => reject(err);
    reader.readAsDataURL(file);
  });
}

// ---------------
// Save post to localStorage
// ---------------
function savePost(post) {
  const posts = JSON.parse(localStorage.getItem("posts")) || [];
  posts.unshift(post);
  localStorage.setItem("posts", JSON.stringify(posts));
}

// ---------------
// Load posts
// ---------------
function loadPostsFromStorage() {
  const posts = JSON.parse(localStorage.getItem("posts")) || [];
  posts.forEach(p => displayPost(p));
}

// ---------------
// Display a single post
// ---------------
function displayPost(post, prepend = false) {
  const postEl = document.createElement("div");
  postEl.className = "post";
  postEl.dataset.id = post.id;

  // Images
  let imgHTML = "";
  if (post.images && post.images.length > 0) {
    imgHTML = `
      <div class="post-image">
        ${post.images.map(img => `<img src="${img}" alt="Post image">`).join("")}
      </div>
    `;
  }

  // Comments
  let commentHTML = "";
  if (post.comments && post.comments.length > 0) {
    commentHTML = post.comments.map(c => `<div class="comment">${c}</div>`).join("");
  }

  postEl.innerHTML = `
    <div class="post-head">
      <div class="post-left">
        <img src="https://i.pravatar.cc/48?u=${post.id}" class="post-avatar">
        <div>
          <div class="post-meta"><strong>User</strong> · <span>${new Date(post.id).toLocaleString()}</span></div>
          <div class="post-category">${post.category}</div>
        </div>
      </div>
      <div class="menu-options">
        <button class="menu-dot">⋯</button>
        <div class="menu-popup">
          <button class="delete-btn">Delete Post</button>
        </div>
      </div>
    </div>

    <div class="post-body">${post.text}</div>
    ${imgHTML}

    <div class="post-actions">
      <button class="like-btn ${post.liked ? "active" : ""}">❤️ ${post.likes}</button>
      <button class="comment-btn">💬 Comment</button>
    </div>

    <div class="comment-area">
      ${commentHTML}
      <input type="text" class="comment-input" placeholder="Write a comment...">
    </div>
  `;

  // Like button
  const likeBtn = postEl.querySelector(".like-btn");
  likeBtn.addEventListener("click", () => {
    post.liked = !post.liked;
    post.likes += post.liked ? 1 : -1;
    likeBtn.textContent = `❤️ ${post.likes}`;
    likeBtn.classList.toggle("active");
    updatePost(post);
  });

  // Comment toggle
  const commentBtn = postEl.querySelector(".comment-btn");
  const commentArea = postEl.querySelector(".comment-area");
  const commentInput = postEl.querySelector(".comment-input");

  commentBtn.addEventListener("click", () => {
    commentArea.style.display = commentArea.style.display === "block" ? "none" : "block";
    commentInput.focus();
  });

  // Comment input
  commentInput.addEventListener("keypress", e => {
    if (e.key === "Enter" && commentInput.value.trim() !== "") {
      const commentText = commentInput.value.trim();
      const newComment = document.createElement("div");
      newComment.classList.add("comment");
      newComment.textContent = commentText;
      commentArea.insertBefore(newComment, commentInput);
      post.comments.push(commentText);
      commentInput.value = "";
      updatePost(post);
    }
  });

  // Delete menu
  const menuDot = postEl.querySelector(".menu-dot");
  const popup = postEl.querySelector(".menu-popup");
  menuDot.addEventListener("click", () => {
    popup.style.display = popup.style.display === "block" ? "none" : "block";
  });
  document.addEventListener("click", e => {
    if (!menuDot.contains(e.target)) popup.style.display = "none";
  });

  // Delete post
  const deleteBtn = postEl.querySelector(".delete-btn");
  deleteBtn.addEventListener("click", () => {
    if (confirm("Delete this post?")) {
      postEl.remove();
      deletePost(post.id);
    }
  });

  if (prepend) {
    postsContainer.prepend(postEl);
  } else {
    postsContainer.appendChild(postEl);
  }
}

// ---------------
// Update post in storage
// ---------------
function updatePost(updatedPost) {
  const posts = JSON.parse(localStorage.getItem("posts")) || [];
  const index = posts.findIndex(p => p.id === updatedPost.id);
  if (index !== -1) {
    posts[index] = updatedPost;
    localStorage.setItem("posts", JSON.stringify(posts));
  }
}

// ---------------
// Delete post
// ---------------
function deletePost(id) {
  const posts = JSON.parse(localStorage.getItem("posts")) || [];
  const updated = posts.filter(p => p.id !== id);
  localStorage.setItem("posts", JSON.stringify(updated));
}

// ---------------
// Category filtering (sidebar buttons)
// ---------------
categoryMenu.querySelectorAll(".category-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    categoryMenu.querySelectorAll(".category-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");

    const category = btn.dataset.category;
    filterPosts(category);
  });
});

function filterPosts(category) {
  const posts = JSON.parse(localStorage.getItem("posts")) || [];
  postsContainer.innerHTML = "";

  const filtered = category === "All" ? posts : posts.filter(p => p.category === category);
  filtered.forEach(displayPost);
}
