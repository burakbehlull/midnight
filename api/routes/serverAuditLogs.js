import express from 'express';
import AuditLog from '../../models/AuditLog.js';
import { authenticateJWT } from '../middleware/auth.js';
import { checkServerAccess } from '../middleware/permissions.js';

const router = express.Router();

/**
 * GET /api/servers/:serverId/audit-logs
 * Get server audit logs
 */
router.get('/:serverId/audit-logs', authenticateJWT, checkServerAccess, async (req, res) => {
  try {
    const { serverId } = req.params;
    const { 
      page = 1, 
      limit = 50, 
      category,
      startDate,
      endDate,
    } = req.query;

    const pageNum = parseInt(page);
    const limitNum = Math.min(parseInt(limit), 100); // Max 100 per page
    const skip = (pageNum - 1) * limitNum;

    // Build query
    const query = { guildId: serverId };

    if (category) {
      query.category = category;
    }

    if (startDate || endDate) {
      query.timestamp = {};
      if (startDate) {
        query.timestamp.$gte = new Date(startDate);
      }
      if (endDate) {
        query.timestamp.$lte = new Date(endDate);
      }
    }

    // Get logs
    const [logs, total] = await Promise.all([
      AuditLog.find(query)
        .sort({ timestamp: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      AuditLog.countDocuments(query),
    ]);

    res.json({
      logs: logs.map((log) => ({
        id: log._id,
        userId: log.userId,
        username: log.username,
        avatar: log.avatar,
        action: log.action,
        details: log.details,
        category: log.category,
        timestamp: log.timestamp,
        metadata: log.metadata,
      })),
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    console.error('Get audit logs error:', error);
    res.status(500).json({ error: 'Failed to get audit logs' });
  }
});

/**
 * GET /api/servers/:serverId/audit-logs/stats
 * Get audit log statistics
 */
router.get('/:serverId/audit-logs/stats', authenticateJWT, checkServerAccess, async (req, res) => {
  try {
    const { serverId } = req.params;
    const { days = 30 } = req.query;

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(days));

    // Get stats by category
    const categoryStats = await AuditLog.aggregate([
      {
        $match: {
          guildId: serverId,
          timestamp: { $gte: startDate },
        },
      },
      {
        $group: {
          _id: '$category',
          count: { $sum: 1 },
        },
      },
    ]);

    // Get top users
    const topUsers = await AuditLog.aggregate([
      {
        $match: {
          guildId: serverId,
          timestamp: { $gte: startDate },
        },
      },
      {
        $group: {
          _id: { userId: '$userId', username: '$username' },
          count: { $sum: 1 },
        },
      },
      {
        $sort: { count: -1 },
      },
      {
        $limit: 10,
      },
    ]);

    // Get total count
    const total = await AuditLog.countDocuments({
      guildId: serverId,
      timestamp: { $gte: startDate },
    });

    res.json({
      total,
      days: parseInt(days),
      byCategory: categoryStats.reduce((acc, stat) => {
        acc[stat._id] = stat.count;
        return acc;
      }, {}),
      topUsers: topUsers.map((user) => ({
        userId: user._id.userId,
        username: user._id.username,
        count: user.count,
      })),
    });
  } catch (error) {
    console.error('Get audit log stats error:', error);
    res.status(500).json({ error: 'Failed to get audit log stats' });
  }
});

export default router;
