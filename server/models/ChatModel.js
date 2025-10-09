const mongoose = require('mongoose');

const MessageSchema = new mongoose.Schema({
  role: {
    type: String,
    enum: ['user', 'assistant'],
    required: true
  },
  content: {
    type: String,
    required: true
  },
  citations: [String],
  timestamp: {
    type: Date,
    default: Date.now
  }
});

const ChatSessionSchema = new mongoose.Schema({
  pdfId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'PDF',
    required: false
  },
  title: {
    type: String,
    default: 'New Chat'
  },
  messages: [MessageSchema],
  userId: {
    type: String,
    default: 'anonymous'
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

// Index for efficient querying
ChatSessionSchema.index({ userId: 1, updatedAt: -1 });
ChatSessionSchema.index({ pdfId: 1 });

module.exports = mongoose.model('ChatSession', ChatSessionSchema);