/**
 * Utility functions for video parsing and embed URL generation.
 * Supports YouTube (standard, shorts, embed, shortlink) and Google Drive video links.
 */

/**
 * Extracts embeddable URL for YouTube or Google Drive videos.
 * @param {string} url - The video URL provided by the user.
 * @returns {string|null} - Formatted iframe embed URL or null if invalid.
 */
export const getVideoEmbedUrl = (url) => {
  if (!url || typeof url !== 'string') return null;
  const clean = url.trim();

  // 1. Google Drive Links
  // Handles:
  // - https://drive.google.com/file/d/FILE_ID/view...
  // - https://drive.google.com/file/d/FILE_ID/preview
  // - https://drive.google.com/file/d/FILE_ID
  // - https://drive.google.com/open?id=FILE_ID
  // - https://drive.google.com/uc?id=FILE_ID
  // - https://docs.google.com/file/d/FILE_ID/...
  if (clean.includes('drive.google.com') || clean.includes('docs.google.com')) {
    const driveMatch = clean.match(/\/file\/d\/([a-zA-Z0-9_-]+)/) || clean.match(/[?&]id=([a-zA-Z0-9_-]+)/);
    if (driveMatch && driveMatch[1]) {
      return `https://drive.google.com/file/d/${driveMatch[1]}/preview`;
    }
  }

  // 2. YouTube Links
  // Handles standard videos, shorts, embed, and youtu.be short links
  const ytRegExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|shorts\/|watch\?v=|&v=)([^#&?]*).*/;
  const match = clean.match(ytRegExp);
  if (match && match[2] && match[2].length === 11) {
    return `https://www.youtube.com/embed/${match[2]}`;
  }

  return null;
};

/**
 * Backwards compatibility alias for getVideoEmbedUrl
 */
export const getYouTubeEmbedUrl = getVideoEmbedUrl;

/**
 * Detects the platform and metadata for a given video URL.
 * @param {string} url - The video URL.
 * @returns {{ type: 'drive' | 'youtube', label: string, isShort?: boolean, embedUrl: string } | null}
 */
export const getVideoInfo = (url) => {
  if (!url || typeof url !== 'string') return null;
  const clean = url.trim();

  if (clean.includes('drive.google.com') || clean.includes('docs.google.com')) {
    const driveMatch = clean.match(/\/file\/d\/([a-zA-Z0-9_-]+)/) || clean.match(/[?&]id=([a-zA-Z0-9_-]+)/);
    if (driveMatch && driveMatch[1]) {
      return {
        type: 'drive',
        label: 'Google Drive Video',
        embedUrl: `https://drive.google.com/file/d/${driveMatch[1]}/preview`
      };
    }
  }

  const ytRegExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|shorts\/|watch\?v=|&v=)([^#&?]*).*/;
  const match = clean.match(ytRegExp);
  if (match && match[2] && match[2].length === 11) {
    const isShort = clean.includes('/shorts/');
    return {
      type: 'youtube',
      label: isShort ? 'YouTube Short' : 'YouTube Video',
      isShort,
      embedUrl: `https://www.youtube.com/embed/${match[2]}`
    };
  }

  return null;
};

