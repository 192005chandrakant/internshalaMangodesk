/**
 * Cloudinary URL Helper
 * Functions to work with Cloudinary URLs and assets on the frontend
 */

// The base URL for Cloudinary resources
const CLOUDINARY_BASE_URL = 'https://res.cloudinary.com/drakrjhi9';

/**
 * Convert a Cloudinary asset ID, public ID, or management console URL to a proper delivery URL
 * @param {string} urlOrId - Cloudinary URL, asset ID, or public ID
 * @returns {string} - Properly formatted Cloudinary delivery URL
 */
export function getCloudinaryUrl(urlOrId) {
  if (!urlOrId) return '';
  
  // If it's already a delivery URL, return it
  if (urlOrId.startsWith('https://res.cloudinary.com/')) {
    return urlOrId;
  } else if (urlOrId.startsWith('http://res.cloudinary.com/')) {
    // Convert to https
    return urlOrId.replace('http://', 'https://');
  }
  
  // If it's a console URL from the management interface
  if (urlOrId.includes('console.cloudinary.com')) {
    // First, try to extract asset ID
    const managementUrlMatch = urlOrId.match(/\/asset\/([0-9a-f]{32})\//);
    if (managementUrlMatch) {
      const assetId = managementUrlMatch[1];
      console.log(`Extracted asset ID from management URL: ${assetId}`);
      return `/api/cloudinary/asset/${assetId}`;
    }
    
    // If no asset ID found but it's definitely a console URL, extract what we can
    console.warn('Console URL detected but could not extract asset ID directly:', urlOrId);
    // Extract public ID if available
    const publicIdMatch = urlOrId.match(/\/manage\/([^?&]+)/);
    if (publicIdMatch) {
      const publicId = publicIdMatch[1];
      return `${CLOUDINARY_BASE_URL}/image/upload/${publicId}`;
    }
  }
  
  // If it's an asset ID (32 character hex string)
  if (/^[0-9a-f]{32}$/.test(urlOrId)) {
    console.log('Processing asset ID:', urlOrId);
    return `/api/cloudinary/asset/${urlOrId}`;
  }
  
  // Fix partial URLs
  if (urlOrId.startsWith('//')) {
    return `https:${urlOrId}`;
  } else if (urlOrId.startsWith('res.cloudinary.com')) {
    return `https://${urlOrId}`;
  }
  
  // Handle malformed URLs with backslashes (Windows path mixed with URL)
  if (urlOrId.includes(':\\') && urlOrId.includes('https:')) {
    const match = urlOrId.match(/(https?:\/\/[^\\]+)/);
    if (match) {
      console.log('Fixed malformed URL with backslashes:', match[1]);
      return match[1];
    }
  }

  // If it's a public ID (likely folder/filename format)
  if (urlOrId.includes('/')) {
    return `${CLOUDINARY_BASE_URL}/image/upload/${urlOrId}`;
  }
  
  // Fallback: just return the input
  return urlOrId;
}

/**
 * Format Cloudinary URL with transformations
 * @param {string} url - Cloudinary URL
 * @param {Object} options - Transformation options
 * @returns {string} - URL with transformations
 */
export function formatCloudinaryUrl(url, options = {}) {
  if (!url) return '';
  
  // If not a Cloudinary URL, return as is
  if (!url.includes('cloudinary.com')) {
    return url;
  }
  
  try {
    // Parse the URL to insert transformations
    const urlParts = url.split('/upload/');
    if (urlParts.length !== 2) return url;
    
    // Build transformation string
    const transformations = [];
    if (options.width) transformations.push(`w_${options.width}`);
    if (options.height) transformations.push(`h_${options.height}`);
    if (options.crop) transformations.push(`c_${options.crop}`);
    if (options.format) transformations.push(`f_${options.format}`);
    
    // If we have transformations, add them
    if (transformations.length > 0) {
      return `${urlParts[0]}/upload/${transformations.join(',')}/v1/${urlParts[1]}`;
    }
    
    return url;
  } catch (error) {
    console.error('Error formatting Cloudinary URL:', error);
    return url;
  }
}
