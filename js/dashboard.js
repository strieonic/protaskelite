/**
 * ProTask Elite — Dashboard Script
 */

document.addEventListener('DOMContentLoaded', () => {
  // Auth guard
  if (!Auth.requireAuth()) return;

  // Init
  UI.initTheme();
  UI.hideLoader();
  UI.initModals();
  UI.initSidebar();

  const user = Auth.getUser();
  TaskManager.seedDemoData();

  // Current filter state
  let currentFilter = 'all';
  let currentCategory = 'all';

  // ---- Populate user info ----
  const populateUser = () => {
    document.querySelectorAll('[data-user-name]').forEach(el => el.textContent = user.username);
    document.querySelectorAll('[data-user-email]').forEach(el => el.textContent = user.email);
    document.querySelectorAll('.user-avatar').forEach(el => {
      if (user.avatar) {
        el.innerHTML = `<img src="${user.avatar}" alt="avatar" style="width:100%;height:100%;border-radius:50%;object-fit:cover;">`;
      } else {
        el.textContent = UI.getInitials(user.username);
      }
    });
  };

  // ---- Render Stats ----
  const renderStats = () => {
    const stats = TaskManager.getStats();
    const animate = (id, val) => {
      const el = document.getElementById(id);
      if (el) UI.animateCounter(el, val, 800);
    };
    animate('stat-total', stats.total);
    animate('stat-completed', stats.completed);
    animate('stat-today', stats.todayCount);
    animate('stat-overdue', stats.overdue);

    // Progress bar
    const pbar = document.getElementById('progress-fill');
    if (pbar) {
      setTimeout(() => { pbar.style.width = stats.completionRate + '%'; }, 200);
    }
    const ptext = document.getElementById('progress-text');
    if (ptext) ptext.textContent = stats.completionRate + '%';
  };

  // ---- Render Tasks ----
  const renderTasks = () => {
    const container = document.getElementById('task-list');
    if (!container) return;

    const tasks = TaskManager.filterTasks(currentFilter, currentCategory);

    if (tasks.length === 0) {
      container.innerHTML = `
        <div class="task-empty">
          <div class="task-empty-icon">📭</div>
          <div class="task-empty-text">No tasks here. Add one to get started!</div>
        </div>`;
      return;
    }

    container.innerHTML = tasks.map(task => {
      const overdue = UI.isOverdue(task.dueDate) && !task.completed;
      const priorityColor = UI.getPriorityColor(task.priority);
      const catEmoji = UI.getCategoryEmoji(task.category);
      return `
        <div class="task-item ${task.completed ? 'completed' : ''}" data-id="${task.id}">
          <div class="task-check ${task.completed ? 'done' : ''}" onclick="toggleTask('${task.id}')">
            ${task.completed ? '✓' : ''}
          </div>
          <div class="task-body">
            <div class="task-title">${task.title}</div>
            <div class="task-meta">
              <span class="badge badge-accent" style="font-size:0.66rem;">${catEmoji} ${task.category}</span>
              <span style="width:7px;height:7px;border-radius:50%;background:${priorityColor};display:inline-block;"></span>
              ${task.dueDate ? `<span class="task-due ${overdue ? 'overdue' : ''}">📅 ${UI.formatDate(task.dueDate)}</span>` : ''}
            </div>
          </div>
          <div class="task-actions">
            <button class="task-action-btn" onclick="editTaskPrompt('${task.id}')" title="Edit">✏️</button>
            <button class="task-action-btn delete" onclick="deleteTask('${task.id}')" title="Delete">🗑️</button>
          </div>
        </div>`;
    }).join('');
  };

  // ---- Render Activity ----
  const renderActivity = () => {
    const container = document.getElementById('activity-list');
    if (!container) return;

    const activity = TaskManager.getActivity().slice(0, 8);
    if (!activity.length) {
      container.innerHTML = '<p style="padding:20px;text-align:center;color:var(--text-muted);font-size:0.82rem;">No activity yet</p>';
      return;
    }

    const typeConfig = {
      add:    { icon: '+', cls: 'add', label: 'Added' },
      done:   { icon: '✓', cls: 'done', label: 'Completed' },
      delete: { icon: '✕', cls: 'delete', label: 'Deleted' },
      edit:   { icon: '✎', cls: 'edit', label: 'Edited' },
    };

    container.innerHTML = activity.map(a => {
      const cfg = typeConfig[a.type] || typeConfig.edit;
      return `
        <div class="activity-item">
          <div class="activity-dot ${cfg.cls}">${cfg.icon}</div>
          <div class="activity-body">
            <div class="activity-text"><strong>${cfg.label}:</strong> ${a.title}</div>
            <div class="activity-time">${UI.timeAgo(a.timestamp)}</div>
          </div>
        </div>`;
    }).join('');
  };

  // ---- Render Charts ----
  const renderCharts = () => {
    const stats = TaskManager.getStats();

    // Weekly completion chart
    const weeklyCtx = document.getElementById('weekly-chart');
    if (weeklyCtx && typeof Chart !== 'undefined') {
      if (weeklyCtx._chartInstance) weeklyCtx._chartInstance.destroy();
      weeklyCtx._chartInstance = new Chart(weeklyCtx, {
        type: 'bar',
        data: {
          labels: stats.weekly.map(d => d.date),
          datasets: [{
            label: 'Completed',
            data: stats.weekly.map(d => d.count),
            backgroundColor: 'rgba(99,102,241,0.6)',
            borderColor: 'rgba(99,102,241,1)',
            borderWidth: 1,
            borderRadius: 6,
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false }, tooltip: { callbacks: { label: ctx => ` ${ctx.raw} tasks` } } },
          scales: {
            y: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#64748b', font: { size: 11 } }, beginAtZero: true, stepSize: 1 },
            x: { grid: { display: false }, ticks: { color: '#64748b', font: { size: 11 } } }
          }
        }
      });
    }

    // Category donut chart
    const catCtx = document.getElementById('category-chart');
    if (catCtx && typeof Chart !== 'undefined') {
      if (catCtx._chartInstance) catCtx._chartInstance.destroy();
      const catData = stats.categoryData;
      const labels = Object.keys(catData).filter(k => catData[k] > 0);
      const values = labels.map(k => catData[k]);
      if (values.length === 0) return;

      catCtx._chartInstance = new Chart(catCtx, {
        type: 'doughnut',
        data: {
          labels,
          datasets: [{
            data: values,
            backgroundColor: ['rgba(99,102,241,0.8)', 'rgba(34,211,238,0.8)', 'rgba(168,85,247,0.8)', 'rgba(16,185,129,0.8)', 'rgba(245,158,11,0.8)', 'rgba(239,68,68,0.8)'],
            borderColor: 'rgba(10,14,26,0.8)',
            borderWidth: 2,
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '72%',
          plugins: { legend: { position: 'bottom', labels: { color: '#94a3b8', font: { size: 11 }, padding: 16, usePointStyle: true } } }
        }
      });
    }
  };

  // ---- Full render ----
  const refreshAll = () => {
    renderStats();
    renderTasks();
    renderActivity();
    renderCharts();
  };

  // ---- Filter tabs ----
  document.querySelectorAll('.filter-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.filter-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      currentFilter = tab.dataset.filter;
      renderTasks();
    });
  });

  // ---- Category pills ----
  const renderCategoryPills = () => {
    const container = document.getElementById('category-pills');
    if (!container) return;
    container.innerHTML = `
      <button class="category-pill active-cat" data-cat="all">All</button>
      ${TaskManager.CATEGORIES.map(cat => `<button class="category-pill" data-cat="${cat}">${UI.getCategoryEmoji(cat)} ${cat}</button>`).join('')}
    `;
    container.querySelectorAll('.category-pill').forEach(pill => {
      pill.addEventListener('click', () => {
        container.querySelectorAll('.category-pill').forEach(p => p.classList.remove('active-cat'));
        pill.classList.add('active-cat');
        currentCategory = pill.dataset.cat;
        renderTasks();
      });
    });
  };

  // ---- Quick add task ----
  const quickAddForm = document.getElementById('quick-add-form');
  if (quickAddForm) {
    quickAddForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = document.getElementById('quick-add-input');
      const title = input.value.trim();
      if (!title) return;
      TaskManager.addTask({ title, category: 'Work', priority: 'medium' });
      input.value = '';
      refreshAll();
      UI.toast('Task added', title, 'success');
    });
  }

  // ---- Add task modal ----
  const addTaskForm = document.getElementById('add-task-form');
  if (addTaskForm) {
    addTaskForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const title = document.getElementById('task-title').value.trim();
      const description = document.getElementById('task-desc').value.trim();
      const category = document.getElementById('task-category').value;
      const priority = document.getElementById('task-priority').value;
      const dueDate = document.getElementById('task-due').value;

      if (!title) {
        UI.toast('Oops!', 'Title is required', 'error');
        return;
      }

      TaskManager.addTask({ title, description, category, priority, dueDate });
      addTaskForm.reset();
      UI.closeModal('add-task-modal');
      refreshAll();
      UI.toast('Task created! 🎉', title, 'success');
    });
  }

  // ---- Global actions (task check/delete) ----
  window.toggleTask = (id) => {
    TaskManager.toggleComplete(id);
    refreshAll();
  };

  window.deleteTask = (id) => {
    if (TaskManager.deleteTask(id)) {
      refreshAll();
      UI.toast('Task removed', '', 'info');
    }
  };

  window.editTaskPrompt = (id) => {
    const tasks = TaskManager.getTasks();
    const task = tasks.find(t => t.id === id);
    if (!task) return;

    // Populate edit modal
    document.getElementById('edit-task-id').value = id;
    document.getElementById('edit-task-title').value = task.title;
    document.getElementById('edit-task-desc').value = task.description || '';
    document.getElementById('edit-task-category').value = task.category;
    document.getElementById('edit-task-priority').value = task.priority;
    document.getElementById('edit-task-due').value = task.dueDate || '';
    UI.openModal('edit-task-modal');
  };

  const editTaskForm = document.getElementById('edit-task-form');
  if (editTaskForm) {
    editTaskForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const id = document.getElementById('edit-task-id').value;
      TaskManager.updateTask(id, {
        title: document.getElementById('edit-task-title').value.trim(),
        description: document.getElementById('edit-task-desc').value.trim(),
        category: document.getElementById('edit-task-category').value,
        priority: document.getElementById('edit-task-priority').value,
        dueDate: document.getElementById('edit-task-due').value
      });
      UI.closeModal('edit-task-modal');
      refreshAll();
      UI.toast('Task updated', '', 'success');
    });
  }

  // ---- Theme toggle ----
  document.querySelectorAll('.theme-toggle').forEach(btn => {
    btn.addEventListener('click', UI.toggleTheme);
  });

  // ---- Open add task modal ----
  document.getElementById('open-add-modal')?.addEventListener('click', () => UI.openModal('add-task-modal'));
  document.getElementById('open-add-modal-fab')?.addEventListener('click', () => UI.openModal('add-task-modal'));

  // ---- Logout ----
  document.getElementById('logout-btn')?.addEventListener('click', () => {
    UI.toast('Signing out…', '', 'info', 1500);
    setTimeout(Auth.logout, 1200);
  });

  // ---- Search ----
  const searchInput = document.getElementById('search-input');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      const q = e.target.value.toLowerCase();
      document.querySelectorAll('.task-item').forEach(item => {
        const title = item.querySelector('.task-title')?.textContent.toLowerCase() || '';
        item.style.display = title.includes(q) ? '' : 'none';
      });
    });
  }

  // ---- Initial render ----
  populateUser();
  renderCategoryPills();
  refreshAll();
});
