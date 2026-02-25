/**
 * ProTask Elite — Task Manager Module
 * Full CRUD with categories, priorities, and activity tracking
 */

const TaskManager = (() => {
  const TASKS_KEY = () => `protask_tasks_${Auth.getUser()?.id || 'guest'}`;
  const ACTIVITY_KEY = () => `protask_activity_${Auth.getUser()?.id || 'guest'}`;

  const CATEGORIES = ['Work', 'Personal', 'Design', 'Development', 'Marketing', 'Research'];
  const PRIORITIES = ['low', 'medium', 'high', 'urgent'];

  // --- Storage ---
  const getTasks = () => JSON.parse(localStorage.getItem(TASKS_KEY()) || '[]');
  const saveTasks = (tasks) => localStorage.setItem(TASKS_KEY(), JSON.stringify(tasks));
  const getActivity = () => JSON.parse(localStorage.getItem(ACTIVITY_KEY()) || '[]');
  const saveActivity = (activity) => localStorage.setItem(ACTIVITY_KEY(), JSON.stringify(activity));

  // --- Activity log ---
  const logActivity = (type, title, detail = '') => {
    const activity = getActivity();
    activity.unshift({
      id: Date.now(),
      type,
      title,
      detail,
      timestamp: new Date().toISOString()
    });
    // Keep last 50
    saveActivity(activity.slice(0, 50));
  };

  // --- Task CRUD ---
  const addTask = (taskData) => {
    const tasks = getTasks();
    const task = {
      id: 'task_' + Date.now(),
      title: taskData.title,
      description: taskData.description || '',
      category: taskData.category || 'Work',
      priority: taskData.priority || 'medium',
      dueDate: taskData.dueDate || null,
      completed: false,
      createdAt: new Date().toISOString(),
      completedAt: null,
      tags: taskData.tags || []
    };
    tasks.unshift(task);
    saveTasks(tasks);
    logActivity('add', task.title, task.category);
    return task;
  };

  const updateTask = (id, updates) => {
    const tasks = getTasks();
    const idx = tasks.findIndex(t => t.id === id);
    if (idx === -1) return null;
    Object.assign(tasks[idx], updates);
    saveTasks(tasks);
    logActivity('edit', tasks[idx].title);
    return tasks[idx];
  };

  const deleteTask = (id) => {
    const tasks = getTasks();
    const task = tasks.find(t => t.id === id);
    if (!task) return false;
    const filtered = tasks.filter(t => t.id !== id);
    saveTasks(filtered);
    logActivity('delete', task.title);
    return true;
  };

  const toggleComplete = (id) => {
    const tasks = getTasks();
    const idx = tasks.findIndex(t => t.id === id);
    if (idx === -1) return null;
    tasks[idx].completed = !tasks[idx].completed;
    tasks[idx].completedAt = tasks[idx].completed ? new Date().toISOString() : null;
    saveTasks(tasks);
    logActivity(tasks[idx].completed ? 'done' : 'edit', tasks[idx].title);
    return tasks[idx];
  };

  // --- Filters ---
  const filterTasks = (filter = 'all', category = 'all') => {
    let tasks = getTasks();

    if (category !== 'all') {
      tasks = tasks.filter(t => t.category === category);
    }

    switch (filter) {
      case 'active':    return tasks.filter(t => !t.completed);
      case 'completed': return tasks.filter(t => t.completed);
      case 'today': {
        const today = new Date().toDateString();
        return tasks.filter(t => t.dueDate && new Date(t.dueDate).toDateString() === today);
      }
      case 'overdue': {
        const now = new Date();
        return tasks.filter(t => !t.completed && t.dueDate && new Date(t.dueDate) < now);
      }
      default: return tasks;
    }
  };

  // --- Stats ---
  const getStats = () => {
    const tasks = getTasks();
    const completed = tasks.filter(t => t.completed).length;
    const active = tasks.filter(t => !t.completed).length;
    const today = new Date().toDateString();
    const todayCount = tasks.filter(t => t.dueDate && new Date(t.dueDate).toDateString() === today).length;
    const overdue = tasks.filter(t => !t.completed && t.dueDate && new Date(t.dueDate) < new Date()).length;
    const completionRate = tasks.length ? Math.round((completed / tasks.length) * 100) : 0;

    // Category breakdown for chart
    const categoryData = {};
    CATEGORIES.forEach(cat => {
      categoryData[cat] = tasks.filter(t => t.category === cat).length;
    });

    // Weekly completion
    const weekly = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toDateString();
      const count = tasks.filter(t => t.completedAt && new Date(t.completedAt).toDateString() === dateStr).length;
      weekly.push({ date: d.toLocaleDateString('en', { weekday: 'short' }), count });
    }

    return { total: tasks.length, completed, active, todayCount, overdue, completionRate, categoryData, weekly };
  };

  // --- Seed demo data ---
  const seedDemoData = () => {
    if (getTasks().length > 0) return;
    const demos = [
      { title: 'Design new landing page hero section', category: 'Design', priority: 'high', dueDate: new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0] },
      { title: 'Review Q4 marketing strategy deck', category: 'Marketing', priority: 'medium', dueDate: new Date(Date.now() + 86400000).toISOString().split('T')[0] },
      { title: 'Fix auth token expiry bug', category: 'Development', priority: 'urgent', dueDate: new Date().toISOString().split('T')[0] },
      { title: 'Write technical documentation', category: 'Work', priority: 'low', dueDate: new Date(Date.now() + 86400000 * 5).toISOString().split('T')[0] },
      { title: 'User research interviews', category: 'Research', priority: 'medium', dueDate: new Date(Date.now() + 86400000 * 3).toISOString().split('T')[0] },
      { title: 'Update npm dependencies', category: 'Development', priority: 'low', dueDate: new Date(Date.now() + 86400000 * 7).toISOString().split('T')[0] },
    ];

    const tasks = getTasks();
    demos.forEach(d => {
      tasks.push({
        id: 'task_' + Math.random().toString(36).slice(2),
        ...d,
        description: '',
        completed: false,
        createdAt: new Date().toISOString(),
        completedAt: null,
        tags: []
      });
    });

    // Mark one as completed
    if (tasks.length > 0) {
      tasks[5].completed = true;
      tasks[5].completedAt = new Date().toISOString();
    }

    saveTasks(tasks);
    logActivity('add', 'Workspace initialized', 'Demo tasks added');
  };

  return {
    CATEGORIES,
    PRIORITIES,
    getTasks,
    getActivity,
    addTask,
    updateTask,
    deleteTask,
    toggleComplete,
    filterTasks,
    getStats,
    seedDemoData
  };
})();

window.TaskManager = TaskManager;
