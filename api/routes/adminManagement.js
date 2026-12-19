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

/**
 * Panel Access Management (Admin View - All Guilds)
 */

// GET /api/admin-management/panel-access - Get all guilds panel access
router.get('/panel-access', async (req, res) => {
  try {
    const Settings = (await import('../../models/Settings.js')).default;
    const { GuildSettings } = await import('../../guard/models/index.js');
    
    // Get all guilds from client
    const client = req.app.get('discordClient');
    const guardClient = req.app.get('guardClient');
    
    if (!client) {
      return res.status(503).json({ error: 'Discord client not available' });
    }

    const guilds = Array.from(client.guilds.cache.values()).map(g => ({
      id: g.id,
      name: g.name,
      icon: g.iconURL({ size: 128 }),
      memberCount: g.memberCount
    }));

    // Get all settings
    const [modSettings, guardSettings] = await Promise.all([
      Settings.find({ panelAllowedUsers: { $exists: true, $ne: [] } }).lean(),
      GuildSettings.find({ guardPanelAllowedUsers: { $exists: true, $ne: [] } }).lean()
    ]);

    const modMap = new Map(modSettings.map(s => [s.guildId, s.panelAllowedUsers || []]));
    const guardMap = new Map(guardSettings.map(s => [s.guildId, s.guardPanelAllowedUsers || []]));

    const result = guilds.map(guild => ({
      guildId: guild.id,
      guildName: guild.name,
      guildIcon: guild.icon,
      memberCount: guild.memberCount,
      modPanelUsers: modMap.get(guild.id) || [],
      guardPanelUsers: guardMap.get(guild.id) || []
    }));

    res.json({ guilds: result });
  } catch (error) {
    console.error('Get panel access error:', error);
    res.status(500).json({ error: 'Failed to get panel access list' });
  }
});

// GET /api/admin-management/panel-access/:guildId - Get specific guild panel access
router.get('/panel-access/:guildId', async (req, res) => {
  try {
    const { guildId } = req.params;
    const Settings = (await import('../../models/Settings.js')).default;
    const { GuildSettings } = await import('../../guard/models/index.js');
    
    const client = req.app.get('discordClient');
    const guild = client?.guilds.cache.get(guildId);
    
    if (!guild) {
      return res.status(404).json({ error: 'Guild not found' });
    }

    const [modSettings, guardSettings] = await Promise.all([
      Settings.findOne({ guildId }),
      GuildSettings.findOne({ guildId })
    ]);

    res.json({
      guildId: guild.id,
      guildName: guild.name,
      guildIcon: guild.iconURL({ size: 128 }),
      ownerId: guild.ownerId,
      modPanelUsers: modSettings?.panelAllowedUsers || [],
      guardPanelUsers: guardSettings?.guardPanelAllowedUsers || []
    });
  } catch (error) {
    console.error('Get guild panel access error:', error);
    res.status(500).json({ error: 'Failed to get guild panel access' });
  }
});

// POST /api/admin-management/panel-access/:guildId/mod/add - Add user to mod panel (Admin)
router.post('/panel-access/:guildId/mod/add', async (req, res) => {
  try {
    const { guildId } = req.params;
    const { userId } = req.body;
    
    if (!userId || !/^\d{17,20}$/.test(userId)) {
      return res.status(400).json({ error: 'Invalid user ID' });
    }

    const Settings = (await import('../../models/Settings.js')).default;
    let settings = await Settings.findOne({ guildId });
    
    if (!settings) {
      settings = new Settings({ guildId, panelAllowedUsers: [] });
    }

    if (!settings.panelAllowedUsers) {
      settings.panelAllowedUsers = [];
    }

    if (settings.panelAllowedUsers.includes(userId)) {
      return res.status(400).json({ error: 'User already has panel access' });
    }

    settings.panelAllowedUsers.push(userId);
    await settings.save();

    // Audit log
    await createAuditLog(
      req.admin,
      'panel_access_added',
      { guildId, userId, panelType: 'mod' },
      null,
      true,
      null,
      req
    );

    res.json({
      message: 'User added to mod panel access',
      panelAllowedUsers: settings.panelAllowedUsers
    });
  } catch (error) {
    console.error('Add mod panel access error:', error);
    res.status(500).json({ error: 'Failed to add user' });
  }
});

// POST /api/admin-management/panel-access/:guildId/mod/remove - Remove user from mod panel (Admin)
router.post('/panel-access/:guildId/mod/remove', async (req, res) => {
  try {
    const { guildId } = req.params;
    const { userId } = req.body;

    const Settings = (await import('../../models/Settings.js')).default;
    const settings = await Settings.findOne({ guildId });

    if (!settings || !settings.panelAllowedUsers) {
      return res.status(404).json({ error: 'No panel access found' });
    }

    const index = settings.panelAllowedUsers.indexOf(userId);
    if (index === -1) {
      return res.status(404).json({ error: 'User not in panel access list' });
    }

    settings.panelAllowedUsers.splice(index, 1);
    await settings.save();

    // Audit log
    await createAuditLog(
      req.admin,
      'panel_access_removed',
      { guildId, userId, panelType: 'mod' },
      null,
      true,
      null,
      req
    );

    res.json({
      message: 'User removed from mod panel access',
      panelAllowedUsers: settings.panelAllowedUsers
    });
  } catch (error) {
    console.error('Remove mod panel access error:', error);
    res.status(500).json({ error: 'Failed to remove user' });
  }
});

// POST /api/admin-management/panel-access/:guildId/guard/add - Add user to guard panel (Admin)
router.post('/panel-access/:guildId/guard/add', async (req, res) => {
  try {
    const { guildId } = req.params;
    const { userId } = req.body;
    
    if (!userId || !/^\d{17,20}$/.test(userId)) {
      return res.status(400).json({ error: 'Invalid user ID' });
    }

    const { GuildSettings } = await import('../../guard/models/index.js');
    let settings = await GuildSettings.findOne({ guildId });
    
    if (!settings) {
      settings = new GuildSettings({ guildId, guardPanelAllowedUsers: [] });
    }

    if (!settings.guardPanelAllowedUsers) {
      settings.guardPanelAllowedUsers = [];
    }

    if (settings.guardPanelAllowedUsers.includes(userId)) {
      return res.status(400).json({ error: 'User already has guard panel access' });
    }

    settings.guardPanelAllowedUsers.push(userId);
    await settings.save();

    // Update guard cache
    const guardClient = req.app.get('guardClient');
    if (guardClient?.permissionsManager) {
      guardClient.permissionsManager.updateCache(guildId, settings);
    }

    // Audit log
    await createAuditLog(
      req.admin,
      'panel_access_added',
      { guildId, userId, panelType: 'guard' },
      null,
      true,
      null,
      req
    );

    res.json({
      message: 'User added to guard panel access',
      guardPanelAllowedUsers: settings.guardPanelAllowedUsers
    });
  } catch (error) {
    console.error('Add guard panel access error:', error);
    res.status(500).json({ error: 'Failed to add user' });
  }
});

// POST /api/admin-management/panel-access/:guildId/guard/remove - Remove user from guard panel (Admin)
router.post('/panel-access/:guildId/guard/remove', async (req, res) => {
  try {
    const { guildId } = req.params;
    const { userId } = req.body;

    const { GuildSettings } = await import('../../guard/models/index.js');
    const settings = await GuildSettings.findOne({ guildId });

    if (!settings || !settings.guardPanelAllowedUsers) {
      return res.status(404).json({ error: 'No guard panel access found' });
    }

    const index = settings.guardPanelAllowedUsers.indexOf(userId);
    if (index === -1) {
      return res.status(404).json({ error: 'User not in guard panel access list' });
    }

    settings.guardPanelAllowedUsers.splice(index, 1);
    await settings.save();

    // Update guard cache
    const guardClient = req.app.get('guardClient');
    if (guardClient?.permissionsManager) {
      guardClient.permissionsManager.updateCache(guildId, settings);
    }

    // Audit log
    await createAuditLog(
      req.admin,
      'panel_access_removed',
      { guildId, userId, panelType: 'guard' },
      null,
      true,
      null,
      req
    );

    res.json({
      message: 'User removed from guard panel access',
      guardPanelAllowedUsers: settings.guardPanelAllowedUsers
    });
  } catch (error) {
    console.error('Remove guard panel access error:', error);
    res.status(500).json({ error: 'Failed to remove user' });
  }
});

export default router;
