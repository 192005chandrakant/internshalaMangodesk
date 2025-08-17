const express = require('express');
const { generateSummary, shareSummary, generatePDF, updateSummary } = require('../controllers/summaryController');
const { upload } = require('../services/uploadService');
const validateRequest = require('../middleware/validation');
const { generateSummarySchema, shareSummarySchema } = require('../models/validationSchemas');

const router = express.Router();

// Handle both file uploads and direct text input
// For file uploads, validation happens after multer middleware has processed the file
router.post('/generate', upload.single('transcriptFile'), validateRequest(generateSummarySchema), generateSummary);
router.post('/share', validateRequest(shareSummarySchema), shareSummary);

// New routes for PDF generation and summary updating
router.post('/:id/pdf', generatePDF);
router.put('/:id', updateSummary);

module.exports = router;
