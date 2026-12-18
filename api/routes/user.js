import express from 'express';
import axios from 'axios';
import http from 'http';
import https from 'https';
import Economy from '../../models/Economy.js';
import { authenticateJWT } from '../middleware/auth.js';

const router = express.Router();

const DISCORD_API = 'https://discord.com/api/v10';

// HTTP Agent with keep-alive for better performance
const httpAgent = new http.Agent({
  keepAlive: true,
  keepAliveMsecs: 30000,
  maxSockets: 50,
});

const httpsAgent = new https.Agent({
  keepAlive: true,
  keepAliveMsecs: 30000,
  maxSockets: 50,
});

// Axios instance with optimized config
const discordApi = axios.create({
  baseURL: DISCORD_API,
  timeout: 5000,
  httpAgent,
  httpsAgent,
  maxRedirects: 5,
  validateStatus: (status) => status < 500,
});

// Cache for user guilds (10 minutes TTL - longer cache for better performance)
const guildsCache = new Map();
const CACHE_TTL = 10 * 60 * 1000; // 10 minutes

function getCachedGuilds(userId) {
  const cached = guildsCache.get(userId);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.data;
  }
  return null;
}

function setCachedGuilds(userId, data) {
  guildsCache.set(userId, {
    data,
    timestamp: Date.now(),
  });
}

// Clean cache every 10 minutes
setInterval(() => {
  const now = Date.now();
  for (const [userId, cached] of guildsCache.entries()) {
    if (now - cached.timestamp > CACHE_TTL) {
      guildsCache.delete(userId);
    }
  }
}, 10 * 60 * 1000);

/**
 * GET /api/user/profile
 * Get current user profile
 */
router.get('/profile', authenticateJWT, async (req, res) => {
  try {
    const { userId, username, discriminator, avatar } = req.user;

    // Get user's economy data
    const economy = await Economy.findOne({ userId });

    res.json({
      id: userId,
      username,
      discriminator,
      avatar,
      avatarUrl: avatar
        ? `https://cdn.discordapp.com/avatars/${userId}/${avatar}.${avatar.startsWith('a_') ? 'gif' : 'png'}`
        : `https://cdn.discordapp.com/embed/avatars/${parseInt(discriminator) % 5}.png`,
      coins: economy?.money || 0,
      cookies: economy?.cookies || 0,
      hearts: economy?.hearts || 0,
      level: economy?.level || 0,
      xp: economy?.xp || 0,
      rank: economy?.rank || 0,
    });
  } catch (error) {
    console.error('Get user profile error:', error);
    res.status(500).json({ error: 'Failed to get user profile' });
  }
});

/**
 * GET /api/user/servers
 * Get user's servers where they are admin/owner and bot is present
 */
router.get('/servers', authenticateJWT, async (req, res) => {
  try {
    const { userId } = req.user;
    const client = req.app.get('discordClient');

    if (!client || !client.isReady()) {
      console.error('Discord bot is not ready');
      return res.status(503).json({ error: 'Discord bot is not ready' });
    }

    // Check cache first
    const cached = getCachedGuilds(userId);
    if (cached) {
      console.log('Returning cached servers for user:', userId);
      return res.json(cached);
    }

    console.log('Fetching fresh servers for user:', userId);

    // SECURITY FIX: Don't use Discord API directly
    // Use bot's guild cache instead - bot already knows all guilds
    const adminGuilds = [];

    for (const [guildId, guild] of client.guilds.cache) {
      try {
        // Try to fetch member
        const member = await guild.members.fetch(userId).catch(() => null);
        
        if (!member) continue; // User not in this guild
        
        // Check if user is owner or has admin permission
        const isOwner = guild.ownerId === userId;
        const isAdmin = member.permissions.has('Administrator');
        
        if (isOwner || isAdmin) {
          adminGuilds.push({
            id: guild.id,
            name: guild.name,
            icon: guild.icon,
            iconUrl: guild.icon
              ? `https://cdn.discordapp.com/icons/${guild.id}/${guild.icon}.${guild.icon.startsWith('a_') ? 'gif' : 'png'}`
              : null,
            owner: isOwner,
            permissions: member.permissions.bitfield.toString(),
            memberCount: guild.memberCount || 0,
            features: guild.features || [],
          });
        }
      } catch (error) {
        // Skip guilds that fail (likely bot doesn't have access)
        console.warn(`Failed to check guild ${guildId}:`, error.message);
        continue;
      }
    }

    const result = {
      servers: adminGuilds,
      count: adminGuilds.length,
    };

    // Cache the result
    setCachedGuilds(userId, result);
    console.log('Cached servers for user:', userId, '- Count:', adminGuilds.length);

    res.json(result);
  } catch (error) {
    console.error('Get user servers error:', error);
    
    res.status(500).json({ 
      error: 'Failed to get user servers',
      details: error.message,
    });
  }
});

/**
 * GET /api/user/economy
 * Get user's total economy (all guilds)
 */
router.get('/economy', authenticateJWT, async (req, res) => {
  try {
    const { userId } = req.user;

    // Get all economy records for this user
    const economies = await Economy.find({ userId });

    // Calculate total balance
    const totalCoins = economies.reduce((sum, eco) => sum + (eco.money || 0), 0);
    const totalCookies = economies.reduce((sum, eco) => sum + (eco.cookies || 0), 0);
    const totalHearts = economies.reduce((sum, eco) => sum + (eco.hearts || 0), 0);

    // Find highest level
    const highestLevel = economies.reduce(
      (max, eco) => Math.max(max, eco.level || 0),
      0
    );

    res.json({
      userId,
      totalCoins,
      totalCookies,
      totalHearts,
      highestLevel,
      servers: economies.length,
      breakdown: economies.map((eco) => ({
        guildId: eco.guildId,
        money: eco.money || 0,
        cookies: eco.cookies || 0,
        hearts: eco.hearts || 0,
        level: eco.level || 0,
        xp: eco.xp || 0,
      })),
    });
  } catch (error) {
    console.error('Get user economy error:', error);
    res.status(500).json({ error: 'Failed to get user economy' });
  }
});

/**
 * GET /api/user/stats
 * Get user's global stats
 */
router.get('/stats', authenticateJWT, async (req, res) => {
  try {
    const { userId } = req.user;
    const client = req.app.get('discordClient');

    // Count servers where user is member and bot is present
    let serverCount = 0;
    if (client?.guilds) {
      client.guilds.cache.forEach((guild) => {
        if (guild.members.cache.has(userId)) {
          serverCount++;
        }
      });
    }

    // Get economy stats
    const economies = await Economy.find({ userId });
    const totalCoins = economies.reduce(
      (sum, eco) => sum + (eco.money || 0),
      0
    );

    res.json({
      userId,
      serverCount,
      totalCoins,
      economyServers: economies.length,
    });
  } catch (error) {
    console.error('Get user stats error:', error);
    res.status(500).json({ error: 'Failed to get user stats' });
  }
});

/**
 * POST /api/user/servers/refresh
 * Clear server cache and force fresh data
 */
router.post('/servers/refresh', authenticateJWT, async (req, res) => {
  try {
    const { userId } = req.user;
    
    // Clear cache for this user
    guildsCache.delete(userId);
    
    res.json({ 
      success: true, 
      message: 'Cache cleared. Next request will fetch fresh data.' 
    });
  } catch (error) {
    console.error('Clear cache error:', error);
    res.status(500).json({ error: 'Failed to clear cache' });
  }
});

export default router;
