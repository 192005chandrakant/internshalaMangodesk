/**
 * Helper module for Hugging Face integration
 * Centralizes configuration and message suppression
 */
const { HfInference } = require('@huggingface/inference');
const dotenv = require('dotenv');

// Load environment variables if not already loaded
if (!process.env.HUGGINGFACE_API_KEY) {
  dotenv.config();
}

// Suppress Hugging Face logs by default
process.env.HF_HUB_DISABLE_TELEMETRY = "1";
process.env.HF_HUB_DISABLE_PROGRESS_BARS = "1";
process.env.TOKENIZERS_PARALLELISM = "false";
process.env.HF_INFERENCE_DISABLE_AUTOLOGS = "1";
process.env.HF_INFERENCE_DISABLE_PROVIDER_LOGS = "1";

// Store original console.log
const originalConsoleLog = console.log;

/**
 * Create a wrapped version of console.log that filters out HF provider messages
 */
function setupConsoleFilter() {
  console.log = function(message) {
    if (message && typeof message === 'string' && 
        (message.includes('Defaulting to') || 
         message.includes('Auto selected provider'))) {
      return; // Suppress provider selection messages
    }
    originalConsoleLog.apply(console, arguments);
  };
}

/**
 * Restore original console.log behavior
 */
function restoreConsole() {
  console.log = originalConsoleLog;
}

/**
 * Create a configured Hugging Face inference client
 * @param {string} apiKey - Optional API key (will use env var if not provided)
 * @returns {HfInference} The configured inference client
 */
function createInferenceClient(apiKey = null) {
  const HF_API_KEY = apiKey || process.env.HUGGINGFACE_API_KEY;
  
  setupConsoleFilter();
  
  const client = new HfInference(HF_API_KEY, { 
    silent: true,
    cache: true,
    useCache: true
  });
  
  // Restore console after initialization
  restoreConsole();
  
  return client;
}

/**
 * Execute a function with HF console logging suppressed
 * @param {Function} fn - The async function to execute
 * @returns {Promise<any>} The result of the function
 */
async function withSuppressedLogs(fn) {
  setupConsoleFilter();
  try {
    return await fn();
  } finally {
    restoreConsole();
  }
}

module.exports = {
  createInferenceClient,
  withSuppressedLogs,
  setupConsoleFilter,
  restoreConsole
};
