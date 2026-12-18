import express from 'express';
import ServerAdmin from '../../models/ServerAdmin.js';
import AuditLog from '../../models/AuditLog.js';
import { authenticateJWT } from '../middleware/auth.js';
import { checkServerOwner } from '../middleware/permissions.js';

const router = express.Router();

/**
 * GET /api/servers/:serverId/admins
 * Get server admins list
 */
router.get('/:serverId/admins', authenticateJWT, checkServerOwner, async (req, res) => {
  try {
    const { serverId } = req.params;

    const admins = await ServerAdmin.find({ guildId: serverId }).sort({ addedAt: -1 });

    res.json({
      admins: admins.map((admin) => ({
        userId: admin.userId,
        username: admin.username,
        avatar: admin.avatar,
        permissions: admin.permissions,
        addedBy: admin.addedBy,
        addedAt: admin.addedAt,
      })),
      count: admins.length,
    });
  } catch (error) {
    console.error('Get server admins error:', error);
    res.status(500).json({ error: 'Failed to get server admins' });
  }
});

/**
 * POST /api/servers/:serverId/admins
 * Add server admin
 */
router.post('/:serverId/admins', authenticateJWT, checkServerOwner, async (req, res) => {
  try {
    const { serverId } = req.params;
    const { userId, permissions } = req.body;
    const { userId: addedBy, username: addedByUsername } = req.user;

    if (!userId) {
      return res.status(400).json({ error: 'User ID is required' });
    }

    if (!permissions || !Array.isArray(permissions) || permissions.length === 0) {
      return res.status(400).json({ error: 'At least one permission is required' });
    }

    // Validate permissions
    const validPermissions = ['settings', 'guard', 'moderation', 'commands', 'economy', 'viewOnly'];
    const invalidPerms = permissions.filter((p) => !validPermissions.includes(p));
    if (invalidPerms.length > 0) {
      return res.status(400).json({ 
        error: 'Invalid permissions',
        invalid: invalidPerms,
      });
    }

    // Check if already exists
    const existing = await ServerAdmin.findOne({ guildId: serverId, userId });
    if (existing) {
      return res.status(409).json({ error: 'User is already an admin' });
    }

    // Get user info from Discord
    const client = req.app.get('discordClient');
    let username = userId;
    let avatar = null;

    if (client) {
      try {
        const user = await client.users.fetch(userId);
        username = user.username;
        avatar = user.avatar;
      } catch (err) {
        console.warn('Failed to fetch user info:', err.message);
      }
    }

    // Create admin
    const admin = await ServerAdmin.create({
      guildId: serverId,
      userId,
      permissions,
      addedBy,
      username,
      avatar,
    });

    // Log to audit
    await AuditLog.create({
      guildId: serverId,
      userId: addedBy,
      username: addedByUsername,
      action: 'Admin Eklendi',
      details: `${username} (${userId}) sunucu admini olarak eklendi. Yetkiler: ${permissions.join(', ')}`,
      category: 'admin',
      metadata: {
        targetUserId: userId,
        targetUsername: username,
        permissions,
      },
    });

    res.status(201).json({
      message: 'Admin added successfully',
      admin: {
        userId: admin.userId,
        username: admin.username,
        avatar: admin.avatar,
        permissions: admin.permissions,
        addedBy: admin.addedBy,
        addedAt: admin.addedAt,
      },
    });
  } catch (error) {
    console.error('Add server admin error:', error);
    res.status(500).json({ error: 'Failed to add server admin' });
  }
});

/**
 * PUT /api/servers/:serverId/admins/:userId
 * Update server admin permissions
 */
router.put('/:serverId/admins/:userId', authenticateJWT, checkServerOwner, async (req, res) => {
  try {
    const { serverId, userId } = req.params;
    const { permissions } = req.body;
    const { userId: updatedBy, username: updatedByUsername } = req.user;

    if (!permissions || !Array.isArray(permissions)) {
      return res.status(400).json({ error: 'Permissions array is required' });
    }

    // Validate permissions
    const validPermissions = ['settings', 'guard', 'moderation', 'commands', 'economy', 'viewOnly'];
    const invalidPerms = permissions.filter((p) => !validPermissions.includes(p));
    if (invalidPerms.length > 0) {
      return res.status(400).json({ 
        error: 'Invalid permissions',
        invalid: invalidPerms,
      });
    }

    const admin = await ServerAdmin.findOne({ guildId: serverId, userId });

    if (!admin) {
      return res.status(404).json({ error: 'Admin not found' });
    }

    const oldPermissions = admin.permissions;
    admin.permissions = permissions;
    await admin.save();

    // Log to audit
    await AuditLog.create({
      guildId: serverId,
      userId: updatedBy,
      username: updatedByUsername,
      action: 'Admin Yetkileri Güncellendi',
      details: `${admin.username} (${userId}) yetkileri güncellendi. Eski: ${oldPermissions.join(', ')} → Yeni: ${permissions.join(', ')}`,
      category: 'admin',
      metadata: {
        targetUserId: userId,
        targetUsername: admin.username,
        oldPermissions,
        newPermissions: permissions,
      },
    });

    res.json({
      message: 'Admin permissions updated successfully',
      admin: {
        userId: admin.userId,
        username: admin.username,
        permissions: admin.permissions,
      },
    });
  } catch (error) {
    console.error('Update server admin error:', error);
    res.status(500).json({ error: 'Failed to update server admin' });
  }
});

/**
 * DELETE /api/servers/:serverId/admins/:userId
 * Remove server admin
 */
router.delete('/:serverId/admins/:userId', authenticateJWT, checkServerOwner, async (req, res) => {
  try {
    const { serverId, userId } = req.params;
    const { userId: removedBy, username: removedByUsername } = req.user;

    const admin = await ServerAdmin.findOneAndDelete({ guildId: serverId, userId });

    if (!admin) {
      return res.status(404).json({ error: 'Admin not found' });
    }

    // Log to audit
    await AuditLog.create({
      guildId: serverId,
      userId: removedBy,
      username: removedByUsername,
      action: 'Admin Kaldırıldı',
      details: `${admin.username} (${userId}) sunucu adminliğinden kaldırıldı.`,
      category: 'admin',
      metadata: {
        targetUserId: userId,
        targetUsername: admin.username,
        removedPermissions: admin.permissions,
      },
    });

    res.json({
      message: 'Admin removed successfully',
      removedAdmin: {
        userId: admin.userId,
        username: admin.username,
      },
    });
  } catch (error) {
    console.error('Remove server admin error:', error);
    res.status(500).json({ error: 'Failed to remove server admin' });
  }
});

export default router;
