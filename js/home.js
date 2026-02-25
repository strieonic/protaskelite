/**
 * ProTask Elite — Homepage Script
 */

document.addEventListener('DOMContentLoaded', () => {
  // Init theme
  UI.initTheme();

  // Hide loader
  UI.hideLoader();

  // Init 3D background
  ThreeBackground.init();

  // Init scroll reveal
  UI.initScrollReveal();

  // Theme toggle
  document.querySelectorAll('.theme-toggle').forEach(btn => {
    btn.addEventListener('click', UI.toggleTheme);
  });

  // Navbar scroll effect
  const navbar = document.querySelector('.navbar');
  if (navbar) {
    window.addEventListener('scroll', () => {
      navbar.classList.toggle('scrolled', window.scrollY > 40);
    }, { passive: true });
  }

  // Animated counters
  const counters = document.querySelectorAll('[data-counter]');
  const counterObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const el = entry.target;
        const target = parseInt(el.dataset.counter);
        UI.animateCounter(el, target, 1600);
        counterObserver.unobserve(el);
      }
    });
  }, { threshold: 0.5 });
  counters.forEach(el => counterObserver.observe(el));

  // Parallax on scroll
  window.addEventListener('scroll', () => {
    const scrollY = window.scrollY;
    document.querySelectorAll('[data-parallax]').forEach(el => {
      const speed = parseFloat(el.dataset.parallax) || 0.3;
      el.style.transform = `translateY(${scrollY * speed}px)`;
    });
  }, { passive: true });

  // Redirect if logged in
  if (Auth.isAuthenticated()) {
    const loginBtn = document.getElementById('cta-login');
    if (loginBtn) {
      loginBtn.textContent = 'Go to Dashboard →';
      loginBtn.href = 'dashboard.html';
    }
  }
});
