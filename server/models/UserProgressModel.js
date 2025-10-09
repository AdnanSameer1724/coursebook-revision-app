const mongoose = require('mongoose');

const TopicScoreSchema = new mongoose.Schema({
  topic: {
    type: String,
    required: true
  },
  score: {
    type: Number,
    default: 0
  },
  attempts: {
    type: Number,
    default: 0
  },
  lastAttempt: Date
});

const UserProgressSchema = new mongoose.Schema({
  userId: {
    type: String,
    required: true,
    unique: true
  },
  totalQuizzes: {
    type: Number,
    default: 0
  },
  averageScore: {
    type: Number,
    default: 0
  },
  totalTimeSpent: {
    type: Number, // in minutes
    default: 0
  },
  streak: {
    type: Number,
    default: 0
  },
  lastActivity: Date,
  strengths: [String],
  weaknesses: [String],
  topicScores: [TopicScoreSchema],
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Index for user progress tracking
UserProgressSchema.index({ userId: 1 });
UserProgressSchema.index({ lastActivity: -1 });

module.exports = mongoose.model('UserProgress', UserProgressSchema);