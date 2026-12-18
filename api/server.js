import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import Economy from '../models/Economy.js';
import UserStats from '../models/UserStats.js';
import Staff from '../models/Staff.js';
import Punishment from '../models/Punishment.js';
import InviteModel from '../models/InviteModel.js';
import Level from '../models/Level.js';
import DeletedMessage from '../models/DeletedMessage.js';
import Settings from '../models/Settings.js';
import GuildPermission from '../models/GuildPermission.js';
import ModLogConfig from '../models/ModLogConfig.js';
import CommandSettings from '../models/CommandSettings.js';
import GameStat from '../models/GameStat.js';
import { ActionGroup, ActionEntry } from '../models/index.js';
import Bank from '../models/Bank.js';
import BankAccount from '../models/BankAccount.js';
import BankLoan from '../models/BankLoan.js';
import { getBankTotals, computeBankValue } from '../helpers/bankHelper.js';
import { joinGuildVoice, leaveGuildVoice } from '../helpers/voiceHelper.js';
import { errorHandler, notFoundHandler, requestLogger } from './middleware.js';
import customCommandsRouter from './routes/customCommands.js';
import createGuardRouter from './routes/guard.js';
import commandSettingsRouter from './routes/commandSettings.js';
import authRouter from './routes/auth.js';
import adminManagementRouter from './routes/adminManagement.js';
import auditLogsRouter from './routes/auditLogs.js';
import autoRoomRouter from './routes/autoRoom.js';
import oauthRouter from './routes/oauth.js';
import userRouter from './routes/user.js';
import serverAdminsRouter from './routes/serverAdmins.js';
import serverAuditLogsRouter from './routes/serverAuditLogs.js';
import serversRouter from './routes/servers.js';
import { corsMiddleware, apiLimiter } from './middleware/security.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'bot-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Sadece resim dosyaları yüklenebilir!'));
    }
  }
});


const memberListCache = new Map();
const MEMBERS_CACHE_TTL = 30 * 1000;
const MEMBERS_FETCH_COOLDOWN = 60 * 1000;

const TR_FOLD = { ı: 'i', ş: 's', ğ: 'g', ü: 'u', ö: 'o', ç: 'c' };


function normalizeSearch(value) {
  return String(value ?? '')
    .replace(/İ/g, 'i')
    .replace(/I/g, 'ı')
    .toLowerCase()
    .replace(/[ışğüöç]/g, (char) => TR_FOLD[char])
    .replace(/#/g, '')
    .trim();
}

function memberSearchText(entry) {
  return normalizeSearch(
    [entry.username, entry.displayName, entry.globalName, entry.id, entry.tag]
      .filter(Boolean)
      .join(' ')
  );
}

function buildMemberEntry(member, guild) {
  const highestRole = member.roles?.highest;
  const roles = Array.from(member.roles?.cache?.values() ?? [])
    .filter((role) => role.id !== guild.id)
    .sort((a, b) => b.position - a.position)
    .slice(0, 5)
    .map((role) => ({
      id: role.id,
      name: role.name,
      color: role.color,
      hexColor: role.hexColor,
      position: role.position
    }));

  return {
    id: member.user.id,
    userId: member.user.id,
    username: member.user.username,
    globalName: member.user.globalName || null,
    displayName: member.displayName || member.user.globalName || member.user.username,
    discriminator: member.user.discriminator || '0',
    tag: member.user.tag || member.user.username,
    bot: member.user.bot,
    avatar: member.user.displayAvatarURL({ size: 128 }),
    guildAvatar: member.avatarURL ? member.avatarURL({ size: 128 }) : null,
    joinedAt: member.joinedAt ? member.joinedAt.toISOString() : null,
    joinedTimestamp: member.joinedTimestamp || 0,
    createdAt: member.user.createdAt ? member.user.createdAt.toISOString() : null,
    highestRole: highestRole && highestRole.id !== guild.id
      ? {
          id: highestRole.id,
          name: highestRole.name,
          color: highestRole.color,
          hexColor: highestRole.hexColor
        }
      : null,
    roles,
    isOwner: guild.ownerId === member.user.id,
    isAdmin: member.permissions?.has('Administrator') || false,
    isModerator: member.permissions?.has('BanMembers') || member.permissions?.has('KickMembers') || false,
    timedOutUntil: member.communicationDisabledUntilTimestamp || null
  };
}

function getGuildMemberList(guild, force = false) {
  const cached = memberListCache.get(guild.id);
  if (cached && !force && Date.now() - cached.at < MEMBERS_CACHE_TTL) {
    return Promise.resolve(cached.list);
  }


  const incomplete = guild.members.cache.size < guild.memberCount;
  const cooledDown = Date.now() - (cached?.lastFetchAt ?? 0) > MEMBERS_FETCH_COOLDOWN;
  const needsGateway = (incomplete && cooledDown) || guild.members.cache.size === 0;

  return (needsGateway ? guild.members.fetch().catch(() => null) : Promise.resolve(null))
    .then(() => {
      const list = Array.from(guild.members.cache.values())
        .map((member) => buildMemberEntry(member, guild))
        .sort((a, b) => {
          if (a.isOwner !== b.isOwner) return a.isOwner ? -1 : 1;
          if (a.isAdmin !== b.isAdmin) return a.isAdmin ? -1 : 1;
          if (a.isModerator !== b.isModerator) return a.isModerator ? -1 : 1;
          return (b.joinedTimestamp || 0) - (a.joinedTimestamp || 0);
        });

      memberListCache.set(guild.id, {
        at: Date.now(),
        list,
        lastFetchAt: needsGateway ? Date.now() : cached?.lastFetchAt ?? 0
      });

      return list;
    });
}

async function resolveUserNames(client, ids) {
  const map = {};
  const unique = [...new Set(ids.filter(Boolean))];
  await Promise.all(
    unique.map(async (id) => {
      const user = await client.users.fetch(id).catch(() => null);
      map[id] = user
        ? {
            username: user.username,
            globalName: user.globalName || null,
            avatar: user.displayAvatarURL({ size: 64 })
          }
        : null;
    })
  );
  return map;
}

class MidnightAPI {
  constructor(client, guardClient = null) {
    this.client = client;
    this.guardClient = guardClient;
    this.app = express();
    this.port = process.env.API_PORT || 3001;

    this.setupMiddleware();
    this.setupRoutes();
    this.setupErrorHandling();
  }

  async fetchUserSmart(guild, userId) {
    try {
      const member = await guild.members.fetch(userId).catch(() => null);
      if (member) {
        return {
          username: member.user.username,
          globalName: member.user.globalName || null,
          avatar: member.user.displayAvatarURL({ size: 64 }),
          user: member.user
        };
      }
    } catch (error) {
    }

    try {
      const user = await this.client.users.fetch(userId).catch(() => null);
      if (user) {
        return {
          username: user.username,
          globalName: user.globalName || null,
          avatar: user.displayAvatarURL({ size: 64 }),
          user: user
        };
      }
    } catch (error) {
    }

    return {
      username: 'Unknown User',
      globalName: null,
      avatar: null,
      user: null
    };
  }

  setupMiddleware() {
    // Set Discord clients to Express app for route access
    this.app.set('discordClient', this.client);
    this.app.set('guardClient', this.guardClient);
    
    // Güvenlik middleware'leri
    this.app.use(corsMiddleware);
    this.app.use(apiLimiter);
    
    this.app.use(express.json());
    this.app.use(requestLogger);
    
    this.app.use('/uploads', express.static(path.join(__dirname, '../uploads')));
  }

  setupRoutes() {
    // Auth Routes (Login/Logout/Verify)
    this.app.use('/api/auth', authRouter);
    
    // OAuth2 Routes (Discord)
    this.app.use('/api/oauth', oauthRouter);
    
    // User Routes (Profile, Servers, Economy)
    this.app.use('/api/user', userRouter);
    
    // Server Routes (Admins, Audit Logs, Settings, Stats)
    this.app.use('/api/servers', serversRouter);
    this.app.use('/api/servers', serverAdminsRouter);
    this.app.use('/api/servers', serverAuditLogsRouter);
    
    // Admin Management Routes (Superadmin only)
    this.app.use('/api/admin-management', adminManagementRouter);
    
    // Audit Logs Routes
    this.app.use('/api/audit-logs', auditLogsRouter);
    
    // Custom Commands Routes
    this.app.use('/api/custom-commands', customCommandsRouter);

    // Guard botu Routes (ayrı token/client, ortak DB)
    this.app.use('/api/guard', createGuardRouter(this.guardClient));

    // Command Settings Routes
    this.app.use('/api/command-settings', commandSettingsRouter);

    // Auto Room Routes
    this.app.use('/api', autoRoomRouter);

    // Get all available commands (for command management UI)
    this.app.get('/api/commands', (req, res) => {
      const prefixCommands = Array.from(this.client.prefixCommands.values())
        .filter((cmd, index, self) => 
          index === self.findIndex(c => c.name === cmd.name) // Remove duplicates (aliases)
        )
        .map(cmd => ({
          name: cmd.name,
          description: cmd.description || 'Açıklama yok',
          category: cmd.category || 'other',
          type: cmd.type || 'prefix',
          aliases: cmd.aliases || []
        }));

      const slashCommands = Array.from(this.client.slashCommands.values())
        .filter((cmd, index, self) => 
          index === self.findIndex(c => c.name === cmd.name) // Remove duplicates
        )
        .map(cmd => ({
          name: cmd.name,
          description: cmd.data?.description || cmd.description || 'Açıklama yok',
          category: cmd.category || 'other',
          type: cmd.type || 'slash'
        }));

      // Combine and remove duplicates based on name
      const allCommands = [...prefixCommands, ...slashCommands];
      const uniqueCommands = allCommands.filter((cmd, index, self) =>
        index === self.findIndex(c => c.name === cmd.name)
      );

      // Group by category
      const grouped = uniqueCommands.reduce((acc, cmd) => {
        if (!acc[cmd.category]) {
          acc[cmd.category] = [];
        }
        acc[cmd.category].push(cmd);
        return acc;
      }, {});

      res.json({
        success: true,
        total: uniqueCommands.length,
        commands: uniqueCommands,
        grouped
      });
    });

    this.app.get('/api/health', (req, res) => {
      res.json({ 
        status: 'online', 
        guilds: this.client.guilds.cache.size,
        users: this.client.users.cache.size 
      });
    });

    this.app.get('/api/guilds', (req, res) => {
      const guilds = this.client.guilds.cache.map(guild => ({
        id: guild.id,
        name: guild.name,
        icon: guild.iconURL({ dynamic: true, size: 256 }),
        memberCount: guild.memberCount,
        ownerId: guild.ownerId
      }));
      res.json(guilds);
    });

    this.app.get('/api/guilds/:guildId/channels', (req, res) => {
      const { guildId } = req.params;
      const guild = this.client.guilds.cache.get(guildId);

      if (!guild) {
        return res.status(404).json({ error: 'Guild not found' });
      }

      const channels = guild.channels.cache
        .filter(ch => ch.isTextBased())
        .map(channel => ({
          id: channel.id,
          name: channel.name,
          type: channel.type,
          parentId: channel.parentId
        }));

      res.json(channels);
    });

    this.app.get('/api/guilds/:guildId/roles', (req, res) => {
      const { guildId } = req.params;
      const guild = this.client.guilds.cache.get(guildId);

      if (!guild) {
        return res.status(404).json({ error: 'Guild not found' });
      }

      const roles = guild.roles.cache
        .filter(role => role.id !== guildId)
        .sort((a, b) => b.position - a.position)
        .map(role => ({
          id: role.id,
          name: role.name,
          color: role.color,
          position: role.position,
          members: role.members.size,
          permissions: role.permissions.toArray(),
          hexColor: role.hexColor,
          hoist: role.hoist,
          mentionable: role.mentionable
        }));

      res.json(roles);
    });

    this.app.post('/api/message/send', async (req, res) => {
      try {
        const { guildId, channelId, content, embed } = req.body;

        if (!guildId || !channelId) {
          return res.status(400).json({ error: 'guildId and channelId are required' });
        }

        const guild = this.client.guilds.cache.get(guildId);
        if (!guild) {
          return res.status(404).json({ error: 'Guild not found' });
        }

        const channel = guild.channels.cache.get(channelId);
        if (!channel || !channel.isTextBased()) {
          return res.status(404).json({ error: 'Channel not found or not text-based' });
        }

        const messageOptions = {};
        if (content) messageOptions.content = content;
        if (embed) messageOptions.embeds = [embed];

        const sentMessage = await channel.send(messageOptions);

        res.json({ 
          success: true, 
          messageId: sentMessage.id,
          channelId: channel.id,
          channelName: channel.name
        });

      } catch (error) {
        console.error('Error sending message:', error);
        res.status(500).json({ error: error.message });
      }
    });

    
    this.app.post('/api/guilds/:guildId/members/:userId/roles/add', async (req, res) => {
      try {
        const { guildId, userId } = req.params;
        const { roleId } = req.body;

        const guild = this.client.guilds.cache.get(guildId);
        if (!guild) {
          return res.status(404).json({ error: 'Guild not found' });
        }

        const member = await guild.members.fetch(userId).catch(() => null);
        if (!member) {
          return res.status(404).json({ error: 'Member not found' });
        }

        const role = guild.roles.cache.get(roleId);
        if (!role) {
          return res.status(404).json({ error: 'Role not found' });
        }

        await member.roles.add(role);

        res.json({ 
          success: true, 
          message: `${role.name} rolü ${member.user.username} kullanıcısına verildi`
        });

      } catch (error) {
        console.error('Error adding role:', error);
        res.status(500).json({ error: error.message });
      }
    });

    // Remove role from user
    this.app.post('/api/guilds/:guildId/members/:userId/roles/remove', async (req, res) => {
      try {
        const { guildId, userId } = req.params;
        const { roleId } = req.body;

        const guild = this.client.guilds.cache.get(guildId);
        if (!guild) {
          return res.status(404).json({ error: 'Guild not found' });
        }

        const member = await guild.members.fetch(userId).catch(() => null);
        if (!member) {
          return res.status(404).json({ error: 'Member not found' });
        }

        const role = guild.roles.cache.get(roleId);
        if (!role) {
          return res.status(404).json({ error: 'Role not found' });
        }

        await member.roles.remove(role);

        res.json({ 
          success: true, 
          message: `${role.name} rolü ${member.user.username} kullanıcısından alındı`
        });

      } catch (error) {
        console.error('Error removing role:', error);
        res.status(500).json({ error: error.message });
      }
    });

    // Ban user
    this.app.post('/api/guilds/:guildId/members/:userId/ban', async (req, res) => {
      try {
        const { guildId, userId } = req.params;
        const { reason } = req.body;

        const guild = this.client.guilds.cache.get(guildId);
        if (!guild) {
          return res.status(404).json({ error: 'Guild not found' });
        }

        const user = await this.client.users.fetch(userId).catch(() => null);
        const username = user?.username || userId;

        await guild.members.ban(userId, { reason: reason || 'Web panel üzerinden banlama' });

        res.json({ 
          success: true, 
          message: `${username} kullanıcısı banlandı`
        });

      } catch (error) {
        console.error('Error banning user:', error);
        res.status(500).json({ error: error.message });
      }
    });

    // Update user money
    this.app.post('/api/users/:userId/money/update', async (req, res) => {
      try {
        const { userId } = req.params;
        const { amount } = req.body;

        if (typeof amount !== 'number') {
          return res.status(400).json({ error: 'Amount must be a number' });
        }

        let economy = await Economy.findOne({ userId });
        
        if (!economy) {
          economy = new Economy({ userId, money: 0 });
        }

        economy.money += amount;
        
        // Negatif olmasın
        if (economy.money < 0) economy.money = 0;
        
        await economy.save();

        res.json({ 
          success: true, 
          newBalance: economy.money,
          message: `Para güncellendi: ${amount > 0 ? '+' : ''}${amount} (Yeni bakiye: ${economy.money})`
        });

      } catch (error) {
        console.error('Error updating money:', error);
        res.status(500).json({ error: error.message });
      }
    });

    // Get guild statistics
    this.app.get('/api/guilds/:guildId/stats', async (req, res) => {
      try {
        const { guildId } = req.params;
        const { type = 'economy', limit = 50 } = req.query;

        const guild = this.client.guilds.cache.get(guildId);
        if (!guild) {
          return res.status(404).json({ error: 'Guild not found' });
        }

        if (type === 'economy') {
          // Get all economy data sorted by money
          const economyData = await Economy.find({})
            .sort({ money: -1 });

          // Filter and map in one go to avoid rate limits
          const economyWithUsers = [];
          
          for (const data of economyData) {
            // Check if user is in guild (using cache only, no API calls)
            const member = guild.members.cache.get(data.userId);
            
            if (member) {
              // User is in guild, add to results
              economyWithUsers.push({
                userId: data.userId,
                username: member.user.username,
                avatar: member.user.displayAvatarURL({ size: 64 }),
                money: data.money,
                cookies: data.cookies,
                hearts: data.hearts,
                level: data.level,
                xp: data.xp,
                marriedTo: data.marriedTo,
                subtitle: data.subtitle
              });
              
              // Stop when we reach the limit
              if (economyWithUsers.length >= parseInt(limit)) {
                break;
              }
            }
          }

          return res.json(economyWithUsers);
        }

        if (type === 'levels') {
          // Get stats for this guild - Level modelinden çek
          const levelData = await Level.find({ guildId })
            .sort({ messageLevel: -1, messageXP: -1 }) // Önce level, sonra XP'ye göre sırala
            .limit(parseInt(limit));


          const levelWithUsers = await Promise.all(
            levelData.map(async (data) => {
              const userInfo = await this.fetchUserSmart(guild, data.userId);
              
              // UserStats'tan kanal bilgilerini al
              const userStats = await UserStats.findOne({ guildId, userId: data.userId });
              
              const topMessageChannels = userStats?.messageChannels 
                ? userStats.messageChannels.sort((a, b) => b.count - a.count).slice(0, 3)
                : [];
              
              const topVoiceChannels = userStats?.voiceChannels
                ? userStats.voiceChannels.sort((a, b) => b.duration - a.duration).slice(0, 3)
                : [];
              
              // Rolleri düzgün şekilde al
              let userRoles = [];
              if (userInfo.user) {
                try {
                  const member = await guild.members.fetch(data.userId).catch(() => null);
                  if (member?.roles?.cache) {
                    userRoles = Array.from(member.roles.cache.values())
                      .filter(r => r.id !== guild.id) // @everyone'ı çıkar
                      .sort((a, b) => b.position - a.position)
                      .slice(0, 5)
                      .map(r => ({
                        id: r.id,
                        name: r.name,
                        color: r.color,
                        position: r.position
                      }));
                  }
                } catch (e) {
                  // Member değilse rol yok
                }
              }
              
              return {
                userId: data.userId,
                username: userInfo.username,
                avatar: userInfo.avatar,
                messageXP: data.messageXP || 0,
                voiceXP: data.voiceXP || 0,
                messageLevel: data.messageLevel || 0,
                voiceLevel: data.voiceLevel || 0,
                totalMessages: userStats?.totalMessages || 0,
                totalVoice: userStats?.totalVoice || 0,
                totalCameraOpens: userStats?.totalCameraOpens || 0,
                totalStreams: userStats?.totalStreams || 0,
                messageChannels: topMessageChannels,
                voiceChannels: topVoiceChannels,
                roles: userRoles
              };
            })
          );

          return res.json(levelWithUsers);
        }

        if (type === 'invites') {
          const inviteData = await InviteModel.find({ guildId })
            .sort({ invitesCount: -1 })
            .limit(parseInt(limit));

          const invitesWithUsers = await Promise.all(
            inviteData.map(async (data) => {
              const userInfo = await this.fetchUserSmart(guild, data.userId);
              return {
                userId: data.userId,
                username: userInfo.username,
                avatar: userInfo.avatar,
                invitesCount: data.invitesCount
              };
            })
          );

          return res.json(invitesWithUsers);
        }

        if (type === 'staff') {
          const staffData = await Staff.find({ guildId })
            .sort({ registerCount: -1 })
            .limit(parseInt(limit));

          const staffWithUsers = await Promise.all(
            staffData.map(async (data) => {
              const userInfo = await this.fetchUserSmart(guild, data.userId);
              return {
                userId: data.userId,
                username: userInfo.username,
                avatar: userInfo.avatar,
                registerCount: data.registerCount,
                startedStaffCount: data.startedStaffCount,
                taggedCount: data.taggedCount || 0,
                startedAt: data.startedAt
              };
            })
          );

          return res.json(staffWithUsers);
        }

        res.status(400).json({ error: 'Invalid type parameter' });

      } catch (error) {
        console.error('Error fetching stats:', error);
        res.status(500).json({ error: error.message });
      }
    });

    // Get guild top leaderboards
    this.app.get('/api/guilds/:guildId/leaderboard', async (req, res) => {
      try {
        const { guildId } = req.params;

        const guild = this.client.guilds.cache.get(guildId);
        if (!guild) {
          return res.status(404).json({ error: 'Guild not found' });
        }

        // Get all stats for this guild
        const allStats = await UserStats.find({ guildId });
        const allLevels = await Level.find({ guildId });

        // Top 10 Voice
        const topVoice = await Promise.all(
          allStats
            .sort((a, b) => (b.totalVoice || 0) - (a.totalVoice || 0))
            .slice(0, 10)
            .map(async (data, index) => {
              const userInfo = await this.fetchUserSmart(guild, data.userId);
              return {
                rank: index + 1,
                userId: data.userId,
                username: userInfo.username,
                avatar: userInfo.avatar,
                value: data.totalVoice || 0
              };
            })
        );

        // Top 10 Messages
        const topMessages = await Promise.all(
          allStats
            .sort((a, b) => (b.totalMessages || 0) - (a.totalMessages || 0))
            .slice(0, 10)
            .map(async (data, index) => {
              const userInfo = await this.fetchUserSmart(guild, data.userId);
              return {
                rank: index + 1,
                userId: data.userId,
                username: userInfo.username,
                avatar: userInfo.avatar,
                value: data.totalMessages || 0
              };
            })
        );

        // Top 10 Camera (UserStats modelinden)
        const topCamera = await Promise.all(
          allStats
            .filter(data => (data.totalCameraOpens || 0) > 0)
            .sort((a, b) => (b.totalCameraOpens || 0) - (a.totalCameraOpens || 0))
            .slice(0, 10)
            .map(async (data, index) => {
              const userInfo = await this.fetchUserSmart(guild, data.userId);
              return {
                rank: index + 1,
                userId: data.userId,
                username: userInfo.username,
                avatar: userInfo.avatar,
                value: data.totalCameraOpens || 0
              };
            })
        );

        // Top 10 Stream (UserStats modelinden)
        const topStream = await Promise.all(
          allStats
            .filter(data => (data.totalStreams || 0) > 0)
            .sort((a, b) => (b.totalStreams || 0) - (a.totalStreams || 0))
            .slice(0, 10)
            .map(async (data, index) => {
              const userInfo = await this.fetchUserSmart(guild, data.userId);
              return {
                rank: index + 1,
                userId: data.userId,
                username: userInfo.username,
                avatar: userInfo.avatar,
                value: data.totalStreams || 0
              };
            })
        );

        res.json({
          voice: topVoice,
          messages: topMessages,
          camera: topCamera,
          stream: topStream
        });

      } catch (error) {
        console.error('Error fetching leaderboard:', error);
        res.status(500).json({ error: error.message });
      }
    });

    // Get per-game top 10 stats for a guild
    this.app.get('/api/guilds/:guildId/game-stats', async (req, res) => {
      try {
        const { guildId } = req.params;

        const guild = this.client.guilds.cache.get(guildId);
        if (!guild) {
          return res.status(404).json({ error: 'Guild not found' });
        }

        const GAME_LIST = [
          { value: 'wordbuilding', label: 'Kelime Türetme', icon: '🔤', word: true },
          { value: 'wordgame', label: 'Kelime Oyunu', icon: '📝' },
          { value: 'wordbomb', label: 'Kelime Bombası', icon: '💣' },
          { value: 'xox', label: 'XOX', icon: '❌' },
          { value: 'dice', label: 'Zar', icon: '🎲' },
          { value: 'mines', label: 'Mayın Tarlası', icon: '💥' },
          { value: 'blackjack', label: 'Blackjack', icon: '🃏' },
          { value: 'rusruleti', label: 'Rus Ruleti', icon: '🔫' },
          { value: 'gofishing', label: 'Balık Tutma', icon: '🎣' },
          { value: 'coinflip', label: 'Yazı Tura', icon: '🪙' },
          { value: 'bingo', label: 'Tombala', icon: '🎱' },
          { value: 'slots', label: 'Slots', icon: '🎰' },
          { value: 'wheel', label: 'Çarkıfelek', icon: '🎡' },
          { value: 'keno', label: 'Keno', icon: '🔢' },
          { value: 'hilo', label: 'Hi-Lo', icon: '📈' },
          { value: 'kazikazan', label: 'Kazı Kazan', icon: '🎫' },
        ];

        const games = await Promise.all(
          GAME_LIST.map(async (game) => {
            const filter = game.word
              ? { guildId, game: game.value, words: { $gt: 0 } }
              : { guildId, game: game.value, wins: { $gt: 0 } };
            const sort = game.word ? { words: -1 } : { wins: -1 };

            const docs = await GameStat.find(filter).sort(sort).limit(10);

            const top = await Promise.all(
              docs.map(async (doc) => {
                const userInfo = await this.fetchUserSmart(guild, doc.userId);
                return {
                  userId: doc.userId,
                  username: userInfo.username,
                  avatar: userInfo.avatar,
                  words: doc.words || 0,
                  plays: doc.plays || 0,
                  wins: doc.wins || 0,
                  losses: doc.losses || 0,
                  draws: doc.draws || 0,
                  totalWon: doc.totalWon || 0,
                  totalLost: doc.totalLost || 0,
                };
              })
            );

            return {
              value: game.value,
              label: game.label,
              icon: game.icon,
              word: !!game.word,
              top,
            };
          })
        );

        res.json(games);
      } catch (error) {
        console.error('Error fetching game stats:', error);
        res.status(500).json({ error: error.message });
      }
    });

    // Get guild punishments for a guild
    this.app.get('/api/guilds/:guildId/punishments', async (req, res) => {
      try {
        const { guildId } = req.params;
        const { limit = 50 } = req.query;

        const guild = this.client.guilds.cache.get(guildId);
        if (!guild) {
          return res.status(404).json({ error: 'Guild not found' });
        }

        const punishments = await Punishment.find({ guildId })
          .sort({ date: -1 })
          .limit(parseInt(limit));

        const punishmentsWithUsers = await Promise.all(
          punishments.map(async (p) => {
            const user = await this.client.users.fetch(p.userId).catch(() => null);
            const staff = await this.client.users.fetch(p.staffId).catch(() => null);
            
            return {
              id: p._id,
              userId: p.userId,
              username: user?.username || 'Unknown User',
              type: p.type,
              reason: p.reason,
              date: p.date,
              duration: p.duration,
              staffId: p.staffId,
              staffName: staff?.username || 'Unknown Staff'
            };
          })
        );

        res.json(punishmentsWithUsers);

      } catch (error) {
        console.error('Error fetching punishments:', error);
        res.status(500).json({ error: error.message });
      }
    });

    // Get guild bans
    this.app.get('/api/guilds/:guildId/bans', async (req, res) => {
      try {
        const { guildId } = req.params;

        const guild = this.client.guilds.cache.get(guildId);
        if (!guild) {
          return res.status(404).json({ error: 'Guild not found' });
        }

        const bans = await guild.bans.fetch();
        
        const banList = Array.from(bans.values())
          .filter(ban => {
            const isBot = ban.user.bot;
            return !isBot;
          })
          .map((ban) => {
            return {
              userId: ban.user.id,
              username: ban.user.username,
              avatar: ban.user.displayAvatarURL({ size: 128 }) || null,
              reason: ban.reason || 'Sebep belirtilmemiş',
              tag: ban.user.tag
            };
          });

        res.json(banList);

      } catch (error) {
        console.error('Error fetching bans:', error);
        res.status(500).json({ error: error.message });
      }
    });

    // Get deleted messages for a guild
    this.app.get('/api/guilds/:guildId/deleted-messages', async (req, res) => {
      try {
        const { guildId } = req.params;
        const { limit = 100 } = req.query;

        const guild = this.client.guilds.cache.get(guildId);
        if (!guild) {
          return res.status(404).json({ error: 'Guild not found' });
        }

        const deletedMessages = await DeletedMessage.find({ guildId })
          .sort({ deletedAt: -1 })
          .limit(parseInt(limit));

        res.json(deletedMessages);

      } catch (error) {
        console.error('Error fetching deleted messages:', error);
        res.status(500).json({ error: error.message });
      }
    });

    // Get all punishments (siciller) for a guild
    this.app.get('/api/guilds/:guildId/siciller', async (req, res) => {
      try {
        const { guildId } = req.params;
        const { limit = 100, offset = 0 } = req.query;

        const guild = this.client.guilds.cache.get(guildId);
        if (!guild) {
          return res.status(404).json({ error: 'Guild not found' });
        }

        const totalCount = await Punishment.countDocuments({ guildId });
        
        const punishments = await Punishment.find({ guildId })
          .sort({ recordId: -1 })
          .skip(parseInt(offset))
          .limit(parseInt(limit));

        const cezaTipleri = {
          'ban': '🔨 Ban',
          'forceban': '⚡ Force Ban',
          'godban': '👑 God Ban',
          'massban': '💥 Mass Ban',
          'kick': '👢 Kick',
          'mute': '🔇 Mute',
          'vmute': '🔊 Voice Mute',
          'timeout': '⏱️ Timeout',
          'jail': '🔒 Jail',
          'warn': '⚠️ Uyarı',
          'manual': '📋 Manuel Ceza'
        };

        const sicillerWithUsers = await Promise.all(
          punishments.map(async (p) => {
            const userInfo = await this.fetchUserSmart(guild, p.userId);
            const staffInfo = await this.fetchUserSmart(guild, p.staffId);
            
            let removedByInfo = null;
            if (p.removedBy) {
              removedByInfo = await this.fetchUserSmart(guild, p.removedBy);
            }

            return {
              recordId: p.recordId,
              userId: p.userId,
              username: userInfo.username,
              avatar: userInfo.avatar,
              type: p.type,
              typeDisplay: cezaTipleri[p.type] || p.type,
              reason: p.reason,
              date: p.date,
              duration: p.duration,
              staffId: p.staffId,
              staffName: staffInfo.username,
              staffAvatar: staffInfo.avatar,
              active: p.active,
              deleted: p.deleted,
              deletedAt: p.deletedAt,
              expiresAt: p.expiresAt,
              removedAt: p.removedAt,
              removedBy: p.removedBy,
              removedByName: removedByInfo?.username || null
            };
          })
        );

        res.json({
          total: totalCount,
          offset: parseInt(offset),
          limit: parseInt(limit),
          siciller: sicillerWithUsers
        });

      } catch (error) {
        console.error('Error fetching siciller:', error);
        res.status(500).json({ error: error.message });
      }
    });

    // List guild members (cache-first; arama + sayfalama)
    this.app.get('/api/guilds/:guildId/members', async (req, res) => {
      try {
        const { guildId } = req.params;
        const { search = '', limit = 50, offset = 0, refresh = '' } = req.query;

        const guild = this.client.guilds.cache.get(guildId);
        if (!guild) {
          return res.status(404).json({ error: 'Guild not found' });
        }

        const memberList = await getGuildMemberList(guild, refresh === '1' || refresh === 'true');

        // Arama: kullanıcı adı, görünen ad, global ad, ID ve etiket
        const query = normalizeSearch(search);
        const filtered = query
          ? memberList.filter((entry) => memberSearchText(entry).includes(query))
          : memberList;

        const numLimit = Math.min(Math.max(parseInt(limit, 10) || 50, 1), 1000);
        const numOffset = Math.max(parseInt(offset, 10) || 0, 0);
        const paginated = filtered.slice(numOffset, numOffset + numLimit);

        res.json({
          total: filtered.length,
          returned: paginated.length,
          offset: numOffset,
          limit: numLimit,
          members: paginated
        });

      } catch (error) {
        console.error('Error listing members:', error);
        res.status(500).json({ error: error.message });
      }
    });

    // =====================
    // SETTINGS ENDPOINTS
    // =====================

    // Get guild settings
    this.app.get('/api/guilds/:guildId/settings', async (req, res) => {
      try {
        const { guildId } = req.params;
        
        let settings = await Settings.findOne({ guildId });
        if (!settings) {
          settings = new Settings({ guildId });
          await settings.save();
        }

        res.json(settings);
      } catch (error) {
        console.error('Error fetching settings:', error);
        res.status(500).json({ error: error.message });
      }
    });

    // Update guild settings
    this.app.put('/api/guilds/:guildId/settings', async (req, res) => {
      try {
        const { guildId } = req.params;
        const updates = req.body;

        let settings = await Settings.findOne({ guildId });
        if (!settings) {
          settings = new Settings({ guildId, ...updates });
        } else {
          Object.assign(settings, updates);
        }
        
        await settings.save();

        if ('voiceChannelId' in updates) {
          try {
            if (settings.voiceChannelId) {
              joinGuildVoice(this.client, guildId, settings.voiceChannelId);
            } else {
              leaveGuildVoice(guildId);
            }
          } catch (voiceError) {
            console.error('Ses kanalı işlemi başarısız:', voiceError);
          }
        }

        res.json({ success: true, settings });
      } catch (error) {
        console.error('Error updating settings:', error);
        res.status(500).json({ error: error.message });
      }
    });

    // Get guild authority (permissions)
    this.app.get('/api/guilds/:guildId/authority', async (req, res) => {
      try {
        const { guildId } = req.params;
        
        let authority = await GuildPermission.findOne({ guildId });
        if (!authority) {
          authority = new GuildPermission({ guildId });
          await authority.save();
        }

        res.json(authority);
      } catch (error) {
        console.error('Error fetching authority:', error);
        res.status(500).json({ error: error.message });
      }
    });

    // Update guild authority
    this.app.put('/api/guilds/:guildId/authority', async (req, res) => {
      try {
        const { guildId } = req.params;
        const updates = req.body;

        let authority = await GuildPermission.findOne({ guildId });
        if (!authority) {
          authority = new GuildPermission({ guildId, ...updates });
        } else {
          Object.assign(authority, updates);
        }
        
        await authority.save();
        res.json({ success: true, authority });
      } catch (error) {
        console.error('Error updating authority:', error);
        res.status(500).json({ error: error.message });
      }
    });

    // Get guild modlog config
    this.app.get('/api/guilds/:guildId/modlog', async (req, res) => {
      try {
        const { guildId } = req.params;
        
        let modlog = await ModLogConfig.findOne({ guildId });
        if (!modlog) {
          modlog = new ModLogConfig({ guildId });
          await modlog.save();
        }

        res.json(modlog);
      } catch (error) {
        console.error('Error fetching modlog:', error);
        res.status(500).json({ error: error.message });
      }
    });


    this.app.put('/api/guilds/:guildId/modlog', async (req, res) => {
      try {
        const { guildId } = req.params;
        const updates = req.body;

        let modlog = await ModLogConfig.findOne({ guildId });
        if (!modlog) {
          modlog = new ModLogConfig({ guildId, ...updates });
        } else {
          Object.assign(modlog, updates);
        }
        
        await modlog.save();
        res.json({ success: true, modlog });
      } catch (error) {
        console.error('Error updating modlog:', error);
        res.status(500).json({ error: error.message });
      }
    });

    // =====================
    // END SETTINGS ENDPOINTS
    // =====================

    // =====================
    // COMMAND SETTINGS ENDPOINTS
    // =====================

    // Get all command settings for a guild
    this.app.get('/api/guilds/:guildId/commands', async (req, res) => {
      try {
        const { guildId } = req.params;
        
        const commandSettings = await CommandSettings.find({ guildId });
        res.json(commandSettings);
      } catch (error) {
        console.error('Error fetching command settings:', error);
        res.status(500).json({ error: error.message });
      }
    });

    // Get specific command settings
    this.app.get('/api/guilds/:guildId/commands/:commandName', async (req, res) => {
      try {
        const { guildId, commandName } = req.params;
        
        let settings = await CommandSettings.findOne({ guildId, commandName });
        if (!settings) {
          // Return default settings
          settings = {
            guildId,
            commandName,
            channelMode: 'off',
            allowedChannels: [],
            blockedChannels: [],
            roleMode: 'off',
            allowedRoles: [],
            blockedRoles: [],
            userMode: 'off',
            allowedUsers: [],
            blockedUsers: [],
            autoDelete: false,
            deleteAfter: 0,
            customCooldown: null,
            exemptUsers: [],
            exemptRoles: [],
            enabled: true
          };
        }

        res.json(settings);
      } catch (error) {
        console.error('Error fetching command settings:', error);
        res.status(500).json({ error: error.message });
      }
    });

    // Update command settings
    this.app.put('/api/guilds/:guildId/commands/:commandName', async (req, res) => {
      try {
        const { guildId, commandName } = req.params;
        const updates = req.body;

        let settings = await CommandSettings.findOne({ guildId, commandName });
        if (!settings) {
          settings = new CommandSettings({ 
            guildId, 
            commandName,
            ...updates 
          });
        } else {
          Object.assign(settings, updates);
        }
        
        await settings.save();
        res.json({ success: true, settings });
      } catch (error) {
        console.error('Error updating command settings:', error);
        res.status(500).json({ error: error.message });
      }
    });

    // Delete command settings (reset to default)
    this.app.delete('/api/guilds/:guildId/commands/:commandName', async (req, res) => {
      try {
        const { guildId, commandName } = req.params;
        
        await CommandSettings.deleteOne({ guildId, commandName });
        res.json({ success: true, message: 'Command settings reset to default' });
      } catch (error) {
        console.error('Error deleting command settings:', error);
        res.status(500).json({ error: error.message });
      }
    });

    // Get list of all available commands
    this.app.get('/api/commands/list', (req, res) => {
      try {
        // Bot'tan tüm komutları al (hem prefix hem slash)
        const allCommands = [];
        
        // Prefix komutları ekle
        if (this.client.prefixCommands) {
          const seenNames = new Set();
          for (const [key, cmd] of this.client.prefixCommands.entries()) {
            // Sadece ana komut adını ekle (alias'ları atla)
            if (cmd.name === key && !seenNames.has(cmd.name)) {
              seenNames.add(cmd.name);
              allCommands.push({
                name: cmd.name,
                category: cmd.category || 'other',
                description: cmd.description || 'Açıklama yok',
                aliases: cmd.aliases || [],
                type: cmd.type || 'prefix'
              });
            }
          }
        }

        // Slash komutları ekle
        if (this.client.slashCommands) {
          for (const [name, cmd] of this.client.slashCommands.entries()) {
            // Prefix'te zaten yoksa ekle (hybrid için)
            if (!allCommands.find(c => c.name === name)) {
              allCommands.push({
                name: cmd.name || name,
                category: cmd.category || 'other',
                description: cmd.description || cmd.data?.description || 'Açıklama yok',
                aliases: cmd.aliases || [],
                type: cmd.type || 'slash'
              });
            }
          }
        }

        // Kategoriye göre grupla
        const grouped = allCommands.reduce((acc, cmd) => {
          if (!acc[cmd.category]) {
            acc[cmd.category] = [];
          }
          acc[cmd.category].push(cmd);
          return acc;
        }, {});

        res.json(grouped);
      } catch (error) {
        console.error('Error fetching commands list:', error);
        res.status(500).json({ error: error.message });
      }
    });

    this.app.get('/api/guilds/:guildId/channels/:channelId/messages', async (req, res) => {
      try {
        const { guildId, channelId } = req.params;
        const { limit = 50 } = req.query;

        const guild = this.client.guilds.cache.get(guildId);
        if (!guild) {
          return res.status(404).json({ error: 'Guild not found' });
        }

        const channel = guild.channels.cache.get(channelId);
        if (!channel || !channel.isTextBased()) {
          return res.status(404).json({ error: 'Channel not found or not text-based' });
        }

        const messages = await channel.messages.fetch({ limit: parseInt(limit) });
        
        const formattedMessages = messages.map(msg => ({
          id: msg.id,
          content: msg.content,
          author: {
            id: msg.author.id,
            username: msg.author.username,
            globalName: msg.author.globalName || null,
            avatar: msg.author.displayAvatarURL({ size: 128 }),
            bot: msg.author.bot
          },
          createdAt: msg.createdTimestamp,
          attachments: msg.attachments.map(att => ({
            url: att.url,
            proxyUrl: att.proxyURL,
            filename: att.name,
            contentType: att.contentType,
            size: att.size
          })),
          embeds: msg.embeds.map(e => e.toJSON()),
          reactions: msg.reactions.cache.map(r => ({
            emoji: r.emoji.name,
            count: r.count
          }))
        }));

        res.json(formattedMessages.reverse()); // Chronological order

      } catch (error) {
        console.error('Error fetching channel messages:', error);
        res.status(500).json({ error: error.message });
      }
    });

    // Get global economy (all users)
    this.app.get('/api/economy/global', async (req, res) => {
      try {
        const { limit = 100 } = req.query;

        const economyData = await Economy.find({})
          .sort({ money: -1 })
          .limit(parseInt(limit));

        const economyWithUsers = await Promise.all(
          economyData.map(async (data) => {
            const user = await this.client.users.fetch(data.userId).catch(() => null);
            return {
              userId: data.userId,
              username: user?.username || 'Unknown User',
              avatar: user?.displayAvatarURL({ size: 64 }) || null,
              money: data.money,
              cookies: data.cookies,
              hearts: data.hearts,
              level: data.level,
              xp: data.xp,
              marriedTo: data.marriedTo,
              marriageSince: data.marriageSince,
              marriageRing: data.marriageRing,
              relationshipType: data.relationshipType,
              subtitle: data.subtitle,
              fosterlings: data.fosterlings
            };
          })
        );

        res.json(economyWithUsers);

      } catch (error) {
        console.error('Error fetching global economy:', error);
        res.status(500).json({ error: error.message });
      }
    });

    // ---------- BANKS ----------

    // List all banks with totals
    this.app.get('/api/banks', async (req, res) => {
      try {
        const banks = await Bank.find({}).sort({ isCentral: -1, createdAt: 1 });

        const data = await Promise.all(
          banks.map(async (bank) => {
            const [totals, value] = await Promise.all([
              getBankTotals(bank.bankId),
              computeBankValue(bank)
            ]);
            return {
              bankId: bank.bankId,
              name: bank.name,
              emoji: bank.emoji,
              ownerId: bank.ownerId,
              ownerName: bank.isCentral ? 'Midnight Yönetimi' : bank.ownerName,
              partners: bank.partners || [],
              partnerNames: bank.partnerNames || [],
              capital: bank.capital || 0,
              reserve: bank.reserve || 0,
              isCentral: !!bank.isCentral,
              status: bank.status,
              rates: bank.rates || {},
              createdAt: bank.createdAt,
              value: value.value,
              accountCount: totals.accountCount,
              depositTotal: totals.depositTotal,
              termTotal: totals.termTotal,
              loanCount: totals.loanCount,
              loanTotal: totals.loanTotal,
              loanPrincipal: totals.loanPrincipal
            };
          })
        );

        res.json(data);
      } catch (error) {
        console.error('Error fetching banks:', error);
        res.status(500).json({ error: error.message });
      }
    });

    // Single bank detail (accounts, loans, transactions)
    this.app.get('/api/banks/:bankId', async (req, res) => {
      try {
        const bank = await Bank.findOne({ bankId: req.params.bankId });
        if (!bank) return res.status(404).json({ error: 'Banka bulunamadı' });

        const totals = await getBankTotals(bank.bankId);
        const value = await computeBankValue(bank);

        const history = [];
        for (const acc of totals.accounts) {
          for (const h of acc.history || []) {
            history.push({ userId: acc.userId, type: h.type, amount: h.amount, note: h.note, time: h.time });
          }
        }
        history.sort((a, b) => new Date(b.time) - new Date(a.time));

        const flow = { depositIn: 0, withdrawOut: 0, termIn: 0, loanOut: 0, loanRepaid: 0 };
        for (const h of history) {
          if (h.type === 'deposit') flow.depositIn += h.amount || 0;
          else if (h.type === 'withdraw') flow.withdrawOut += h.amount || 0;
          else if (h.type === 'term_open') flow.termIn += h.amount || 0;
          else if (h.type === 'loan_take') flow.loanOut += h.amount || 0;
          else if (h.type === 'loan_pay') flow.loanRepaid += h.amount || 0;
        }

        const sortedAccounts = [...totals.accounts].sort((a, b) => (b.balance || 0) - (a.balance || 0));

        const names = await resolveUserNames(this.client, [
          ...sortedAccounts.map((a) => a.userId),
          ...totals.loans.map((l) => l.userId)
        ]);

        res.json({
          bank: {
            bankId: bank.bankId,
            name: bank.name,
            emoji: bank.emoji,
            ownerId: bank.ownerId,
            ownerName: bank.isCentral ? 'Midnight Yönetimi' : bank.ownerName,
            partners: bank.partners || [],
            partnerNames: bank.partnerNames || [],
            capital: bank.capital || 0,
            reserve: bank.reserve || 0,
            isCentral: !!bank.isCentral,
            status: bank.status,
            rates: bank.rates || {},
            createdAt: bank.createdAt
          },
          value,
          totals: {
            accountCount: totals.accountCount,
            depositTotal: totals.depositTotal,
            termTotal: totals.termTotal,
            loanCount: totals.loanCount,
            loanTotal: totals.loanTotal,
            loanPrincipal: totals.loanPrincipal
          },
          flow,
          accounts: sortedAccounts.map((a) => ({
            userId: a.userId,
            displayName: names[a.userId]?.globalName || names[a.userId]?.username || a.userId,
            avatar: names[a.userId]?.avatar || null,
            balance: a.balance || 0,
            termTotal: (a.deposits || []).reduce((s, d) => s + (d.amount || 0), 0),
            deposits: (a.deposits || []).map((d) => ({
              amount: d.amount,
              dailyRate: d.dailyRate,
              days: d.days,
              maturesAt: d.maturesAt,
              payout: d.payout
            }))
          })),
          loans: totals.loans.map((l) => ({
            loanId: l.loanId,
            userId: l.userId,
            displayName: names[l.userId]?.globalName || names[l.userId]?.username || l.userId,
            principal: l.principal,
            owed: l.owed,
            dailyRate: l.dailyRate,
            days: l.days,
            takenAt: l.takenAt,
            dueDate: l.dueDate,
            overdue: !!l.overdue,
            status: l.status
          })),
          transactions: history.slice(0, 100).map((h) => ({
            ...h,
            displayName: names[h.userId]?.globalName || names[h.userId]?.username || h.userId
          }))
        });
      } catch (error) {
        console.error('Error fetching bank detail:', error);
        res.status(500).json({ error: error.message });
      }
    });

    // Update bank interest rates
    this.app.put('/api/banks/:bankId/rates', async (req, res) => {
      try {
        const bank = await Bank.findOne({ bankId: req.params.bankId });
        if (!bank) return res.status(404).json({ error: 'Banka bulunamadı' });

        const allowed = ['d7', 'd14', 'd21', 'd30', 'loan', 'overdueMultiplier'];
        for (const key of allowed) {
          if (req.body[key] === undefined) continue;
          const num = Number(req.body[key]);
          if (!Number.isFinite(num)) return res.status(400).json({ error: `${key} geçersiz.` });

          if (key === 'overdueMultiplier') {
            bank.rates.overdueMultiplier = Math.min(20, Math.max(1, num));
          } else {
            bank.rates[key] = Math.min(100, Math.max(0, Math.round(num * 10) / 10));
          }
        }

        bank.markModified('rates');
        await bank.save();

        res.json({ success: true, rates: bank.rates });
      } catch (error) {
        console.error('Error updating bank rates:', error);
        res.status(500).json({ error: error.message });
      }
    });

    // Delete a bank (central bank is protected)
    this.app.delete('/api/banks/:bankId', async (req, res) => {
      try {
        const bank = await Bank.findOne({ bankId: req.params.bankId });
        if (!bank) return res.status(404).json({ error: 'Banka bulunamadı' });
        if (bank.isCentral) return res.status(400).json({ error: 'Midnight Merkez Bankası silinemez.' });

        const accounts = await BankAccount.find({ bankId: bank.bankId });

        let refunded = 0;
        for (const acc of accounts) {
          const balance = acc.balance || 0;
          const term = (acc.deposits || []).reduce((s, d) => s + (d.amount || 0), 0);
          const total = balance + term;
          if (total <= 0) continue;
          await Economy.findOneAndUpdate(
            { userId: acc.userId },
            { $inc: { money: total } },
            { upsert: true }
          ).catch(() => {});
          refunded += total;
        }

        await BankAccount.deleteMany({ bankId: bank.bankId });
        await BankLoan.deleteMany({ bankId: bank.bankId });
        await Bank.deleteOne({ bankId: bank.bankId });

        res.json({
          success: true,
          refunded,
          message: `${bank.name} silindi. ${refunded} coin kullanıcılara iade edildi.`
        });
      } catch (error) {
        console.error('Error deleting bank:', error);
        res.status(500).json({ error: error.message });
      }
    });

    // Get bot info
    this.app.get('/api/bot/info', (req, res) => {
      try {
        const bot = this.client.user;
        res.json({
          id: bot.id,
          username: bot.username,
          discriminator: bot.discriminator,
          avatar: bot.displayAvatarURL({ size: 256, dynamic: true }),
          banner: bot.bannerURL({ size: 1024 }) || null,
          tag: bot.tag
        });
      } catch (error) {
        console.error('Error fetching bot info:', error);
        res.status(500).json({ error: error.message });
      }
    });

    
    this.app.get('/api/bot/guilds/invites', async (req, res) => {
      try {
        const guilds = this.client.guilds.cache.map(async (guild) => {
          
          let inviteUrl = null;

          try {
            
            const invites = await guild.invites.fetch();
            const permanentInvite = invites.find(inv => !inv.expiresAt && inv.maxUses === 0);

            if (permanentInvite) {
              inviteUrl = `https://discord.gg/${permanentInvite.code}`;
            } else {
              
              const channels = guild.channels.cache.filter(ch => 
                ch.isTextBased() && 
                ch.permissionsFor(guild.members.me).has('CreateInstantInvite')
              );

              if (channels.size > 0) {
                const channel = channels.first();
                const invite = await channel.createInvite({
                  maxAge: 0, 
                  maxUses: 0,
                  reason: 'Web panel için davet linki'
                });
                inviteUrl = `https://discord.gg/${invite.code}`;
              }
            }
          } catch (error) {
            console.error(`Failed to create invite for guild ${guild.name}:`, error.message);
          }

          return {
            id: guild.id,
            name: guild.name,
            icon: guild.iconURL({ dynamic: true, size: 128 }),
            memberCount: guild.memberCount,
            inviteUrl: inviteUrl || 'Davet linki oluşturulamadı'
          };
        });

        const guildsWithInvites = await Promise.all(guilds);
        res.json(guildsWithInvites);

      } catch (error) {
        console.error('Error fetching guilds with invites:', error);
        res.status(500).json({ error: error.message });
      }
    });

    // Update bot avatar
    this.app.post('/api/bot/avatar', async (req, res) => {
      try {
        const { avatarUrl } = req.body;

        if (!avatarUrl) {
          return res.status(400).json({ error: 'Avatar URL gerekli' });
        }

        await this.client.user.setAvatar(avatarUrl);

        res.json({ 
          success: true, 
          message: 'Avatar başarıyla güncellendi',
          newAvatar: this.client.user.displayAvatarURL({ size: 256, dynamic: true })
        });

      } catch (error) {
        console.error('Error updating avatar:', error);
        res.status(500).json({ error: error.message });
      }
    });

    // Upload and update bot avatar
    this.app.post('/api/bot/avatar/upload', upload.single('avatar'), async (req, res) => {
      try {
        if (!req.file) {
          return res.status(400).json({ error: 'Dosya yüklenmedi' });
        }

        const filePath = path.join(__dirname, '../uploads', req.file.filename);
        await this.client.user.setAvatar(filePath);

        res.json({ 
          success: true, 
          message: 'Avatar başarıyla güncellendi',
          newAvatar: this.client.user.displayAvatarURL({ size: 256, dynamic: true })
        });

      } catch (error) {
        console.error('Error uploading avatar:', error);
        res.status(500).json({ error: error.message });
      }
    });

    // Update bot banner
    this.app.post('/api/bot/banner', async (req, res) => {
      try {
        const { bannerUrl } = req.body;

        if (!bannerUrl) {
          return res.status(400).json({ error: 'Banner URL gerekli' });
        }

        await this.client.user.setBanner(bannerUrl);

        res.json({ 
          success: true, 
          message: 'Banner başarıyla güncellendi',
          newBanner: this.client.user.bannerURL({ size: 1024 }) || null
        });

      } catch (error) {
        console.error('Error updating banner:', error);
        res.status(500).json({ error: error.message });
      }
    });

    // Upload and update bot banner
    this.app.post('/api/bot/banner/upload', upload.single('banner'), async (req, res) => {
      try {
        if (!req.file) {
          return res.status(400).json({ error: 'Dosya yüklenmedi' });
        }

        const filePath = path.join(__dirname, '../uploads', req.file.filename);
        await this.client.user.setBanner(filePath);

        res.json({ 
          success: true, 
          message: 'Banner başarıyla güncellendi',
          newBanner: this.client.user.bannerURL({ size: 1024 }) || null
        });

      } catch (error) {
        console.error('Error uploading banner:', error);
        res.status(500).json({ error: error.message });
      }
    });

    
    this.app.get('/api/bot/dms', async (req, res) => {
      try {
        const DirectMessage = (await import('../models/DirectMessage.js')).default;
        
        
        const messages = await DirectMessage.find().sort({ createdAt: -1 });
        
        
        const groupedByUser = {};
        messages.forEach(msg => {
          if (!groupedByUser[msg.userId]) {
            groupedByUser[msg.userId] = {
              userId: msg.userId,
              username: msg.username,
              globalName: msg.globalName,
              avatar: msg.avatar,
              messages: [],
              lastMessage: msg.createdAt,
              unreadCount: 0
            };
          }
          
          groupedByUser[msg.userId].messages.push({
            id: msg.messageId,
            content: msg.messageContent,
            createdAt: msg.createdAt,
            replied: msg.replied,
            replyContent: msg.replyContent,
            repliedAt: msg.repliedAt
          });
          
          
          if (!msg.replied) {
            groupedByUser[msg.userId].unreadCount++;
          }
        });

       
        const users = Object.values(groupedByUser).sort((a, b) => 
          new Date(b.lastMessage) - new Date(a.lastMessage)
        );

        res.json(users);

      } catch (error) {
        console.error('Error fetching DMs:', error);
        res.status(500).json({ error: error.message });
      }
    });

    // Get user by ID
    this.app.get('/api/users/:userId', async (req, res) => {
      try {
        const { userId } = req.params;
        
        const user = await this.client.users.fetch(userId);
        if (!user) {
          return res.status(404).json({ error: 'User not found' });
        }

        res.json({
          id: user.id,
          username: user.username,
          globalName: user.globalName || null,
          avatar: user.displayAvatarURL({ size: 128 }),
          bot: user.bot,
          discriminator: user.discriminator
        });

      } catch (error) {
        console.error('Error fetching user:', error);
        res.status(404).json({ error: 'User not found' });
      }
    });

    // Leave guild (quit server)
    this.app.post('/api/guilds/:guildId/leave', async (req, res) => {
      try {
        const { guildId } = req.params;

        const guild = this.client.guilds.cache.get(guildId);
        if (!guild) {
          return res.status(404).json({ error: 'Guild not found' });
        }

        const guildName = guild.name;
        await guild.leave();

        res.json({ 
          success: true, 
          message: `${guildName} sunucusundan başarıyla ayrıldı`
        });

      } catch (error) {
        console.error('Error leaving guild:', error);
        res.status(500).json({ error: error.message });
      }
    });

    // Reply to a DM
    this.app.post('/api/bot/dms/:userId/reply', async (req, res) => {
      try {
        const { userId } = req.params;
        const { content, messageIds } = req.body;

        if (!content) {
          return res.status(400).json({ error: 'Mesaj içeriği gerekli' });
        }


        const user = await this.client.users.fetch(userId);
        if (!user) {
          return res.status(404).json({ error: 'Kullanıcı bulunamadı' });
        }

        await user.send(content);

      
        const DirectMessage = (await import('../models/DirectMessage.js')).default;
        
        if (messageIds && messageIds.length > 0) {
          await DirectMessage.updateMany(
            { messageId: { $in: messageIds }, userId: userId },
            { 
              $set: { 
                replied: true, 
                replyContent: content,
                repliedAt: new Date()
              } 
            }
          );
        } else {
         
          await DirectMessage.updateMany(
            { userId: userId, replied: false },
            { 
              $set: { 
                replied: true, 
                replyContent: content,
                repliedAt: new Date()
              } 
            }
          );
        }

        res.json({ 
          success: true, 
          message: 'Mesaj başarıyla gönderildi' 
        });

      } catch (error) {
        console.error('Error replying to DM:', error);
        res.status(500).json({ error: error.message });
      }
    });

    
    this.app.get('/api/guilds/:guildId/members/:userId', async (req, res) => {
      try {
        const { guildId, userId } = req.params;

        const guild = this.client.guilds.cache.get(guildId);
        if (!guild) {
          return res.status(404).json({ error: 'Guild not found' });
        }

        const member = await guild.members.fetch(userId).catch(() => null);
        if (!member) {
          return res.status(404).json({ error: 'Member not found' });
        }

        const roles = Array.from(member.roles.cache.values())
          .filter(r => r.id !== guild.id)
          .sort((a, b) => b.position - a.position)
          .map(r => ({
            id: r.id,
            name: r.name,
            color: r.color,
            hexColor: r.hexColor,
            position: r.position
          }));

        res.json({
          id: member.user.id,
          username: member.user.username,
          globalName: member.user.globalName || null,
          displayName: member.displayName,
          avatar: member.user.displayAvatarURL({ size: 256 }),
          guildAvatar: member.avatarURL ? member.avatarURL({ size: 256 }) : null,
          joinedAt: member.joinedAt?.toISOString() || null,
          createdAt: member.user.createdAt.toISOString(),
          roles,
          nickname: member.nickname,
          isOwner: guild.ownerId === member.user.id,
          permissions: member.permissions.toArray(),
          timedOutUntil: member.communicationDisabledUntil?.toISOString() || null
        });

      } catch (error) {
        console.error('Error fetching member:', error);
        res.status(500).json({ error: error.message });
      }
    });

    // Kick user
    this.app.post('/api/guilds/:guildId/members/:userId/kick', async (req, res) => {
      try {
        const { guildId, userId } = req.params;
        const { reason } = req.body;

        const guild = this.client.guilds.cache.get(guildId);
        if (!guild) {
          return res.status(404).json({ error: 'Guild not found' });
        }

        const member = await guild.members.fetch(userId).catch(() => null);
        if (!member) {
          return res.status(404).json({ error: 'Member not found' });
        }

        const username = member.user.username;
        await member.kick(reason || 'Web panel üzerinden kickleme');

        res.json({
          success: true,
          message: `${username} kullanıcısı sunucudan atıldı`
        });

      } catch (error) {
        console.error('Error kicking user:', error);
        res.status(500).json({ error: error.message });
      }
    });

    // Timeout / mute user
    this.app.post('/api/guilds/:guildId/members/:userId/timeout', async (req, res) => {
      try {
        const { guildId, userId } = req.params;
        const { durationMinutes, reason } = req.body;

        const guild = this.client.guilds.cache.get(guildId);
        if (!guild) {
          return res.status(404).json({ error: 'Guild not found' });
        }

        const member = await guild.members.fetch(userId).catch(() => null);
        if (!member) {
          return res.status(404).json({ error: 'Member not found' });
        }

        const duration = parseInt(durationMinutes);
        if (!duration || duration <= 0 || duration > 40320) { // 28 gün = 40320 dakika
          return res.status(400).json({ error: 'durationMinutes 1 ile 40320 arasında olmalı (28 gün)' });
        }

        const timeoutUntil = new Date(Date.now() + duration * 60 * 1000);
        await member.disableCommunicationUntil(timeoutUntil, reason || 'Web panel üzerinden timeout');

        res.json({
          success: true,
          message: `${member.user.username} kullanıcısı ${duration} dakika boyunca timeout edildi`,
          durationMinutes: duration,
          endsAt: timeoutUntil.toISOString()
        });

      } catch (error) {
        console.error('Error timing out user:', error);
        res.status(500).json({ error: error.message });
      }
    });

    // Remove timeout / untimeout
    this.app.post('/api/guilds/:guildId/members/:userId/untimeout', async (req, res) => {
      try {
        const { guildId, userId } = req.params;

        const guild = this.client.guilds.cache.get(guildId);
        if (!guild) {
          return res.status(404).json({ error: 'Guild not found' });
        }

        const member = await guild.members.fetch(userId).catch(() => null);
        if (!member) {
          return res.status(404).json({ error: 'Member not found' });
        }

        await member.disableCommunicationUntil(null, 'Web panel üzerinden timeout kaldırma');

        res.json({
          success: true,
          message: `${member.user.username} kullanıcısının timeout süresi kaldırıldı`
        });

      } catch (error) {
        console.error('Error removing timeout:', error);
        res.status(500).json({ error: error.message });
      }
    });

    // Unban user
    this.app.post('/api/guilds/:guildId/members/:userId/unban', async (req, res) => {
      try {
        const { guildId, userId } = req.params;

        const guild = this.client.guilds.cache.get(guildId);
        if (!guild) {
          return res.status(404).json({ error: 'Guild not found' });
        }

        const user = await this.client.users.fetch(userId).catch(() => null);
        const username = user?.username || userId;

        await guild.members.unban(userId);

        res.json({ 
          success: true, 
          message: `${username} kullanıcısının banı kaldırıldı`
        });

      } catch (error) {
        console.error('Error unbanning user:', error);
        res.status(500).json({ error: error.message });
      }
    });

    // ==================== ACTIONS API ROUTES ====================
    
    // Get all action groups for a guild
    this.app.get('/api/guilds/:guildId/actions', async (req, res) => {
      try {
        const { guildId } = req.params;

        const guild = this.client.guilds.cache.get(guildId);
        if (!guild) {
          return res.status(404).json({ error: 'Guild not found' });
        }

        const groups = await ActionGroup.find({ guildId }).sort({ createdAt: -1 }).lean();
        
       
        const groupsWithCount = await Promise.all(
          groups.map(async (group) => {
            const entryCount = await ActionEntry.countDocuments({ guildId, groupId: group.groupId });
            return {
              ...group,
              entryCount
            };
          })
        );

        res.json(groupsWithCount);

      } catch (error) {
        console.error('Error fetching action groups:', error);
        res.status(500).json({ error: error.message });
      }
    });

    
    this.app.get('/api/guilds/:guildId/actions/:groupId', async (req, res) => {
      try {
        const { guildId, groupId } = req.params;

        const guild = this.client.guilds.cache.get(guildId);
        if (!guild) {
          return res.status(404).json({ error: 'Guild not found' });
        }

        const group = await ActionGroup.findOne({ guildId, groupId }).lean();
        if (!group) {
          return res.status(404).json({ error: 'Action group not found' });
        }

        const entries = await ActionEntry.find({ guildId, groupId }).sort({ entryId: 1 }).lean();
        
        
        const entriesWithRoles = await Promise.all(
          entries.map(async (entry) => {
            const role = await guild.roles.fetch(entry.roleId).catch(() => null);
            return {
              ...entry,
              roleName: role?.name || 'Unknown Role',
              roleColor: role?.hexColor || '#99AAB5',
              roleExists: !!role
            };
          })
        );

        res.json({
          group,
          entries: entriesWithRoles
        });

      } catch (error) {
        console.error('Error fetching action group:', error);
        res.status(500).json({ error: error.message });
      }
    });

    
    this.app.post('/api/guilds/:guildId/actions', async (req, res) => {
      try {
        const { guildId } = req.params;
        const { groupName } = req.body;

        if (!groupName || !groupName.trim()) {
          return res.status(400).json({ error: 'groupName gerekli' });
        }

        const guild = this.client.guilds.cache.get(guildId);
        if (!guild) {
          return res.status(404).json({ error: 'Guild not found' });
        }

       
        const groupCount = await ActionGroup.countDocuments({ guildId });
        if (groupCount >= 25) {
          return res.status(400).json({ error: 'Sunucu başına maksimum 25 grup olabilir' });
        }

        
        const groupId = groupName
          .toLowerCase()
          .replace(/[^a-z0-9çğıöşü_]/gi, '_')
          .replace(/_{2,}/g, '_')
          .slice(0, 32);

        
        const exists = await ActionGroup.findOne({ guildId, groupId });
        if (exists) {
          return res.status(400).json({ error: `${groupId} ID'li bir grup zaten var` });
        }

        const group = await ActionGroup.create({
          guildId,
          groupId,
          groupName: groupName.slice(0, 80),
          roleMode: 'multi'
        });

        res.json({
          success: true,
          message: 'Action grubu oluşturuldu',
          group: group.toObject()
        });

      } catch (error) {
        console.error('Error creating action group:', error);
        res.status(500).json({ error: error.message });
      }
    });

    
    this.app.put('/api/guilds/:guildId/actions/:groupId', async (req, res) => {
      try {
        const { guildId, groupId } = req.params;
        const { groupName, type, roleMode, description, setupText, embedTitle } = req.body;

        const guild = this.client.guilds.cache.get(guildId);
        if (!guild) {
          return res.status(404).json({ error: 'Guild not found' });
        }

        const group = await ActionGroup.findOne({ guildId, groupId });
        if (!group) {
          return res.status(404).json({ error: 'Action group not found' });
        }

        // Güncelleme
        if (groupName !== undefined) group.groupName = groupName.slice(0, 80);
        if (type !== undefined && !group.type) group.type = type; // Tip sadece bir kez ayarlanabilir
        if (roleMode !== undefined) group.roleMode = roleMode;
        if (description !== undefined) group.description = description;
        if (setupText !== undefined) group.setupText = setupText;
        if (embedTitle !== undefined) group.embedTitle = embedTitle;

        await group.save();

        res.json({
          success: true,
          message: 'Action grubu güncellendi',
          group: group.toObject()
        });

      } catch (error) {
        console.error('Error updating action group:', error);
        res.status(500).json({ error: error.message });
      }
    });

    // Delete action group
    this.app.delete('/api/guilds/:guildId/actions/:groupId', async (req, res) => {
      try {
        const { guildId, groupId } = req.params;

        const guild = this.client.guilds.cache.get(guildId);
        if (!guild) {
          return res.status(404).json({ error: 'Guild not found' });
        }

        const group = await ActionGroup.findOne({ guildId, groupId });
        if (!group) {
          return res.status(404).json({ error: 'Action group not found' });
        }

        // Setup mesajını sil
        if (group.setupMessageId && group.setupChannelId) {
          try {
            const channel = await guild.channels.fetch(group.setupChannelId).catch(() => null);
            if (channel && channel.messages) {
              const message = await channel.messages.fetch(group.setupMessageId).catch(() => null);
              if (message) await message.delete().catch(() => {});
            }
          } catch (e) {}
        }

        // Entry'leri ve grubu sil
        await ActionEntry.deleteMany({ guildId, groupId });
        await ActionGroup.deleteOne({ _id: group._id });

        res.json({
          success: true,
          message: 'Action grubu silindi'
        });

      } catch (error) {
        console.error('Error deleting action group:', error);
        res.status(500).json({ error: error.message });
      }
    });

    // Add entry to action group
    this.app.post('/api/guilds/:guildId/actions/:groupId/entries', async (req, res) => {
      try {
        const { guildId, groupId } = req.params;
        const { roleId, emojiId, emojiName, emojiAnimated, emojiRaw, buttonStyle, buttonLabel, buttonEmojiId, buttonEmojiName, buttonEmojiAnimated, buttonEmojiRaw } = req.body;

        const guild = this.client.guilds.cache.get(guildId);
        if (!guild) {
          return res.status(404).json({ error: 'Guild not found' });
        }

        const group = await ActionGroup.findOne({ guildId, groupId });
        if (!group) {
          return res.status(404).json({ error: 'Action group not found' });
        }

        if (!group.type) {
          return res.status(400).json({ error: 'Önce grubun tipini seçmelisin (emoji veya button)' });
        }

        if (!roleId) {
          return res.status(400).json({ error: 'roleId gerekli' });
        }

     
        const role = await guild.roles.fetch(roleId).catch(() => null);
        if (!role) {
          return res.status(404).json({ error: 'Rol bulunamadı' });
        }

       
        const entries = await ActionEntry.find({ guildId, groupId });
        const roleExists = entries.some(e => e.roleId === roleId);
        if (roleExists) {
          return res.status(400).json({ error: 'Bu rol zaten eklenmiş' });
        }

       
        const limit = group.type === 'emoji' ? 20 : 25;
        if (entries.length >= limit) {
          return res.status(400).json({ error: `Maksimum ${limit} kayıt sınırına ulaşıldı` });
        }

    
        const maxEntry = await ActionEntry.findOne({ guildId, groupId }).sort({ entryId: -1 }).select('entryId').lean();
        const nextEntryId = (maxEntry?.entryId || 0) + 1;

      
        const entryData = {
          guildId,
          groupId,
          entryId: nextEntryId,
          type: group.type,
          roleId
        };

        if (group.type === 'emoji') {
          if (!emojiName && !emojiId) {
            return res.status(400).json({ error: 'Emoji bilgisi gerekli' });
          }
          entryData.emojiId = emojiId || null;
          entryData.emojiName = emojiName || null;
          entryData.emojiAnimated = emojiAnimated || false;
          entryData.emojiRaw = emojiRaw || null;
        } else if (group.type === 'button') {
          entryData.buttonStyle = buttonStyle || 'secondary';
          entryData.buttonLabel = buttonLabel || role.name;
          if (buttonEmojiId || buttonEmojiName) {
            entryData.buttonEmojiId = buttonEmojiId || null;
            entryData.buttonEmojiName = buttonEmojiName || null;
            entryData.buttonEmojiAnimated = buttonEmojiAnimated || false;
            entryData.buttonEmojiRaw = buttonEmojiRaw || null;
          }
        }

        const entry = await ActionEntry.create(entryData);

        res.json({
          success: true,
          message: 'Entry eklendi',
          entry: entry.toObject()
        });

      } catch (error) {
        console.error('Error adding entry:', error);
        res.status(500).json({ error: error.message });
      }
    });

    // Update entry
    this.app.put('/api/guilds/:guildId/actions/:groupId/entries/:entryId', async (req, res) => {
      try {
        const { guildId, groupId, entryId } = req.params;
        const { roleId, emojiId, emojiName, emojiAnimated, emojiRaw, buttonStyle, buttonLabel, buttonEmojiId, buttonEmojiName, buttonEmojiAnimated, buttonEmojiRaw } = req.body;

        const guild = this.client.guilds.cache.get(guildId);
        if (!guild) {
          return res.status(404).json({ error: 'Guild not found' });
        }

        const entry = await ActionEntry.findOne({ guildId, groupId, entryId: parseInt(entryId) });
        if (!entry) {
          return res.status(404).json({ error: 'Entry not found' });
        }

        // Güncelleme
        if (roleId !== undefined) {
          const role = await guild.roles.fetch(roleId).catch(() => null);
          if (!role) {
            return res.status(404).json({ error: 'Rol bulunamadı' });
          }
          entry.roleId = roleId;
        }

        if (entry.type === 'emoji') {
          if (emojiId !== undefined) entry.emojiId = emojiId;
          if (emojiName !== undefined) entry.emojiName = emojiName;
          if (emojiAnimated !== undefined) entry.emojiAnimated = emojiAnimated;
          if (emojiRaw !== undefined) entry.emojiRaw = emojiRaw;
        } else if (entry.type === 'button') {
          if (buttonStyle !== undefined) entry.buttonStyle = buttonStyle;
          if (buttonLabel !== undefined) entry.buttonLabel = buttonLabel;
          if (buttonEmojiId !== undefined) entry.buttonEmojiId = buttonEmojiId;
          if (buttonEmojiName !== undefined) entry.buttonEmojiName = buttonEmojiName;
          if (buttonEmojiAnimated !== undefined) entry.buttonEmojiAnimated = buttonEmojiAnimated;
          if (buttonEmojiRaw !== undefined) entry.buttonEmojiRaw = buttonEmojiRaw;
        }

        await entry.save();

        res.json({
          success: true,
          message: 'Entry güncellendi',
          entry: entry.toObject()
        });

      } catch (error) {
        console.error('Error updating entry:', error);
        res.status(500).json({ error: error.message });
      }
    });

    // Delete entry
    this.app.delete('/api/guilds/:guildId/actions/:groupId/entries/:entryId', async (req, res) => {
      try {
        const { guildId, groupId, entryId } = req.params;

        const guild = this.client.guilds.cache.get(guildId);
        if (!guild) {
          return res.status(404).json({ error: 'Guild not found' });
        }

        const entry = await ActionEntry.findOneAndDelete({ 
          guildId, 
          groupId, 
          entryId: parseInt(entryId) 
        });

        if (!entry) {
          return res.status(404).json({ error: 'Entry not found' });
        }

        res.json({
          success: true,
          message: 'Entry silindi'
        });

      } catch (error) {
        console.error('Error deleting entry:', error);
        res.status(500).json({ error: error.message });
      }
    });

    // Setup (deploy) action group
    this.app.post('/api/guilds/:guildId/actions/:groupId/setup', async (req, res) => {
      try {
        const { guildId, groupId } = req.params;
        const { channelId, setupText, roleMode } = req.body;

        if (!channelId) {
          return res.status(400).json({ error: 'channelId gerekli' });
        }

        const guild = this.client.guilds.cache.get(guildId);
        if (!guild) {
          return res.status(404).json({ error: 'Guild not found' });
        }

        const channel = await guild.channels.fetch(channelId).catch(() => null);
        if (!channel || !channel.isTextBased()) {
          return res.status(404).json({ error: 'Kanal bulunamadı veya text-based değil' });
        }

        const group = await ActionGroup.findOne({ guildId, groupId });
        if (!group) {
          return res.status(404).json({ error: 'Action group not found' });
        }

        if (!group.type) {
          return res.status(400).json({ error: 'Grubun tipi henüz seçilmemiş' });
        }

        const entries = await ActionEntry.find({ guildId, groupId }).sort({ entryId: 1 });
        if (entries.length === 0) {
          return res.status(400).json({ error: 'Grubun içinde hiç kayıt yok' });
        }

        // Eski setup mesajını sil
        if (group.setupMessageId && group.setupChannelId) {
          try {
            const oldChannel = await guild.channels.fetch(group.setupChannelId).catch(() => null);
            if (oldChannel && oldChannel.messages) {
              const oldMessage = await oldChannel.messages.fetch(group.setupMessageId).catch(() => null);
              if (oldMessage) await oldMessage.delete().catch(() => {});
            }
          } catch (e) {}
        }

        // Setup mesajını oluştur
        const text = setupText || `**${group.groupName}**\n\nAşağıdaki ${group.type === 'emoji' ? 'emojilere' : 'butonlara'} tıklayarak ilgili rolleri alabilirsiniz.`;
        const embedTitle = group.embedTitle || (group.type === 'emoji' ? `🎯 ${group.groupName}` : `🔘 ${group.groupName}`);
        
        let sentMessage;

        if (group.type === 'emoji') {
          // Emoji grubu
          sentMessage = await channel.send({
            embeds: [{
              title: embedTitle,
              description: text,
              color: 0x5865F2
            }]
          });

          // Emojileri ekle
          for (const entry of entries) {
            try {
              let reactionTarget;
              if (entry.emojiId) {
                reactionTarget = { id: entry.emojiId, animated: !!entry.emojiAnimated, name: entry.emojiName || null };
              } else {
                reactionTarget = entry.emojiName;
              }
              await sentMessage.react(reactionTarget).catch(() => {});
            } catch (e) {}
          }
        } else if (group.type === 'button') {
          // Button grubu
          const { ActionRowBuilder, ButtonBuilder, ButtonStyle } = await import('discord.js');
          
          const styleMap = {
            'primary': ButtonStyle.Primary,
            'secondary': ButtonStyle.Secondary,
            'success': ButtonStyle.Success,
            'danger': ButtonStyle.Danger,
            'warning': ButtonStyle.Secondary
          };

          const rows = [];
          let currentRow = [];
          
          for (let i = 0; i < entries.length; i++) {
            const entry = entries[i];
            
            if (i % 5 === 0 && i !== 0) {
              rows.push(new ActionRowBuilder().addComponents(currentRow));
              currentRow = [];
            }

            const button = new ButtonBuilder()
              .setCustomId(`actions_${groupId}_btn_${entry.entryId}`)
              .setLabel(entry.buttonLabel || 'Rol')
              .setStyle(styleMap[entry.buttonStyle] || ButtonStyle.Secondary);

            if (entry.buttonEmojiId || entry.buttonEmojiName) {
              if (entry.buttonEmojiId) {
                button.setEmoji({
                  id: entry.buttonEmojiId,
                  name: entry.buttonEmojiName || null,
                  animated: !!entry.buttonEmojiAnimated
                });
              } else {
                button.setEmoji({ name: entry.buttonEmojiName });
              }
            }

            currentRow.push(button);
          }

          if (currentRow.length > 0) {
            rows.push(new ActionRowBuilder().addComponents(currentRow));
          }

          sentMessage = await channel.send({
            embeds: [{
              title: embedTitle,
              description: text,
              color: 0x57F287
            }],
            components: rows
          });
        }

        // Grubu güncelle
        group.setupMessageId = sentMessage.id;
        group.setupChannelId = channel.id;
        if (setupText) group.setupText = setupText;
        if (roleMode) group.roleMode = roleMode;
        await group.save();

        res.json({
          success: true,
          message: 'Setup tamamlandı',
          messageId: sentMessage.id,
          messageUrl: sentMessage.url
        });

      } catch (error) {
        console.error('Error setting up action group:', error);
        res.status(500).json({ error: error.message });
      }
    });
  }

  setupErrorHandling() {
    this.app.use(notFoundHandler);
    
    this.app.use(errorHandler);
  }

  start() {
    // Debug: Environment variables check
    console.log('🔍 Environment Check:');
    console.log('  NODE_ENV:', process.env.NODE_ENV || 'not set');
    console.log('  JWT_SECRET_USER:', process.env.JWT_SECRET_USER ? `${process.env.JWT_SECRET_USER.substring(0, 10)}... (${process.env.JWT_SECRET_USER.length} chars)` : '❌ NOT SET');
    console.log('  JWT_SECRET_ADMIN:', process.env.JWT_SECRET_ADMIN ? `${process.env.JWT_SECRET_ADMIN.substring(0, 10)}... (${process.env.JWT_SECRET_ADMIN.length} chars)` : '❌ NOT SET');
    console.log('  PORT:', process.env.PORT || '3001');
    console.log('  USER_DASHBOARD_ORIGIN:', process.env.USER_DASHBOARD_ORIGIN || 'not set');
    console.log('');
    
    this.app.listen(this.port, () => {
      console.log(`Midnight Web Panel API Server: http://localhost:${this.port}`);
      /*
      console.log(`\n╔════════════════════════════════════════╗`);
      console.log(`║   🌐 Midnight Web Panel API Server   ║`);
      console.log(`╠════════════════════════════════════════╣`);
      console.log(`║  Status: ✅ Online                     ║`);
      console.log(`║  Port: ${this.port}                           ║`);
      console.log(`║  URL: http://localhost:${this.port}         ║`);
      console.log(`╠════════════════════════════════════════╣`);
      console.log(`║  Endpoints:                            ║`);
      console.log(`║  • GET  /api/health                    ║`);
      console.log(`║  • GET  /api/guilds                    ║`);
      console.log(`║  • GET  /api/guilds/:id/channels       ║`);
      console.log(`║  • GET  /api/guilds/:id/roles          ║`);
      console.log(`║  • GET  /api/guilds/:id/stats          ║`);
      console.log(`║  • GET  /api/guilds/:id/leaderboard    ║`);
      console.log(`║  • POST /api/message/send              ║`);
      console.log(`║  • GET  /api/guilds/:id/bans           ║`);
      console.log(`║  • GET  /api/economy/global            ║`);
      console.log(`║  • POST /api/guilds/:id/members/...    ║`);
      console.log(`║         /roles/add                     ║`);
      console.log(`║         /roles/remove                  ║`);
      console.log(`║         /ban                           ║`);
      console.log(`║         /unban                         ║`);
      console.log(`║  • POST /api/users/:id/money/update    ║`);
      console.log(`╚════════════════════════════════════════╝\n`);
      */
    });
  }
}

export default MidnightAPI;
