document.addEventListener('DOMContentLoaded', () => {
  const form = document.querySelector("form");
  if (!form) return;

  form.addEventListener("submit", function(event) {
    event.preventDefault();

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value.trim();

    // Get users from localStorage
    const users = JSON.parse(localStorage.getItem('users') || '{}');
    
    // Find user with matching email and password
    const user = Object.values(users).find(u => u.email === email && u.password === password);

    if (user) {
      // keep users key only (avoid clearing users)
      const keysToKeep = ['users'];
      Object.keys(localStorage).forEach(key => {
        if (!keysToKeep.includes(key)) {
          localStorage.removeItem(key);
        }
      });

      // Set current user
      localStorage.setItem('currentUserId', user.id);
      localStorage.setItem('name', user.displayName);
      localStorage.setItem('username', '@' + user.id);
      localStorage.setItem('bio', user.bio || '');
      localStorage.setItem('coverColor', user.coverColor || '#f7c943');
      if (user.profilePic) localStorage.setItem('profilePic', user.profilePic);

      alert("Login successful!");
      window.location.href = "homepage.html";
    } else {
      alert("Invalid email or password. Please try again.");
    }
  });
});
