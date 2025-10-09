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

// Ensure upload directories exist
const uploadDirs = ['uploads', 'uploads/pdfs'];
uploadDirs.forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static('uploads'));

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
    database: dbStatus
  });
});

// Serve uploaded files
app.get('/uploads/pdfs/:filename', (req, res) => {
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
    // Connect to database (but don't fail if it can't connect)
    await DatabaseService.connect();
    
    // Start the server
    app.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
      console.log(`📚 CourseBook Revision Backend Ready`);
      console.log(`🗄️ Database: ${DatabaseService.isConnected() ? 'Connected ✅' : 'Not Connected ⚠️ (Using in-memory storage)'}`);
      console.log(`🔗 Health check: http://localhost:${PORT}/api/health`);
      
      if (!DatabaseService.isConnected()) {
        console.log('\n💡 Database not connected. The app will still work with:');
        console.log('   - PDF uploads (files saved locally)');
        console.log('   - Quiz generation (in-memory storage)');
        console.log('   - Chat functionality (in-memory storage)');
        console.log('   - But data will be lost when server restarts');
        console.log('\n🔧 To enable database persistence:');
        console.log('   1. Install MongoDB: brew install mongodb-community');
        console.log('   2. Start MongoDB: brew services start mongodb-community');
        console.log('   3. Or use MongoDB Atlas (cloud)');
      }
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

// Start the application
startServer();