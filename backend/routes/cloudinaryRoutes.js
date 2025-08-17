/**
 * Cloudinary Routes
 * Endpoints for Cloudinary asset operations
 */

const express = require('express');
const router = express.Router();
const { getUrlFromAssetId } = require('../utils/cloudinaryHelper');

/**
 * @route GET /api/cloudinary/asset/:assetId
 * @desc Get the delivery URL for a Cloudinary asset by its ID
 * @access Public
 */
router.get('/asset/:assetId', async (req, res) => {
  try {
    const { assetId } = req.params;
    
    if (!assetId || !/^[0-9a-f]{32}$/.test(assetId)) {
      return res.status(400).json({ 
        success: false, 
        message: 'Invalid asset ID format' 
      });
    }
    
    const url = await getUrlFromAssetId(assetId);
    
    // Redirect to the actual file
    return res.redirect(url);
  } catch (error) {
    console.error('Error fetching Cloudinary asset:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve Cloudinary asset',
      error: error.message
    });
  }
});

module.exports = router;
