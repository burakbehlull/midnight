const API_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001';

class ApiService {
  constructor() {
    this.baseURL = API_URL;
  }

  getAuthHeader() {
    const token = localStorage.getItem('admin_token');
    return token ? { Authorization: `Bearer ${token}` } : {};
  }

  async request(endpoint, options = {}) {
    const url = `${this.baseURL}${endpoint}`;
    const config = {
      headers: {
        'Content-Type': 'application/json',
        ...this.getAuthHeader(),
        ...options.headers,
      },
      ...options,
    };

    try {
      const response = await fetch(url, config);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Bir hata oluştu');
      }

      return data;
    } catch (error) {
      console.error('API Error:', error);
      throw error;
    }
  }

  // Auth endpoints
  async login(username, password) {
    return this.request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
  }

  async verifyToken() {
    return this.request('/api/auth/verify');
  }

  async logout() {
    return this.request('/api/auth/logout', {
      method: 'POST',
    });
  }

  async getCurrentUser() {
    return this.request('/api/auth/me');
  }

  // Admin Management (Superadmin only)
  async getAdmins() {
    return this.request('/api/admin-management/list');
  }

  async createAdmin(username, password, role) {
    return this.request('/api/admin-management/create', {
      method: 'POST',
      body: JSON.stringify({ username, password, role }),
    });
  }

  async deleteAdmin(adminId) {
    return this.request(`/api/admin-management/${adminId}`, {
      method: 'DELETE',
    });
  }

  async updateAdminRole(adminId, role) {
    return this.request(`/api/admin-management/${adminId}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    });
  }

  async toggleAdminActive(adminId) {
    return this.request(`/api/admin-management/${adminId}/toggle-active`, {
      method: 'PATCH',
    });
  }

  async updateAdminPassword(adminId, newPassword) {
    return this.request(`/api/admin-management/${adminId}/password`, {
      method: 'PATCH',
      body: JSON.stringify({ newPassword }),
    });
  }

  // Audit Logs
  async getAuditLogs(params = {}) {
    const queryString = new URLSearchParams(params).toString();
    return this.request(`/api/audit-logs?${queryString}`);
  }

  async getAuditLogStats(params = {}) {
    const queryString = new URLSearchParams(params).toString();
    return this.request(`/api/audit-logs/stats?${queryString}`);
  }

  async getAuditLogActions() {
    return this.request('/api/audit-logs/actions');
  }

  async getAuditLogDetail(logId) {
    return this.request(`/api/audit-logs/${logId}`);
  }

  // Existing endpoints (economy, custom commands, etc.)
  async getEconomy(params = {}) {
    const queryString = new URLSearchParams(params).toString();
    return this.request(`/api/economy/global?${queryString}`);
  }

  async getCustomCommands() {
    return this.request('/api/custom-commands');
  }

  async createCustomCommand(data) {
    return this.request('/api/custom-commands', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateCustomCommand(id, data) {
    return this.request(`/api/custom-commands/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteCustomCommand(id) {
    return this.request(`/api/custom-commands/${id}`, {
      method: 'DELETE',
    });
  }
}

export default new ApiService();
