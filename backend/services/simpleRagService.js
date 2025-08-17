const dotenv = require('dotenv');
const fs = require('fs');
const path = require('path');
const huggingFaceHelper = require('../utils/huggingFaceHelper');

// Load environment variables
dotenv.config();

// Initialize Hugging Face Inference client using the helper
const inference = huggingFaceHelper.createInferenceClient();
const EMBEDDING_MODEL = 'sentence-transformers/all-MiniLM-L6-v2'; // Small, efficient model good for free tier

// In-memory vector storage (simpler than hnswlib-node)
const documents = [];
const documentEmbeddings = [];

/**
 * Chunk text into smaller pieces for more effective retrieval
 * @param {string} text - The text to chunk
 * @param {number} chunkSize - The target size of each chunk in characters
 * @param {number} chunkOverlap - The number of characters to overlap between chunks
 * @returns {Array<string>} - Array of text chunks
 */
function chunkText(text, chunkSize = 1000, chunkOverlap = 200) {
  // Ensure we have text to chunk
  if (!text || text.trim() === '') {
    return [];
  }

  // First split text into paragraphs
  const paragraphs = text.split(/\n\s*\n/);
  const chunks = [];
  let currentChunk = '';

  // Process each paragraph
  for (const paragraph of paragraphs) {
    // If adding this paragraph would exceed chunk size, save current chunk and start a new one
    if (currentChunk.length + paragraph.length > chunkSize && currentChunk.length > 0) {
      chunks.push(currentChunk.trim());
      // Keep overlap from the end of previous chunk
      currentChunk = currentChunk.slice(-(chunkOverlap)) + '\n\n' + paragraph;
    } else {
      // Add paragraph to current chunk
      if (currentChunk.length > 0) {
        currentChunk += '\n\n';
      }
      currentChunk += paragraph;
    }
  }

  // Add the last chunk if it has content
  if (currentChunk.trim().length > 0) {
    chunks.push(currentChunk.trim());
  }

  // If chunks are still too large, split them further
  const finalChunks = [];
  for (const chunk of chunks) {
    if (chunk.length > chunkSize * 1.5) {
      // If chunk is way too big, split by sentences
      const sentences = chunk.split(/(?<=[.!?])\s+/);
      let sentenceChunk = '';

      for (const sentence of sentences) {
        if (sentenceChunk.length + sentence.length > chunkSize && sentenceChunk.length > 0) {
          finalChunks.push(sentenceChunk.trim());
          sentenceChunk = sentence;
        } else {
          if (sentenceChunk.length > 0) {
            sentenceChunk += ' ';
          }
          sentenceChunk += sentence;
        }
      }

      if (sentenceChunk.trim().length > 0) {
        finalChunks.push(sentenceChunk.trim());
      }
    } else {
      finalChunks.push(chunk);
    }
  }

  return finalChunks;
}

/**
 * Calculate cosine similarity between two vectors
 * @param {Array<number>} vecA - First vector
 * @param {Array<number>} vecB - Second vector
 * @returns {number} - Cosine similarity
 */
function cosineSimilarity(vecA, vecB) {
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;
  
  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }
  
  normA = Math.sqrt(normA);
  normB = Math.sqrt(normB);
  
  if (normA === 0 || normB === 0) {
    return 0;
  }
  
  return dotProduct / (normA * normB);
}

/**
 * Generate embeddings for a text using HuggingFace
 * @param {string} text - The text to embed
 * @returns {Promise<number[]>} - The embedding vector
 */
async function generateEmbedding(text) {
  // Use the helper to suppress HF logs during this operation
  return await huggingFaceHelper.withSuppressedLogs(async () => {
    try {
      // Truncate text to avoid token limits
      const truncatedText = text.slice(0, 5000);
      
      // Get embedding from Hugging Face
      const response = await inference.featureExtraction({
        model: EMBEDDING_MODEL,
        inputs: truncatedText
      });
      
      return response;
    } catch (error) {
      console.error('Error generating embedding:', error);
      // Return a zero vector as a fallback
      return new Array(384).fill(0);
    }
  });
}

/**
 * Add a document to the vector store with chunking
 * @param {string} documentText - The text content of the document
 * @param {object} metadata - Additional metadata about the document
 */
async function addDocument(documentText, metadata = {}) {
  try {
    // Generate unique document ID
    const documentId = documents.length;
    
    // Chunk the document text
    const chunks = chunkText(documentText);
    console.log(`Document chunked into ${chunks.length} parts`);
    
    // Process each chunk
    for (let i = 0; i < chunks.length; i++) {
      const chunk = chunks[i];
      
      // Generate embedding for this chunk
      const embedding = await generateEmbedding(chunk);
      
      // Store chunk with metadata
      documents.push({
        id: `${documentId}-${i}`,
        text: chunk,
        metadata: { 
          ...metadata,
          documentId,
          chunkIndex: i,
          totalChunks: chunks.length
        }
      });
      
      // Store embedding
      documentEmbeddings.push(embedding);
    }
    
    return documentId;
  } catch (error) {
    console.error('Error adding document to vector store:', error);
    return -1;
  }
}

/**
 * Search for similar documents using vector similarity
 * @param {string} queryText - The query text
 * @param {number} k - Number of results to return
 * @returns {Promise<Array<{id: string, text: string, metadata: object, similarity: number}>>}
 */
async function searchSimilarDocuments(queryText, k = 3) {
  try {
    // If no documents, return empty array
    if (documents.length === 0) {
      return [];
    }
    
    // Generate query embedding
    const queryEmbedding = await generateEmbedding(queryText);
    
    // Calculate similarity with all stored embeddings
    const similarities = documentEmbeddings.map((embedding, index) => ({
      index,
      similarity: cosineSimilarity(queryEmbedding, embedding)
    }));
    
    // Sort by similarity (descending)
    similarities.sort((a, b) => b.similarity - a.similarity);
    
    // Return top k results
    return similarities.slice(0, k).map(sim => ({
      id: documents[sim.index].id,
      text: documents[sim.index].text,
      metadata: documents[sim.index].metadata,
      similarity: sim.similarity
    }));
  } catch (error) {
    console.error('Error searching vector store:', error);
    return [];
  }
}

/**
 * Enhance a prompt with relevant context using RAG
 * @param {string} prompt - The original prompt
 * @param {string} userContent - The user's input content
 * @returns {Promise<string>} - Enhanced prompt with context
 */
async function enhancePromptWithRAG(prompt, userContent) {
  try {
    // If no documents, return original prompt
    if (documents.length === 0) {
      return prompt;
    }
    
    // Search for relevant context
    const relevantDocs = await searchSimilarDocuments(userContent, 2);
    
    if (relevantDocs.length === 0 || relevantDocs[0].similarity < 0.3) {
      return prompt; // No good matches found
    }
    
    // Enhance prompt with context from retrieved chunks
    const context = relevantDocs
      .map(doc => doc.text)
      .join('\n\n');
    
    return `${prompt}\n\nHere's some additional context that might be helpful:\n\n${context}`;
  } catch (error) {
    console.error('Error enhancing prompt with RAG:', error);
    return prompt;
  }
}

module.exports = {
  addDocument,
  searchSimilarDocuments,
  enhancePromptWithRAG,
  generateEmbedding,
  chunkText
};
