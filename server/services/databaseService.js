const mongoose = require('mongoose');

class DatabaseService {
  static async connect() {
    try {
      const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/coursebook_revision';
      
      console.log('🔌 Attempting to connect to MongoDB...');
      console.log(`📡 Connection URI: ${MONGODB_URI.replace(/\/\/([^:]+):([^@]+)@/, '//***:***@')}`);
      
      // Remove deprecated options
      await mongoose.connect(MONGODB_URI);
      
      console.log('✅ Connected to MongoDB successfully');
      
      // Set up connection event handlers
      mongoose.connection.on('error', (error) => {
        console.error('❌ MongoDB connection error:', error);
      });
      
      mongoose.connection.on('disconnected', () => {
        console.log('⚠️ MongoDB disconnected');
      });
      
      // Handle app termination
      process.on('SIGINT', async () => {
        await mongoose.connection.close();
        console.log('MongoDB connection closed through app termination');
        process.exit(0);
      });
      
    } catch (error) {
      console.error('❌ Failed to connect to MongoDB:', error.message);
      console.log('💡 Troubleshooting tips:');
      console.log('   1. Make sure MongoDB is installed and running');
      console.log('   2. Check if mongod process is active');
      console.log('   3. Try: brew services start mongodb-community (on macOS)');
      console.log('   4. Or use MongoDB Atlas (cloud) instead');
      console.log('   5. Check your MONGODB_URI in .env file');
      
      // Don't throw error, let server start without database
      console.log('🚀 Starting server without database connection...');
    }
  }

  static async disconnect() {
    try {
      await mongoose.connection.close();
      console.log('MongoDB connection closed');
    } catch (error) {
      console.error('Error closing MongoDB connection:', error);
    }
  }

  static getConnectionStatus() {
    return mongoose.connection.readyState;
  }

  static isConnected() {
    return mongoose.connection.readyState === 1;
  }
}

module.exports = DatabaseService;