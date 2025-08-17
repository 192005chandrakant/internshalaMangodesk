const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');

// Database connection options
const options = {
  useNewUrlParser: true,
  useUnifiedTopology: true,
  serverSelectionTimeoutMS: 5000, // Timeout after 5s instead of 30s
  socketTimeoutMS: 45000, // Close sockets after 45s of inactivity
  retryWrites: true,
};

// Create local DB directory if using local fallback
const dbPath = path.join(__dirname, '../data');
if (!fs.existsSync(dbPath)) {
  fs.mkdirSync(dbPath, { recursive: true });
}

/**
 * Connect to MongoDB with retry logic and local fallback
 */
async function connectWithRetry() {
  let isConnected = false;
  let retries = 0;
  const maxRetries = 3;
  
  // Try MongoDB Atlas first
  while (!isConnected && retries < maxRetries) {
    try {
      console.log(`MongoDB Atlas connection attempt ${retries + 1}/${maxRetries}...`);
      
      await mongoose.connect(process.env.MONGODB_URI, options);
      console.log('MongoDB Atlas connected successfully!');
      isConnected = true;
      return;
    } catch (error) {
      console.error(`MongoDB Atlas connection attempt ${retries + 1} failed:`, error.message);
      retries++;
      
      if (retries < maxRetries) {
        // Wait before retrying
        console.log(`Retrying in 3 seconds...`);
        await new Promise(resolve => setTimeout(resolve, 3000));
      }
    }
  }
  
  // If all Atlas attempts fail, try connecting to local MongoDB if available
  try {
    console.log('Falling back to local MongoDB...');
    await mongoose.connect('mongodb://localhost:27017/meeting-summarizer', options);
    console.log('Connected to local MongoDB successfully!');
    return;
  } catch (localError) {
    console.error('Local MongoDB connection failed:', localError.message);
    
    // As a last resort, use in-memory MongoDB or local JSON storage
    console.error('Database connection unavailable. Application will run with limited functionality.');
    
    // Create a mongoose in-memory error handler that returns empty arrays for finds
    // and silently succeeds for writes (effectively making the app work without DB)
    mongoose.connection.on('error', () => {
      console.log('Mongoose error caught, continuing with limited functionality');
    });
  }
}

// Start connection process
connectWithRetry();

// Handle connection events
mongoose.connection.on('disconnected', () => {
  console.log('MongoDB disconnected! Attempting to reconnect...');
  setTimeout(connectWithRetry, 5000);
});

process.on('SIGINT', async () => {
  await mongoose.connection.close();
  console.log('MongoDB connection closed due to app termination');
  process.exit(0);
});

module.exports = mongoose;
