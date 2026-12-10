
import { Edit2, X, AlertCircle } from 'lucide-react';
import { Modal } from '../../../../components/ui/Modal';
import PremiumFolderIcon from '../icons/PremiumFolderIcon';
import FlatDocIcon from '../icons/FlatDocIcon';

export default function RenameModal({
  isOpen,
  item,
  onClose,
  onNameChange,
  onSubmit,
  error,
}) {
  if (!isOpen || !item) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={item.type === 'folder' ? 'Rename Folder' : 'Rename Document'}
      subtitle={`Updating name for "${item.originalFullName || item.name || ''}"`}
      icon={Edit2}
      size="sm"
    >
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {/* Live Preview */}
        <div className="flex flex-col items-center justify-center py-4 px-3 rounded-2xl bg-gradient-to-b from-blue-50/70 via-slate-50/50 to-white border border-blue-100/70 select-none shadow-2xs">
          {item.type === 'folder' ? (
            <PremiumFolderIcon
              folderName={item.name || 'Folder'}
              className="w-16 h-13 drop-shadow-sm"
            />
          ) : (
            <FlatDocIcon
              file={{ name: `${item.name?.trim() || 'document'}${item.extension || ''}` }}
              className="w-12 h-15 drop-shadow-sm"
            />
          )}
          <span className="text-xs font-bold text-slate-800 mt-2 truncate max-w-[220px]">
            {item.name?.trim() ? `${item.name.trim()}${item.extension || ''}` : 'Untitled'}
          </span>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="rename-item-name" className="text-xs font-bold text-slate-700">
              New Name
            </label>
            <span className="text-[10px] text-slate-400 font-medium">
              {(item.name || '').length}/120
            </span>
          </div>
          <div className="relative">
            <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-blue-500 pointer-events-none">
              <Edit2 className="w-3.5 h-3.5" />
            </div>
            <input
              id="rename-item-name"
              type="text"
              autoFocus
              maxLength={120}
              value={item.name || ''}
              onChange={(e) => onNameChange(e.target.value)}
              className={`w-full pl-9.5 ${
                item.extension ? 'pr-20' : 'pr-8'
              } py-2.5 text-xs font-semibold text-slate-800 bg-white border rounded-xl focus:outline-none focus:ring-4 transition-all shadow-2xs placeholder-slate-400 ${
                error
                  ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/15'
                  : 'border-slate-200/90 focus:border-[#1865F2] focus:ring-blue-500/15'
              }`}
            />
            {item.extension ? (
              <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
                {item.name && (
                  <button
                    type="button"
                    onClick={() => onNameChange('')}
                    className="p-1 text-slate-400 hover:text-slate-600 rounded-md transition-colors cursor-pointer"
                    title="Clear input"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
                <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200/80 text-[11px] font-bold text-slate-500 select-none">
                  {item.extension}
                </span>
              </div>
            ) : item.name ? (
              <button
                type="button"
                onClick={() => onNameChange('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 rounded-md transition-colors cursor-pointer"
                title="Clear input"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            ) : null}
          </div>

          {error && (
            <p className="text-[11px] font-semibold text-rose-500 flex items-center gap-1 mt-1 animate-in fade-in">
              <AlertCircle className="w-3.5 h-3.5" />
              <span>{error}</span>
            </p>
          )}
        </div>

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
            disabled={!item.name?.trim()}
            className={`px-5 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-md ${
              item.name?.trim()
                ? 'bg-gradient-to-r from-[#1865F2] to-blue-600 hover:from-blue-600 hover:to-[#1865F2] text-white shadow-blue-500/25 active:scale-[0.98]'
                : 'bg-slate-100 text-slate-400 cursor-not-allowed shadow-none'
            }`}
          >
            <span>Save Name</span>
          </button>
        </div>
      </form>
    </Modal>
  );
}
