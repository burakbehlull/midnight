import jwt from 'jsonwebtoken';

// SECURITY FIX: JWT Secret validation for User Dashboard
const JWT_SECRET_USER = process.env.JWT_SECRET_USER?.trim();

console.log('🔍 DEBUG - JWT_SECRET_USER (auth.js):');
console.log('  Raw value:', process.env.JWT_SECRET_USER);
console.log('  After trim:', JWT_SECRET_USER);
console.log('  Length:', JWT_SECRET_USER ? JWT_SECRET_USER.length : 0);
console.log('  Is 32+ chars:', JWT_SECRET_USER ? JWT_SECRET_USER.length >= 32 : false);

if (!JWT_SECRET_USER) {
  throw new Error('JWT_SECRET_USER is required in .env file for User Dashboard');
}

// Minimum 16 karakter gerekli, 32+ önerilir
if (JWT_SECRET_USER && JWT_SECRET_USER.length < 16) {
  throw new Error('JWT_SECRET_USER must be at least 16 characters long');
}

// 32 karakterden kısa ise uyarı ver ama çalışmaya devam et
if (JWT_SECRET_USER && JWT_SECRET_USER.length < 32) {
  console.warn('⚠️  WARNING: JWT_SECRET_USER should be at least 32 characters for better security');
  console.warn(`⚠️  Current length: ${JWT_SECRET_USER.length} characters`);
}

/**
 * JWT Authentication Middleware
 * Verifies JWT token from Authorization header (User Dashboard - OAuth)
 */
export function authenticateJWT(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    return res.status(401).json({ error: 'Authorization header is required' });
  }

  const token = authHeader.split(' ')[1]; // Bearer <token>

  if (!token) {
    return res.status(401).json({ error: 'Token is required' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET_USER);
    
    // Validate required fields
    if (!decoded.userId) {
      return res.status(403).json({ error: 'Invalid token payload' });
    }
    
    req.user = decoded;
    next();
  } catch (error) {
    // SECURITY FIX: Generic error messages, log error internally
    console.error('[Security] JWT Auth error:', error.message);
    
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ 
        error: 'Token expired',
        expired: true,
      });
    }
    
    return res.status(403).json({ error: 'Invalid token' });
  }
}

/**
 * Server Admin Middleware
 * Verifies user has admin permissions in a specific server
 * Used for User Dashboard (OAuth login)
 */
export async function requireServerAdmin(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  const serverId = req.params.serverId || req.params.guildId || req.params.id;
  
  if (!serverId) {
    return res.status(400).json({ error: 'Server ID is required' });
  }

  // SECURITY FIX: Validate serverId format (Discord snowflake)
  if (!/^\d{17,19}$/.test(serverId)) {
    return res.status(400).json({ error: 'Invalid server ID format' });
  }

  const client = req.app.get('discordClient');
  
  if (!client || !client.isReady()) {
    return res.status(503).json({ error: 'Discord bot is not ready' });
  }

  try {
    const guild = client.guilds.cache.get(serverId);
    
    if (!guild) {
      return res.status(404).json({ error: 'Server not found' });
    }

    // SECURITY FIX: Fetch member first, then check permissions
    const member = await guild.members.fetch(req.user.userId).catch(() => null);
    
    if (!member) {
      return res.status(403).json({ 
        error: 'Access denied',
        message: 'You are not a member of this server',
      });
    }

    // Check if user is guild owner OR has administrator permission
    const isOwner = guild.ownerId === req.user.userId;
    const isAdmin = member.permissions.has('Administrator');

    if (!isOwner && !isAdmin) {
      return res.status(403).json({ 
        error: 'Access denied',
        message: 'You need Administrator permission in this server',
      });
    }

    req.guild = guild;
    req.member = member;
    req.isOwner = isOwner;
    next();
  } catch (error) {
    // SECURITY FIX: Don't expose internal error details
    console.error('[Security] Server admin check error:', error.message);
    return res.status(500).json({ error: 'Failed to verify permissions' });
  }
}

/**
 * Optional JWT Authentication
 * Adds user to request if token is valid, but doesn't block if missing
 */
export function optionalAuth(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    return next();
  }

  const token = authHeader.split(' ')[1];

  if (!token) {
    return next();
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET_USER);
    req.user = decoded;
  } catch (error) {
    // Token invalid but we don't block
    console.warn('Optional auth token invalid:', error.message);
  }

  next();
}
