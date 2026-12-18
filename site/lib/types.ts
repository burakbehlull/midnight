export interface User {
  id: string;
  username: string;
  discriminator: string;
  avatar: string | null;
  email?: string;
}

export interface Server {
  id: string;
  name: string;
  icon: string | null;
  owner: boolean;
  permissions: string;
  features: string[];
}

export interface ServerAdmin {
  userId: string;
  username: string;
  avatar: string | null;
  permissions: Permission[];
  addedBy: string;
  addedAt: Date;
}

export type Permission =
  | 'settings'
  | 'guard'
  | 'moderation'
  | 'commands'
  | 'economy'
  | 'viewOnly';

export interface ServerSettings {
  guildId: string;
  prefix: string;
  language: string;
  welcomeChannel: string | null;
  welcomeMessage: string | null;
  leaveChannel: string | null;
  leaveMessage: string | null;
  logChannel: string | null;
  modLogChannel: string | null;
  autoRole: string | null;
  levelingEnabled: boolean;
  economyEnabled: boolean;
}

export interface GuardSettings {
  guildId: string;
  enabled: boolean;
  antiRaid: boolean;
  antiSpam: boolean;
  antiLink: boolean;
  antiInvite: boolean;
  antiMassMention: boolean;
  antiChannelCreate: boolean;
  antiChannelDelete: boolean;
  antiRoleCreate: boolean;
  antiRoleDelete: boolean;
  antiBan: boolean;
  antiKick: boolean;
  whitelistedUsers: string[];
  whitelistedRoles: string[];
}

export interface AuditLog {
  id: string;
  guildId: string;
  userId: string;
  username: string;
  action: string;
  details: string;
  category: 'settings' | 'guard' | 'moderation' | 'commands' | 'economy';
  timestamp: Date;
}

export interface Economy {
  userId: string;
  guildId: string;
  balance: number;
  bank: number;
  level: number;
  xp: number;
  lastDaily: Date | null;
  inventory: InventoryItem[];
}

export interface InventoryItem {
  itemId: string;
  itemName: string;
  quantity: number;
  purchasedAt: Date;
}

export interface CustomCommand {
  id: string;
  guildId: string;
  name: string;
  response: string;
  embedEnabled: boolean;
  embedColor: string | null;
  embedTitle: string | null;
  embedDescription: string | null;
  createdBy: string;
  createdAt: Date;
}

export interface ServerStats {
  guildId: string;
  totalMembers: number;
  totalCommands: number;
  totalMessages: number;
  activeUsers: number;
  topCommands: { command: string; count: number }[];
  economyStats: {
    totalCoins: number;
    richestUser: { userId: string; username: string; balance: number };
  };
}

export interface BotStats {
  totalServers: number;
  totalUsers: number;
  totalCommands: number;
  uptime: number;
  memoryUsage: number;
  ping: number;
}
