/**
 * ProTask Elite — UI Utilities
 * Toast, theme, scroll reveal, transitions
 */

const UI = (() => {
  // ---- Toast Notifications ----
  const createToastContainer = () => {
    let container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      container.className = 'toast-container';
      document.body.appendChild(container);
    }
    return container;
  };

  const toast = (title, message = '', type = 'info', duration = 3500) => {
    const container = createToastContainer();
    const icons = { success: '✅', error: '❌', info: 'ℹ️', warning: '⚠️' };

    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.innerHTML = `
      <div class="toast-icon">${icons[type] || icons.info}</div>
      <div class="toast-body">
        <div class="toast-title">${title}</div>
        ${message ? `<div class="toast-msg">${message}</div>` : ''}
      </div>
    `;
    container.appendChild(el);

    const remove = () => {
      el.classList.add('removing');
      setTimeout(() => el.remove(), 300);
    };
    el.addEventListener('click', remove);
    setTimeout(remove, duration);
  };

  // ---- Theme Management ----
  const initTheme = () => {
    const saved = localStorage.getItem('protask_theme') || 'dark';
    document.documentElement.setAttribute('data-theme', saved);
    updateThemeIcon(saved);
    return saved;
  };

  const toggleTheme = () => {
    const current = document.documentElement.getAttribute('data-theme') || 'dark';
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('protask_theme', next);
    updateThemeIcon(next);
    return next;
  };

  const updateThemeIcon = (theme) => {
    const icons = document.querySelectorAll('.theme-icon');
    icons.forEach(icon => { icon.textContent = theme === 'dark' ? '☀️' : '🌙'; });
  };

  // ---- Scroll Reveal ----
  const initScrollReveal = () => {
    const items = document.querySelectorAll('.reveal');
    if (!items.length) return;

    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

    items.forEach(item => observer.observe(item));
  };

  // ---- Page Loader ----
  const hideLoader = () => {
    const loader = document.getElementById('page-loader');
    if (loader) {
      setTimeout(() => loader.classList.add('hide'), 400);
    }
  };

  // ---- Modal helpers ----
  const openModal = (id) => {
    const modal = document.getElementById(id);
    if (modal) {
      modal.classList.add('open');
      document.body.style.overflow = 'hidden';
    }
  };

  const closeModal = (id) => {
    const modal = document.getElementById(id);
    if (modal) {
      modal.classList.remove('open');
      document.body.style.overflow = '';
    }
  };

  // Close on overlay click
  const initModals = () => {
    document.querySelectorAll('.modal-overlay').forEach(overlay => {
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) {
          overlay.classList.remove('open');
          document.body.style.overflow = '';
        }
      });
    });
    document.querySelectorAll('.modal-close').forEach(btn => {
      btn.addEventListener('click', () => {
        const overlay = btn.closest('.modal-overlay');
        if (overlay) {
          overlay.classList.remove('open');
          document.body.style.overflow = '';
        }
      });
    });
  };

  // ---- Counters animation ----
  const animateCounter = (el, target, duration = 1200) => {
    const start = parseInt(el.textContent) || 0;
    const range = target - start;
    const startTime = performance.now();

    const update = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = Math.round(start + range * eased);
      if (progress < 1) requestAnimationFrame(update);
    };
    requestAnimationFrame(update);
  };

  // ---- Format helpers ----
  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    const today = new Date();
    const tomorrow = new Date();
    tomorrow.setDate(today.getDate() + 1);

    if (date.toDateString() === today.toDateString()) return 'Today';
    if (date.toDateString() === tomorrow.toDateString()) return 'Tomorrow';

    const diff = Math.ceil((date - today) / 86400000);
    if (diff < 0) return `${Math.abs(diff)}d overdue`;
    if (diff < 7) return `${diff}d left`;

    return date.toLocaleDateString('en', { month: 'short', day: 'numeric' });
  };

  const isOverdue = (dateStr) => {
    if (!dateStr) return false;
    return new Date(dateStr) < new Date();
  };

  const getPriorityColor = (priority) => {
    return { low: 'var(--text-muted)', medium: 'var(--cyan)', high: 'var(--yellow)', urgent: 'var(--red)' }[priority] || 'var(--text-muted)';
  };

  const getCategoryEmoji = (category) => {
    return { Work: '💼', Personal: '🏠', Design: '🎨', Development: '💻', Marketing: '📈', Research: '🔬' }[category] || '📌';
  };

  const getInitials = (name = '') => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || '?';
  };

  const timeAgo = (dateStr) => {
    const seconds = Math.floor((new Date() - new Date(dateStr)) / 1000);
    if (seconds < 60) return 'just now';
    const mins = Math.floor(seconds / 60);
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
  };

  // ---- Sidebar toggle (mobile) ----
  const initSidebar = () => {
    const toggle = document.getElementById('sidebar-toggle');
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('sidebar-overlay');

    if (!toggle || !sidebar) return;

    toggle.addEventListener('click', () => {
      sidebar.classList.toggle('open');
      overlay?.classList.toggle('show');
    });
    overlay?.addEventListener('click', () => {
      sidebar.classList.remove('open');
      overlay.classList.remove('show');
    });
  };

  return {
    toast, initTheme, toggleTheme,
    initScrollReveal, hideLoader,
    openModal, closeModal, initModals,
    animateCounter, formatDate, isOverdue,
    getPriorityColor, getCategoryEmoji,
    getInitials, timeAgo, initSidebar
  };
})();

window.UI = UI;
