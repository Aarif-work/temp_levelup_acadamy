import {
  FolderInput,
  Download,
  Trash2,
  MoreHorizontal,
  Check,
} from 'lucide-react';

export default function SelectionActionBar({
  selectedCount = 0,
  isBulkDownloading = false,
  onMove,
  onBulkDownload,
  onBulkDelete,
  onClearSelection,
}) {
  if (selectedCount <= 0) return null;

  return (
    <div
      className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-white/95 backdrop-blur-md text-slate-800 px-6 py-3.5 rounded-2xl shadow-[0_12px_36px_rgba(24,101,242,0.12)] flex items-center gap-3 sm:gap-4 border border-blue-100 max-w-[94vw] overflow-x-auto animate-in fade-in slide-in-from-bottom-4 duration-200 select-none"
      onClick={(e) => e.stopPropagation()}
    >
      {/* Selected Indicator + Count */}
      <div className="flex items-center gap-2.5 shrink-0">
        <div className="w-6 h-6 rounded-md bg-[#1865F2] flex items-center justify-center text-white shadow-xs">
          <Check className="w-4 h-4 stroke-[3]" />
        </div>
        <span className="font-extrabold text-sm text-slate-900 whitespace-nowrap">
          {selectedCount} {selectedCount === 1 ? 'item' : 'items'} selected
        </span>
      </div>

      <div className="h-5 w-px bg-slate-200/80 shrink-0 mx-1 hidden sm:block" />

      {/* Action Buttons matching reference screenshot */}
      <div className="flex items-center gap-2.5 shrink-0">
        {/* Move to */}
        <button
          type="button"
          onClick={onMove}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold border border-slate-200/90 shadow-2xs hover:border-slate-300 transition-all cursor-pointer whitespace-nowrap"
        >
          <FolderInput className="w-4 h-4 text-slate-600" />
          <span>Move to</span>
        </button>

        {/* Download */}
        <button
          type="button"
          onClick={onBulkDownload}
          disabled={isBulkDownloading}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold border border-slate-200/90 shadow-2xs hover:border-slate-300 transition-all cursor-pointer whitespace-nowrap disabled:opacity-50"
          title="Download selected files as a bundled .ZIP archive"
        >
          <Download className="w-4 h-4 text-slate-600" />
          <span>{isBulkDownloading ? 'Zipping...' : 'Download'}</span>
        </button>

        {/* Delete (Red styling) */}
        <button
          type="button"
          onClick={onBulkDelete}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white hover:bg-rose-50 text-rose-600 text-xs font-bold border border-rose-200/90 shadow-2xs hover:border-rose-300 transition-all cursor-pointer whitespace-nowrap"
        >
          <Trash2 className="w-4 h-4 text-rose-500" />
          <span>Delete</span>
        </button>

        {/* More Actions (visually matching reference screenshot) */}
        <button
          type="button"
          className="hidden md:flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold border border-slate-200/90 shadow-2xs hover:border-slate-300 transition-all cursor-pointer whitespace-nowrap"
        >
          <MoreHorizontal className="w-4 h-4 text-slate-600" />
          <span>More</span>
        </button>
      </div>

      {/* Clear selection link on right */}
      <button
        type="button"
        onClick={onClearSelection}
        className="ml-auto text-xs font-bold text-[#1865F2] hover:text-[#1353c7] hover:underline cursor-pointer whitespace-nowrap pl-2"
      >
        Clear selection
      </button>
    </div>
  );
}
