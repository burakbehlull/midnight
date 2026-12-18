import jwt from 'jsonwebtoken';
import rateLimit, { ipKeyGenerator } from 'express-rate-limit';
import mongoSanitize from 'express-mongo-sanitize';
import { Admin, AuditLog } from '../../models/index.js';

// JWT Secret validation - Admin API için
const JWT_SECRET_ADMIN = process.env.JWT_SECRET_ADMIN?.trim();

console.log('🔍 DEBUG - JWT_SECRET_ADMIN:');
console.log('  Raw value:', process.env.JWT_SECRET_ADMIN);
console.log('  After trim:', JWT_SECRET_ADMIN);
console.log('  Length:', JWT_SECRET_ADMIN ? JWT_SECRET_ADMIN.length : 0);
console.log('  Is 32+ chars:', JWT_SECRET_ADMIN ? JWT_SECRET_ADMIN.length >= 32 : false);

if (!JWT_SECRET_ADMIN) {
  throw new Error('JWT_SECRET_ADMIN is required in .env file for Admin API');
}

// Minimum 16 karakter gerekli, 32+ önerilir
if (JWT_SECRET_ADMIN && JWT_SECRET_ADMIN.length < 16) {
  throw new Error('JWT_SECRET_ADMIN must be at least 16 characters long');
}

// 32 karakterden kısa ise uyarı ver ama çalışmaya devam et
if (JWT_SECRET_ADMIN && JWT_SECRET_ADMIN.length < 32) {
  console.warn('⚠️  WARNING: JWT_SECRET_ADMIN should be at least 32 characters for better security');
  console.warn(`⚠️  Current length: ${JWT_SECRET_ADMIN.length} characters`);
  console.warn('⚠️  Consider using a longer secret in production');
}

// CORS Middleware - User Dashboard ve Admin Dashboard için ayrı origin kontrolü
export const corsMiddleware = (req, res, next) => {
  // User Dashboard ve Admin Dashboard origin'leri
  const userDashboardOrigin = process.env.USER_DASHBOARD_ORIGIN || 'https://miguelitybot.vercel.app';
  const adminDashboardOrigin = process.env.ADMIN_DASHBOARD_ORIGIN || 'http://localhost:8000';
  
  // Tüm izin verilen origin'ler
  const allowedOrigins = process.env.ALLOWED_ORIGINS 
    ? process.env.ALLOWED_ORIGINS.split(',').map(origin => origin.trim())
    : [userDashboardOrigin, adminDashboardOrigin, 'http://localhost:3000'];

  const origin = req.headers.origin;
  const isUserDashboard = origin === userDashboardOrigin;
  const isAdminDashboard = origin === adminDashboardOrigin;

  // Log incoming requests for debugging
  if (process.env.NODE_ENV !== 'production') {
    console.log(`[CORS] Request from: ${origin || 'no-origin'} → ${req.method} ${req.originalUrl}`);
  }

  // SECURITY FIX: Wildcard (*) kaldırıldı, sadece bilinen origin'lere izin
  if (origin && allowedOrigins.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, PATCH, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    
    // Origin tipini req'e ekle (middleware'ler için)
    req.dashboardType = isUserDashboard ? 'user' : (isAdminDashboard ? 'admin' : 'unknown');
  } else if (process.env.NODE_ENV !== 'production') {
    // Development mode: Allow all origins for testing
    res.setHeader('Access-Control-Allow-Origin', origin || '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, PATCH, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    req.dashboardType = 'dev';
  } else {
    // Production: Reject unknown origins
    console.warn(`[Security] Rejected CORS request from unknown origin: ${origin}`);
    req.dashboardType = 'blocked';
  }

  // Handle preflight
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  next();
};

// Rate Limiting - DDoS koruması
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 dakika
  max: 500, // 15 dakikada maksimum 500 istek
  message: { error: 'Çok fazla istek gönderildi. Lütfen daha sonra tekrar deneyin.' },
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req, res) => {
    // SECURITY FIX: IPv6-safe key generation using official helper
    const user = req.admin?.username || req.user?.userId;
    if (user) return `user:${user}`;
    
    // Use official ipKeyGenerator for IPv6 safety
    return ipKeyGenerator(req, res);
  },
  skip: (req) => {
    // Sadece health check endpoint'leri skip et
    return req.originalUrl === '/api/health' || req.originalUrl === '/api/guard/health';
  },
});

// Guard API için özel rate limit (daha düşük limit)
export const guardApiLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 dakika
  max: 100, // 1 dakikada 100 istek
  message: { error: 'Guard API: Çok fazla istek. Lütfen bekleyin.' },
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req, res) => {
    // IPv6-safe key generation
    const user = req.admin?.username || req.user?.userId;
    if (user) return `guard-user:${user}`;
    return ipKeyGenerator(req, res);
  },
});

// Auth endpoint'leri için daha sıkı limit
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 dakika
  max: 5, // 15 dakikada maksimum 5 login denemesi
  message: { error: 'Çok fazla giriş denemesi. Lütfen 15 dakika sonra tekrar deneyin.' },
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: ipKeyGenerator, // Use helper directly for auth
});

// JWT Token Doğrulama Middleware
export const verifyToken = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1]; // "Bearer TOKEN"

    if (!token) {
      return res.status(401).json({ error: 'Token bulunamadı. Lütfen giriş yapın.' });
    }

    const decoded = jwt.verify(token, JWT_SECRET_ADMIN);

    // Admin'i veritabanından kontrol et
    const admin = await Admin.findById(decoded.id).select('-password');
    
    if (!admin) {
      return res.status(401).json({ error: 'Geçersiz token. Kullanıcı bulunamadı.' });
    }

    if (!admin.isActive) {
      return res.status(403).json({ error: 'Hesabınız devre dışı bırakılmış.' });
    }

    // Admin bilgilerini request'e ekle
    req.admin = admin;
    next();
  } catch (error) {
    // SECURITY FIX: Generic error messages, no stack trace
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token süresi dolmuş. Lütfen tekrar giriş yapın.' });
    }
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ error: 'Geçersiz token.' });
    }
    
    // Log error but don't expose details to client
    console.error('[Security] Token verification error:', error.message);
    return res.status(401).json({ error: 'Token doğrulama hatası.' });
  }
};

// Role kontrolü - Sadece superadmin erişebilir
export const requireSuperAdmin = (req, res, next) => {
  if (req.admin.role !== 'superadmin') {
    // Yetkisiz erişim denemesini logla
    AuditLog.create({
      admin: req.admin._id,
      adminUsername: req.admin.username,
      action: 'unauthorized_access_attempt',
      details: { 
        endpoint: req.originalUrl,
        method: req.method,
        requiredRole: 'superadmin',
        userRole: req.admin.role
      },
      ip: req.ip,
      userAgent: req.headers['user-agent'],
      success: false
    }).catch(err => console.error('Audit log error:', err));

    return res.status(403).json({ 
      error: 'Bu işlem için superadmin yetkisi gerekli.' 
    });
  }
  next();
};

// IP Whitelist (Opsiyonel) - Sadece belirli IP'lerden erişim
export const ipWhitelist = (req, res, next) => {
  const allowedIPs = process.env.ALLOWED_IPS 
    ? process.env.ALLOWED_IPS.split(',').map(ip => ip.trim())
    : [];

  // Whitelist boşsa veya * varsa tüm IP'lere izin ver
  if (allowedIPs.length === 0 || allowedIPs.includes('*')) {
    return next();
  }

  const clientIP = req.ip || req.connection.remoteAddress;

  if (!allowedIPs.includes(clientIP)) {
    console.warn(`[Security] Blocked IP: ${clientIP}`);
    return res.status(403).json({ 
      error: 'Bu IP adresinden erişim izni yok.' 
    });
  }

  next();
};

// Audit Log Helper - Tüm önemli işlemleri logla
export const createAuditLog = async (admin, action, details = {}, targetAdmin = null, success = true, errorMessage = null, req = null) => {
  try {
    await AuditLog.create({
      admin: admin._id,
      adminUsername: admin.username,
      action,
      details,
      targetAdmin: targetAdmin?._id || null,
      targetAdminUsername: targetAdmin?.username || null,
      ip: req?.ip || null,
      userAgent: req?.headers['user-agent'] || null,
      success,
      errorMessage
    });
  } catch (error) {
    console.error('[Audit Log Error]', error);
  }
};

// Token oluşturma helper
export const generateToken = (admin) => {
  // SECURITY FIX: Daha kısa token süresi (1 saatten 30 dakikaya)
  return jwt.sign(
    { 
      id: admin._id, 
      username: admin.username, 
      role: admin.role 
    },
    JWT_SECRET_ADMIN,
    { expiresIn: '30m' } // 30 dakika (7 günden kısaltıldı)
  );
};

// NoSQL Injection koruması - Input sanitization
export const sanitizeInput = (data) => {
  if (typeof data === 'string') {
    // Remove potential MongoDB operators
    return data.replace(/[${}]/g, '');
  }
  if (typeof data === 'object' && data !== null) {
    const sanitized = {};
    for (const key in data) {
      if (key.startsWith('$')) continue; // Skip MongoDB operators
      sanitized[key] = sanitizeInput(data[key]);
    }
    return sanitized;
  }
  return data;
};

// Input validation helper
export const validateObjectId = (id) => {
  return /^[0-9a-fA-F]{24}$/.test(id);
};

// XSS Protection helper
export const sanitizeString = (str) => {
  if (typeof str !== 'string') return str;
  return str
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;');
};
