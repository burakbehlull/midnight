import express from 'express';
import AutoRoom from '../../models/AutoRoom.js';

const router = express.Router();

// Get auto room settings for a guild
router.get('/guilds/:guildId/autoroom', async (req, res) => {
  try {
    const { guildId } = req.params;

    let settings = await AutoRoom.findOne({ guildId });
    
    if (!settings) {
      // Create default settings
      settings = await AutoRoom.create({
        guildId,
        enabled: false,
        categoryId: null,
        roomPrefix: '🏠'
      });
    }

    res.json({
      success: true,
      settings: {
        guildId: settings.guildId,
        enabled: settings.enabled,
        categoryId: settings.categoryId,
        roomPrefix: settings.roomPrefix,
        createdAt: settings.createdAt,
        updatedAt: settings.updatedAt
      }
    });
  } catch (error) {
    console.error('Error fetching auto room settings:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// Update auto room settings
router.put('/guilds/:guildId/autoroom', async (req, res) => {
  try {
    const { guildId } = req.params;
    const { enabled, categoryId, roomPrefix } = req.body;

    let settings = await AutoRoom.findOne({ guildId });

    if (!settings) {
      // Create new settings
      settings = await AutoRoom.create({
        guildId,
        enabled: enabled !== undefined ? enabled : false,
        categoryId: categoryId || null,
        roomPrefix: roomPrefix || '🏠'
      });
    } else {
      // Update existing settings
      if (enabled !== undefined) settings.enabled = enabled;
      if (categoryId !== undefined) settings.categoryId = categoryId || null;
      if (roomPrefix !== undefined) settings.roomPrefix = roomPrefix;
      
      await settings.save();
    }

    res.json({
      success: true,
      message: 'Otomatik oda ayarları güncellendi',
      settings: {
        guildId: settings.guildId,
        enabled: settings.enabled,
        categoryId: settings.categoryId,
        roomPrefix: settings.roomPrefix,
        updatedAt: settings.updatedAt
      }
    });
  } catch (error) {
    console.error('Error updating auto room settings:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// Toggle auto room (quick enable/disable)
router.patch('/guilds/:guildId/autoroom/toggle', async (req, res) => {
  try {
    const { guildId } = req.params;

    let settings = await AutoRoom.findOne({ guildId });

    if (!settings) {
      settings = await AutoRoom.create({
        guildId,
        enabled: true,
        categoryId: null,
        roomPrefix: '🏠'
      });
    } else {
      settings.enabled = !settings.enabled;
      await settings.save();
    }

    res.json({
      success: true,
      message: `Otomatik oda sistemi ${settings.enabled ? 'aktif' : 'deaktif'} edildi`,
      enabled: settings.enabled
    });
  } catch (error) {
    console.error('Error toggling auto room:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// Delete auto room settings
router.delete('/guilds/:guildId/autoroom', async (req, res) => {
  try {
    const { guildId } = req.params;

    await AutoRoom.deleteOne({ guildId });

    res.json({
      success: true,
      message: 'Otomatik oda ayarları silindi'
    });
  } catch (error) {
    console.error('Error deleting auto room settings:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

export default router;
