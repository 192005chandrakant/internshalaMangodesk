const { GoogleGenerativeAI } = require('@google/generative-ai');
const dotenv = require('dotenv');

// Load environment variables
dotenv.config();

// Check if API key exists
if (!process.env.GEMINI_API_KEY) {
  console.error('GEMINI_API_KEY is not defined in environment variables!');
  console.error('Current environment keys available:', Object.keys(process.env).join(', '));
  throw new Error('Missing GEMINI_API_KEY in environment variables');
}

// Initialize the Gemini API
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

async function getGeminiChatCompletion(prompt, content) {
  try {
    // Use Gemini Pro model (free tier)
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
    
    // Start a chat session
    const chat = model.startChat({
      history: [],
      generationConfig: {
        maxOutputTokens: 4096,
        temperature: 0.7,
      },
    });

    // Send the message and get response
    const result = await chat.sendMessage(`${prompt}:\n\n${content}`);
    const response = await result.response;
    
    // Format response to match Groq response structure
    return {
      choices: [
        {
          message: {
            content: response.text(),
          }
        }
      ]
    };
  } catch (error) {
    console.error('Error calling Gemini API:', error.message);
    throw error;
  }
}

module.exports = { getGeminiChatCompletion };
