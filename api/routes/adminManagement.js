import express from 'express';
import { Admin } from '../../models/index.js';
import { 
  verifyToken, 
  requireSuperAdmin, 
  createAuditLog 
} from '../middleware/security.js';

const router = express.Router();

// Tüm route'lar superadmin gerektiriyor
router.use(verifyToken);
router.use(requireSuperAdmin);

// GET /api/admin-management/list - Tüm adminleri listele
router.get('/list', async (req, res) => {
  try {
    const admins = await Admin.find()
      .select('-password')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      admins
    });
  } catch (error) {
    console.error('[Admin List Error]', error);
    res.status(500).json({ 
      error: 'Admin listesi alınamadı.' 
    });
  }
});

// POST /api/admin-management/create - Yeni admin oluştur
router.post('/create', async (req, res) => {
  try {
    const { username, password, role } = req.body;

    // Validasyon
    if (!username || !password) {
      return res.status(400).json({ 
        error: 'Kullanıcı adı ve şifre gerekli.' 
      });
    }

    if (username.length < 3 || username.length > 30) {
      return res.status(400).json({ 
        error: 'Kullanıcı adı 3-30 karakter arasında olmalı.' 
      });
    }

    if (password.length < 6) {
      return res.status(400).json({ 
        error: 'Şifre en az 6 karakter olmalı.' 
      });
    }

    if (role && !['admin', 'superadmin'].includes(role)) {
      return res.status(400).json({ 
        error: 'Geçersiz rol. Sadece "admin" veya "superadmin" olabilir.' 
      });
    }

    // Kullanıcı adı kontrolü
    const existingAdmin = await Admin.findOne({ 
      username: username.toLowerCase().trim() 
    });

    if (existingAdmin) {
      return res.status(400).json({ 
        error: 'Bu kullanıcı adı zaten kullanılıyor.' 
      });
    }

    // Yeni admin oluştur
    const newAdmin = new Admin({
      username: username.toLowerCase().trim(),
      password,
      role: role || 'admin',
      createdBy: req.admin._id
    });

    await newAdmin.save();

    // Audit log
    await createAuditLog(
      req.admin,
      'admin_created',
      { 
        createdUsername: newAdmin.username,
        createdRole: newAdmin.role 
      },
      newAdmin,
      true,
      null,
      req
    );

    res.json({
      success: true,
      message: 'Admin başarıyla oluşturuldu.',
      admin: newAdmin.toSafeObject()
    });

  } catch (error) {
    console.error('[Admin Create Error]', error);
    res.status(500).json({ 
      error: 'Admin oluşturulurken bir hata oluştu.' 
    });
  }
});

// DELETE /api/admin-management/:id - Admin sil
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // Kendini silmeye çalışıyor mu?
    if (id === req.admin._id.toString()) {
      return res.status(400).json({ 
        error: 'Kendi hesabınızı silemezsiniz.' 
      });
    }

    const admin = await Admin.findById(id);

    if (!admin) {
      return res.status(404).json({ 
        error: 'Admin bulunamadı.' 
      });
    }

    // Başka bir superadmin'i silmeye çalışıyor mu?
    if (admin.role === 'superadmin') {
      return res.status(403).json({ 
        error: 'Superadmin hesapları silinemez.' 
      });
    }

    await Admin.findByIdAndDelete(id);

    // Audit log
    await createAuditLog(
      req.admin,
      'admin_deleted',
      { 
        deletedUsername: admin.username,
        deletedRole: admin.role 
      },
      admin,
      true,
      null,
      req
    );

    res.json({
      success: true,
      message: 'Admin başarıyla silindi.'
    });

  } catch (error) {
    console.error('[Admin Delete Error]', error);
    res.status(500).json({ 
      error: 'Admin silinirken bir hata oluştu.' 
    });
  }
});

// PATCH /api/admin-management/:id/role - Admin rolünü değiştir
router.patch('/:id/role', async (req, res) => {
  try {
    const { id } = req.params;
    const { role } = req.body;

    if (!role || !['admin', 'superadmin'].includes(role)) {
      return res.status(400).json({ 
        error: 'Geçersiz rol. Sadece "admin" veya "superadmin" olabilir.' 
      });
    }

    // Kendini değiştirmeye çalışıyor mu?
    if (id === req.admin._id.toString()) {
      return res.status(400).json({ 
        error: 'Kendi rolünüzü değiştiremezsiniz.' 
      });
    }

    const admin = await Admin.findById(id);

    if (!admin) {
      return res.status(404).json({ 
        error: 'Admin bulunamadı.' 
      });
    }

    const oldRole = admin.role;
    admin.role = role;
    await admin.save();

    // Audit log
    await createAuditLog(
      req.admin,
      'admin_role_changed',
      { 
        targetUsername: admin.username,
        oldRole,
        newRole: role 
      },
      admin,
      true,
      null,
      req
    );

    res.json({
      success: true,
      message: 'Admin rolü başarıyla güncellendi.',
      admin: admin.toSafeObject()
    });

  } catch (error) {
    console.error('[Admin Role Update Error]', error);
    res.status(500).json({ 
      error: 'Admin rolü güncellenirken bir hata oluştu.' 
    });
  }
});

// PATCH /api/admin-management/:id/toggle-active - Admin hesabını aktif/pasif yap
router.patch('/:id/toggle-active', async (req, res) => {
  try {
    const { id } = req.params;

    // Kendini değiştirmeye çalışıyor mu?
    if (id === req.admin._id.toString()) {
      return res.status(400).json({ 
        error: 'Kendi hesabınızı devre dışı bırakamazsınız.' 
      });
    }

    const admin = await Admin.findById(id);

    if (!admin) {
      return res.status(404).json({ 
        error: 'Admin bulunamadı.' 
      });
    }

    // Başka bir superadmin'i devre dışı bırakmaya çalışıyor mu?
    if (admin.role === 'superadmin') {
      return res.status(403).json({ 
        error: 'Superadmin hesapları devre dışı bırakılamaz.' 
      });
    }

    admin.isActive = !admin.isActive;
    await admin.save();

    // Audit log
    await createAuditLog(
      req.admin,
      admin.isActive ? 'admin_activated' : 'admin_deactivated',
      { 
        targetUsername: admin.username,
        newStatus: admin.isActive ? 'active' : 'inactive'
      },
      admin,
      true,
      null,
      req
    );

    res.json({
      success: true,
      message: `Admin hesabı ${admin.isActive ? 'aktif' : 'pasif'} hale getirildi.`,
      admin: admin.toSafeObject()
    });

  } catch (error) {
    console.error('[Admin Toggle Active Error]', error);
    res.status(500).json({ 
      error: 'Admin durumu güncellenirken bir hata oluştu.' 
    });
  }
});

// PATCH /api/admin-management/:id/password - Admin şifresini değiştir
router.patch('/:id/password', async (req, res) => {
  try {
    const { id } = req.params;
    const { newPassword } = req.body;

    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({ 
        error: 'Yeni şifre en az 6 karakter olmalı.' 
      });
    }

    const admin = await Admin.findById(id);

    if (!admin) {
      return res.status(404).json({ 
        error: 'Admin bulunamadı.' 
      });
    }

    admin.password = newPassword;
    await admin.save();

    // Audit log
    await createAuditLog(
      req.admin,
      'admin_updated',
      { 
        targetUsername: admin.username,
        field: 'password'
      },
      admin,
      true,
      null,
      req
    );

    res.json({
      success: true,
      message: 'Admin şifresi başarıyla güncellendi.'
    });

  } catch (error) {
    console.error('[Admin Password Update Error]', error);
    res.status(500).json({ 
      error: 'Şifre güncellenirken bir hata oluştu.' 
    });
  }
});

export default router;
