document.addEventListener('DOMContentLoaded', () => {
  const form = document.querySelector("form");
  if (!form) return;

  form.addEventListener("submit", function (event) {
    event.preventDefault();

    const username = document.getElementById("username").value.trim();
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value.trim();
    const confirmPassword = document.getElementById("confirm-password").value.trim();

    if (!username || !email || !password || !confirmPassword) {
      alert("Please fill out all fields.");
      return;
    }
    if (password !== confirmPassword) {
      alert("Passwords do not match.");
      return;
    }

    const LS_USERS = 'users';
    const users = JSON.parse(localStorage.getItem(LS_USERS) || '{}');

    if (users[username]) {
      alert("Username already taken. Choose another.");
      return;
    }

    // Create new user record
    users[username] = {
      id: username,
      displayName: username,
      email,
      password, // local dev only — never store plaintext in production
      bio: "",
      coverColor: "#f7c943",
      profilePic: "",
      followers: [],
      following: [],
      posts: []
    };

    // Persist users map and set current user
    localStorage.setItem(LS_USERS, JSON.stringify(users));
    localStorage.setItem('currentUserId', username);

    alert("Account created successfully!");
    window.location.href = "profile.html";
  });

  // Optional helper functions (also used elsewhere)
  window.readUsers = function() { return JSON.parse(localStorage.getItem('users') || '{}'); };
  window.writeUsers = function(u) { localStorage.setItem('users', JSON.stringify(u)); };
  window.getCurrentId = function() { return localStorage.getItem('currentUserId') || null; };
});
