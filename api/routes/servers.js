import express from 'express';
import Economy from '../../models/Economy.js';
import Settings from '../../models/Settings.js';
import { authenticateJWT, requireServerAdmin } from '../middleware/auth.js';

const router = express.Router();

/**
 * GET /api/servers/:id/stats
 * Get server statistics
 * Requires: Server admin permission
 */
router.get('/:serverId/stats', authenticateJWT, requireServerAdmin, async (req, res) => {
  try {
    const { serverId } = req.params;
    const guild = req.guild;
    const type = req.query.type; // 'levels' for level leaderboard
    const limit = Math.min(parseInt(req.query.limit, 10) || 50, 100);

    // If type=levels, return level leaderboard
    if (type === 'levels') {
      // TODO: Replace with actual level tracking model
      // For now, return empty array
      const levelData = [];
      
      // If you have a Levels or Stats model, use it like this:
      // const levelData = await Levels.find({ guildId: serverId })
      //   .sort({ level: -1, xp: -1 })
      //   .limit(limit)
      //   .lean();

      return res.json(levelData);
    }

    // Default stats response (original functionality)
    const economies = await Economy.find({ guildId: serverId });
    const totalCoins = economies.reduce((sum, eco) => sum + (eco.money || 0), 0);
    const richestUser = economies.length > 0
      ? economies.reduce((max, eco) => {
          const total = (eco.money || 0);
          const maxTotal = (max.money || 0);
          return total > maxTotal ? eco : max;
        })
      : null;

    const settings = await Settings.findOne({ guildId: serverId });

    const stats = {
      totalMembers: guild.memberCount,
      totalMessages: 0,
      activeUsers: guild.members.cache.filter(m => m.presence?.status !== 'offline').size,
      economyStats: {
        totalCoins,
        totalUsers: economies.length,
        richestUser: richestUser ? {
          userId: richestUser.userId,
          username: richestUser.username || 'Unknown',
          balance: (richestUser.money || 0),
        } : null,
      },
      topCommands: [],
      settings: settings ? {
        prefix: settings.prefix || '.',
        language: settings.language || 'tr',
      } : null,
    };

    res.json(stats);
  } catch (error) {
    console.error('Get server stats error:', error);
    res.status(500).json({ error: 'Failed to get server stats' });
  }
});

/**
 * GET /api/servers/:id/settings
 * Get server settings
 * Requires: Server admin permission
 */
router.get('/:serverId/settings', authenticateJWT, requireServerAdmin, async (req, res) => {
  try {
    const { serverId } = req.params;
    const guild = req.guild;

    // Get settings
    let settings = await Settings.findOne({ guildId: serverId });
    
    if (!settings) {
      // Create default settings
      settings = new Settings({
        guildId: serverId,
        prefix: '.',
        language: 'tr',
      });
      await settings.save();
    }

    res.json({
      guildId: serverId,
      prefix: settings.prefix || '.',
      language: settings.language || 'tr',
      welcomeEnabled: settings.welcomeEnabled || false,
      welcomeChannel: settings.welcomeChannel || null,
      welcomeMessage: settings.welcomeMessage || null,
      leaveEnabled: settings.leaveEnabled || false,
      leaveChannel: settings.leaveChannel || null,
      leaveMessage: settings.leaveMessage || null,
      autoRoleEnabled: settings.autoRoleEnabled || false,
      autoRole: settings.autoRole || null,
    });
  } catch (error) {
    console.error('Get server settings error:', error);
    res.status(500).json({ error: 'Failed to get server settings' });
  }
});

/**
 * PUT /api/servers/:id/settings
 * Update server settings
 * Requires: Server admin permission
 */
router.put('/:serverId/settings', authenticateJWT, requireServerAdmin, async (req, res) => {
  try {
    const { serverId } = req.params;
    
    // Sanitize input - only allow specific fields
    const allowedFields = [
      'prefix', 'language', 'welcomeEnabled', 'welcomeChannel', 'welcomeMessage',
      'leaveEnabled', 'leaveChannel', 'leaveMessage', 'autoRoleEnabled', 'autoRole'
    ];
    
    const updates = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    // Update settings
    const settings = await Settings.findOneAndUpdate(
      { guildId: serverId },
      { $set: updates },
      { new: true, upsert: true }
    );

    res.json({
      message: 'Settings updated successfully',
      settings,
    });
  } catch (error) {
    console.error('Update server settings error:', error);
    res.status(500).json({ error: 'Failed to update server settings' });
  }
});

/**
 * GET /api/servers/:id/economy
 * Get server economy leaderboard
 * Requires: Server member (not admin)
 */
router.get('/:serverId/economy', authenticateJWT, requireServerAdmin, async (req, res) => {
  try {
    const { serverId } = req.params;
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 10)); // Max 100
    const client = req.app.get('discordClient');

    // Get economy leaderboard
    const economies = await Economy.find({ guildId: serverId })
      .sort({ balance: -1, bank: -1 })
      .limit(limit)
      .skip((page - 1) * limit);

    const total = await Economy.countDocuments({ guildId: serverId });

    // Enrich with user data
    const leaderboard = await Promise.all(
      economies.map(async (eco) => {
        const user = await client.users.fetch(eco.userId).catch(() => null);
        return {
          userId: eco.userId,
          username: user?.username || 'Unknown User',
          avatar: user?.displayAvatarURL({ size: 64 }) || null,
          balance: eco.balance || 0,
          bank: eco.bank || 0,
          total: (eco.balance || 0) + (eco.bank || 0),
          level: eco.level || 1,
          xp: eco.xp || 0,
        };
      })
    );

    res.json({
      leaderboard,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Get server economy error:', error);
    res.status(500).json({ error: 'Failed to get server economy' });
  }
});

/**
 * GET /api/servers/:id/channels
 * Get server channels
 * Requires: Server admin permission
 */
router.get('/:serverId/channels', authenticateJWT, requireServerAdmin, async (req, res) => {
  try {
    const { serverId } = req.params;
    const guild = req.guild;

    // Get channels
    const channels = guild.channels.cache
      .filter((ch) => ch.type !== 4) // Exclude categories
      .map((ch) => ({
        id: ch.id,
        name: ch.name,
        type: ch.type === 0 ? 'text' : ch.type === 2 ? 'voice' : 'other',
        position: ch.position,
      }))
      .sort((a, b) => a.position - b.position);

    res.json(channels);
  } catch (error) {
    console.error('Get server channels error:', error);
    res.status(500).json({ error: 'Failed to get server channels' });
  }
});

/**
 * GET /api/servers/:id/roles
 * Get server roles
 * Requires: Server admin permission
 */
router.get('/:serverId/roles', authenticateJWT, requireServerAdmin, async (req, res) => {
  try {
    const { serverId } = req.params;
    const guild = req.guild;

    // Get roles
    const roles = guild.roles.cache
      .filter((r) => r.id !== guild.id) // Exclude @everyone role
      .map((r) => ({
        id: r.id,
        name: r.name,
        color: r.color,
        hexColor: r.hexColor,
        position: r.position,
        managed: r.managed,
        mentionable: r.mentionable,
        hoist: r.hoist,
        permissions: r.permissions.bitfield.toString(),
      }))
      .sort((a, b) => b.position - a.position); // Highest position first

    res.json(roles);
  } catch (error) {
    console.error('Get server roles error:', error);
    res.status(500).json({ error: 'Failed to get server roles' });
  }
});

/**
 * Panel Access Management Endpoints
 */

// GET /api/servers/:serverId/settings/panel-access - Get panel access list (Mod Bot)
router.get('/:serverId/settings/panel-access', authenticateJWT, requireServerAdmin, async (req, res) => {
  try {
    const { serverId } = req.params;
    
    let settings = await Settings.findOne({ guildId: serverId });
    
    if (!settings) {
      settings = new Settings({
        guildId: serverId,
        panelAllowedUsers: []
      });
      await settings.save();
    }

    res.json({
      panelAllowedUsers: settings.panelAllowedUsers || []
    });
  } catch (error) {
    console.error('Get panel access error:', error);
    res.status(500).json({ error: 'Failed to get panel access list' });
  }
});

// POST /api/servers/:serverId/settings/panel-access/add - Add user to panel access (Mod Bot)
router.post('/:serverId/settings/panel-access/add', authenticateJWT, requireServerAdmin, async (req, res) => {
  try {
    const { serverId } = req.params;
    const { userId } = req.body;
    
    if (!userId || !/^\d{17,20}$/.test(userId)) {
      return res.status(400).json({ error: 'Invalid user ID' });
    }

    // Check if user is owner or bot owner
    const guild = req.guild;
    const isOwner = guild.ownerId === req.user.id;
    
    // Import config to check bot owners
    const config = await import('../../config.json', { with: { type: 'json' } });
    const isBotOwner = config.default.BOT_OWNER_IDS?.includes(req.user.id);
    
    if (!isOwner && !isBotOwner) {
      return res.status(403).json({ error: 'Only server owner or bot owner can manage panel access' });
    }

    let settings = await Settings.findOne({ guildId: serverId });
    
    if (!settings) {
      settings = new Settings({
        guildId: serverId,
        panelAllowedUsers: []
      });
    }

    if (!settings.panelAllowedUsers) {
      settings.panelAllowedUsers = [];
    }

    if (settings.panelAllowedUsers.includes(userId)) {
      return res.status(400).json({ error: 'User already has panel access' });
    }

    settings.panelAllowedUsers.push(userId);
    await settings.save();

    res.json({
      message: 'User added to panel access',
      panelAllowedUsers: settings.panelAllowedUsers
    });
  } catch (error) {
    console.error('Add panel access error:', error);
    res.status(500).json({ error: 'Failed to add user to panel access' });
  }
});

// POST /api/servers/:serverId/settings/panel-access/remove - Remove user from panel access (Mod Bot)
router.post('/:serverId/settings/panel-access/remove', authenticateJWT, requireServerAdmin, async (req, res) => {
  try {
    const { serverId } = req.params;
    const { userId } = req.body;
    
    if (!userId) {
      return res.status(400).json({ error: 'User ID is required' });
    }

    // Check if user is owner or bot owner
    const guild = req.guild;
    const isOwner = guild.ownerId === req.user.id;
    
    const config = await import('../../config.json', { with: { type: 'json' } });
    const isBotOwner = config.default.BOT_OWNER_IDS?.includes(req.user.id);
    
    if (!isOwner && !isBotOwner) {
      return res.status(403).json({ error: 'Only server owner or bot owner can manage panel access' });
    }

    const settings = await Settings.findOne({ guildId: serverId });
    
    if (!settings || !settings.panelAllowedUsers) {
      return res.status(404).json({ error: 'No panel access settings found' });
    }

    const index = settings.panelAllowedUsers.indexOf(userId);
    
    if (index === -1) {
      return res.status(404).json({ error: 'User not in panel access list' });
    }

    settings.panelAllowedUsers.splice(index, 1);
    await settings.save();

    res.json({
      message: 'User removed from panel access',
      panelAllowedUsers: settings.panelAllowedUsers
    });
  } catch (error) {
    console.error('Remove panel access error:', error);
    res.status(500).json({ error: 'Failed to remove user from panel access' });
  }
});

// GET /api/servers/:serverId/guard/panel-access - Get guard panel access list
router.get('/:serverId/guard/panel-access', authenticateJWT, requireServerAdmin, async (req, res) => {
  try {
    const { serverId } = req.params;
    const { GuildSettings } = await import('../../guard/models/index.js');
    
    let settings = await GuildSettings.findOne({ guildId: serverId });
    
    if (!settings) {
      settings = new GuildSettings({
        guildId: serverId,
        guardPanelAllowedUsers: []
      });
      await settings.save();
    }

    res.json({
      guardPanelAllowedUsers: settings.guardPanelAllowedUsers || []
    });
  } catch (error) {
    console.error('Get guard panel access error:', error);
    res.status(500).json({ error: 'Failed to get guard panel access list' });
  }
});

// POST /api/servers/:serverId/guard/panel-access/add - Add user to guard panel access
router.post('/:serverId/guard/panel-access/add', authenticateJWT, requireServerAdmin, async (req, res) => {
  try {
    const { serverId } = req.params;
    const { userId } = req.body;
    
    if (!userId || !/^\d{17,20}$/.test(userId)) {
      return res.status(400).json({ error: 'Invalid user ID' });
    }

    // Check if user is owner or bot owner
    const guild = req.guild;
    const isOwner = guild.ownerId === req.user.id;
    
    const config = await import('../../config.json', { with: { type: 'json' } });
    const isBotOwner = config.default.BOT_OWNER_IDS?.includes(req.user.id);
    
    if (!isOwner && !isBotOwner) {
      return res.status(403).json({ error: 'Only server owner or bot owner can manage panel access' });
    }

    const { GuildSettings } = await import('../../guard/models/index.js');
    let settings = await GuildSettings.findOne({ guildId: serverId });
    
    if (!settings) {
      settings = new GuildSettings({
        guildId: serverId,
        guardPanelAllowedUsers: []
      });
    }

    if (!settings.guardPanelAllowedUsers) {
      settings.guardPanelAllowedUsers = [];
    }

    if (settings.guardPanelAllowedUsers.includes(userId)) {
      return res.status(400).json({ error: 'User already has guard panel access' });
    }

    settings.guardPanelAllowedUsers.push(userId);
    await settings.save();

    // Update guard client cache if available
    const guardClient = req.app.get('guardClient');
    if (guardClient?.permissionsManager) {
      guardClient.permissionsManager.updateCache(serverId, settings);
    }

    res.json({
      message: 'User added to guard panel access',
      guardPanelAllowedUsers: settings.guardPanelAllowedUsers
    });
  } catch (error) {
    console.error('Add guard panel access error:', error);
    res.status(500).json({ error: 'Failed to add user to guard panel access' });
  }
});

// POST /api/servers/:serverId/guard/panel-access/remove - Remove user from guard panel access
router.post('/:serverId/guard/panel-access/remove', authenticateJWT, requireServerAdmin, async (req, res) => {
  try {
    const { serverId } = req.params;
    const { userId } = req.body;
    
    if (!userId) {
      return res.status(400).json({ error: 'User ID is required' });
    }

    // Check if user is owner or bot owner
    const guild = req.guild;
    const isOwner = guild.ownerId === req.user.id;
    
    const config = await import('../../config.json', { with: { type: 'json' } });
    const isBotOwner = config.default.BOT_OWNER_IDS?.includes(req.user.id);
    
    if (!isOwner && !isBotOwner) {
      return res.status(403).json({ error: 'Only server owner or bot owner can manage panel access' });
    }

    const { GuildSettings } = await import('../../guard/models/index.js');
    const settings = await GuildSettings.findOne({ guildId: serverId });
    
    if (!settings || !settings.guardPanelAllowedUsers) {
      return res.status(404).json({ error: 'No guard panel access settings found' });
    }

    const index = settings.guardPanelAllowedUsers.indexOf(userId);
    
    if (index === -1) {
      return res.status(404).json({ error: 'User not in guard panel access list' });
    }

    settings.guardPanelAllowedUsers.splice(index, 1);
    await settings.save();

    // Update guard client cache if available
    const guardClient = req.app.get('guardClient');
    if (guardClient?.permissionsManager) {
      guardClient.permissionsManager.updateCache(serverId, settings);
    }

    res.json({
      message: 'User removed from guard panel access',
      guardPanelAllowedUsers: settings.guardPanelAllowedUsers
    });
  } catch (error) {
    console.error('Remove guard panel access error:', error);
    res.status(500).json({ error: 'Failed to remove user from guard panel access' });
  }
});

export default router;


/**
 * Guard Settings Endpoints (User Dashboard)
 * These are simpler versions that use the main guard API internally
 */

// GET /api/servers/:serverId/guard - Get guard settings
router.get('/:serverId/guard', authenticateJWT, requireServerAdmin, async (req, res) => {
  try {
    const { serverId } = req.params;
    const guardClient = req.app.get('guardClient');
    
    if (!guardClient || !guardClient.isReady()) {
      return res.status(503).json({ error: 'Guard bot is not available' });
    }

    // Import guard models
    const { GuildSettings } = await import('../../guard/models/index.js');
    
    const settings = await GuildSettings.findOneAndUpdate(
      { guildId: serverId },
      { $setOnInsert: { guildId: serverId } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    res.json(settings);
  } catch (error) {
    console.error('Get guard settings error:', error);
    res.status(500).json({ error: 'Failed to get guard settings' });
  }
});

// PUT /api/servers/:serverId/guard - Update guard settings
router.put('/:serverId/guard', authenticateJWT, requireServerAdmin, async (req, res) => {
  try {
    const { serverId } = req.params;
    const guardClient = req.app.get('guardClient');
    
    if (!guardClient || !guardClient.isReady()) {
      return res.status(503).json({ error: 'Guard bot is not available' });
    }

    const { GuildSettings } = await import('../../guard/models/index.js');
    
    // Whitelist allowed fields
    const SETTINGS_KEYS = [
      'safeguard', 'backup', 'guards', 'limits', 'limitPunishment',
      'protectedRoles', 'punishments', 'antiSpam', 'antiAdvertisement',
      'logChannel', 'voiceChannelId', 'permissionsLocked'
    ];

    const update = {};
    for (const key of SETTINGS_KEYS) {
      if (req.body[key] !== undefined) update[key] = req.body[key];
    }
    update.updatedAt = new Date();

    const settings = await GuildSettings.findOneAndUpdate(
      { guildId: serverId },
      { $set: update },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    // Clear permission cache
    guardClient?.permissionsManager?.clearCache?.(serverId);

    res.json(settings);
  } catch (error) {
    console.error('Update guard settings error:', error);
    res.status(500).json({ error: 'Failed to update guard settings' });
  }
});

// GET /api/servers/:serverId/guard/logs - Get guard logs
router.get('/:serverId/guard/logs', authenticateJWT, requireServerAdmin, async (req, res) => {
  try {
    const { serverId } = req.params;
    const limit = Math.min(parseInt(req.query.limit, 10) || 50, 200);
    const { eventType, status, before } = req.query;

    const { GuardLogs } = await import('../../guard/models/index.js');

    const query = { guildId: serverId };
    if (eventType) query.eventType = eventType;
    if (status) query.status = status;
    if (before) query.timestamp = { $lt: new Date(before) };

    const logs = await GuardLogs.find(query)
      .sort({ timestamp: -1 })
      .limit(limit)
      .lean();

    res.json(logs);
  } catch (error) {
    console.error('Get guard logs error:', error);
    res.status(500).json({ error: 'Failed to get guard logs' });
  }
});

// GET /api/servers/:serverId/guard/backups - Get backups
router.get('/:serverId/guard/backups', authenticateJWT, requireServerAdmin, async (req, res) => {
  try {
    const { serverId } = req.params;
    const { BackupData } = await import('../../guard/models/index.js');

    const backups = await BackupData.find({ guildId: serverId })
      .sort({ backupDate: -1 })
      .limit(20)
      .select('backupDate guild.name roles channels emojis bans')
      .lean();

    res.json(
      backups.map((b) => ({
        id: b._id,
        backupDate: b.backupDate,
        guildName: b.guild?.name ?? null,
        roles: b.roles?.length ?? 0,
        channels: b.channels?.length ?? 0,
        emojis: b.emojis?.length ?? 0,
        bans: b.bans?.length ?? 0,
      }))
    );
  } catch (error) {
    console.error('Get guard backups error:', error);
    res.status(500).json({ error: 'Failed to get guard backups' });
  }
});

// DELETE /api/servers/:serverId/guard/backups/:backupId - Delete backup
router.delete('/:serverId/guard/backups/:backupId', authenticateJWT, requireServerAdmin, async (req, res) => {
  try {
    const { serverId, backupId } = req.params;
    const { BackupData } = await import('../../guard/models/index.js');

    const result = await BackupData.deleteOne({ _id: backupId, guildId: serverId });
    if (!result.deletedCount) {
      return res.status(404).json({ error: 'Backup not found' });
    }

    res.json({ success: true });
  } catch (error) {
    console.error('Delete guard backup error:', error);
    res.status(500).json({ error: 'Failed to delete backup' });
  }
});

// GET /api/servers/:serverId/guard/moderators - Get moderator stats
router.get('/:serverId/guard/moderators', authenticateJWT, requireServerAdmin, async (req, res) => {
  try {
    const { serverId } = req.params;
    const days = Math.min(parseInt(req.query.days, 10) || 30, 365);
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const { ModeratorActions } = await import('../../guard/models/index.js');
    const Punishment = (await import('../../models/Punishment.js')).default;

    const [moderatorActions, punishments] = await Promise.all([
      ModeratorActions.aggregate([
        { $match: { guildId: serverId, createdAt: { $gte: since } } },
        { $group: { _id: { moderatorId: '$moderatorId', action: '$action' }, count: { $sum: 1 } } },
      ]),
      Punishment.aggregate([
        { $match: { guildId: serverId, type: { $nin: ['ban', 'kick'] }, date: { $gte: since } } },
        { $group: { _id: { moderatorId: '$staffId', action: '$type' }, count: { $sum: 1 } } },
      ]),
    ]);

    const map = new Map();

    const add = (moderatorId, action, count) => {
      if (!moderatorId) return;
      if (!map.has(moderatorId)) {
        map.set(moderatorId, { moderatorId, total: 0, actions: {} });
      }
      const entry = map.get(moderatorId);
      entry.actions[action] = (entry.actions[action] || 0) + count;
      entry.total += count;
    };

    moderatorActions.forEach((r) => add(r._id.moderatorId, r._id.action, r.count));
    punishments.forEach((r) => {
      const normalizedType = ['forceban', 'godban', 'massban'].includes(r._id.action) 
        ? 'ban' 
        : ['mute', 'vmute', 'timeout'].includes(r._id.action) 
        ? 'mute' 
        : r._id.action;
      add(r._id.moderatorId, normalizedType, r.count);
    });

    const list = Array.from(map.values()).sort((a, b) => b.total - a.total);

    res.json({
      periodDays: days,
      moderators: list,
    });
  } catch (error) {
    console.error('Get guard moderators error:', error);
    res.status(500).json({ error: 'Failed to get moderators' });
  }
});

// GET /api/servers/:serverId/guard/command-permissions - Get command permissions
router.get('/:serverId/guard/command-permissions', authenticateJWT, requireServerAdmin, async (req, res) => {
  try {
    const { serverId } = req.params;
    const guardClient = req.app.get('guardClient');
    
    if (!guardClient || !guardClient.isReady()) {
      return res.status(503).json({ error: 'Guard bot is not available' });
    }

    const { GuardCommandSettings } = await import('../../guard/models/index.js');

    // Build command list from guard client
    const commands = [];
    const seen = new Set();
    const HIDDEN_COMMANDS = ['guard-panel'];

    if (guardClient.prefixCommands) {
      for (const [key, cmd] of guardClient.prefixCommands.entries()) {
        if (cmd.name !== key || seen.has(cmd.name)) continue;
        if (cmd.noPermissionCheck || HIDDEN_COMMANDS.includes(cmd.name)) continue;
        seen.add(cmd.name);
        commands.push({
          name: cmd.name,
          description: cmd.description || 'Açıklama yok',
          category: cmd.category || 'guard',
          guardWhitelistDefault: cmd.permissions?.guardWhitelistDefault === true,
        });
      }
    }

    const names = commands.map((c) => c.name);
    const docs = await GuardCommandSettings.find({ guildId: serverId, commandName: { $in: names } }).lean();
    const map = new Map(docs.map((d) => [d.commandName, d]));

    res.json(
      commands.map((meta) => ({
        ...meta,
        settings: map.get(meta.name) ?? {
          guildId: serverId,
          commandName: meta.name,
          roleMode: 'off',
          allowedRoles: [],
          blockedRoles: [],
          userMode: 'off',
          allowedUsers: [],
          blockedUsers: [],
          exemptUsers: [],
          exemptRoles: [],
          guardWhitelistAllowed: meta.guardWhitelistDefault === true,
          enabled: true,
        },
      }))
    );
  } catch (error) {
    console.error('Get guard command permissions error:', error);
    res.status(500).json({ error: 'Failed to get command permissions' });
  }
});


/**
 * Moderation Endpoints (User Dashboard)
 */

// GET /api/servers/:serverId/moderation/punishments - Get punishments
router.get('/:serverId/moderation/punishments', authenticateJWT, requireServerAdmin, async (req, res) => {
  try {
    const { serverId } = req.params;
    const limit = Math.min(parseInt(req.query.limit, 10) || 100, 500);
    const { type, userId, staffId, active } = req.query;

    const Punishment = (await import('../../models/Punishment.js')).default;

    const query = { guildId: serverId };
    if (type) query.type = type;
    if (userId) query.userId = userId;
    if (staffId) query.staffId = staffId;
    if (active === 'true') query.active = true;
    if (active === 'false') query.active = false;

    const punishments = await Punishment.find(query)
      .sort({ date: -1 })
      .limit(limit)
      .lean();

    res.json(punishments);
  } catch (error) {
    console.error('Get punishments error:', error);
    res.status(500).json({ error: 'Failed to get punishments' });
  }
});

// GET /api/servers/:serverId/moderation/punishments/:punishmentId - Get single punishment
router.get('/:serverId/moderation/punishments/:punishmentId', authenticateJWT, requireServerAdmin, async (req, res) => {
  try {
    const { serverId, punishmentId } = req.params;
    const Punishment = (await import('../../models/Punishment.js')).default;

    const punishment = await Punishment.findOne({ _id: punishmentId, guildId: serverId }).lean();

    if (!punishment) {
      return res.status(404).json({ error: 'Punishment not found' });
    }

    res.json(punishment);
  } catch (error) {
    console.error('Get punishment error:', error);
    res.status(500).json({ error: 'Failed to get punishment' });
  }
});

// DELETE /api/servers/:serverId/moderation/punishments/:punishmentId - Delete punishment
router.delete('/:serverId/moderation/punishments/:punishmentId', authenticateJWT, requireServerAdmin, async (req, res) => {
  try {
    const { serverId, punishmentId } = req.params;
    const Punishment = (await import('../../models/Punishment.js')).default;

    const result = await Punishment.updateOne(
      { _id: punishmentId, guildId: serverId },
      { $set: { deleted: true, active: false } }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({ error: 'Punishment not found' });
    }

    res.json({ success: true, message: 'Ceza silindi' });
  } catch (error) {
    console.error('Delete punishment error:', error);
    res.status(500).json({ error: 'Failed to delete punishment' });
  }
});


// GET /api/servers/:serverId/moderation/staff - Get staff stats
router.get('/:serverId/moderation/staff', authenticateJWT, requireServerAdmin, async (req, res) => {
  try {
    const { serverId } = req.params;
    const limit = Math.min(parseInt(req.query.limit, 10) || 50, 200);

    const Staff = (await import('../../models/Staff.js')).default;

    const staff = await Staff.find({ guildId: serverId })
      .sort({ registerCount: -1 })
      .limit(limit)
      .lean();

    res.json(staff);
  } catch (error) {
    console.error('Get staff error:', error);
    res.status(500).json({ error: 'Failed to get staff' });
  }
});

// GET /api/servers/:serverId/deleted-messages - Get deleted messages
router.get('/:serverId/deleted-messages', authenticateJWT, requireServerAdmin, async (req, res) => {
  try {
    const { serverId } = req.params;
    const limit = Math.min(parseInt(req.query.limit, 10) || 100, 500);

    const DeletedMessage = (await import('../../models/DeletedMessage.js')).default;

    const messages = await DeletedMessage.find({ guildId: serverId })
      .sort({ deletedAt: -1 })
      .limit(limit)
      .lean();

    res.json(messages);
  } catch (error) {
    console.error('Get deleted messages error:', error);
    res.status(500).json({ error: 'Failed to get deleted messages' });
  }
});


// GET /api/servers/:serverId/members - Search members
router.get('/:serverId/members', authenticateJWT, requireServerAdmin, async (req, res) => {
  try {
    const { serverId } = req.params;
    const { search } = req.query;
    const guild = req.guild;

    if (!search) {
      return res.status(400).json({ error: 'Search query required' });
    }

    // Search members (simple cache search)
    await guild.members.fetch({ query: search, limit: 25 }).catch(() => {});
    
    const members = guild.members.cache
      .filter(m => 
        m.user.username.toLowerCase().includes(search.toLowerCase()) ||
        m.user.tag.toLowerCase().includes(search.toLowerCase()) ||
        m.id.includes(search)
      )
      .map(m => ({
        userId: m.id,
        username: m.user.username,
        tag: m.user.tag,
        avatar: m.user.displayAvatarURL({ size: 64 }),
        bot: m.user.bot,
      }))
      .slice(0, 25);

    res.json(members);
  } catch (error) {
    console.error('Search members error:', error);
    res.status(500).json({ error: 'Failed to search members' });
  }
});

// POST /api/servers/:serverId/members/:userId/ban - Ban user
router.post('/:serverId/members/:userId/ban', authenticateJWT, requireServerAdmin, async (req, res) => {
  try {
    const { serverId, userId } = req.params;
    const { reason } = req.body;
    const guild = req.guild;

    await guild.members.ban(userId, { reason: reason || 'Web panel üzerinden ban' });

    res.json({ success: true, message: 'Kullanıcı banlandı' });
  } catch (error) {
    console.error('Ban user error:', error);
    res.status(500).json({ error: 'Failed to ban user' });
  }
});

// POST /api/servers/:serverId/members/:userId/kick - Kick user
router.post('/:serverId/members/:userId/kick', authenticateJWT, requireServerAdmin, async (req, res) => {
  try {
    const { serverId, userId } = req.params;
    const { reason } = req.body;
    const guild = req.guild;

    const member = await guild.members.fetch(userId);
    await member.kick(reason || 'Web panel üzerinden kick');

    res.json({ success: true, message: 'Kullanıcı kicklendi' });
  } catch (error) {
    console.error('Kick user error:', error);
    res.status(500).json({ error: 'Failed to kick user' });
  }
});

// POST /api/servers/:serverId/members/:userId/timeout - Timeout user
router.post('/:serverId/members/:userId/timeout', authenticateJWT, requireServerAdmin, async (req, res) => {
  try {
    const { serverId, userId } = req.params;
    const { reason, duration = 60 } = req.body;
    const guild = req.guild;

    const member = await guild.members.fetch(userId);
    await member.timeout(duration * 1000, reason || 'Web panel üzerinden timeout');

    res.json({ success: true, message: 'Kullanıcı timeout aldı' });
  } catch (error) {
    console.error('Timeout user error:', error);
    res.status(500).json({ error: 'Failed to timeout user' });
  }
});

// GET /api/servers/:serverId/bans - Get ban list
router.get('/:serverId/bans', authenticateJWT, requireServerAdmin, async (req, res) => {
  try {
    const { serverId } = req.params;
    const guild = req.guild;

    const bans = await guild.bans.fetch();
    
    const banList = bans.map(ban => ({
      user: {
        id: ban.user.id,
        username: ban.user.username,
        tag: ban.user.tag,
        avatar: ban.user.displayAvatarURL({ size: 64 }),
      },
      reason: ban.reason || null,
    }));

    res.json(banList);
  } catch (error) {
    console.error('Get bans error:', error);
    res.status(500).json({ error: 'Failed to get bans' });
  }
});

// DELETE /api/servers/:serverId/bans/:userId - Unban user
router.delete('/:serverId/bans/:userId', authenticateJWT, requireServerAdmin, async (req, res) => {
  try {
    const { serverId, userId } = req.params;
    const guild = req.guild;

    await guild.members.unban(userId, 'Web panel üzerinden unban');

    res.json({ success: true, message: 'Ban kaldırıldı' });
  } catch (error) {
    console.error('Unban user error:', error);
    res.status(500).json({ error: 'Failed to unban user' });
  }
});

// Voice Management - Get voice channel stats
router.get('/:serverId/voice/stats', authenticateJWT, requireServerAdmin, async (req, res) => {
  try {
    const { serverId } = req.params;
    const guild = req.guild;

    // Get all voice channels in the guild
    const voiceChannels = guild.channels.cache.filter(ch => ch.type === 2); // GUILD_VOICE = 2
    
    let totalMembers = 0;
    const channels = [];
    
    for (const [id, channel] of voiceChannels) {
      const memberCount = channel.members.size;
      totalMembers += memberCount;
      
      channels.push({
        id: channel.id,
        name: channel.name,
        members: memberCount,
        limit: channel.userLimit || 0,
        position: channel.position
      });
    }

    // Sort by position
    channels.sort((a, b) => a.position - b.position);

    res.json({
      activeChannels: channels.filter(ch => ch.members > 0).length,
      totalMembers,
      channels
    });
  } catch (error) {
    console.error('Error fetching voice stats:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Voice Management - Move user to channel
router.post('/:serverId/voice/move', authenticateJWT, requireServerAdmin, async (req, res) => {
  try {
    const { serverId } = req.params;
    const { userId, channelId } = req.body;
    const guild = req.guild;

    if (!userId || !channelId) {
      return res.status(400).json({ error: 'Missing userId or channelId' });
    }

    const member = await guild.members.fetch(userId);
    if (!member) {
      return res.status(404).json({ error: 'Member not found' });
    }

    if (!member.voice.channel) {
      return res.status(400).json({ error: 'User is not in a voice channel' });
    }

    await member.voice.setChannel(channelId);
    res.json({ success: true, message: 'User moved successfully' });
  } catch (error) {
    console.error('Error moving user:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Voice Management - Disconnect user
router.post('/:serverId/voice/disconnect', authenticateJWT, requireServerAdmin, async (req, res) => {
  try {
    const { serverId } = req.params;
    const { userId } = req.body;
    const guild = req.guild;

    if (!userId) {
      return res.status(400).json({ error: 'Missing userId' });
    }

    const member = await guild.members.fetch(userId);
    if (!member) {
      return res.status(404).json({ error: 'Member not found' });
    }

    if (!member.voice.channel) {
      return res.status(400).json({ error: 'User is not in a voice channel' });
    }

    await member.voice.disconnect('Web panel üzerinden');
    res.json({ success: true, message: 'User disconnected successfully' });
  } catch (error) {
    console.error('Error disconnecting user:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Actions - Get available actions
router.get('/:serverId/actions', authenticateJWT, requireServerAdmin, async (req, res) => {
  try {
    const { serverId } = req.params;
    
    const { GuildSettings } = await import('../../models/index.js');
    let settings = await GuildSettings.findOne({ guildId: serverId }).lean();
    
    if (!settings) {
      settings = { guildId: serverId, actions: [] };
    }

    // Return actions array or empty array if not exists
    const actions = settings.actions || [];
    
    res.json(actions);
  } catch (error) {
    console.error('Error fetching actions:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Actions - Create action
router.post('/:serverId/actions', authenticateJWT, requireServerAdmin, async (req, res) => {
  try {
    const { serverId } = req.params;
    const { name, type, enabled, config } = req.body;
    
    if (!name || !type) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const { GuildSettings } = await import('../../models/index.js');
    
    const newAction = {
      id: Date.now().toString(),
      name,
      type,
      enabled: enabled !== false,
      config: config || {}
    };

    await GuildSettings.findOneAndUpdate(
      { guildId: serverId },
      { $push: { actions: newAction } },
      { upsert: true, new: true }
    );

    res.json(newAction);
  } catch (error) {
    console.error('Error creating action:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Actions - Update action
router.put('/:serverId/actions/:actionId', authenticateJWT, requireServerAdmin, async (req, res) => {
  try {
    const { serverId, actionId } = req.params;
    const { name, type, enabled, config } = req.body;
    
    const { GuildSettings } = await import('../../models/index.js');
    
    const result = await GuildSettings.findOneAndUpdate(
      { guildId: serverId, 'actions.id': actionId },
      {
        $set: {
          'actions.$.name': name,
          'actions.$.type': type,
          'actions.$.enabled': enabled,
          'actions.$.config': config
        }
      },
      { new: true }
    );

    if (!result) {
      return res.status(404).json({ error: 'Action not found' });
    }

    const updatedAction = result.actions.find(a => a.id === actionId);
    res.json(updatedAction);
  } catch (error) {
    console.error('Error updating action:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Actions - Delete action
router.delete('/:serverId/actions/:actionId', authenticateJWT, requireServerAdmin, async (req, res) => {
  try {
    const { serverId, actionId } = req.params;
    
    const { GuildSettings } = await import('../../models/index.js');
    
    await GuildSettings.findOneAndUpdate(
      { guildId: serverId },
      { $pull: { actions: { id: actionId } } }
    );

    res.json({ success: true, message: 'Action deleted successfully' });
  } catch (error) {
    console.error('Error deleting action:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Command Panel - Get command settings
router.get('/:serverId/command-settings', authenticateJWT, requireServerAdmin, async (req, res) => {
  try {
    const { serverId } = req.params;
    const client = req.app.get('client');
    
    if (!client || !client.isReady()) {
      return res.status(503).json({ error: 'Bot is not available' });
    }

    const commands = [];
    const seen = new Set();

    // Collect prefix commands
    if (client.prefixCommands) {
      for (const [key, cmd] of client.prefixCommands.entries()) {
        if (cmd.name !== key || seen.has(cmd.name)) continue;
        seen.add(cmd.name);
        commands.push({
          id: cmd.name,
          name: cmd.name,
          category: cmd.category || 'other',
          description: cmd.description || 'Açıklama yok',
          enabled: true,
          cooldown: cmd.cooldown || 3000,
          permissions: cmd.permissions || ['everyone'],
          channels: []
        });
      }
    }

    // Collect slash commands
    if (client.slashCommands) {
      for (const [key, cmd] of client.slashCommands.entries()) {
        if (seen.has(cmd.data.name)) continue;
        seen.add(cmd.data.name);
        commands.push({
          id: cmd.data.name,
          name: cmd.data.name,
          category: cmd.category || 'other',
          description: cmd.data.description || 'Açıklama yok',
          enabled: true,
          cooldown: cmd.cooldown || 3000,
          permissions: cmd.permissions || ['everyone'],
          channels: []
        });
      }
    }

    // Try to get command settings from database
    try {
      const { GuildSettings } = await import('../../models/index.js');
      const settings = await GuildSettings.findOne({ guildId: serverId }).lean();
      
      if (settings && settings.commandSettings) {
        const settingsMap = new Map(settings.commandSettings.map(s => [s.id, s]));
        commands.forEach(cmd => {
          const saved = settingsMap.get(cmd.id);
          if (saved) {
            cmd.enabled = saved.enabled !== false;
            cmd.cooldown = saved.cooldown || cmd.cooldown;
            cmd.permissions = saved.permissions || cmd.permissions;
            cmd.channels = saved.channels || [];
          }
        });
      }
    } catch (dbError) {
      console.error('Error loading command settings from DB:', dbError);
    }

    // Sort by category and name
    commands.sort((a, b) => {
      if (a.category !== b.category) return a.category.localeCompare(b.category);
      return a.name.localeCompare(b.name);
    });

    res.json(commands);
  } catch (error) {
    console.error('Error fetching command settings:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Command Panel - Update command settings
router.put('/:serverId/command-settings/:commandId', authenticateJWT, requireServerAdmin, async (req, res) => {
  try {
    const { serverId, commandId } = req.params;
    const { enabled, cooldown, permissions, channels } = req.body;
    
    const { GuildSettings } = await import('../../models/index.js');
    
    const updatedCommand = {
      id: commandId,
      enabled: enabled !== false,
      cooldown: cooldown || 3000,
      permissions: permissions || ['everyone'],
      channels: channels || []
    };

    await GuildSettings.findOneAndUpdate(
      { guildId: serverId, 'commandSettings.id': commandId },
      { $set: { 'commandSettings.$': updatedCommand } },
      { upsert: false }
    );

    // If not found, add new entry
    const result = await GuildSettings.findOne({ guildId: serverId });
    if (!result || !result.commandSettings || !result.commandSettings.find(c => c.id === commandId)) {
      await GuildSettings.findOneAndUpdate(
        { guildId: serverId },
        { $push: { commandSettings: updatedCommand } },
        { upsert: true }
      );
    }

    res.json(updatedCommand);
  } catch (error) {
    console.error('Error updating command settings:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});
