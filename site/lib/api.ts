import axios from 'axios';
import Cookies from 'js-cookie';

// Use Vercel proxy to avoid Mixed Content errors
const API_URL = process.env.NODE_ENV === 'production' 
  ? '/api/proxy'  // Vercel proxy (HTTPS)
  : process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'; // Local dev

export const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = Cookies.get('auth_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid
      Cookies.remove('auth_token');
      if (typeof window !== 'undefined') {
        window.location.href = '/auth/login';
      }
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  getDiscordLoginUrl: () => {
    const clientId = process.env.NEXT_PUBLIC_DISCORD_CLIENT_ID;
    const redirectUri = encodeURIComponent(
      process.env.NEXT_PUBLIC_DISCORD_REDIRECT_URI || 'http://localhost:3000/auth/callback'
    );
    // Scope'ları ayrı ayrı encode etmeyin, boşlukla ayırın
    const scope = 'identify guilds';
    return `https://discord.com/api/oauth2/authorize?client_id=${clientId}&redirect_uri=${redirectUri}&response_type=code&scope=${encodeURIComponent(scope)}`;
  },

  handleCallback: async (code: string) => {
    const response = await api.post('/api/oauth/discord/callback', { code });
    return response.data;
  },

  logout: () => {
    Cookies.remove('auth_token');
  },

  getUser: async () => {
    const response = await api.get('/api/user/profile');
    return response.data;
  },
};

// Server API
export const serverAPI = {
  getUserServers: async () => {
    const response = await api.get('/api/user/servers');
    return response.data;
  },

  getServerSettings: async (serverId: string) => {
    const response = await api.get(`/api/servers/${serverId}/settings`);
    return response.data;
  },

  updateServerSettings: async (serverId: string, settings: any) => {
    const response = await api.put(`/api/servers/${serverId}/settings`, settings);
    return response.data;
  },

  getServerAdmins: async (serverId: string) => {
    const response = await api.get(`/api/servers/${serverId}/admins`);
    return response.data;
  },

  addServerAdmin: async (serverId: string, userId: string, permissions: string[]) => {
    const response = await api.post(`/api/servers/${serverId}/admins`, {
      userId,
      permissions,
    });
    return response.data;
  },

  removeServerAdmin: async (serverId: string, userId: string) => {
    const response = await api.delete(`/api/servers/${serverId}/admins/${userId}`);
    return response.data;
  },

  getAuditLogs: async (serverId: string, page = 1, limit = 50) => {
    const response = await api.get(`/api/servers/${serverId}/audit-logs`, {
      params: { page, limit },
    });
    return response.data;
  },
};

// Economy API
export const economyAPI = {
  getUserBalance: async () => {
    const response = await api.get('/api/user/economy');
    return response.data;
  },

  getServerEconomy: async (serverId: string, page = 1, limit = 10) => {
    const response = await api.get(`/api/servers/${serverId}/economy`, {
      params: { page, limit },
    });
    return response.data;
  },

  getLeaderboard: async (serverId: string) => {
    const response = await api.get(`/api/servers/${serverId}/economy/leaderboard`);
    return response.data;
  },
};

// Guard API
export const guardAPI = {
  getGuardSettings: async (serverId: string) => {
    const response = await api.get(`/api/servers/${serverId}/guard`);
    return response.data;
  },

  updateGuardSettings: async (serverId: string, settings: any) => {
    const response = await api.put(`/api/servers/${serverId}/guard`, settings);
    return response.data;
  },

  getGuardLogs: async (serverId: string, page = 1, limit = 50) => {
    const response = await api.get(`/api/servers/${serverId}/guard/logs`, {
      params: { page, limit },
    });
    return response.data;
  },

  getWhitelist: async (serverId: string) => {
    const response = await api.get(`/api/servers/${serverId}/guard/whitelist`);
    return response.data;
  },

  addToWhitelist: async (serverId: string, userId: string, type: 'user' | 'role') => {
    const response = await api.post(`/api/servers/${serverId}/guard/whitelist`, {
      userId,
      type,
    });
    return response.data;
  },

  removeFromWhitelist: async (serverId: string, userId: string) => {
    const response = await api.delete(`/api/servers/${serverId}/guard/whitelist/${userId}`);
    return response.data;
  },
};

// Commands API
export const commandsAPI = {
  getCustomCommands: async (serverId: string) => {
    const response = await api.get(`/api/servers/${serverId}/commands`);
    return response.data;
  },

  createCustomCommand: async (serverId: string, command: any) => {
    const response = await api.post(`/api/servers/${serverId}/commands`, command);
    return response.data;
  },

  updateCustomCommand: async (serverId: string, commandId: string, command: any) => {
    const response = await api.put(`/api/servers/${serverId}/commands/${commandId}`, command);
    return response.data;
  },

  deleteCustomCommand: async (serverId: string, commandId: string) => {
    const response = await api.delete(`/api/servers/${serverId}/commands/${commandId}`);
    return response.data;
  },
};

// Moderation API
export const moderationAPI = {
  getModLogConfig: async (serverId: string) => {
    const response = await api.get(`/api/servers/${serverId}/moderation/config`);
    return response.data;
  },

  updateModLogConfig: async (serverId: string, config: any) => {
    const response = await api.put(`/api/servers/${serverId}/moderation/config`, config);
    return response.data;
  },

  getPunishments: async (serverId: string, page = 1, limit = 50) => {
    const response = await api.get(`/api/servers/${serverId}/moderation/punishments`, {
      params: { page, limit },
    });
    return response.data;
  },

  getWarnings: async (serverId: string, userId?: string) => {
    const response = await api.get(`/api/servers/${serverId}/moderation/warnings`, {
      params: { userId },
    });
    return response.data;
  },
};

// Welcome/Leave API
export const welcomeAPI = {
  getWelcomeSettings: async (serverId: string) => {
    const response = await api.get(`/api/servers/${serverId}/welcome`);
    return response.data;
  },

  updateWelcomeSettings: async (serverId: string, settings: any) => {
    const response = await api.put(`/api/servers/${serverId}/welcome`, settings);
    return response.data;
  },
};

// Auto Room API
export const autoRoomAPI = {
  getAutoRoomSettings: async (serverId: string) => {
    const response = await api.get(`/api/servers/${serverId}/autoroom`);
    return response.data;
  },

  updateAutoRoomSettings: async (serverId: string, settings: any) => {
    const response = await api.put(`/api/servers/${serverId}/autoroom`, settings);
    return response.data;
  },

  toggleAutoRoom: async (serverId: string, enabled: boolean) => {
    const response = await api.patch(`/api/servers/${serverId}/autoroom/toggle`, { enabled });
    return response.data;
  },
};

// Stats API
export const statsAPI = {
  getServerStats: async (serverId: string) => {
    const response = await api.get(`/api/servers/${serverId}/stats`);
    return response.data;
  },

  getBotStats: async () => {
    const response = await api.get('/api/stats/bot');
    return response.data;
  },
};

export default api;
