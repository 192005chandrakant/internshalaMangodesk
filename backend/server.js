// Load environment variables first
const dotenv = require('dotenv');
dotenv.config();

// Set up Hugging Face message suppression at the very beginning
// This will affect all subsequent imports that use Hugging Face
process.env.HF_HUB_DISABLE_TELEMETRY = "1";
process.env.HF_HUB_DISABLE_PROGRESS_BARS = "1";
process.env.TOKENIZERS_PARALLELISM = "false";
process.env.HF_INFERENCE_DISABLE_AUTOLOGS = "1"; 
process.env.HF_INFERENCE_DISABLE_PROVIDER_LOGS = "1";

// Require the helper early to set up global console log filtering
const huggingFaceHelper = require('./utils/huggingFaceHelper');
huggingFaceHelper.setupConsoleFilter();

// Now import other modules
const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const path = require('path');
const summaryRoutes = require('./routes/summaryRoutes');
const errorHandler = require('./middleware/errorHandler');

// Initialize database connection
require('./config/database');

const app = express();
const port = process.env.PORT || 5003; // Using 5003 to avoid conflicts

// Set environment variable
app.set('env', process.env.NODE_ENV || 'development');

// Middlewares
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Routes
app.use('/api/summary', summaryRoutes);
app.use('/api/dashboard', require('./routes/dashboardRoutes'));
app.use('/api/cloudinary', require('./routes/cloudinaryRoutes'));

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'OK', message: 'Server is healthy' });
});

// Serve static files in production
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../frontend/build')));
  
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/build', 'index.html'));
  });
}

// Error handling middleware (must be after all routes)
app.use(errorHandler);

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
  console.log('UNHANDLED REJECTION! 💥 Shutting down...');
  console.log(err.name, err.message);
  process.exit(1);
});

app.listen(port, () => {
  console.log(`Server is running on port ${port} in ${app.get('env')} mode`);
});
