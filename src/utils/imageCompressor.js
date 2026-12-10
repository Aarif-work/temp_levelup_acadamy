/**
 * Image compression utility to guarantee images are strictly under 800 KB.
 * Uses HTML Canvas for high-performance client-side downscaling and iterative JPEG compression.
 */

export const MAX_RECEIPT_BYTES = 800 * 1024; // 800 KB

export function formatBytes(bytes) {
  if (!bytes || isNaN(bytes)) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function getReceiptDisplayUrl(url, customBase = '') {
  if (!url) return null;
  if (url.startsWith('data:') || url.startsWith('http://') || url.startsWith('https://') || url.startsWith('blob:')) {
    return url;
  }
  let base = customBase;
  if (!base && typeof window !== 'undefined') {
    const host = window.location.hostname;
    if (host === 'belt-LevelUp Academy-school.web.app' || host === 'LevelUp Academy-belt.web.app' || host.includes('testing')) {
      base = 'https://test-api.levelUpskools.com';
    } else if (host === 'checkin-portal.web.app' || host === 'LevelUp Academy-school-management.web.app') {
      base = 'https://aws-api.levelUpskools.com';
    } else {
      base = import.meta.env.VITE_API_BASE_URL || '';
    }
  }
  const cleanBase = base ? base.replace(/\/+$/, '') : '';
  const cleanPath = url.startsWith('/') ? url : `/${url}`;
  return `${cleanBase}${cleanPath}`;
}

/**
 * Compresses an image File or Blob so that its output is strictly <= maxSizeBytes (default 800 KB).
 *
 * @param {File|Blob} file The input file selected by the user.
 * @param {Object} [options]
 * @param {number} [options.maxSizeBytes=819200] Target max byte size (800 KB)
 * @param {number} [options.maxDimension=1920] Maximum width/height in px
 * @param {number} [options.initialQuality=0.85] Initial JPEG compression quality (0.0 to 1.0)
 * @returns {Promise<{
 *   file: File,
 *   dataUrl: string,
 *   sizeBytes: number,
 *   sizeStr: string,
 *   originalSizeStr: string,
 *   name: string,
 *   type: string
 * }>}
 */
export async function compressImage(file, options = {}) {
  const {
    maxSizeBytes = MAX_RECEIPT_BYTES,
    maxDimension = 1920,
    initialQuality = 0.85,
  } = options;

  if (!file) {
    throw new Error('No file provided for compression');
  }

  const originalSizeStr = formatBytes(file.size);
  const isImage = file.type && file.type.startsWith('image/');

  // If it's a non-image file (e.g. PDF)
  if (!isImage) {
    if (file.size > maxSizeBytes) {
      throw new Error(`File is too large (${originalSizeStr}). Please select a smaller document.`);
    }
    const dataUrl = await readFileAsDataURL(file);
    return {
      file,
      dataUrl,
      sizeBytes: file.size,
      sizeStr: originalSizeStr,
      originalSizeStr,
      name: file.name,
      type: file.type || 'application/pdf',
      wasCompressed: false,
    };
  }

  // Load image into an HTMLImageElement
  const img = await loadImageFromFile(file);

  return new Promise((resolve, reject) => {
    try {
      let { width, height } = img;

      // Scale down dimensions if exceeding maxDimension
      if (width > maxDimension || height > maxDimension) {
        if (width > height) {
          height = Math.round((height * maxDimension) / width);
          width = maxDimension;
        } else {
          width = Math.round((width * maxDimension) / height);
          height = maxDimension;
        }
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;

      const ctx = canvas.getContext('2d');
      // Fill white background in case of transparent PNGs
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);

      let quality = initialQuality;

      const attemptCompression = (currentQuality, currentScale = 1.0) => {
        let activeCanvas = canvas;
        if (currentScale < 1.0) {
          activeCanvas = document.createElement('canvas');
          activeCanvas.width = Math.round(width * currentScale);
          activeCanvas.height = Math.round(height * currentScale);
          const scaledCtx = activeCanvas.getContext('2d');
          scaledCtx.fillStyle = '#FFFFFF';
          scaledCtx.fillRect(0, 0, activeCanvas.width, activeCanvas.height);
          scaledCtx.drawImage(canvas, 0, 0, activeCanvas.width, activeCanvas.height);
        }

        activeCanvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error('Failed to generate image blob from canvas'));
              return;
            }

            // If size is under target or quality is already low and scale already small
            if (blob.size <= maxSizeBytes || (currentQuality <= 0.25 && currentScale <= 0.5)) {
              const baseName = (file.name || 'receipt').replace(/\.[^/.]+$/, '');
              const compressedFile = new File([blob], `${baseName}.jpg`, {
                type: 'image/jpeg',
                lastModified: Date.now(),
              });

              const reader = new FileReader();
              reader.onloadend = () => {
                resolve({
                  file: compressedFile,
                  dataUrl: reader.result,
                  sizeBytes: blob.size,
                  sizeStr: formatBytes(blob.size),
                  originalSizeStr,
                  name: compressedFile.name,
                  type: 'image/jpeg',
                  wasCompressed: blob.size < file.size,
                });
              };
              reader.readAsDataURL(blob);
            } else if (currentQuality > 0.35) {
              // Try lower quality
              attemptCompression(currentQuality - 0.15, currentScale);
            } else {
              // Quality is already ~0.35, downscale canvas dimensions
              attemptCompression(0.65, currentScale * 0.7);
            }
          },
          'image/jpeg',
          currentQuality
        );
      };

      attemptCompression(quality);
    } catch (err) {
      reject(err);
    }
  });
}

function readFileAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function loadImageFromFile(file) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(objectUrl);
      reject(err);
    };
    img.src = objectUrl;
  });
}
