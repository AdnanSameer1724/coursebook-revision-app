const mongoose = require('mongoose');

const PDFSchema = new mongoose.Schema({
  filename: {
    type: String,
    required: true
  },
  originalName: {
    type: String,
    required: true
  },
  path: {
    type: String,
    required: true
  },
  size: {
    type: Number,
    required: true
  },
  numPages: {
    type: Number,
    required: true
  },
  text: {
    type: String,
    required: true
  },
  chunks: [{
    text: String,
    start: Number,
    end: Number,
    embedding: [Number],
    chunkId: Number
  }],
  uploadDate: {
    type: Date,
    default: Date.now
  },
  userId: {
    type: String,
    default: 'anonymous'
  }
});

// Index for text search
PDFSchema.index({ 'chunks.text': 'text' });
PDFSchema.index({ uploadDate: -1 });

module.exports = mongoose.model('PDF', PDFSchema);