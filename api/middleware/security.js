import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
import { Admin, AuditLog } from '../../models/index.js';

// CORS Middleware - Sadece izin verilen origin'lerden isteklere izin ver
export const corsMiddleware = (req, res, next) => {
  const allowedOrigins = process.env.ALLOWED_ORIGINS 
    ? process.env.ALLOWED_ORIGINS.split(',').map(origin => origin.trim())
    : ['http://localhost:8000', 'http://localhost:3000'];

  const origin = req.headers.origin;

  if (allowedOrigins.includes(origin) || allowedOrigins.includes('*')) {
    res.setHeader('Access-Control-Allow-Origin', origin || '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, PATCH, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('Access-Control-Allow-Credentials', 'true');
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
  max: 100, // 15 dakikada maksimum 100 istek
  message: { error: 'Çok fazla istek gönderildi. Lütfen daha sonra tekrar deneyin.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// Auth endpoint'leri için daha sıkı limit
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 dakika
  max: 5, // 15 dakikada maksimum 5 login denemesi
  message: { error: 'Çok fazla giriş denemesi. Lütfen 15 dakika sonra tekrar deneyin.' },
  skipSuccessfulRequests: true, // Başarılı istekleri sayma
});

// JWT Token Doğrulama Middleware
export const verifyToken = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1]; // "Bearer TOKEN"

    if (!token) {
      return res.status(401).json({ error: 'Token bulunamadı. Lütfen giriş yapın.' });
    }

    const jwtSecret = process.env.JWT_SECRET || 'your-secret-key-change-this';
    const decoded = jwt.verify(token, jwtSecret);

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
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token süresi dolmuş. Lütfen tekrar giriş yapın.' });
    }
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ error: 'Geçersiz token.' });
    }
    return res.status(500).json({ error: 'Token doğrulama hatası.' });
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
  const jwtSecret = process.env.JWT_SECRET || 'your-secret-key-change-this';
  return jwt.sign(
    { 
      id: admin._id, 
      username: admin.username, 
      role: admin.role 
    },
    jwtSecret,
    { expiresIn: '7d' } // 7 gün geçerli
  );
};
