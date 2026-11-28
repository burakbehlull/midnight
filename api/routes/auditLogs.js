import express from 'express';
import { AuditLog, Admin } from '../../models/index.js';
import { verifyToken } from '../middleware/security.js';

const router = express.Router();

// Tüm route'lar auth gerektiriyor
router.use(verifyToken);

// GET /api/audit-logs - Audit log listesi (pagination + filter)
router.get('/', async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 50, 
      action, 
      admin, 
      startDate, 
      endDate,
      success 
    } = req.query;

    // Filter objesi oluştur
    const filter = {};

    if (action) {
      filter.action = action;
    }

    if (admin) {
      filter.admin = admin;
    }

    if (success !== undefined) {
      filter.success = success === 'true';
    }

    if (startDate || endDate) {
      filter.timestamp = {};
      if (startDate) {
        filter.timestamp.$gte = new Date(startDate);
      }
      if (endDate) {
        filter.timestamp.$lte = new Date(endDate);
      }
    }

    // Pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    // Query
    const [logs, total] = await Promise.all([
      AuditLog.find(filter)
        .populate('admin', 'username role')
        .populate('targetAdmin', 'username role')
        .sort({ timestamp: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      AuditLog.countDocuments(filter)
    ]);

    res.json({
      success: true,
      logs,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });

  } catch (error) {
    console.error('[Audit Logs List Error]', error);
    res.status(500).json({ 
      error: 'Audit logları alınamadı.' 
    });
  }
});

// GET /api/audit-logs/stats - Audit log istatistikleri
router.get('/stats', async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    const filter = {};
    if (startDate || endDate) {
      filter.timestamp = {};
      if (startDate) filter.timestamp.$gte = new Date(startDate);
      if (endDate) filter.timestamp.$lte = new Date(endDate);
    }

    const [
      totalLogs,
      loginAttempts,
      failedLogins,
      adminActions,
      dataModifications
    ] = await Promise.all([
      AuditLog.countDocuments(filter),
      AuditLog.countDocuments({ ...filter, action: 'login' }),
      AuditLog.countDocuments({ ...filter, action: 'login_failed' }),
      AuditLog.countDocuments({ 
        ...filter, 
        action: { 
          $in: ['admin_created', 'admin_deleted', 'admin_role_changed', 'admin_activated', 'admin_deactivated'] 
        } 
      }),
      AuditLog.countDocuments({ 
        ...filter, 
        action: { 
          $in: ['economy_updated', 'economy_deleted', 'custom_command_created', 'custom_command_updated', 'custom_command_deleted'] 
        } 
      })
    ]);

    // Son 7 günün login activity'si
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const dailyLogins = await AuditLog.aggregate([
      {
        $match: {
          action: 'login',
          timestamp: { $gte: sevenDaysAgo }
        }
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$timestamp' } },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // En aktif adminler
    const topAdmins = await AuditLog.aggregate([
      { $match: filter },
      {
        $group: {
          _id: '$admin',
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } },
      { $limit: 10 }
    ]);

    // Admin bilgilerini doldur
    const topAdminsWithDetails = await Promise.all(
      topAdmins.map(async (item) => {
        const admin = await Admin.findById(item._id).select('username role');
        return {
          admin: admin ? admin.toSafeObject() : null,
          count: item.count
        };
      })
    );

    // Action dağılımı
    const actionDistribution = await AuditLog.aggregate([
      { $match: filter },
      {
        $group: {
          _id: '$action',
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } }
    ]);

    res.json({
      success: true,
      stats: {
        totalLogs,
        loginAttempts,
        failedLogins,
        adminActions,
        dataModifications,
        dailyLogins,
        topAdmins: topAdminsWithDetails.filter(item => item.admin),
        actionDistribution
      }
    });

  } catch (error) {
    console.error('[Audit Stats Error]', error);
    res.status(500).json({ 
      error: 'İstatistikler alınamadı.' 
    });
  }
});

// GET /api/audit-logs/actions - Kullanılabilir action türleri
router.get('/actions', (req, res) => {
  const actions = [
    { value: 'login', label: 'Giriş' },
    { value: 'logout', label: 'Çıkış' },
    { value: 'login_failed', label: 'Başarısız Giriş' },
    { value: 'admin_created', label: 'Admin Oluşturuldu' },
    { value: 'admin_deleted', label: 'Admin Silindi' },
    { value: 'admin_updated', label: 'Admin Güncellendi' },
    { value: 'admin_role_changed', label: 'Admin Rolü Değişti' },
    { value: 'admin_activated', label: 'Admin Aktif Edildi' },
    { value: 'admin_deactivated', label: 'Admin Pasif Edildi' },
    { value: 'economy_viewed', label: 'Ekonomi Görüntülendi' },
    { value: 'economy_updated', label: 'Ekonomi Güncellendi' },
    { value: 'economy_deleted', label: 'Ekonomi Silindi' },
    { value: 'custom_command_created', label: 'Özel Komut Oluşturuldu' },
    { value: 'custom_command_updated', label: 'Özel Komut Güncellendi' },
    { value: 'custom_command_deleted', label: 'Özel Komut Silindi' },
    { value: 'settings_updated', label: 'Ayarlar Güncellendi' },
    { value: 'unauthorized_access_attempt', label: 'Yetkisiz Erişim Denemesi' }
  ];

  res.json({
    success: true,
    actions
  });
});

// GET /api/audit-logs/:id - Tek bir log detayı
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const log = await AuditLog.findById(id)
      .populate('admin', 'username role')
      .populate('targetAdmin', 'username role');

    if (!log) {
      return res.status(404).json({ 
        error: 'Log bulunamadı.' 
      });
    }

    res.json({
      success: true,
      log
    });

  } catch (error) {
    console.error('[Audit Log Detail Error]', error);
    res.status(500).json({ 
      error: 'Log detayı alınamadı.' 
    });
  }
});

export default router;
