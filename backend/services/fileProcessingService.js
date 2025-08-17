/**
 * File Processing Service
 * Handles text extraction from different file formats
 * Updated to work with Cloudinary uploads
 */

const fs = require('fs');
const path = require('path');
const pdfParse = require('pdf-parse');
const mammoth = require('mammoth');
const textract = require('textract');
const axios = require('axios');
const os = require('os');
const { promisify } = require('util');
const { getCloudinaryUrl } = require('../utils/cloudinaryHelper');
const writeFileAsync = promisify(fs.writeFile);
const unlinkAsync = promisify(fs.unlink);
const URL = require('url');

/**
 * Extract text from various file formats stored in Cloudinary or local files
 * @param {Object} file - The uploaded file object from Cloudinary or multer
 * @returns {Promise<string>} - The extracted text
 */
async function extractTextFromFile(file) {
    // Path for potentially downloading Cloudinary files
  const tempFilePath = path.join(os.tmpdir(), `temp-${Date.now()}-${path.basename(file.originalname || 'file')}`);
  let extractedText = '';
  let fileToProcess = null;
  
  // Log debugging info for the input
  console.log('File input details:', {
    type: typeof file,
    hasPath: !!file.path,
    hasUrl: !!(file.url || file.secure_url),
    path: file.path ? file.path.substring(0, 100) + '...' : 'none',
    url: (file.url || file.secure_url) ? (file.url || file.secure_url).substring(0, 100) + '...' : 'none',
    mimetype: file.mimetype || 'unknown'
  });  try {
    // Handle different file sources and formats
    if (file.path) {
      // Check if the file path looks like a URL combined with a local path (the issue we're fixing)
      if (typeof file.path === 'string' && 
          (file.path.includes('://') || file.path.includes(':\\') && file.path.includes('http'))) {
        
        console.log(`Detected mixed URL in file path: ${file.path}`);
        let fileUrl = file.path;
        
        // Extract URL from Windows path
        if (fileUrl.includes(':\\') && fileUrl.includes('http')) {
          const urlMatch = fileUrl.match(/(https?:\/\/[^\\]+)/);
          if (urlMatch) {
            fileUrl = urlMatch[1];
            console.log(`Extracted URL from path: ${fileUrl}`);
          }
        }
        
        // Normalize URL
        fileUrl = fileUrl.replace(/\\/g, '/');
        
        // Fix URL protocol if needed
        if (fileUrl.startsWith('//')) {
          fileUrl = 'https:' + fileUrl;
        } else if (fileUrl.startsWith('/')) {
          fileUrl = 'https://res.cloudinary.com/drakrjhi9' + fileUrl;
        } else if (fileUrl.startsWith('res.cloudinary.com')) {
          fileUrl = 'https://' + fileUrl;
        }
        
        // Fix URLs with only one slash after http(s):
        if (fileUrl.match(/^https?:\/[^\/]/)) {
          fileUrl = fileUrl.replace(/^(https?:\/)/i, '$1/');
        }
        
        // Download the file from URL instead of treating as local path
        console.log(`Downloading URL instead of using as local path: ${fileUrl}`);
        try {
          const response = await axios({
            method: 'get',
            url: fileUrl,
            responseType: 'arraybuffer',
            maxContentLength: 50 * 1024 * 1024, // 50MB max
            timeout: 60000 // 60 seconds timeout
          });
          
          await writeFileAsync(tempFilePath, response.data);
          fileToProcess = tempFilePath;
          console.log(`Downloaded URL to temp file: ${tempFilePath}`);
        } catch (downloadError) {
          console.error(`Download error: ${downloadError.message}`);
          throw new Error(`Failed to download file from URL: ${downloadError.message}`);
        }
      } else {
        // Regular local file path
        fileToProcess = file.path;
        console.log(`Using local file: ${fileToProcess}`);
      }
    } else if (file.secure_url || file.url) {
      // Process Cloudinary URL
      let fileUrl = file.secure_url || file.url;
      console.log(`Original file URL: ${fileUrl}`);
      
      // Fix malformed URLs
      if (typeof fileUrl === 'string') {
        // Fix common URL formatting issues
        if (fileUrl.startsWith('//')) {
          fileUrl = 'https:' + fileUrl;
        } else if (fileUrl.startsWith('/')) {
          fileUrl = 'https://res.cloudinary.com/drakrjhi9' + fileUrl;
        } else if (fileUrl.startsWith('res.cloudinary.com')) {
          fileUrl = 'https://' + fileUrl;
        }
        
        // Handle Windows path mixed with URL (most common issue)
        if (fileUrl.includes(':\\') && fileUrl.includes('http')) {
          const urlMatch = fileUrl.match(/(https?:\/\/[^\\]+)/);
          if (urlMatch) {
            fileUrl = urlMatch[1];
            console.log(`Extracted URL from path: ${fileUrl}`);
          }
        }
        
        // Handle backslashes in URLs (Windows path format)
        fileUrl = fileUrl.replace(/\\/g, '/');
        
        // Fix URLs with only one slash after http(s):
        if (fileUrl.match(/^https?:\/[^\/]/)) {
          fileUrl = fileUrl.replace(/^(https?:\/)/i, '$1/');
        }
      }
      
      // Handle asset IDs or management console URLs
      if (file.asset_id || (fileUrl && fileUrl.includes('console.cloudinary.com'))) {
        const assetId = file.asset_id || 
                        (fileUrl.match(/\/asset\/([0-9a-f]{32})\//) || [])[1];
        if (assetId) {
          console.log(`Processing Cloudinary asset ID: ${assetId}`);
          try {
            const cloudinaryUrl = await getCloudinaryUrl(assetId);
            if (cloudinaryUrl) {
              fileUrl = cloudinaryUrl;
              console.log(`Converted asset ID to URL: ${fileUrl}`);
            }
          } catch (err) {
            console.error(`Error converting asset ID to URL: ${err.message}`);
          }
        }
      }
      
      // Make sure we have a valid URL
      if (!fileUrl) {
        throw new Error('No valid Cloudinary URL found for file');
      }
      
      console.log(`Downloading file from URL: ${fileUrl}`);
      
      try {
        const response = await axios({
          method: 'get',
          url: fileUrl,
          responseType: 'arraybuffer',
          maxContentLength: 50 * 1024 * 1024, // 50MB max
          timeout: 60000 // 60 seconds (increased timeout)
        });
        
        await writeFileAsync(tempFilePath, response.data);
        fileToProcess = tempFilePath;
        console.log(`Downloaded file to: ${tempFilePath}`);
      } catch (downloadError) {
        console.error(`Download error: ${downloadError.message}`);
        throw new Error(`Failed to download file from URL: ${downloadError.message}`);
      }
    } else {
      throw new Error('No file path or URL found');
    }
    
    // Process based on mime type
    switch(file.mimetype) {
      case 'text/plain':
      case 'text/markdown':
        // Plain text files
        extractedText = fs.readFileSync(fileToProcess, 'utf8');
        break;
      
      case 'application/pdf':
        // PDF files
        const dataBuffer = fs.readFileSync(fileToProcess);
        const pdfData = await pdfParse(dataBuffer);
        extractedText = pdfData.text;
        break;
      
      case 'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
        // DOCX files
        const result = await mammoth.extractRawText({ path: fileToProcess });
        extractedText = result.value;
        break;
      
      case 'application/msword':
      case 'application/rtf':
      case 'text/rtf':
      default:
        // DOC, RTF, and other supported formats
        extractedText = await new Promise((resolve, reject) => {
          textract.fromFileWithPath(fileToProcess, (error, text) => {
            if (error) {
              reject(error);
            } else {
              resolve(text);
            }
          });
        });
    }
    
    return extractedText || 'No text could be extracted from this file.';
  } catch (error) {
    console.error(`Error extracting text from ${file.originalname || 'unknown file'}:`, error);
    throw new Error(`Failed to extract text from ${file.originalname || 'unknown file'}. ${error.message}`);
  } finally {
    // Clean up the temp file if we created one
    if (tempFilePath && tempFilePath === fileToProcess && fs.existsSync(tempFilePath)) {
      try {
        await unlinkAsync(tempFilePath);
      } catch (err) {
        console.warn(`Failed to delete temporary file ${tempFilePath}:`, err);
      }
    }
  }
}

/**
 * Clean up uploaded files after processing
 * @param {Object} file - The uploaded file object
 * 
 * Note: With Cloudinary, no local cleanup is needed for the original file,
 * but we might still need to clean up temporary files.
 */
function cleanupFile(file) {
  // Nothing to do for Cloudinary files
  // Temporary files are cleaned up in extractTextFromFile
  console.log('File processed from Cloudinary, no local cleanup needed');
}

module.exports = {
  extractTextFromFile,
  cleanupFile
};
