import { useRef, useState } from 'react';
import {
  ArrowLeft,
  X,
  Download,
  ExternalLink,
  Check,
  AlertCircle,
  FileText,
} from 'lucide-react';
import { documentsApi } from '../../services/documentsApi';
import { formatFileSize, formatTimeAgo } from '../../utils/docsUtils';
import FlatDocIcon from '../icons/FlatDocIcon';

export default function DocumentPreviewOverlay({
  file,
  onClose,
  onDownload,
  csvPreviewData = null,
  isCsvPreviewLoading = false,
  previewError = false,
  onPreviewError = () => {},
}) {
  const [swipeOffset, setSwipeOffset] = useState(0);
  const [isSwiping, setIsSwiping] = useState(false);
  const touchStartRef = useRef({
    x: 0,
    y: 0,
    isEdge: false,
    isLocked: false,
    isVertical: false,
  });

  if (!file) return null;

  // Touch event handlers for mobile edge-swipe back gesture
  const handleTouchStart = (e) => {
    if (e.touches.length !== 1) {
      touchStartRef.current.isEdge = false;
      return;
    }
    const touch = e.touches[0];
    const isEdge = touch.clientX <= 32;

    touchStartRef.current = {
      x: touch.clientX,
      y: touch.clientY,
      isEdge,
      isLocked: false,
      isVertical: false,
    };
    setIsSwiping(false);
  };

  const handleTouchMove = (e) => {
    if (!touchStartRef.current.isEdge) return;
    if (e.touches.length !== 1) return;

    const touch = e.touches[0];
    const dx = touch.clientX - touchStartRef.current.x;
    const dy = touch.clientY - touchStartRef.current.y;

    if (!touchStartRef.current.isLocked) {
      if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 8) {
        touchStartRef.current.isVertical = true;
        touchStartRef.current.isLocked = true;
        return;
      }
      if (dx > 10 && dx > Math.abs(dy) * 1.3) {
        touchStartRef.current.isVertical = false;
        touchStartRef.current.isLocked = true;
      }
    }

    if (touchStartRef.current.isVertical) return;

    if (dx > 0) {
      setIsSwiping(true);
      const damped = dx > 220 ? 220 + (dx - 220) * 0.45 : dx;
      setSwipeOffset(damped);
    }
  };

  const handleTouchEnd = () => {
    if (!touchStartRef.current.isEdge || touchStartRef.current.isVertical) {
      setSwipeOffset(0);
      setIsSwiping(false);
      return;
    }

    if (swipeOffset >= 100) {
      const exitDist = typeof window !== 'undefined' ? window.innerWidth : 500;
      setSwipeOffset(exitDist);
      setTimeout(() => {
        onClose();
      }, 200);
    } else {
      setSwipeOffset(0);
      setTimeout(() => {
        setIsSwiping(false);
      }, 200);
    }
  };

  const previewViewUrl =
    file.url && file.url !== '#'
      ? file.url
      : documentsApi.getViewUrl(file.id);
  const previewExt = file?.name
    ? file.name.split('.').pop()?.toLowerCase()
    : '';
  const isImage = ['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg', 'avif', 'bmp', 'ico'].includes(
    previewExt
  );
  const isPdf = previewExt === 'pdf';
  const isCsv = previewExt === 'csv';
  const isVideo = ['mp4', 'webm', 'ogg', 'mov'].includes(previewExt);
  const isAudio = ['mp3', 'wav', 'ogg', 'm4a', 'aac'].includes(previewExt);
  const isWord = ['doc', 'docx', 'odt', 'rtf'].includes(previewExt);
  const isExcel = ['xls', 'xlsx', 'ods'].includes(previewExt);
  const isPpt = ['ppt', 'pptx', 'odp'].includes(previewExt);
  const isOfficeDoc = isWord || isExcel || isPpt;

  const previewSwipeProgress = Math.min(
    Math.max(swipeOffset / (typeof window !== 'undefined' ? window.innerWidth * 0.7 : 350), 0),
    1
  );
  const previewBackdropOpacity = Math.max(0.12, 1 - previewSwipeProgress * 0.88);

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center p-0 sm:p-4 md:p-6 overflow-hidden select-none animate-in fade-in duration-200"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Backdrop with Dynamic Touch Fade */}
      <div
        className="fixed inset-0 bg-slate-950/80 backdrop-blur-md transition-opacity duration-200"
        style={{ opacity: previewBackdropOpacity }}
        onClick={onClose}
      />

      {/* Left Edge Visual Swipe Indicator (Mobile Affordance) */}
      <div
        className={`absolute left-0 top-0 bottom-0 w-8 z-30 pointer-events-none md:hidden transition-opacity duration-200 ${
          isSwiping ? 'bg-gradient-to-r from-blue-500/25 to-transparent' : 'opacity-0'
        }`}
      />

      {/* Modal Panel Sheet */}
      <div
        className={`preview-modal-panel relative w-full h-full sm:h-[88vh] sm:max-w-5xl sm:rounded-3xl bg-white shadow-2xl flex flex-col overflow-hidden z-20 ${
          !isSwiping ? 'transition-transform duration-200 ease-out' : ''
        }`}
        style={{
          transform: `translateX(${swipeOffset}px)`,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 border-b border-slate-200/80 bg-white shrink-0 z-10">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 sm:px-3 sm:py-1.5 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 flex items-center gap-1.5 font-bold text-xs transition-colors cursor-pointer shrink-0"
              title="Close preview (or swipe right from left edge)"
            >
              <ArrowLeft className="w-4 h-4 text-[#1865F2]" />
              <span className="hidden sm:inline">Back</span>
            </button>

            <div className="h-4 w-px bg-slate-200 shrink-0 hidden sm:block" />

            <div className="flex items-center gap-2 min-w-0">
              <FlatDocIcon file={file} className="w-6 h-7 shrink-0 hidden xs:block" />
              <div className="min-w-0">
                <h3
                  className="text-xs sm:text-sm font-extrabold text-slate-800 truncate"
                  title={file.name}
                >
                  {file.name}
                </h3>
                <p className="text-[10px] text-slate-400 font-medium truncate">
                  {formatFileSize(file.size)} • {formatTimeAgo(file.createdAt)}
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onDownload(file)}
              className="p-2 sm:px-3 sm:py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer border border-slate-200/60"
              title="Download file"
            >
              <Download className="w-3.5 h-3.5 text-emerald-600" />
              <span className="hidden md:inline">Download</span>
            </button>

            {previewViewUrl && (
              <button
                type="button"
                onClick={() => {
                  const isWebUrl =
                    previewViewUrl.startsWith('http://') || previewViewUrl.startsWith('https://');
                  if (isOfficeDoc && isWebUrl && !previewViewUrl.includes('localhost') && !previewViewUrl.includes('127.0.0.1')) {
                    window.open(
                      `https://view.officeapps.live.com/op/view.aspx?src=${encodeURIComponent(previewViewUrl)}`,
                      '_blank',
                      'noopener,noreferrer'
                    );
                  } else {
                    window.open(previewViewUrl, '_blank', 'noopener,noreferrer');
                  }
                }}
                className="p-2 sm:px-3 sm:py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer border border-slate-200/60"
                title="Open in new browser tab"
              >
                <ExternalLink className="w-3.5 h-3.5 text-blue-600" />
                <span className="hidden md:inline">Open tab</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              title="Close preview (Esc)"
            >
              <X className="w-4.5 h-4.5" />
            </button>
          </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 w-full min-h-0 overflow-hidden relative flex flex-col bg-slate-100">
          {previewError ? (
            <div className="flex-1 w-full h-full min-h-0 flex flex-col items-center justify-center p-8 space-y-4 bg-slate-50">
              <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-500 shadow-sm">
                <AlertCircle className="w-6 h-6 stroke-[2.2]" />
              </div>
              <div className="text-center space-y-1">
                <h4 className="text-sm font-bold text-slate-800">Preview Unavailable</h4>
                <p className="text-xs text-slate-500 max-w-sm">
                  We could not render a live preview for this file. You can download it directly to view it.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onDownload(file)}
                className="px-5 py-2 rounded-xl bg-[#1865F2] hover:bg-[#1557d0] text-white font-bold text-xs flex items-center gap-2 shadow-md transition-all cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Download File</span>
              </button>
            </div>
          ) : isCsv ? (
            isCsvPreviewLoading ? (
              <div className="flex-1 flex flex-col items-center justify-center space-y-3 p-8">
                <div className="w-8 h-8 rounded-full border-2 border-blue-600 border-t-transparent animate-spin" />
                <p className="text-xs font-bold text-slate-500">Loading spreadsheet preview...</p>
              </div>
            ) : csvPreviewData ? (
              <div className="flex-1 w-full h-full min-h-0 overflow-auto p-4 sm:p-6 space-y-3 bg-white">
                <div className="overflow-auto border border-slate-200 rounded-2xl bg-white shadow-2xs max-h-[70vh]">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="sticky top-0 bg-slate-50 z-10">
                      <tr className="border-b border-slate-200 text-slate-700 font-bold">
                        {(csvPreviewData.columns || []).map((col, idx) => (
                          <th key={idx} className="py-2.5 px-3 whitespace-nowrap bg-slate-100/80">
                            {col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(csvPreviewData.rows || []).map((row, rIdx) => (
                        <tr key={rIdx} className="hover:bg-blue-50/40">
                          {Array.isArray(row)
                            ? row.map((cell, cIdx) => (
                                <td key={cIdx} className="py-2 px-3 text-slate-600 whitespace-nowrap">
                                  {String(cell)}
                                </td>
                              ))
                            : (csvPreviewData.columns || []).map((col, cIdx) => (
                                <td key={cIdx} className="py-2 px-3 text-slate-600 whitespace-nowrap">
                                  {String(row[col] || '')}
                                </td>
                              ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="text-[11px] text-slate-400 font-medium">Showing first 50 rows</p>
              </div>
            ) : (
              <div className="flex-1 flex items-center justify-center p-8 text-xs text-slate-400">No preview data available.</div>
            )
          ) : isImage ? (
            <div className="flex-1 w-full h-full min-h-0 flex items-center justify-center p-4 sm:p-8 bg-slate-900/10 overflow-auto">
              <img
                src={previewViewUrl}
                alt={file.name}
                onError={() => onPreviewError(true)}
                className="max-h-full max-w-full object-contain rounded-2xl shadow-xl border border-slate-200/60"
              />
            </div>
          ) : isPdf ? (
            <div className="flex-1 w-full h-full min-h-0 bg-slate-900 flex flex-col overflow-hidden">
              <iframe
                src={previewViewUrl}
                title={file.name}
                onError={() => onPreviewError(true)}
                className="w-full h-full flex-1 border-0"
              />
            </div>
          ) : isVideo ? (
            <div className="flex-1 w-full h-full min-h-0 flex items-center justify-center p-4 sm:p-8 bg-black">
              <video
                src={previewViewUrl}
                controls
                onError={() => onPreviewError(true)}
                className="max-h-full max-w-full rounded-2xl shadow-xl bg-black"
              />
            </div>
          ) : isAudio ? (
            <div className="flex-1 w-full h-full min-h-0 flex flex-col items-center justify-center p-8 space-y-6 bg-slate-50">
              <FlatDocIcon file={file} className="w-20 h-24" />
              <audio src={previewViewUrl} controls onError={() => onPreviewError(true)} className="w-full max-w-md" />
            </div>
          ) : isOfficeDoc ? (
            <div className="flex-1 w-full h-full min-h-0 overflow-y-auto p-4 sm:p-8 flex flex-col items-center justify-center bg-slate-50">
              <div className="w-full max-w-lg bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-xl shadow-slate-200/50 flex flex-col items-center text-center space-y-5">
                {/* Branded Office Document Badge */}
                <div className="relative">
                  <div
                    className={`w-20 h-24 rounded-2xl flex flex-col items-center justify-center shadow-lg ${
                      isWord
                        ? 'bg-[#2b579a] text-white shadow-[#2b579a]/25'
                        : isExcel
                        ? 'bg-[#217346] text-white shadow-[#217346]/25'
                        : 'bg-[#d24726] text-white shadow-[#d24726]/25'
                    }`}
                  >
                    <FileText className="w-9 h-9 stroke-[1.8]" />
                    <span className="text-[11px] font-black tracking-wider uppercase mt-1">
                      {previewExt.toUpperCase()}
                    </span>
                  </div>
                  <div className="absolute -bottom-2 -right-2 w-7 h-7 rounded-full bg-emerald-50 border-2 border-white flex items-center justify-center text-emerald-600 shadow-xs">
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                  </div>
                </div>

                {/* File Metadata */}
                <div className="space-y-1 max-w-md">
                  <h3 className="text-base sm:text-lg font-bold text-slate-800 break-words leading-snug">
                    {file.name}
                  </h3>
                  <p className="text-xs text-slate-400 font-medium">
                    {isWord
                      ? 'Microsoft Word Document'
                      : isExcel
                      ? 'Microsoft Excel Spreadsheet'
                      : 'Microsoft PowerPoint Presentation'}{' '}
                    • {formatFileSize(file.size)} • {formatTimeAgo(file.createdAt)}
                  </p>
                </div>

                {/* Notice */}
                <div className="w-full bg-blue-50/60 border border-blue-100 rounded-2xl p-3.5 text-xs text-slate-600 leading-relaxed text-left flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 text-[#1865F2] shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-slate-800">Clean Document Preview: </span>
                    <span>
                      Automatic download has been prevented so your file opens cleanly. Choose an option below to view or download.
                    </span>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="w-full flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => onDownload(file)}
                    className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-[#1865F2] hover:bg-[#1557d0] text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md shadow-blue-500/20 active:scale-[0.98] transition-all cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download File</span>
                  </button>

                  {previewViewUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        const isWebUrl =
                          previewViewUrl.startsWith('http://') || previewViewUrl.startsWith('https://');
                        if (isWebUrl && !previewViewUrl.includes('localhost') && !previewViewUrl.includes('127.0.0.1')) {
                          const officeViewer = `https://view.officeapps.live.com/op/view.aspx?src=${encodeURIComponent(
                            previewViewUrl
                          )}`;
                          window.open(officeViewer, '_blank', 'noopener,noreferrer');
                        } else {
                          window.open(previewViewUrl, '_blank', 'noopener,noreferrer');
                        }
                      }}
                      className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-slate-700 font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer"
                    >
                      <ExternalLink className="w-4 h-4 text-slate-500" />
                      <span>Open in Office Viewer</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="flex-1 w-full h-full min-h-0 overflow-y-auto p-4 sm:p-8 flex flex-col items-center justify-center bg-slate-50">
              <div className="w-full max-w-md bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-xl shadow-slate-200/50 flex flex-col items-center text-center space-y-4">
                <FlatDocIcon file={file} className="w-16 h-20" />
                <div className="space-y-1">
                  <h3 className="text-sm sm:text-base font-bold text-slate-800 break-words">
                    {file.name}
                  </h3>
                  <p className="text-xs text-slate-400">
                    {formatFileSize(file.size)} • {formatTimeAgo(file.createdAt)}
                  </p>
                </div>
                <p className="text-xs text-slate-500">
                  Inline preview is not supported for this file format. You can download the file to view it on your device.
                </p>
                <button
                  type="button"
                  onClick={() => onDownload(file)}
                  className="px-6 py-2.5 rounded-xl bg-[#1865F2] hover:bg-[#1557d0] text-white font-bold text-xs flex items-center gap-2 shadow-md shadow-blue-500/20 active:scale-[0.98] transition-all cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Download File</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Mobile swipe helper footer banner */}
        <div className="sm:hidden bg-slate-50 border-t border-slate-100 py-1.5 px-4 flex items-center justify-center gap-1.5 text-[11px] font-semibold text-slate-400">
          <ArrowLeft className="w-3 h-3 text-slate-400" />
          <span>Swipe right from left edge to return</span>
        </div>
      </div>
    </div>
  );
}
