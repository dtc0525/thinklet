let slides = document.querySelectorAll('.slideshow-container .slide');
let currentIndex = 0;

function showNextSlide() {
  // Hide current
  slides[currentIndex].classList.remove('active');
  
  // Move to next
  currentIndex = (currentIndex + 1) % slides.length;
  
  // Show next
  slides[currentIndex].classList.add('active');
}

// Change slide every 4 seconds
setInterval(showNextSlide, 4000);
