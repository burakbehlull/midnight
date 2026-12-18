import express from 'express';
import axios from 'axios';
import jwt from 'jsonwebtoken';

const router = express.Router();

const DISCORD_API = 'https://discord.com/api/v10';
const CLIENT_ID = process.env.DISCORD_CLIENT_ID;
const CLIENT_SECRET = process.env.DISCORD_CLIENT_SECRET;
const REDIRECT_URI = process.env.DISCORD_REDIRECT_URI || 'http://localhost:3000/auth/callback';

// SECURITY: JWT Secret validation for User OAuth
const JWT_SECRET_USER = process.env.JWT_SECRET_USER?.trim();

console.log('🔍 DEBUG - JWT_SECRET_USER:');
console.log('  Raw value:', process.env.JWT_SECRET_USER);
console.log('  After trim:', JWT_SECRET_USER);
console.log('  Length:', JWT_SECRET_USER ? JWT_SECRET_USER.length : 0);
console.log('  Is 32+ chars:', JWT_SECRET_USER ? JWT_SECRET_USER.length >= 32 : false);

if (!JWT_SECRET_USER) {
  throw new Error('JWT_SECRET_USER is required in .env file for User OAuth');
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
 * POST /api/oauth/discord/callback
 * Discord OAuth2 callback handler
 */
router.post('/discord/callback', async (req, res) => {
  const { code } = req.body;

  console.log('OAuth callback received, code:', code?.substring(0, 10) + '...');

  if (!code) {
    console.error('No authorization code provided');
    return res.status(400).json({ error: 'Authorization code is required' });
  }

  try {
    console.log('Exchanging code for access token...');
    console.log('Using redirect URI:', REDIRECT_URI);
    
    // Exchange code for access token
    const tokenResponse = await axios.post(
      `${DISCORD_API}/oauth2/token`,
      new URLSearchParams({
        client_id: CLIENT_ID,
        client_secret: CLIENT_SECRET,
        grant_type: 'authorization_code',
        code: code,
        redirect_uri: REDIRECT_URI,
      }),
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
      }
    );

    const { access_token, refresh_token, expires_in } = tokenResponse.data;
    console.log('Access token received, expires in:', expires_in);

    // Get user info
    console.log('Fetching user info from Discord...');
    const userResponse = await axios.get(`${DISCORD_API}/users/@me`, {
      headers: {
        Authorization: `Bearer ${access_token}`,
      },
    });

    const user = userResponse.data;
    console.log('User authenticated:', user.username + '#' + user.discriminator);

    // SECURITY FIX: Don't store Discord tokens in JWT!
    // Store only user identification, not access tokens
    // Discord tokens should be stored securely in database or session
    const token = jwt.sign(
      {
        userId: user.id,
        username: user.username,
        discriminator: user.discriminator,
        avatar: user.avatar,
        // ❌ REMOVED: discordAccessToken - security risk
        // ❌ REMOVED: discordRefreshToken - security risk
      },
      JWT_SECRET_USER,
      { expiresIn: '24h' } // SECURITY FIX: Reduced from 7d to 24h
    );

    console.log('JWT token created (24h expiry)');

    // Return Discord tokens separately - client should store securely
    res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        discriminator: user.discriminator,
        avatar: user.avatar,
        email: user.email,
      },
      // Discord tokens returned separately for client-side secure storage
      discord: {
        accessToken: access_token,
        refreshToken: refresh_token,
        expiresIn: expires_in,
      },
    });
  } catch (error) {
    console.error('OAuth callback error:', error.response?.data || error.message);
    console.error('Full error:', error);
    
    res.status(500).json({
      error: 'Failed to authenticate with Discord',
      details: error.response?.data?.error_description || error.response?.data?.error || error.message,
    });
  }
});

/**
 * POST /api/oauth/discord/refresh
 * Refresh Discord access token
 */
router.post('/discord/refresh', async (req, res) => {
  const { refreshToken } = req.body;

  if (!refreshToken) {
    return res.status(400).json({ error: 'Refresh token is required' });
  }

  try {
    const tokenResponse = await axios.post(
      `${DISCORD_API}/oauth2/token`,
      new URLSearchParams({
        client_id: CLIENT_ID,
        client_secret: CLIENT_SECRET,
        grant_type: 'refresh_token',
        refresh_token: refreshToken,
      }),
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
      }
    );

    const { access_token, refresh_token, expires_in } = tokenResponse.data;

    res.json({
      accessToken: access_token,
      refreshToken: refresh_token,
      expiresIn: expires_in,
    });
  } catch (error) {
    console.error('Token refresh error:', error.response?.data || error.message);
    res.status(500).json({
      error: 'Failed to refresh token',
      details: error.response?.data?.error_description || error.message,
    });
  }
});

export default router;
