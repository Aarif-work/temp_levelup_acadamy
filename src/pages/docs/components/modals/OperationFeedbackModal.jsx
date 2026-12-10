import { useEffect } from 'react';
import {
  UploadCloud,
  CheckCircle2,
  AlertCircle,
  ShieldAlert,
  ArrowRight,
  FileText,
  Folder,
} from 'lucide-react';
import PremiumFolderIcon from '../icons/PremiumFolderIcon';

export default function OperationFeedbackModal({
  isOpen = false,
  type = 'upload', // 'upload' | 'move'
  status = 'progress', // 'progress' | 'success' | 'error'
  title = '',
  subtitle = '',
  currentFileName = '',
  targetFolderName = '',
  currentStep = 1,
  totalSteps = 1,
  percent = 0,
  errorMessage = '',
  onClose,
}) {
  // Prevent escape or backdrop dismiss during active progress
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (status === 'progress' && e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, status]);

  if (!isOpen) return null;

  const isUpload = type === 'upload';
  const isProgress = status === 'progress';
  const isSuccess = status === 'success';
  const isError = status === 'error';

  return (
    <div
      className="fixed inset-0 z-[100] bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-4 select-none animate-in fade-in duration-200"
      onClick={(e) => e.stopPropagation()}
    >
      <div
        className="bg-white rounded-3xl shadow-2xl border border-slate-100 max-w-md w-full overflow-hidden p-6 sm:p-7 relative transition-all duration-300 transform scale-100 animate-in zoom-in-95"
        role="dialog"
        aria-modal="true"
      >
        {/* Top Floating Glow Backdrop */}
        <div className="absolute -top-12 left-1/2 -translate-x-1/2 w-48 h-24 bg-blue-500/10 blur-2xl rounded-full pointer-events-none" />

        {/* Real Animation Visual Container */}
        <div className="relative flex flex-col items-center justify-center pt-2 pb-5">
          {isProgress && isUpload && (
            <div className="w-full bg-gradient-to-b from-blue-50/80 to-indigo-50/30 border border-blue-100/90 rounded-2xl p-5 flex flex-col items-center justify-center relative overflow-hidden">
              {/* Pulsing ambient rings */}
              <div className="absolute w-28 h-28 rounded-full bg-blue-400/15 animate-ping" style={{ animationDuration: '2.5s' }} />
              <div className="absolute w-36 h-36 rounded-full bg-indigo-400/10 animate-pulse" />

              {/* Upload Cloud with Rising Particles */}
              <div className="relative z-10 flex flex-col items-center">
                <div className="w-16 h-16 rounded-2xl bg-white border border-blue-200 shadow-md shadow-blue-500/15 flex items-center justify-center text-[#1865F2] mb-2 transform hover:scale-105 transition-transform">
                  <UploadCloud className="w-9 h-9 stroke-[2.2] animate-bounce" style={{ animationDuration: '1.8s' }} />
                </div>
                <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-[#1865F2] uppercase tracking-wider">
                  <span className="w-2 h-2 rounded-full bg-[#1865F2] animate-ping" />
                  Streaming Files to Campus Drive
                </div>
              </div>
            </div>
          )}

          {isProgress && !isUpload && (
            <div className="w-full bg-gradient-to-b from-amber-50/80 to-blue-50/40 border border-blue-100/90 rounded-2xl p-5 flex flex-col items-center justify-center relative overflow-hidden">
              <div className="relative z-10 w-full flex items-center justify-center gap-4 py-2">
                {/* Source Item */}
                <div className="flex flex-col items-center">
                  <div className="w-12 h-12 rounded-xl bg-white border border-slate-200 shadow-xs flex items-center justify-center text-slate-700 animate-pulse">
                    <FileText className="w-6 h-6 text-[#1865F2]" />
                  </div>
                  <span className="text-[10px] font-bold text-slate-400 mt-1 max-w-[70px] truncate">
                    {totalSteps > 1 ? `${totalSteps} items` : 'Source'}
                  </span>
                </div>

                {/* Animated Transfer Beam */}
                <div className="flex-1 flex flex-col items-center px-1">
                  <div className="w-full flex items-center justify-center relative">
                    <div className="w-full h-0.5 border-t-2 border-dashed border-[#1865F2]/50" />
                    <div className="absolute w-6 h-6 rounded-full bg-[#1865F2] text-white flex items-center justify-center shadow-md shadow-blue-500/30 animate-pulse">
                      <ArrowRight className="w-3.5 h-3.5 stroke-[2.5]" />
                    </div>
                  </div>
                  <span className="text-[10px] font-extrabold text-[#1865F2] mt-2 uppercase tracking-wide">
                    Relocating
                  </span>
                </div>

                {/* Target Destination Folder */}
                <div className="flex flex-col items-center">
                  <div className="w-12 h-12 rounded-xl bg-white border border-blue-200 shadow-sm flex items-center justify-center transform scale-105">
                    {targetFolderName ? (
                      <PremiumFolderIcon folderName={targetFolderName} className="w-8 h-7" />
                    ) : (
                      <Folder className="w-6 h-6 text-amber-500" />
                    )}
                  </div>
                  <span className="text-[10px] font-bold text-slate-700 mt-1 max-w-[80px] truncate" title={targetFolderName || 'Drive Root'}>
                    {targetFolderName || 'Drive Root'}
                  </span>
                </div>
              </div>
            </div>
          )}

          {isSuccess && (
            <div className="flex flex-col items-center justify-center py-2 animate-in zoom-in-75 duration-300">
              <div className="w-16 h-16 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600 shadow-lg shadow-emerald-500/15 mb-3">
                <CheckCircle2 className="w-10 h-10 stroke-[2.4] animate-in zoom-in-50 duration-200" />
              </div>
            </div>
          )}

          {isError && (
            <div className="flex flex-col items-center justify-center py-2 animate-in zoom-in-75 duration-300">
              <div className="w-16 h-16 rounded-full bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600 shadow-lg shadow-rose-500/15 mb-3">
                <AlertCircle className="w-10 h-10 stroke-[2.4]" />
              </div>
            </div>
          )}

          {/* Title & Subtitle */}
          <div className="text-center mt-2 w-full">
            <h3 className="text-base sm:text-lg font-extrabold text-slate-900 tracking-tight">
              {title || (isUpload ? 'Uploading Documents...' : 'Moving Items...')}
            </h3>
            <p className="text-xs text-slate-500 font-medium mt-1 leading-relaxed px-2">
              {subtitle || (
                isProgress
                  ? 'Your files are being synchronized with the cloud storage securely.'
                  : isSuccess
                  ? 'All changes have been applied and saved successfully.'
                  : errorMessage || 'An error occurred during this operation.'
              )}
            </p>
          </div>
        </div>

        {/* Progress Bar & Details (only during active progress) */}
        {isProgress && (
          <div className="space-y-3.5 mb-5 bg-slate-50/90 border border-slate-100 rounded-2xl p-4">
            <div className="flex items-center justify-between text-xs font-bold text-slate-700">
              <span className="truncate max-w-[240px] text-slate-600">
                {currentFileName ? (
                  <span className="font-semibold text-slate-800 truncate block">
                    {currentFileName}
                  </span>
                ) : (
                  `Processing item ${currentStep} of ${totalSteps}...`
                )}
              </span>
              <span className="text-[#1865F2] font-black shrink-0 ml-2 text-sm">{Math.min(100, Math.max(0, percent))}%</span>
            </div>

            {/* Smooth animated progress track */}
            <div className="w-full bg-slate-200/80 rounded-full h-2.5 overflow-hidden p-0.5 shadow-inner">
              <div
                className="bg-gradient-to-r from-blue-600 via-indigo-500 to-blue-500 h-full rounded-full transition-all duration-300 ease-out shadow-sm"
                style={{ width: `${Math.min(100, Math.max(2, percent))}%` }}
              />
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-400 font-semibold pt-0.5">
              <span>Progress: {currentStep} / {totalSteps} {totalSteps === 1 ? 'item' : 'items'}</span>
              <span>{percent >= 100 ? 'Finalizing...' : 'Uploading'}</span>
            </div>
          </div>
        )}

        {/* Tab Lock Alert Banner */}
        {isProgress && (
          <div className="p-3 bg-amber-50/90 border border-amber-200/80 rounded-2xl flex items-center gap-2.5 text-xs font-semibold text-amber-900 shadow-2xs">
            <div className="w-6 h-6 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <ShieldAlert className="w-4 h-4 stroke-[2.4] animate-pulse" />
            </div>
            <div className="min-w-0 flex-1 leading-snug">
              <span className="font-extrabold text-amber-950 block text-[11px]">Tab Locked for Safety</span>
              <span className="text-[11px] text-amber-800/90">Please do not close or navigate away until finished.</span>
            </div>
          </div>
        )}

        {/* Action Button for Error or Completion */}
        {(isSuccess || isError) && (
          <div className="pt-3 border-t border-slate-100 flex justify-center">
            <button
              type="button"
              onClick={onClose}
              className={`w-full py-2.5 rounded-xl font-bold text-xs shadow-md transition-all cursor-pointer flex items-center justify-center gap-2 active:scale-98 ${
                isSuccess
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-500/20'
                  : 'bg-slate-900 hover:bg-slate-800 text-white shadow-slate-900/20'
              }`}
            >
              <span>{isSuccess ? 'Done' : 'Dismiss'}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
