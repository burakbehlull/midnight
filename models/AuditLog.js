import mongoose from 'mongoose';

const auditLogSchema = new mongoose.Schema({
  admin: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Admin',
    required: true
  },
  adminUsername: {
    type: String,
    required: true
  },
  action: {
    type: String,
    required: true,
    enum: [
      // Auth actions
      'login',
      'logout',
      'login_failed',
      
      // Admin management
      'admin_created',
      'admin_deleted',
      'admin_updated',
      'admin_role_changed',
      'admin_activated',
      'admin_deactivated',
      
      // Data access
      'economy_viewed',
      'economy_updated',
      'economy_deleted',
      'custom_command_created',
      'custom_command_updated',
      'custom_command_deleted',
      
      // Settings
      'settings_updated',
      
      // Other
      'unauthorized_access_attempt'
    ]
  },
  details: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },
  targetAdmin: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Admin',
    default: null
  },
  targetAdminUsername: {
    type: String,
    default: null
  },
  ip: {
    type: String,
    default: null
  },
  userAgent: {
    type: String,
    default: null
  },
  success: {
    type: Boolean,
    default: true
  },
  errorMessage: {
    type: String,
    default: null
  },
  timestamp: {
    type: Date,
    default: Date.now
  }
});

// Index for faster queries
auditLogSchema.index({ admin: 1, timestamp: -1 });
auditLogSchema.index({ action: 1, timestamp: -1 });
auditLogSchema.index({ timestamp: -1 });

export default mongoose.model('AuditLog', auditLogSchema);
