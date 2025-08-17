const { generateSummary: generateAISummary } = require('../services/aiService');
const { sendEmail } = require('../services/emailService');
const { extractTextFromFile, cleanupFile } = require('../services/fileProcessingService');
const { generateSummaryPDF } = require('../services/pdfService');
const { getCloudinaryUrl } = require('../utils/cloudinaryHelper');
const Summary = require('../models/Summary');
const fs = require('fs');
const path = require('path');
const axios = require('axios');

async function generateSummary(req, res) {
  let transcript = '';
  const { prompt } = req.body;
  
  // Handle transcript from text input or file
  if (req.file) {
    try {
      let fileToProcess = req.file;
      
      // Special handling for file paths that are actually Cloudinary URLs (fixing the bug)
      if (typeof req.file.path === 'string' && 
          (req.file.path.includes('https:') || req.file.path.includes('http:') || 
           req.file.path.includes('res.cloudinary.com'))) {
        
        console.log(`Found Cloudinary URL in file path: ${req.file.path}`);
        
        // Create a mock file with the proper URL structure
        const urlPath = req.file.path;
        let cloudinaryUrl = urlPath;
        
        // Extract URL from Windows path
        if (urlPath.includes(':\\') && urlPath.includes('http')) {
          const urlMatch = urlPath.match(/(https?:\/\/[^\\]+)/);
          if (urlMatch) {
            cloudinaryUrl = urlMatch[1];
            console.log(`Extracted URL from path: ${cloudinaryUrl}`);
          }
        }
        
        // Normalize and fix URL
        cloudinaryUrl = cloudinaryUrl.replace(/\\/g, '/');
        
        if (cloudinaryUrl.startsWith('//')) {
          cloudinaryUrl = 'https:' + cloudinaryUrl;
        } else if (cloudinaryUrl.startsWith('/')) {
          cloudinaryUrl = 'https://res.cloudinary.com/drakrjhi9' + cloudinaryUrl;
        } else if (cloudinaryUrl.startsWith('res.cloudinary.com')) {
          cloudinaryUrl = 'https://' + cloudinaryUrl;
        }
        
        // Fix URLs with only one slash after http(s):
        if (cloudinaryUrl.match(/^https?:\/[^\/]/)) {
          cloudinaryUrl = cloudinaryUrl.replace(/^(https?:\/)/i, '$1/');
        }
        
        // Create a mock file object with the corrected URL
        fileToProcess = {
          originalname: req.file.originalname || 'cloudinary-document.pdf',
          mimetype: req.file.mimetype || 'application/pdf',
          secure_url: cloudinaryUrl,
          url: cloudinaryUrl
        };
        
        console.log(`Converted file path to Cloudinary URL: ${cloudinaryUrl}`);
      }
      
      // Extract text from the file (either local or Cloudinary)
      transcript = await extractTextFromFile(fileToProcess);
      
      // Check if we successfully extracted text
      if (!transcript || transcript.trim() === '') {
        transcript = `[Failed to extract content from ${fileToProcess.originalname}]\n\nThe file might be empty, corrupted, or in an unsupported format.`;
      }
      
      // Clean up the file after processing
      cleanupFile(fileToProcess);
    } catch (err) {
      console.error('Error processing file:', err);
      return res.status(500).json({ error: 'Failed to extract text from the uploaded file. Please try a different file or paste the transcript directly.' });
    }
  } else if (req.body.cloudinaryUrl) {
    try {
      // Create a mock file object with the Cloudinary URL
      let cloudinaryUrl = req.body.cloudinaryUrl;
      console.log('Processing Cloudinary URL:', cloudinaryUrl);
      
      // Check if this is an asset ID (32 hex characters)
      if (/^[0-9a-f]{32}$/.test(cloudinaryUrl.trim())) {
        try {
          const assetId = cloudinaryUrl.trim();
          console.log(`Detected Cloudinary asset ID: ${assetId}`);
          cloudinaryUrl = await getCloudinaryUrl(assetId);
          console.log(`Resolved asset ID to URL: ${cloudinaryUrl}`);
        } catch (assetError) {
          console.error('Error resolving asset ID:', assetError);
        }
      }
      
      // Check for management console URL
      if (cloudinaryUrl.includes('console.cloudinary.com')) {
        const assetMatch = cloudinaryUrl.match(/\/asset\/([0-9a-f]{32})\//);
        if (assetMatch) {
          const assetId = assetMatch[1];
          console.log(`Detected asset ID in management URL: ${assetId}`);
          try {
            cloudinaryUrl = await getCloudinaryUrl(assetId);
            console.log(`Resolved management URL to: ${cloudinaryUrl}`);
          } catch (managementError) {
            console.error('Error resolving management URL:', managementError);
          }
        }
      }
      
      // Sanitize URL to ensure it's properly formatted
      if (cloudinaryUrl && !cloudinaryUrl.startsWith('http')) {
        if (cloudinaryUrl.startsWith('//')) {
          cloudinaryUrl = 'https:' + cloudinaryUrl;
        } else if (cloudinaryUrl.startsWith('/')) {
          cloudinaryUrl = 'https://res.cloudinary.com/drakrjhi9' + cloudinaryUrl;
        } else if (cloudinaryUrl.startsWith('res.cloudinary.com')) {
          cloudinaryUrl = 'https://' + cloudinaryUrl;
        }
      }
      
      // Handle backslashes in URLs (Windows path format)
      cloudinaryUrl = cloudinaryUrl.replace(/\\/g, '/');
      
      // Fix URLs with only one slash after http(s):
      if (cloudinaryUrl.match(/^https?:\/[^\/]/)) {
        cloudinaryUrl = cloudinaryUrl.replace(/^(https?:\/)/i, '$1/');
      }
      
      // Make absolutely sure the URL is properly formatted
      if (cloudinaryUrl.indexOf(':\\') !== -1) {
        // Looks like a Windows path mixed with a URL - extract just the URL
        const urlMatch = cloudinaryUrl.match(/(https?:\/\/[^\\]+)/);
        if (urlMatch) {
          cloudinaryUrl = urlMatch[1];
          console.log('Extracted URL from path:', cloudinaryUrl);
        }
      }
      
      // Detect file type from URL to set correct mimetype
      let mimetype = 'application/pdf'; // Default
      const fileName = cloudinaryUrl.split('/').pop().split('?')[0];
      
      if (fileName) {
        const extension = fileName.split('.').pop().toLowerCase();
        if (extension === 'txt') mimetype = 'text/plain';
        else if (extension === 'docx') mimetype = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
        else if (extension === 'doc') mimetype = 'application/msword';
        else if (extension === 'rtf') mimetype = 'application/rtf';
        else if (extension === 'md') mimetype = 'text/markdown';
      }
      
      // Create a mock file object with more accurate details
      const mockFile = {
        originalname: fileName || 'cloudinary-document.pdf',
        mimetype: mimetype,
        url: cloudinaryUrl,
        secure_url: cloudinaryUrl
      };
      
      // Extract text from the downloaded file
      transcript = await extractTextFromFile(mockFile);
      
    } catch (err) {
      console.error('Error processing Cloudinary URL:', err);
      return res.status(500).json({ error: 'Failed to process document from Cloudinary URL. Please try a different file or paste the transcript directly.' });
    }
  } else if (req.body.transcript) {
    transcript = req.body.transcript;
  } else {
    return res.status(400).json({ error: 'Transcript (either as text or file) and prompt are required' });
  }

  if (!prompt) {
    return res.status(400).json({ error: 'Prompt is required' });
  }

  try {
    // Use the advanced AI service with fallback and RAG
    const aiResult = await generateAISummary(prompt, transcript);
    const summaryText = aiResult.summary;
    const provider = aiResult.provider || 'unknown';
    
    // Save to database
    const newSummary = new Summary({
      transcript,
      prompt,
      summary: summaryText,
      metadata: { provider }
    });
    await newSummary.save();
    
    res.json({ 
      summary: summaryText, 
      originalTranscript: transcript,
      id: newSummary._id,
      provider
    });
  } catch (error) {
    console.error('Error generating summary:', error);
    res.status(500).json({ error: 'Failed to generate summary' });
  }
}

async function shareSummary(req, res) {
  const { recipients, summary, summaryId } = req.body;

  if (!recipients || !summary) {
    return res.status(400).json({ error: 'Recipients and summary are required' });
  }

  try {
    // Send email
    await sendEmail(recipients, 'Meeting Summary', summary);
    
    // Update sharing record in database if summaryId is provided
    if (summaryId) {
      const recipientEmails = recipients.split(',').map(email => email.trim());
      
      await Summary.findByIdAndUpdate(summaryId, {
        $push: {
          shared: recipientEmails.map(email => ({
            email,
            sentAt: new Date()
          }))
        }
      });
    }
    
    res.json({ message: 'Summary shared successfully' });
  } catch (error) {
    console.error('Error sharing summary:', error);
    res.status(500).json({ error: 'Failed to share summary' });
  }
}

async function generatePDF(req, res) {
  const { id } = req.params;
  const { customTitle } = req.body;

  try {
    // Get summary from database with timeout handling
    const summaryPromise = Summary.findById(id);
    
    // Create a timeout promise
    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error('Database query timed out')), 10000);
    });
    
    // Race the database query against the timeout
    const summary = await Promise.race([summaryPromise, timeoutPromise]);
    
    if (!summary) {
      return res.status(404).json({ error: 'Summary not found' });
    }
    
    try {
      // Generate PDF with more detailed error handling
      const pdfResult = await generateSummaryPDF({
        title: customTitle || 'Meeting Summary',
        summary: summary.summary,
        date: new Date(summary.createdAt).toLocaleDateString(),
        prompt: summary.prompt,
        metadata: summary.metadata
      });
      
      // Return the PDF file URL for the frontend to download
      res.json({ 
        message: 'PDF generated successfully',
        fileName: pdfResult.fileName,
        fileUrl: pdfResult.fileUrl
      });
    } catch (pdfError) {
      console.error('Error in PDF generation service:', pdfError);
      
      // Provide more specific error message based on the error type
      if (pdfError.message && pdfError.message.includes('cloudinary')) {
        res.status(500).json({ error: 'Failed to upload PDF to storage service' });
      } else if (pdfError.message && pdfError.message.includes('PDFDocument')) {
        res.status(500).json({ error: 'Failed to create PDF document' });
      } else {
        res.status(500).json({ error: 'Failed to generate PDF: ' + pdfError.message });
      }
    }
  } catch (error) {
    console.error('Error retrieving summary for PDF generation:', error);
    res.status(500).json({ error: 'Failed to access summary for PDF generation' });
  }
}

async function updateSummary(req, res) {
  const { id } = req.params;
  const { summary } = req.body;

  if (!summary) {
    return res.status(400).json({ error: 'Summary text is required' });
  }

  try {
    // Validate that the ID exists before updating
    const existingSummary = await Summary.findById(id);
    if (!existingSummary) {
      return res.status(404).json({ error: 'Summary not found' });
    }

    // Use a try-catch specifically for the update operation
    try {
      const updatedSummary = await Summary.findByIdAndUpdate(
        id, 
        { summary }, 
        { new: true, runValidators: true }
      );
      
      res.json({ 
        message: 'Summary updated successfully',
        summary: updatedSummary
      });
    } catch (updateError) {
      console.error('Database error during summary update:', updateError);
      res.status(500).json({ error: 'Failed to update summary in the database' });
    }
  } catch (error) {
    console.error('Error updating summary:', error);
    res.status(500).json({ error: 'Failed to process summary update request' });
  }
}

module.exports = {
  generateSummary,
  shareSummary,
  generatePDF,
  updateSummary
};
