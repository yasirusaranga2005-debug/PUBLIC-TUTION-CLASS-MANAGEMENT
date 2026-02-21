// ===== API Helper & Auth =====
const API_BASE = '/api';

const API = {
    token: sessionStorage.getItem('token'),

    setToken(token) {
        this.token = token;
        if (token) sessionStorage.setItem('token', token);
        else sessionStorage.removeItem('token');
    },

    async request(endpoint, options = {}) {
        const headers = { 'Content-Type': 'application/json', ...options.headers };
        if (this.token) headers['Authorization'] = `Bearer ${this.token}`;

        const response = await fetch(`${API_BASE}${endpoint}`, { ...options, headers });
        if (response.status === 401) {
            this.setToken(null);
            sessionStorage.removeItem('user');
            window.location.href = '/index.html';
            return null;
        }
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Request failed');
        return data;
    },

    get(endpoint) { return this.request(endpoint); },
    post(endpoint, body) { return this.request(endpoint, { method: 'POST', body: JSON.stringify(body) }); },
    put(endpoint, body) { return this.request(endpoint, { method: 'PUT', body: JSON.stringify(body) }); },
    delete(endpoint) { return this.request(endpoint, { method: 'DELETE' }); }
};

// ===== Auth Module =====
const Auth = {
    async login(username, password) {
        const data = await API.post('/auth/login', { username, password });
        if (data && data.token) {
            API.setToken(data.token);
            sessionStorage.setItem('user', JSON.stringify(data.user));
            return data.user;
        }
        return null;
    },

    logout() {
        API.setToken(null);
        sessionStorage.removeItem('user');
        window.location.href = '/index.html';
    },

    getCurrentUser() {
        const u = sessionStorage.getItem('user');
        return u ? JSON.parse(u) : null;
    },

    isLoggedIn() {
        return !!API.token && !!this.getCurrentUser();
    },

    requireAuth() {
        if (!this.isLoggedIn()) {
            window.location.href = '/index.html';
            return false;
        }
        return true;
    }
};
