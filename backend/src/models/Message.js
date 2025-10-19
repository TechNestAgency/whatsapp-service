const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  deviceId: {
    type: String,
    required: true,
    ref: 'Device'
  },
  messageId: {
    type: String,
    required: true,
    unique: true
  },
  from: {
    type: String,
    required: true
  },
  to: {
    type: String,
    required: true
  },
  content: {
    text: String,
    type: {
      type: String,
      enum: ['text', 'image', 'video', 'audio', 'document', 'location', 'contact'],
      default: 'text'
    },
    mediaUrl: String,
    fileName: String,
    fileSize: Number,
    mimeType: String,
    caption: String
  },
  direction: {
    type: String,
    enum: ['incoming', 'outgoing'],
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'sent', 'delivered', 'read', 'failed'],
    default: 'pending'
  },
  timestamp: {
    type: Date,
    required: true
  },
  metadata: {
    isGroup: { type: Boolean, default: false },
    groupId: String,
    groupName: String,
    participantCount: Number,
    isForwarded: { type: Boolean, default: false },
    forwardedFrom: String,
    replyTo: String,
    mentions: [String]
  },
  tags: [String],
  isRead: {
    type: Boolean,
    default: false
  },
  isArchived: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for better performance
messageSchema.index({ deviceId: 1, timestamp: -1 });
messageSchema.index({ from: 1, timestamp: -1 });
messageSchema.index({ to: 1, timestamp: -1 });
messageSchema.index({ messageId: 1 });
messageSchema.index({ status: 1 });
messageSchema.index({ direction: 1 });
messageSchema.index({ 'metadata.isGroup': 1 });

// Virtual for message age
messageSchema.virtual('age').get(function() {
  return Date.now() - this.timestamp.getTime();
});

// Virtual for formatted timestamp
messageSchema.virtual('formattedTime').get(function() {
  return this.timestamp.toLocaleString();
});

// Pre-save middleware
messageSchema.pre('save', function(next) {
  if (this.isNew && this.direction === 'outgoing') {
    this.status = 'sent';
  }
  next();
});

// Static methods
messageSchema.statics.findByDevice = function(deviceId, limit = 50, skip = 0) {
  return this.find({ deviceId })
    .sort({ timestamp: -1 })
    .limit(limit)
    .skip(skip);
};

messageSchema.statics.findByContact = function(deviceId, contact, limit = 50) {
  return this.find({
    deviceId,
    $or: [{ from: contact }, { to: contact }]
  })
  .sort({ timestamp: -1 })
  .limit(limit);
};

messageSchema.statics.getMessageStats = function(deviceId, startDate, endDate) {
  const matchStage = { deviceId };
  if (startDate && endDate) {
    matchStage.timestamp = { $gte: startDate, $lte: endDate };
  }

  return this.aggregate([
    { $match: matchStage },
    {
      $group: {
        _id: '$direction',
        count: { $sum: 1 },
        totalSize: { $sum: '$content.fileSize' }
      }
    }
  ]);
};

messageSchema.statics.searchMessages = function(deviceId, query, limit = 100) {
  return this.find({
    deviceId,
    $or: [
      { 'content.text': { $regex: query, $options: 'i' } },
      { from: { $regex: query, $options: 'i' } },
      { to: { $regex: query, $options: 'i' } }
    ]
  })
  .sort({ timestamp: -1 })
  .limit(limit);
};

// Instance methods
messageSchema.methods.markAsRead = function() {
  this.isRead = true;
  if (this.direction === 'outgoing') {
    this.status = 'read';
  }
  return this.save();
};

messageSchema.methods.archive = function() {
  this.isArchived = true;
  return this.save();
};

messageSchema.methods.addTag = function(tag) {
  if (!this.tags.includes(tag)) {
    this.tags.push(tag);
  }
  return this.save();
};

messageSchema.methods.removeTag = function(tag) {
  this.tags = this.tags.filter(t => t !== tag);
  return this.save();
};

module.exports = mongoose.model('Message', messageSchema);

