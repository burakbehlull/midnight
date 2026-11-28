import express from 'express';
import { Admin } from '../../models/index.js';
import { 
  verifyToken, 
  authLimiter, 
  generateToken, 
  createAuditLog 
} from '../middleware/security.js';

const router = express.Router();

// POST /api/auth/login - Admin girişi
router.post('/login', authLimiter, async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ 
        error: 'Kullanıcı adı ve şifre gerekli.' 
      });
    }

    // Admin'i bul
    const admin = await Admin.findOne({ 
      username: username.toLowerCase().trim() 
    });

    if (!admin) {
      // Başarısız giriş denemesini logla (kullanıcı bulunamadı)
      await createAuditLog(
        { _id: null, username: username },
        'login_failed',
        { reason: 'User not found' },
        null,
        false,
        'Kullanıcı bulunamadı',
        req
      ).catch(() => {});

      return res.status(401).json({ 
        error: 'Kullanıcı adı veya şifre hatalı.' 
      });
    }

    // Hesap aktif mi?
    if (!admin.isActive) {
      await createAuditLog(
        admin,
        'login_failed',
        { reason: 'Account disabled' },
        null,
        false,
        'Hesap devre dışı',
        req
      );

      return res.status(403).json({ 
        error: 'Hesabınız devre dışı bırakılmış.' 
      });
    }

    // Şifre kontrolü
    const isPasswordValid = await admin.comparePassword(password);

    if (!isPasswordValid) {
      await createAuditLog(
        admin,
        'login_failed',
        { reason: 'Invalid password' },
        null,
        false,
        'Hatalı şifre',
        req
      );

      return res.status(401).json({ 
        error: 'Kullanıcı adı veya şifre hatalı.' 
      });
    }

    // Token oluştur
    const token = generateToken(admin);

    // Son giriş zamanını güncelle
    admin.lastLogin = new Date();
    await admin.save();

    // Başarılı giriş logla
    await createAuditLog(
      admin,
      'login',
      { method: 'password' },
      null,
      true,
      null,
      req
    );

    // Şifre olmadan admin bilgilerini dön
    res.json({
      success: true,
      token,
      admin: admin.toSafeObject()
    });

  } catch (error) {
    console.error('[Login Error]', error);
    res.status(500).json({ 
      error: 'Giriş yapılırken bir hata oluştu.' 
    });
  }
});

// GET /api/auth/verify - Token doğrulama
router.get('/verify', verifyToken, async (req, res) => {
  try {
    res.json({
      success: true,
      admin: req.admin.toSafeObject()
    });
  } catch (error) {
    console.error('[Verify Error]', error);
    res.status(500).json({ 
      error: 'Token doğrulama hatası.' 
    });
  }
});

// POST /api/auth/logout - Çıkış (audit log için)
router.post('/logout', verifyToken, async (req, res) => {
  try {
    // Çıkış logla
    await createAuditLog(
      req.admin,
      'logout',
      {},
      null,
      true,
      null,
      req
    );

    res.json({
      success: true,
      message: 'Başarıyla çıkış yapıldı.'
    });
  } catch (error) {
    console.error('[Logout Error]', error);
    res.status(500).json({ 
      error: 'Çıkış yapılırken bir hata oluştu.' 
    });
  }
});

// GET /api/auth/me - Mevcut kullanıcı bilgisi
router.get('/me', verifyToken, async (req, res) => {
  try {
    res.json({
      success: true,
      admin: req.admin.toSafeObject()
    });
  } catch (error) {
    console.error('[Me Error]', error);
    res.status(500).json({ 
      error: 'Kullanıcı bilgisi alınamadı.' 
    });
  }
});

export default router;
