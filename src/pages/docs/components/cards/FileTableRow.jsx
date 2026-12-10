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
import { formatFileSize, formatUpdatedAgo, splitFileName } from '../../utils/docsUtils';

export default function FileTableRow({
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
  const { ext } = splitFileName(file.name);
  const extLabel = ext ? ext.replace('.', '').toUpperCase() : 'FILE';

  return (
    <tr
      draggable
      onDragStart={(e) => onDragStart && onDragStart(e, file)}
      onClick={(e) => onClick && onClick(file, e)}
      onDoubleClick={(e) => onDoubleClick && onDoubleClick(file, e)}
      className={`group transition-colors duration-150 cursor-pointer select-none border-b border-gray-100 ${
        isSelected
          ? 'bg-[#F0F6FF]'
          : isActive
          ? 'bg-slate-50/90'
          : 'hover:bg-slate-50/70'
      }`}
    >
      {/* Checkbox column */}
      <td className="py-3 px-4 w-10 text-center" onClick={(e) => e.stopPropagation()}>
        {isSelectionMode || isSelected ? (
          <button
            type="button"
            onClick={(e) => onSelect && onSelect(file, e)}
            className="p-1 rounded-md text-slate-400 hover:text-slate-700 transition-colors cursor-pointer inline-flex items-center justify-center"
            title={isSelected ? 'Deselect file' : 'Select file'}
          >
            {isSelected ? (
              <div className="w-4.5 h-4.5 rounded-md bg-[#1865F2] flex items-center justify-center text-white shadow-2xs">
                <Check className="w-3 h-3 stroke-[3]" />
              </div>
            ) : (
              <div className="w-4.5 h-4.5 rounded-md border-2 border-slate-300 hover:border-[#1865F2] bg-white transition-colors" />
            )}
          </button>
        ) : (
          <div className="w-4.5 h-4.5 mx-auto" />
        )}
      </td>

      {/* Name Column with Small Doc Icon */}
      <td className="py-3 px-4 min-w-[240px]">
        <div className="flex items-center gap-3">
          <div className="shrink-0 flex items-center justify-center w-8 h-8">
            <FlatDocIcon
              file={file}
              className="w-7 h-9 drop-shadow-xs"
            />
          </div>
          <div className="min-w-0">
            <span
              className="font-bold text-xs sm:text-[13px] text-slate-800 group-hover:text-[#1865F2] transition-colors truncate block"
              title={file.name}
            >
              {file.name}
            </span>
          </div>
        </div>
      </td>

      {/* Type Badge */}
      <td className="py-3 px-4 whitespace-nowrap">
        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider bg-slate-100 text-slate-600 border border-slate-200 shadow-2xs">
          {extLabel}
        </span>
      </td>

      {/* File Size */}
      <td className="py-3 px-4 text-xs font-semibold text-slate-600 whitespace-nowrap">
        {formatFileSize(file.size)}
      </td>

      {/* Owner */}
      <td className="py-3 px-4 text-xs text-slate-500 whitespace-nowrap">
        <span className="px-2 py-0.5 rounded-md bg-slate-100/80 text-[11px] font-semibold text-slate-600">
          {file.ownerName || 'Drive'}
        </span>
      </td>

      {/* Modified Date */}
      <td className="py-3 px-4 text-xs text-slate-500 whitespace-nowrap font-medium">
        {formatUpdatedAgo(file.createdAt)}
      </td>

      {/* Actions Menu */}
      <td className="py-3 px-4 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
        <div className="relative inline-block text-left">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleMenu && onToggleMenu(file.id, e);
            }}
            className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
              isMenuOpen
                ? 'text-[#1865F2] bg-blue-50'
                : 'text-slate-400 group-hover:text-slate-600 hover:bg-slate-100'
            }`}
            title="File Actions"
          >
            <MoreVertical className="w-4 h-4" />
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
      </td>
    </tr>
  );
}
