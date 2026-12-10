// Helper: Format file size (e.g. 2.4 MB, 850 KB)
export function formatFileSize(bytes) {
  if (!bytes || isNaN(bytes) || bytes === 0) return '0 KB';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

// Helper: Format relative time compact & short (e.g. Today, Yesterday, 3d ago, 1w ago, 2mo ago, 1y ago)
export function formatTimeAgo(isoString) {
  if (!isoString) return 'Today';
  const date = new Date(isoString);
  const now = new Date();
  const diffDays = Math.floor((now - date) / (1000 * 60 * 60 * 24));

  if (diffDays <= 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays}d ago`;
  const diffWeeks = Math.floor(diffDays / 7);
  if (diffWeeks < 4) return `${diffWeeks}w ago`;
  const diffMonths = Math.floor(diffDays / 30);
  if (diffMonths < 12) return `${diffMonths}mo ago`;
  return `${Math.floor(diffDays / 365)}y ago`;
}

// Helper: Format relative date without "Updated" prefix (e.g. "Today", "Yesterday", "3d ago")
export function formatUpdatedAgo(isoString) {
  return formatTimeAgo(isoString);
}

// Group files & folders by time periods
export const getTimeGroup = (isoString) => {
  if (!isoString) return 'Earlier this month';
  const itemDate = new Date(isoString);
  const now = new Date();
  const diffDays = Math.floor((now - itemDate) / (1000 * 60 * 60 * 24));

  if (diffDays <= 7) return 'Last week';
  if (diffDays <= 30) return 'Earlier this month';
  return 'Last month';
};

export const TIME_GROUP_ORDER = ['Last week', 'Earlier this month', 'Last month'];
 
/**
 * Split a file name into its base name and extension.
 * If the file has an extension, returns { base: 'filename', ext: '.ext' }.
 * If not, returns { base: 'filename', ext: '' }.
 */
export function splitFileName(fileName = '') {
  const str = String(fileName || '');
  const lastDotIndex = str.lastIndexOf('.');
  if (lastDotIndex > 0 && lastDotIndex < str.length - 1) {
    return {
      base: str.slice(0, lastDotIndex),
      ext: str.slice(lastDotIndex), // includes the dot, e.g., '.png'
    };
  }
  return {
    base: str,
    ext: '',
  };
}
