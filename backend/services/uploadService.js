const path = require('path');
const { upload } = require('../config/cloudinary');

// We're now using Cloudinary for file uploads
// This service just re-exports the configured multer instance from cloudinary.js
// Local storage has been removed in favor of cloud storage

// File filter and storage configuration is handled in cloudinary.js

module.exports = { upload };
