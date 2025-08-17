const mongoose = require('mongoose');

const SummarySchema = new mongoose.Schema({
  transcript: {
    type: String,
    required: true,
  },
  prompt: {
    type: String,
    required: true,
  },
  summary: {
    type: String,
    required: true,
  },
  metadata: {
    provider: {
      type: String,
      enum: ['gemini', 'groq', 'fallback', 'unknown'],
      default: 'unknown'
    },
    processingTime: Number,
    tokenCount: Number,
  },
  shared: [{
    email: String,
    sentAt: Date
  }],
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('Summary', SummarySchema);
