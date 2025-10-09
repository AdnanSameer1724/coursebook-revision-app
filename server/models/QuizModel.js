const mongoose = require('mongoose');

const QuestionSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['mcq', 'saq', 'laq'],
    required: true
  },
  question: {
    type: String,
    required: true
  },
  options: [String],
  correctAnswer: mongoose.Schema.Types.Mixed, // Can be number for MCQ or string for SAQ/LAQ
  explanation: String,
  pageReference: String
});

const QuizAttemptSchema = new mongoose.Schema({
  pdfId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'PDF',
    required: true
  },
  questions: [QuestionSchema],
  userAnswers: [String],
  score: {
    type: Number,
    required: true
  },
  totalQuestions: {
    type: Number,
    required: true
  },
  percentage: {
    type: Number,
    required: true
  },
  timeSpent: {
    type: Number, // in minutes
    default: 0
  },
  questionTypes: {
    mcq: Number,
    saq: Number,
    laq: Number
  },
  userId: {
    type: String,
    default: 'anonymous'
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  submittedAt: {
    type: Date,
    default: Date.now
  }
});

// Index for progress tracking
QuizAttemptSchema.index({ userId: 1, createdAt: -1 });
QuizAttemptSchema.index({ pdfId: 1 });

module.exports = mongoose.model('QuizAttempt', QuizAttemptSchema);