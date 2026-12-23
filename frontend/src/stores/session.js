import { reactive, computed } from 'vue';

// The logged-in user and the JWT, kept in localStorage so a refresh keeps you logged in.
const TOKEN_KEY = 'dormfix_token';
const USER_KEY = 'dormfix_user';

export const session = reactive({
  token: localStorage.getItem(TOKEN_KEY) || '',
  user: JSON.parse(localStorage.getItem(USER_KEY) || 'null'),
});

export const isAdmin = computed(() => session.user?.role === 'admin');

export function setSession(token, user) {
  session.token = token;
  session.user = user;
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function setUser(user) {
  session.user = user;
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

// Logging out is purely frontend work: forget the token and the user.
export function clearSession() {
  session.token = '';
  session.user = null;
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}