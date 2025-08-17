const { getGeminiChatCompletion } = require('./geminiService');
const { enhancePromptWithRAG, addDocument } = require('./simpleRagService');

/**
 * Generate a summary using Gemini AI
 * @param {string} prompt - The prompt for generating the summary
 * @param {string} content - The content to summarize
 * @returns {Promise<Object>} - The generated summary and metadata
 */
async function generateSummary(prompt, content) {
  // Add a default instruction if none provided
  const formattedPrompt = prompt || 'Summarize this meeting transcript concisely';
  
  try {
    // Store the content for future RAG retrieval
    try {
      await addDocument(content, { type: 'transcript', timestamp: new Date() });
      console.log('✅ [RAG Service] Document added to RAG store successfully');
    } catch (ragError) {
      console.log('❌ [RAG Service] Failed to add document to RAG store:', ragError.message);
      // Continue even if RAG fails
    }
    
    // Try to enhance the prompt with RAG
    let enhancedPrompt = formattedPrompt;
    try {
      enhancedPrompt = await enhancePromptWithRAG(formattedPrompt, content);
      console.log('✅ [RAG Service] Prompt enhanced with RAG using Hugging Face embeddings');
    } catch (ragError) {
      console.log('❌ [RAG Service] Failed to enhance prompt with RAG:', ragError.message);
      // Use the original prompt if RAG enhancement fails
    }
    
    // Generate summary with Gemini
    try {
      console.log('🚀 [AI Service] Generating summary with Gemini (gemini-1.5-flash)...');
      const geminiResponse = await getGeminiChatCompletion(enhancedPrompt, content);
      return {
        summary: geminiResponse.choices[0].message.content,
        provider: 'gemini'
      };
    } catch (geminiError) {
      throw new Error(`Gemini API failed: ${geminiError.message}`);
    }
  } catch (error) {
    console.error('AI service failed:', error.message);
    
    // Return a fallback summary if all else fails
    return {
      summary: generateFallbackSummary(content, prompt),
      provider: 'fallback'
    };
  }
}

/**
 * Backward compatibility function
 */
async function getChatCompletion(prompt, content) {
  const result = await generateSummary(prompt, content);
  return { choices: [{ message: { content: result.summary } }] };
}

/**
 * Generate a basic summary without using an AI service
 * This is used as a last resort if both AI providers fail
 */
function generateFallbackSummary(content, prompt) {
  // Extract first few sentences as a basic summary
  const sentences = content.split(/[.!?]+/).filter(s => s.trim().length > 0);
  const firstFewSentences = sentences.slice(0, 3).join('. ');
  
  return `[AI Services Unavailable] Basic Summary:\n\n${firstFewSentences}.\n\n` +
    `Note: This is a simple extract of the first few sentences as both AI providers were unavailable. ` +
    `You may want to try again later when API services are available.`;
}

module.exports = { getChatCompletion, generateSummary };
