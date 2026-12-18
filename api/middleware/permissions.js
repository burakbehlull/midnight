import ServerAdmin from '../../models/ServerAdmin.js';

/**
 * Check if user is server owner
 */
export async function checkServerOwner(req, res, next) {
  try {
    const { serverId } = req.params;
    const { userId, discordAccessToken } = req.user;
    const client = req.app.get('discordClient');

    if (!client) {
      return res.status(503).json({ error: 'Discord bot is not ready' });
    }

    // Get guild
    const guild = client.guilds.cache.get(serverId);

    if (!guild) {
      return res.status(404).json({ error: 'Server not found or bot not in server' });
    }

    // Check if user is owner
    if (guild.ownerId !== userId) {
      return res.status(403).json({ error: 'Only server owner can perform this action' });
    }

    // Store guild in request for later use
    req.guild = guild;
    next();
  } catch (error) {
    console.error('Check server owner error:', error);
    res.status(500).json({ error: 'Failed to verify server ownership' });
  }
}

/**
 * Check if user has access to server (owner or admin)
 */
export async function checkServerAccess(req, res, next) {
  try {
    const { serverId } = req.params;
    const { userId } = req.user;
    const client = req.app.get('discordClient');

    if (!client) {
      return res.status(503).json({ error: 'Discord bot is not ready' });
    }

    // Get guild
    const guild = client.guilds.cache.get(serverId);

    if (!guild) {
      return res.status(404).json({ error: 'Server not found or bot not in server' });
    }

    // Check if owner
    const isOwner = guild.ownerId === userId;

    if (isOwner) {
      req.guild = guild;
      req.isOwner = true;
      req.permissions = ['settings', 'guard', 'moderation', 'commands', 'economy'];
      return next();
    }

    // Check if admin
    const admin = await ServerAdmin.findOne({ guildId: serverId, userId });

    if (!admin) {
      return res.status(403).json({ error: 'You do not have access to this server' });
    }

    req.guild = guild;
    req.isOwner = false;
    req.isAdmin = true;
    req.permissions = admin.permissions;
    next();
  } catch (error) {
    console.error('Check server access error:', error);
    res.status(500).json({ error: 'Failed to verify server access' });
  }
}

/**
 * Check if user has specific permission
 */
export function requirePermission(...requiredPermissions) {
  return async (req, res, next) => {
    try {
      // Owner has all permissions
      if (req.isOwner) {
        return next();
      }

      // Check if user has at least one of the required permissions
      const hasPermission = requiredPermissions.some((perm) =>
        req.permissions?.includes(perm)
      );

      if (!hasPermission) {
        return res.status(403).json({
          error: 'Insufficient permissions',
          required: requiredPermissions,
          current: req.permissions || [],
        });
      }

      next();
    } catch (error) {
      console.error('Check permission error:', error);
      res.status(500).json({ error: 'Failed to verify permissions' });
    }
  };
}

/**
 * Middleware factory for permission-based routes
 */
export function withPermission(...permissions) {
  return [checkServerAccess, requirePermission(...permissions)];
}
