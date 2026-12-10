import {
  Eye,
  MoreVertical,
  CheckSquare,
  Download,
  Copy,
  Edit2,
  FolderInput,
  Trash2,
  Check,
} from 'lucide-react';
import FlatDocIcon from '../icons/FlatDocIcon';
import { formatFileSize, formatUpdatedAgo } from '../../utils/docsUtils';

export default function FileCard({
  file,
  isSelected = false,
  isMenuOpen = false,
  isActive = false,
  isSelectionMode = false,
  onSelect,
  onClick,
  onDoubleClick,
  onDragStart,
  onToggleMenu,
  onPreview,
  onDownload,
  onCopy,
  onRename,
  onMove,
  onDelete,
}) {
  return (
    <div
      draggable
      onDragStart={(e) => onDragStart && onDragStart(e, file)}
      onClick={(e) => onClick && onClick(file, e)}
      onDoubleClick={(e) => onDoubleClick && onDoubleClick(file, e)}
      className={`rounded-2xl border transition-all duration-200 ease-out p-3.5 sm:p-4 flex flex-col justify-between items-center text-center relative cursor-pointer min-h-[160px] sm:min-h-[165px] group select-none ${
        isSelected
          ? 'border-[#1865F2] ring-1 ring-[#1865F2] bg-[#F0F6FF] shadow-[0_8px_20px_rgba(24,101,242,0.1)]'
          : isActive
          ? 'border-blue-300 bg-slate-50/60 shadow-xs'
          : 'bg-white border-slate-200/80 shadow-[0_2px_12px_rgba(0,0,0,0.02)] hover:-translate-y-1 hover:border-blue-200 hover:shadow-[0_12px_28px_rgba(24,101,242,0.08)]'
      }`}
    >
      {/* Top Row: Checkbox on left (only visible in selection mode or when selected), three-dot menu on right */}
      <div className="w-full flex items-center justify-between z-10 min-h-[20px]">
        {isSelectionMode || isSelected ? (
          <button
            type="button"
            onClick={(e) => onSelect && onSelect(file, e)}
            className="p-0.5 rounded-md text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
            title={isSelected ? 'Deselect file' : 'Select file'}
          >
            {isSelected ? (
              <div className="w-4.5 h-4.5 rounded-md bg-[#1865F2] flex items-center justify-center text-white shadow-2xs">
                <Check className="w-3 h-3 stroke-[3]" />
              </div>
            ) : (
              <div className="w-4.5 h-4.5 rounded-md border-2 border-slate-300/90 hover:border-[#1865F2] bg-white transition-colors" />
            )}
          </button>
        ) : (
          <div className="w-4.5 h-4.5" />
        )}

        <div className="relative">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleMenu && onToggleMenu(file.id, e);
            }}
            className={`w-6 h-6 rounded-md flex items-center justify-center transition-colors cursor-pointer ${
              isMenuOpen
                ? 'text-[#1865F2] bg-blue-50'
                : 'text-slate-400 group-hover:text-slate-600 hover:bg-slate-100'
            }`}
            title="File Actions"
          >
            <MoreVertical className="w-3.5 h-3.5" />
          </button>

          {/* Three-Dot Dropdown Menu for File */}
          {isMenuOpen && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute right-0 top-full mt-1.5 w-44 bg-white rounded-2xl shadow-xl border border-slate-200 py-1.5 z-50 text-left animate-in fade-in zoom-in-95 duration-100"
            >
              <button
                type="button"
                onClick={(e) => onPreview && onPreview(file, e)}
                className="w-full px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-2.5 cursor-pointer"
              >
                <Eye className="w-4 h-4 text-blue-500" />
                <span>Preview</span>
              </button>
              <button
                type="button"
                onClick={(e) => {
                  onSelect && onSelect(file, e);
                  onToggleMenu && onToggleMenu(null);
                }}
                className="w-full px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-2.5 cursor-pointer"
              >
                <CheckSquare className="w-4 h-4 text-blue-500" />
                <span>Select</span>
              </button>
              <button
                type="button"
                onClick={(e) => onDownload && onDownload(file, e)}
                className="w-full px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-2.5 cursor-pointer"
              >
                <Download className="w-4 h-4 text-emerald-500" />
                <span>Download</span>
              </button>
              <button
                type="button"
                onClick={(e) => onCopy && onCopy(file, e)}
                className="w-full px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-2.5 cursor-pointer"
              >
                <Copy className="w-4 h-4 text-indigo-500" />
                <span>Make a copy</span>
              </button>
              <button
                type="button"
                onClick={() => onRename && onRename(file)}
                className="w-full px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-2.5 cursor-pointer"
              >
                <Edit2 className="w-4 h-4 text-slate-500" />
                <span>Rename</span>
              </button>
              <button
                type="button"
                onClick={() => onMove && onMove(file)}
                className="w-full px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-2.5 cursor-pointer"
              >
                <FolderInput className="w-4 h-4 text-amber-500" />
                <span>Move to...</span>
              </button>
              <div className="h-px bg-slate-100 my-1" />
              <button
                type="button"
                onClick={(e) => onDelete && onDelete(file, e)}
                className="w-full px-3.5 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 flex items-center gap-2.5 cursor-pointer"
              >
                <Trash2 className="w-4 h-4 text-rose-500" />
                <span>Delete</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Center File Type Icon with Animation */}
      <div className="w-full flex items-center justify-center py-1.5 relative my-auto">
        <FlatDocIcon
          file={file}
          className="w-12 h-15 sm:w-13 sm:h-16 group-hover:scale-[1.03] transition-transform duration-200 ease-out"
        />
      </div>

      {/* Bottom Info: Centered Bold Title + Subtitle */}
      <div className="w-full pt-1 flex flex-col items-center text-center">
        <h4
          className="font-bold text-slate-900 text-xs sm:text-[13px] truncate w-full text-center group-hover:text-[#1865F2] transition-colors leading-snug"
          title={file.name}
        >
          {file.name}
        </h4>
        <p className="text-[11px] text-slate-400 font-medium truncate w-full mt-0.5 text-center flex items-center justify-center gap-1">
          <span>{formatFileSize(file.size)}</span>
          <span className="text-slate-300">•</span>
          <span>{formatUpdatedAgo(file.createdAt)}</span>
        </p>
      </div>
    </div>
  );
}
