const mongoose = require('mongoose');

const deviceSchema = new mongoose.Schema({
  deviceId: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  deviceName: {
    type: String,
    required: true,
    trim: true
  },
  status: {
    type: String,
    enum: ['connecting', 'connected', 'disconnected', 'error'],
    default: 'connecting'
  },
  phoneNumber: {
    type: String,
    trim: true
  },
  profileName: {
    type: String,
    trim: true
  },
  profilePicture: {
    type: String
  },
  qrCode: {
    type: String
  },
  lastSeen: {
    type: Date,
    default: Date.now
  },
  connectionInfo: {
    platform: String,
    browser: String,
    version: String
  },
  settings: {
    autoReply: {
      enabled: { type: Boolean, default: false },
      message: { type: String, default: '' }
    },
    workingHours: {
      enabled: { type: Boolean, default: false },
      startTime: String,
      endTime: String,
      timezone: { type: String, default: 'UTC' }
    }
  },
  statistics: {
    totalMessages: { type: Number, default: 0 },
    messagesSent: { type: Number, default: 0 },
    messagesReceived: { type: Number, default: 0 },
    lastMessageAt: Date
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for better performance
deviceSchema.index({ deviceId: 1 });
deviceSchema.index({ status: 1 });
deviceSchema.index({ lastSeen: -1 });
deviceSchema.index({ isActive: 1 });

// Virtual for connection status
deviceSchema.virtual('isConnected').get(function() {
  return this.status === 'connected';
});

// Virtual for uptime
deviceSchema.virtual('uptime').get(function() {
  if (this.status === 'connected' && this.lastSeen) {
    return Date.now() - this.lastSeen.getTime();
  }
  return 0;
});

// Pre-save middleware
deviceSchema.pre('save', function(next) {
  if (this.isModified('status') && this.status === 'connected') {
    this.lastSeen = new Date();
  }
  next();
});

// Static methods
deviceSchema.statics.findByDeviceId = function(deviceId) {
  return this.findOne({ deviceId, isActive: true });
};

deviceSchema.statics.findConnectedDevices = function() {
  return this.find({ status: 'connected', isActive: true });
};

deviceSchema.statics.getDeviceStats = function() {
  return this.aggregate([
    { $match: { isActive: true } },
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 }
      }
    }
  ]);
};

// Instance methods
deviceSchema.methods.updateStatus = function(status) {
  this.status = status;
  if (status === 'connected') {
    this.lastSeen = new Date();
  }
  return this.save();
};

deviceSchema.methods.incrementMessageCount = function(type = 'received') {
  this.statistics.totalMessages += 1;
  if (type === 'sent') {
    this.statistics.messagesSent += 1;
  } else {
    this.statistics.messagesReceived += 1;
  }
  this.statistics.lastMessageAt = new Date();
  return this.save();
};

module.exports = mongoose.model('Device', deviceSchema);

