
import { Folder, FolderPlus, X, AlertCircle } from 'lucide-react';
import { Modal } from '../../../../components/ui/Modal';
import PremiumFolderIcon from '../icons/PremiumFolderIcon';

const QUICK_FOLDER_SUGGESTIONS = [
  'Class Materials',
  'Reports & Grades',
  'Exam Papers',
  'Shared Files',
  'Assignments',
];

export default function CreateFolderModal({
  isOpen,
  onClose,
  folderName = '',
  onFolderNameChange,
  currentFolderId = null,
  currentFolderName = '',
  campusDisplayName = 'Campus',
  onSubmit,
  error = null,
  isSubmitting = false,
}) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Create New Folder"
      subtitle={
        currentFolderId
          ? `Creating inside "${currentFolderName || 'Current Folder'}"`
          : `Creating in root directory (${campusDisplayName})`
      }
      icon={FolderPlus}
      size="sm"
    >
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {/* Live Interactive Folder Preview */}
        <div className="flex flex-col items-center justify-center py-4 px-3 rounded-2xl bg-gradient-to-b from-blue-50/70 via-slate-50/50 to-white border border-blue-100/70 select-none shadow-2xs">
          <div className="transition-transform duration-200 hover:scale-105">
            <PremiumFolderIcon
              folderName={folderName.trim() || 'Folder'}
              className="w-16 h-13 drop-shadow-sm"
            />
          </div>
          <span className="text-xs font-bold text-slate-800 mt-2 truncate max-w-[220px]">
            {folderName.trim() || 'Untitled Folder'}
          </span>
          <span className="text-[10px] text-slate-400 font-medium mt-0.5">0 items • Today</span>
        </div>

        {/* Folder Name Input */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="new-folder-name" className="text-xs font-bold text-slate-700">
              Folder Name
            </label>
            <span className="text-[10px] text-slate-400 font-medium">
              {folderName.length}/60
            </span>
          </div>
          <div className="relative">
            <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-blue-500 pointer-events-none">
              <Folder className="w-4 h-4" />
            </div>
            <input
              id="new-folder-name"
              type="text"
              autoFocus
              maxLength={60}
              value={folderName}
              onChange={(e) => onFolderNameChange(e.target.value)}
              placeholder="e.g. Science Class Materials"
              className={`w-full pl-9.5 pr-8 py-2.5 text-xs font-semibold text-slate-800 bg-white border rounded-xl focus:outline-none focus:ring-4 transition-all shadow-2xs placeholder-slate-400 ${
                error
                  ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/15'
                  : 'border-slate-200/90 focus:border-[#1865F2] focus:ring-blue-500/15'
              }`}
            />
            {folderName && (
              <button
                type="button"
                onClick={() => onFolderNameChange('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 rounded-md transition-colors cursor-pointer"
                title="Clear input"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {error && (
            <p className="text-[11px] font-semibold text-rose-500 flex items-center gap-1 mt-1 animate-in fade-in">
              <AlertCircle className="w-3.5 h-3.5" />
              <span>{error}</span>
            </p>
          )}
        </div>

        {/* Quick Suggestions */}
        <div className="space-y-1.5 pt-1">
          <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">
            Quick Suggestions
          </span>
          <div className="flex flex-wrap gap-1.5">
            {QUICK_FOLDER_SUGGESTIONS.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => onFolderNameChange(tag)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                  folderName === tag
                    ? 'bg-[#1865F2] text-white shadow-xs'
                    : 'bg-slate-50 hover:bg-blue-50 text-slate-600 hover:text-[#1865F2] border border-slate-200/70'
                }`}
              >
                + {tag}
              </button>
            ))}
          </div>
        </div>

        {/* Modal Actions */}
        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!folderName.trim() || isSubmitting}
            className={`px-5 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-md ${
              folderName.trim() && !isSubmitting
                ? 'bg-gradient-to-r from-[#1865F2] to-blue-600 hover:from-blue-600 hover:to-[#1865F2] text-white shadow-blue-500/25 active:scale-[0.98]'
                : 'bg-slate-100 text-slate-400 cursor-not-allowed shadow-none'
            }`}
          >
            <FolderPlus className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>{isSubmitting ? 'Creating...' : 'Create Folder'}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
}
