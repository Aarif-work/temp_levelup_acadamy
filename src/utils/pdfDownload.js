/**
 * PDF Download Utilities
 * Used by camp report features for downloading images and PDF reports
 */

/**
 * Download a PDF from a given URL with a specified filename
 */
export const downloadReportPdf = async (url, filename = 'report.pdf') => {
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error('Failed to fetch PDF');
    const blob = await response.blob();
    const blobUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(blobUrl);
  } catch (error) {
    console.error('Error downloading PDF:', error);
    throw error;
  }
};

/**
 * Download a single image from a given URL with a specified filename
 */
export const downloadSingleImage = async (url, filename = 'image.jpg') => {
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error('Failed to fetch image');
    const blob = await response.blob();
    const blobUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(blobUrl);
  } catch (error) {
    console.error('Error downloading image:', error);
    throw error;
  }
};
