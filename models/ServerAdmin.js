import mongoose from 'mongoose';

const serverAdminSchema = new mongoose.Schema({
  guildId: {
    type: String,
    required: true,
    index: true,
  },
  userId: {
    type: String,
    required: true,
    index: true,
  },
  permissions: [{
    type: String,
    enum: ['settings', 'guard', 'moderation', 'commands', 'economy', 'viewOnly'],
  }],
  addedBy: {
    type: String,
    required: true,
  },
  addedAt: {
    type: Date,
    default: Date.now,
  },
  username: String,
  avatar: String,
}, {
  timestamps: true,
});

// Compound index for guild + user
serverAdminSchema.index({ guildId: 1, userId: 1 }, { unique: true });

const ServerAdmin = mongoose.model('ServerAdmin', serverAdminSchema);

export default ServerAdmin;
