const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');
const fs = require('fs');

// Load environment variables
dotenv.config();

// Import database service
const DatabaseService = require('./services/databaseService');

const app = express();
const PORT = process.env.PORT || 5000;

// Ensure upload directories exist (for local development)
if (process.env.NODE_ENV !== 'production') {
  const uploadDirs = ['uploads', 'uploads/pdfs'];
  uploadDirs.forEach(dir => {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  });
}

// Middleware
app.use(cors({
  origin: [
    'http://localhost:3000',
    'https://your-frontend-app.vercel.app' // Your Vercel frontend URL
  ],
  credentials: true
}));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true }));

// Serve static files only in development
if (process.env.NODE_ENV !== 'production') {
  app.use('/uploads', express.static('uploads'));
}

// Import routes
const pdfRoutes = require('./routes/pdfRoutes');
const quizRoutes = require('./routes/quizRoutes');
const chatRoutes = require('./routes/chatRoutes');

// Use routes
app.use('/api/pdf', pdfRoutes);
app.use('/api/quiz', quizRoutes);
app.use('/api/chat', chatRoutes);

// Health check endpoint with DB status
app.get('/api/health', (req, res) => {
  const dbStatus = DatabaseService.isConnected() ? 'connected' : 'disconnected';
  
  res.json({ 
    status: 'Server is running', 
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    database: dbStatus,
    environment: process.env.NODE_ENV || 'development'
  });
});

// Serve uploaded files - handle differently for production
app.get('/uploads/pdfs/:filename', (req, res) => {
  if (process.env.NODE_ENV === 'production') {
    return res.status(404).json({ error: 'File serving not available in production' });
  }
  
  const filename = req.params.filename;
  const filePath = path.join(__dirname, 'uploads', 'pdfs', filename);
  
  if (fs.existsSync(filePath)) {
    res.sendFile(filePath);
  } else {
    res.status(404).json({ error: 'File not found' });
  }
});

// Error handling middleware
app.use((error, req, res, next) => {
  console.error('Server Error:', error);
  res.status(500).json({ 
    error: 'Internal server error',
    message: error.message 
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ error: 'Endpoint not found' });
});

// Start server with database connection
async function startServer() {
  try {
    // Connect to database
    await DatabaseService.connect();
    
    // Start the server
    if (process.env.NODE_ENV !== 'production') {
      app.listen(PORT, () => {
        console.log(`🚀 Server running on port ${PORT}`);
        console.log(`📚 CourseBook Revision Backend Ready`);
        console.log(`🗄️ Database: ${DatabaseService.isConnected() ? 'Connected' : 'Disconnected'}`);
        console.log(`🔗 Health check: http://localhost:${PORT}/api/health`);
      });
    }
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

// Start the application
startServer();

// Export for Vercel
module.exports = app;