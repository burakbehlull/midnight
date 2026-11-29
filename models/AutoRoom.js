import mongoose from 'mongoose';

const autoRoomSchema = new mongoose.Schema({
  guildId: {
    type: String,
    required: true,
    unique: true
  },
  enabled: {
    type: Boolean,
    default: false
  },
  categoryId: {
    type: String,
    default: null
  },
  roomPrefix: {
    type: String,
    default: '🏠'
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Update timestamp on save
autoRoomSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

export default mongoose.model('AutoRoom', autoRoomSchema);
