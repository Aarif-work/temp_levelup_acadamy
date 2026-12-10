import { useState } from 'react';
import { CheckCircle2, AlertCircle, Calendar, User } from 'lucide-react';
import { Modal } from '../../../components/ui/Modal';
import { Button } from '../../../components/ui/Button';
import api from '../../../utils/api';

export default function TaskCompleteModal({ isOpen, onClose, task, onSuccess }) {
  const [notes, setNotes] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  if (!isOpen || !task) return null;

  const handleComplete = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      await api.post(`/status-board/tasks/${task.task_id}/complete`, {
        notes: notes || 'Completed via Status Board'
      });
      onSuccess?.();
      onClose();
    } catch (err) {
      console.error('Failed to complete task:', err);
      setError(err.response?.data?.detail || err.message || 'Failed to complete task.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Complete Action Task" size="md">
      <form onSubmit={handleComplete} className="space-y-4 font-sans">
        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-xl flex items-start gap-2 text-xs text-red-600 font-medium">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-bold text-sm text-slate-900">
              {task.title || task.next_action_title || 'Pending Task'}
            </span>
            <span className="px-2.5 py-0.5 text-xs font-bold rounded-full bg-blue-50 text-blue-700 border border-blue-200/60">
              {task.task_type || task.action_type || 'Action'}
            </span>
          </div>

          <div className="flex flex-wrap gap-3 text-xs text-slate-500 font-medium">
            {task.parent_name && (
              <span className="flex items-center gap-1">
                <User className="w-3.5 h-3.5 text-slate-400" />
                {task.parent_name}
              </span>
            )}
            {(task.due_date || task.action_due_date) && (
              <span className="flex items-center gap-1 font-bold text-amber-600">
                <Calendar className="w-3.5 h-3.5" />
                Due: {task.due_date || task.action_due_date}
              </span>
            )}
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
            Completion Outcome & Notes
          </label>
          <textarea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g. Spoke with parent, confirmed attendance, answered questions..."
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-slate-50 focus:bg-white text-slate-800 placeholder-slate-400 focus:border-[#1865F2]/40 focus:ring-2 focus:ring-[#1865F2]/10 focus:outline-none transition-all"
            autoFocus
          />
          <p className="text-[11px] text-slate-400 mt-1 font-medium">
            This completion note will be added to the family's internal activity timeline.
          </p>
        </div>

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
          <Button type="button" variant="outline" onClick={onClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            disabled={isLoading}
            className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white"
          >
            {isLoading ? 'Saving...' : (
              <>
                <CheckCircle2 className="w-4 h-4" />
                Mark Completed
              </>
            )}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
