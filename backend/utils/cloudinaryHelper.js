/**
 * Cloudinary Helper Utility
 * Functions to work with Cloudinary URLs and assets
 */

const cloudinary = require('cloudinary').v2;

/**
 * Convert a Cloudinary asset ID or public ID to a proper delivery URL
 * @param {string} assetIdOrPublicId - Cloudinary asset ID or public ID
 * @param {Object} options - Additional options
 * @returns {string} - Properly formatted Cloudinary URL
 */
function getCloudinaryUrl(assetIdOrPublicId, options = {}) {
  if (!assetIdOrPublicId) {
    throw new Error('No Cloudinary identifier provided');
  }
  
  // Handle mixed file paths and URLs (a common error when paths get concatenated improperly)
  if (assetIdOrPublicId.indexOf(':\\') !== -1) {
    // This looks like a Windows path mixed with a URL - extract just the URL
    const urlMatch = assetIdOrPublicId.match(/(https?:\/\/[^\\]+)/);
    if (urlMatch) {
      console.log('Extracted URL from malformed path:', urlMatch[1]);
      assetIdOrPublicId = urlMatch[1];
    }
  }
  
  // If it's already a full URL, normalize it
  if (assetIdOrPublicId.startsWith('http://') || assetIdOrPublicId.startsWith('https://')) {
    // Convert http to https if needed
    if (assetIdOrPublicId.startsWith('http://')) {
      return assetIdOrPublicId.replace('http://', 'https://');
    }
    return assetIdOrPublicId;
  }
  
  // Fix URL format if needed
  if (assetIdOrPublicId.startsWith('//')) {
    return 'https:' + assetIdOrPublicId;
  } else if (assetIdOrPublicId.startsWith('res.cloudinary.com')) {
    return 'https://' + assetIdOrPublicId;
  }
  
  // Handle if this is an asset ID (from management console URL)
  // Asset IDs look like: 100e22cf14832461128bd2606da99cbe
  if (/^[0-9a-f]{32}$/.test(assetIdOrPublicId)) {
    console.log(`Converting asset ID to delivery URL: ${assetIdOrPublicId}`);
    // We need to get the public ID from the asset ID
    return getUrlFromAssetId(assetIdOrPublicId);
  }
  
  // Check if this is a management console URL
  const managementUrlMatch = assetIdOrPublicId.match(/\/asset\/([0-9a-f]{32})\//);
  if (managementUrlMatch) {
    const assetId = managementUrlMatch[1];
    console.log(`Extracted asset ID ${assetId} from management URL`);
    return getUrlFromAssetId(assetId);
  }
  
  // Handle if this is a public ID (e.g., folder/filename)
  return cloudinary.url(assetIdOrPublicId, {
    secure: true,
    ...options
  });
}

/**
 * Get a proper delivery URL from an asset ID by querying the Cloudinary API
 * @param {string} assetId - Cloudinary asset ID
 * @returns {Promise<string>} - Cloudinary delivery URL
 */
async function getUrlFromAssetId(assetId) {
  // First check if this is already a URL and not an asset ID
  if (assetId && typeof assetId === 'string') {
    // Check if it contains a Windows path with a URL
    if (assetId.includes(':\\') && assetId.includes('http')) {
      const urlMatch = assetId.match(/(https?:\/\/[^\\]+)/);
      if (urlMatch) {
        console.log(`Extracted URL from Windows path: ${urlMatch[1]}`);
        return urlMatch[1]; // Return the extracted URL directly
      }
    }
    
    // Check if it's already a URL (possibly malformed)
    if (assetId.includes('res.cloudinary.com') || 
        assetId.includes('https:') || 
        assetId.includes('http:')) {
      
      // Fix and normalize the URL
      let normalizedUrl = assetId.replace(/\\/g, '/');
      
      if (normalizedUrl.startsWith('//')) {
        normalizedUrl = 'https:' + normalizedUrl;
      } else if (normalizedUrl.startsWith('/')) {
        normalizedUrl = 'https://res.cloudinary.com/drakrjhi9' + normalizedUrl;
      } else if (normalizedUrl.startsWith('res.cloudinary.com')) {
        normalizedUrl = 'https://' + normalizedUrl;
      }
      
      // Fix URLs with only one slash after http(s):
      if (normalizedUrl.match(/^https?:\/[^\/]/)) {
        normalizedUrl = normalizedUrl.replace(/^(https?:\/)/i, '$1/');
      }
      
      console.log(`Normalized Cloudinary URL: ${normalizedUrl}`);
      return normalizedUrl;
    }
  }
  
  // If we got here, we have an actual asset ID to look up
  try {
    // First try searching for the asset by its ID
    const result = await cloudinary.search
      .expression(`asset_id:${assetId}`)
      .execute();
    
    if (result && result.resources && result.resources.length > 0) {
      // Return the secure URL of the found resource
      return result.resources[0].secure_url;
    }
    
    // If search failed, try an alternative approach - get all assets in the meeting-notes folder
    console.log(`Asset not found with direct ID: ${assetId}, trying folder listing`);
    try {
      const folderResult = await cloudinary.api.resources({
        type: 'upload',
        prefix: 'meeting-notes/',
        max_results: 100
      });
      
      if (folderResult && folderResult.resources && folderResult.resources.length > 0) {
        // Look for a match by asset_id or partial public_id
        const matchingResource = folderResult.resources.find(resource => 
          resource.asset_id === assetId || 
          resource.public_id.includes(assetId.substring(0, 8))
        );
        
        if (matchingResource) {
          return matchingResource.secure_url;
        }
      }
    } catch (folderError) {
      console.warn('Folder listing fallback failed:', folderError.message);
    }
    
    // Try direct API access to the asset (this might work when search doesn't)
    try {
      const directResult = await cloudinary.api.resource_by_asset_id(assetId);
      if (directResult && directResult.secure_url) {
        return directResult.secure_url;
      }
    } catch (directApiError) {
      console.warn('Direct API asset lookup failed:', directApiError.message);
    }
    
    // If all else fails, try to construct a URL with recent uploads pattern
    console.log(`Constructing fallback URL for asset ID: ${assetId}`);
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME || 'drakrjhi9';
    return `https://res.cloudinary.com/${cloudName}/image/upload/v1755370810/meeting-notes/${assetId.substring(0, 16)}.pdf`;
  } catch (error) {
    console.error('Error fetching Cloudinary asset:', error);
    // Fall back to constructing a URL based on known patterns
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME || 'drakrjhi9';
    return `https://res.cloudinary.com/${cloudName}/image/upload/meeting-notes/${assetId.substring(0, 16)}`;
  }
}

/**
 * Verify if a Cloudinary resource exists and is accessible
 * @param {string} publicId - Cloudinary public ID
 * @returns {Promise<boolean>} - Whether the resource exists
 */
async function verifyResourceExists(publicId) {
  try {
    const result = await cloudinary.api.resource(publicId);
    return !!result;
  } catch (error) {
    console.error('Resource does not exist or is not accessible:', error);
    return false;
  }
}

module.exports = {
  getCloudinaryUrl,
  getUrlFromAssetId,
  verifyResourceExists
};
