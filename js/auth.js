/**
 * ProTask Elite — Auth Module
 * Handles authentication, session management, and user storage
 */

const Auth = (() => {
  const USERS_KEY = 'protask_users';
  const SESSION_KEY = 'protask_session';

  // --- Helpers ---
  const getUsers = () => JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
  const saveUsers = (users) => localStorage.setItem(USERS_KEY, JSON.stringify(users));
  const getSession = () => JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
  const saveSession = (user) => localStorage.setItem(SESSION_KEY, JSON.stringify(user));
  const clearSession = () => localStorage.removeItem(SESSION_KEY);

  // Simple hash (frontend-only sim - not for production)
  const hashPassword = (password) => {
    let hash = 0;
    for (let i = 0; i < password.length; i++) {
      const char = password.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash |= 0;
    }
    return hash.toString(36);
  };

  // --- API ---
  const register = ({ username, email, password }) => {
    const users = getUsers();
    if (users.find(u => u.email === email)) {
      return { success: false, error: 'Email already registered' };
    }
    if (users.find(u => u.username === username)) {
      return { success: false, error: 'Username already taken' };
    }

    const user = {
      id: 'user_' + Date.now(),
      username,
      email,
      password: hashPassword(password),
      createdAt: new Date().toISOString(),
      avatar: null,
      role: 'Pro Member',
      preferences: { theme: 'dark', notifications: true, weekStart: 'monday' }
    };

    users.push(user);
    saveUsers(users);

    // Auto-login after register
    const sessionUser = { ...user };
    delete sessionUser.password;
    saveSession(sessionUser);

    return { success: true, user: sessionUser };
  };

  const login = ({ email, password }) => {
    const users = getUsers();
    const user = users.find(u => u.email === email && u.password === hashPassword(password));
    if (!user) {
      return { success: false, error: 'Invalid email or password' };
    }

    const sessionUser = { ...user };
    delete sessionUser.password;
    saveSession(sessionUser);

    return { success: true, user: sessionUser };
  };

  const logout = () => {
    clearSession();
    window.location.href = 'login.html';
  };

  const getUser = () => getSession();

  const isAuthenticated = () => !!getSession();

  const requireAuth = () => {
    if (!isAuthenticated()) {
      window.location.href = 'login.html';
      return false;
    }
    return true;
  };

  const updateUser = (updates) => {
    const session = getSession();
    if (!session) return false;

    const users = getUsers();
    const idx = users.findIndex(u => u.id === session.id);
    if (idx === -1) return false;

    Object.assign(users[idx], updates);
    saveUsers(users);

    const updatedSession = { ...users[idx] };
    delete updatedSession.password;
    saveSession(updatedSession);

    return updatedSession;
  };

  return { register, login, logout, getUser, isAuthenticated, requireAuth, updateUser };
})();

window.Auth = Auth;
