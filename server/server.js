const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const PDFQAService = require('./services/pdfQAService');

const app = express();
const PORT = process.env.PORT || 5001;

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true }));

// In-memory storage for development
let quizAttempts = [];
let uploadedPDFs = []; // Track uploaded PDFs
let userProgress = {};

// Create a default user
const DEFAULT_USER_ID = 'default-user';
userProgress[DEFAULT_USER_ID] = {
  userId: DEFAULT_USER_ID,
  totalQuizzes: 0,
  averageScore: 0,
  totalTimeSpent: 0,
  streak: 0,
  lastActivity: null,
  strengths: ['Physics Fundamentals', 'Basic Concepts'],
  weaknesses: ['Advanced Topics', 'Complex Calculations'],
  createdAt: new Date(),
  updatedAt: new Date()
};

console.log(`👤 Created default user: ${DEFAULT_USER_ID}`);

// MongoDB Connection (optional)
let isMongoDBConnected = false;

const connectDB = async () => {
  try {
    if (!process.env.MONGODB_URI) {
      console.log('⚠️ MONGODB_URI not set, using in-memory storage');
      return;
    }
    
    await mongoose.connect(process.env.MONGODB_URI);
    isMongoDBConnected = true;
    console.log('✅ Connected to MongoDB');
  } catch (error) {
    console.log('❌ MongoDB connection failed:', error.message);
    console.log('⚠️ Using in-memory storage instead');
  }
};

// Connect to database (optional)
connectDB();

// Import services
const QuizService = require('./services/quizService');
const PDFExtractionService = require('./services/pdfExtractionService');

// Health endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'Server is running',
    timestamp: new Date().toISOString(),
    database: isMongoDBConnected ? 'connected' : 'disconnected (using in-memory)',
    environment: process.env.NODE_ENV || 'development',
    defaultUser: DEFAULT_USER_ID,
    trackedPDFs: uploadedPDFs.length
  });
});

// Serve uploaded PDF files
app.use('/api/pdf', express.static(path.join(__dirname, 'uploads')));

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Configure multer for file storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const uniqueName = `pdf-${Date.now()}-${Math.round(Math.random() * 1E9)}.pdf`;
    cb(null, uniqueName);
  }
});

const upload = multer({ 
  storage: storage,
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Only PDF files are allowed'), false);
    }
  },
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  }
});

// PDF Upload endpoint - with tracking
app.post('/api/pdf/upload', upload.single('pdf'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: 'No PDF file uploaded'
    });
  }

  const pdf = {
    id: 'pdf-' + Date.now(),
    filename: req.file.filename,
    originalName: req.file.originalname,
    path: req.file.filename,
    size: req.file.size,
    numPages: Math.floor(Math.random() * 50) + 10,
    uploadDate: new Date().toISOString(),
  };

  // Store the PDF info
  uploadedPDFs.push(pdf);
  
  // Keep only recent 10 PDFs to avoid memory issues
  if (uploadedPDFs.length > 10) {
    uploadedPDFs = uploadedPDFs.slice(-10);
  }

  console.log(`✅ PDF uploaded and tracked: ${pdf.originalName} (ID: ${pdf.id}, File: ${pdf.filename})`);

  res.json({
    success: true,
    message: 'PDF uploaded successfully',
    pdf: pdf
  });
});

// Get list of uploaded PDFs
app.get('/api/pdf/list', (req, res) => {
  res.json({
    success: true,
    pdfs: uploadedPDFs
  });
});

// Get PDF file endpoint
app.get('/api/pdf/:filename', (req, res) => {
  const filename = req.params.filename;
  const filePath = path.join(uploadsDir, filename);
  
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({
      success: false,
      message: 'PDF file not found'
    });
  }
  
  res.setHeader('Content-Type', 'application/pdf');
  res.sendFile(filePath);
});

// PDF-based quiz generation with variety
app.post('/api/quiz/generate-from-pdf', async (req, res) => {
  try {
    const { pdfId, questionTypes = ['mcq', 'saq', 'laq'], count = 5, seed } = req.body;

    if (!pdfId) {
      return res.status(400).json({
        success: false,
        error: 'PDF ID is required'
      });
    }

    console.log(`🔍 Looking for PDF with ID: ${pdfId}`);
    console.log(`🎲 Using seed for variety: ${seed}`);
    
    // Find the PDF in our tracked list
    const pdf = uploadedPDFs.find(p => p.id === pdfId);
    
    if (!pdf) {
      return res.status(404).json({
        success: false,
        error: `PDF with ID ${pdfId} not found in tracked uploads`,
        availablePDFs: uploadedPDFs.map(p => ({ id: p.id, name: p.originalName }))
      });
    }

    const pdfPath = path.join(uploadsDir, pdf.filename);
    
    if (!fs.existsSync(pdfPath)) {
      return res.status(404).json({
        success: false,
        error: `PDF file not found on disk: ${pdfPath}`
      });
    }

    console.log(`✅ Found PDF: ${pdf.originalName} (${pdf.filename})`);
    console.log(`🎲 Generating ${count} UNIQUE questions from PDF content...`);
    
    // Pass the seed to the quiz service
    const quizData = await QuizService.generateQuestionsFromPDF(pdfPath, questionTypes, count, seed);
    
    const quizId = 'quiz-' + (seed || Date.now());

    res.json({
      success: true,
      quizId: quizId,
      questions: quizData.questions,
      count: quizData.questions.length,
      source: 'pdf-content',
      pdfUsed: pdf.originalName,
      generatedAt: new Date().toISOString(),
      seed: seed
    });

  } catch (error) {
    console.error('PDF-based quiz generation error:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// Mock quiz generation with seed support
app.post('/api/quiz/generate', (req, res) => {
  const { seed } = req.body;
  console.log(`🎲 Generating mock quiz with seed: ${seed}`);
  
  const mockQuestions = QuizService.generateDynamicMockQuestions('', ['mcq', 'saq', 'laq'], 3, seed);
  
  res.json({
    success: true,
    quizId: 'quiz-' + (seed || Date.now()),
    questions: mockQuestions.questions
  });
});

// Quiz attempt storage - ALWAYS use default user
app.post('/api/quiz/attempt', async (req, res) => {
  try {
    const { pdfId, questions, userAnswers, score, totalQuestions, timeSpent, questionTypes } = req.body;

    const attemptData = {
      pdfId: pdfId || 'mock-pdf-id',
      questions,
      userAnswers,
      score,
      totalQuestions,
      percentage: Math.round((score / totalQuestions) * 100),
      timeSpent: timeSpent || 5,
      questionTypes,
      userId: DEFAULT_USER_ID // Always use default user
    };

    const attempt = {
      _id: 'attempt-' + Date.now(),
      ...attemptData,
      createdAt: new Date(),
      submittedAt: new Date()
    };
    
    quizAttempts.push(attempt);
    
    // Update user progress for default user
    await updateUserProgressInMemory(DEFAULT_USER_ID, attempt);

    console.log(`✅ Quiz attempt saved for ${DEFAULT_USER_ID}: ${attempt._id}, Score: ${score}/${totalQuestions} (${attempt.percentage}%)`);

    res.json({
      success: true,
      attemptId: attempt._id,
      percentage: attemptData.percentage
    });

  } catch (error) {
    console.error('Error saving quiz attempt:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to save quiz attempt' 
    });
  }
});

// Get user progress - ALWAYS return default user's progress
app.get('/api/progress/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    
    // Always return the default user's progress, regardless of requested userId
    const progress = userProgress[DEFAULT_USER_ID];
    
    const recentAttempts = quizAttempts
      .filter(attempt => attempt.userId === DEFAULT_USER_ID)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 5);

    const formattedAttempts = recentAttempts.map(attempt => ({
      id: attempt._id,
      pdfName: getPDFName(attempt.pdfId),
      score: attempt.score,
      totalQuestions: attempt.totalQuestions,
      percentage: attempt.percentage,
      date: attempt.createdAt,
      timeSpent: attempt.timeSpent,
      questionTypes: attempt.questionTypes
    }));

    console.log(`📊 Progress for ${DEFAULT_USER_ID}: ${progress.totalQuizzes} quizzes, ${Math.round(progress.averageScore)}% avg`);

    res.json({
      success: true,
      progress: {
        totalQuizzes: progress.totalQuizzes,
        averageScore: Math.round(progress.averageScore),
        totalTimeSpent: progress.totalTimeSpent,
        streak: progress.streak,
        lastActivity: progress.lastActivity,
        strengths: progress.strengths,
        weaknesses: progress.weaknesses
      },
      recentAttempts: formattedAttempts
    });

  } catch (error) {
    console.error('Error fetching progress:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to fetch progress' 
    });
  }
});

// Helper function to get PDF name from ID
function getPDFName(pdfId) {
  const pdf = uploadedPDFs.find(p => p.id === pdfId);
  return pdf ? pdf.originalName : `PDF ${pdfId}`;
}

// Mock chat endpoint
app.post('/api/chat/message', (req, res) => {
  res.json({
    success: true,
    sessionId: 'mock-session',
    response: {
      role: 'assistant',
      content: 'This is a sample AI response. The chat feature is working!',
      citations: ['Page 1: Sample citation'],
      timestamp: new Date().toISOString()
    }
  });
});

// PDF Q&A endpoint
app.post('/api/chat/pdf-answer', async (req, res) => {
  try {
    const { pdfId, question } = req.body;

    if (!pdfId || !question) {
      return res.status(400).json({
        success: false,
        error: 'PDF ID and question are required'
      });
    }

    console.log(`🤔 Question received: "${question}" for PDF: ${pdfId}`);
    
    // Find the PDF in our tracked list
    const pdf = uploadedPDFs.find(p => p.id === pdfId);
    
    if (!pdf) {
      return res.status(404).json({
        success: false,
        error: `PDF with ID ${pdfId} not found`
      });
    }

    const pdfPath = path.join(uploadsDir, pdf.filename);
    
    if (!fs.existsSync(pdfPath)) {
      return res.status(404).json({
        success: false,
        error: `PDF file not found on disk`
      });
    }

    console.log(`🔍 Searching for answer in: ${pdf.originalName}`);
    
    const answerResult = await PDFQAService.answerQuestionFromPDF(pdfPath, question);
    
    res.json({
      success: true,
      ...answerResult,
      pdfName: pdf.originalName,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('PDF Q&A error:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// Get all users (for debugging)
app.get('/api/users', (req, res) => {
  res.json({
    success: true,
    users: Object.keys(userProgress),
    defaultUser: DEFAULT_USER_ID,
    totalQuizAttempts: quizAttempts.length,
    totalTrackedPDFs: uploadedPDFs.length
  });
});

// Helper functions for in-memory storage
async function updateUserProgressInMemory(userId, quizAttempt) {
  let progress = userProgress[userId];
  
  if (!progress) {
    progress = await createDefaultProgress(userId);
  }

  // Update basic stats
  progress.totalQuizzes += 1;
  progress.totalTimeSpent += quizAttempt.timeSpent || 0;
  
  // Update average score
  const totalScore = (progress.averageScore * (progress.totalQuizzes - 1)) + quizAttempt.percentage;
  progress.averageScore = totalScore / progress.totalQuizzes;

  // Update streak
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  
  if (!progress.lastActivity) {
    progress.streak = 1;
  } else if (progress.lastActivity.toDateString() === yesterday.toDateString()) {
    progress.streak += 1;
  } else if (progress.lastActivity.toDateString() !== today.toDateString()) {
    progress.streak = 1;
  }
  
  progress.lastActivity = today;
  progress.updatedAt = today;
  
  // Update strengths/weaknesses based on performance
  if (quizAttempt.percentage >= 80) {
    progress.strengths = [...new Set([...progress.strengths, 'Recent Performance'])].slice(0, 3);
  } else if (quizAttempt.percentage <= 50) {
    progress.weaknesses = [...new Set([...progress.weaknesses, 'Recent Performance'])].slice(0, 3);
  }
}

async function createDefaultProgress(userId) {
  const progress = {
    userId,
    totalQuizzes: 0,
    averageScore: 0,
    totalTimeSpent: 0,
    streak: 0,
    lastActivity: null,
    strengths: ['Physics Fundamentals', 'Basic Concepts'],
    weaknesses: ['Advanced Topics', 'Complex Calculations'],
    createdAt: new Date(),
    updatedAt: new Date()
  };
  
  userProgress[userId] = progress;
  return progress;
}

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    message: 'CourseBook Revision API Server',
    status: 'OK',
    version: '1.0.0',
    defaultUser: DEFAULT_USER_ID,
    features: [
      'PDF Upload & Tracking',
      'PDF-based Quiz Generation',
      'Progress Tracking',
      'AI-powered Questions'
    ]
  });
});

// Start server
app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`🔗 Health: http://0.0.0.0:${PORT}/api/health`);
  console.log(`👤 Default user: ${DEFAULT_USER_ID}`);
  console.log(`📊 Progress API: http://0.0.0.0:${PORT}/api/progress/${DEFAULT_USER_ID}`);
  console.log(`📚 PDF List API: http://0.0.0.0:${PORT}/api/pdf/list`);
  console.log(`👥 Users API: http://0.0.0.0:${PORT}/api/users`);
});

module.exports = app;