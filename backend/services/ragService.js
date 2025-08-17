const hnsw = require('hnswlib-node');
const dotenv = require('dotenv');
const path = require('path');
const fs = require('fs');
const huggingFaceHelper = require('../utils/huggingFaceHelper');

// Load environment variables
dotenv.config();

// Initialize Hugging Face Inference client using the helper
const inference = huggingFaceHelper.createInferenceClient();
const EMBEDDING_MODEL = 'sentence-transformers/all-MiniLM-L6-v2'; // Small, efficient model good for free tier

// Vector dimension for this model
const VECTOR_DIMENSION = 384;

// In-memory vector store (will be lost on server restart)
let vectorStore = null;

/**
 * Initialize the vector store
 */
function initializeVectorStore() {
  if (vectorStore) return;
  
  try {
    // Create an HNSW index
    vectorStore = {
      index: new hnsw.HierarchicalNSW('cosine', VECTOR_DIMENSION),
      documents: [],
      initialized: false,
      count: 0
    };
    
    // Initialize with space for 1000 vectors
    vectorStore.index.initIndex(1000);
    vectorStore.initialized = true;
    console.log('Vector store initialized successfully');
  } catch (error) {
    console.error('Error initializing vector store:', error);
    vectorStore = null;
  }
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
      throw error;
    }
  });
}

/**
 * Add a document to the vector store
 * @param {string} documentText - The text content of the document
 * @param {object} metadata - Additional metadata about the document
 */
async function addDocument(documentText, metadata = {}) {
  if (!vectorStore || !vectorStore.initialized) {
    initializeVectorStore();
  }
  
  try {
    const embedding = await generateEmbedding(documentText);
    const id = vectorStore.count;
    
    // Add to vector index
    vectorStore.index.addPoint(embedding, id);
    
    // Store document with metadata
    vectorStore.documents.push({
      id,
      text: documentText,
      metadata
    });
    
    vectorStore.count++;
    return id;
  } catch (error) {
    console.error('Error adding document to vector store:', error);
    throw error;
  }
}

/**
 * Search for similar documents in the vector store
 * @param {string} queryText - The query text
 * @param {number} k - Number of results to return
 * @returns {Promise<Array<{id: number, text: string, metadata: object, similarity: number}>>}
 */
async function searchSimilarDocuments(queryText, k = 3) {
  if (!vectorStore || !vectorStore.initialized || vectorStore.count === 0) {
    return [];
  }
  
  try {
    const queryEmbedding = await generateEmbedding(queryText);
    
    // Limit k to the number of documents we have
    const numResults = Math.min(k, vectorStore.count);
    
    // Search for similar vectors
    const results = vectorStore.index.searchKnn(queryEmbedding, numResults);
    
    // Format and return results
    return results.neighbors.map((id, i) => {
      const doc = vectorStore.documents.find(d => d.id === id);
      return {
        id,
        text: doc.text,
        metadata: doc.metadata,
        similarity: results.distances[i]
      };
    });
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
    // If no documents in store, return original prompt
    if (!vectorStore || vectorStore.count === 0) {
      return prompt;
    }
    
    // Search for relevant context
    const relevantDocs = await searchSimilarDocuments(userContent, 2);
    
    if (relevantDocs.length === 0) {
      return prompt;
    }
    
    // Enhance prompt with context
    const context = relevantDocs
      .map(doc => doc.text)
      .join('\n\n');
    
    return `${prompt}\n\nAdditional relevant context:\n${context}`;
  } catch (error) {
    console.error('Error enhancing prompt with RAG:', error);
    return prompt;
  }
}

// Initialize vector store on module load
initializeVectorStore();

module.exports = {
  addDocument,
  searchSimilarDocuments,
  enhancePromptWithRAG,
  generateEmbedding
};
