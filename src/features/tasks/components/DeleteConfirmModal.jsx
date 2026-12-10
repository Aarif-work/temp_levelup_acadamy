import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, Trash2 } from 'lucide-react';
import { useTaskStore } from '../../../store/tasks/useTaskStore';
import { Button } from '../../../components/ui/Button';

export default function DeleteConfirmModal() {
  const { taskToDelete, setTaskToDelete, deleteTask } = useTaskStore();
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = async () => {
    if (!taskToDelete) return;
    setIsDeleting(true);
    try {
      await deleteTask(taskToDelete);
      setTaskToDelete(null);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleClose = () => {
    setTaskToDelete(null);
  };

  return (
    <AnimatePresence>
      {taskToDelete && (
        <div key="delete-modal-backdrop" className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={!isDeleting ? handleClose : undefined}
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
          />
          
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            className="relative w-full max-w-sm bg-white rounded-2xl shadow-xl overflow-hidden p-6"
          >
            <div className="flex flex-col items-center text-center">
              <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center mb-4">
                <AlertTriangle className="w-6 h-6 text-red-600" />
              </div>
              <h2 className="text-lg font-black text-slate-900 mb-2">Delete Task?</h2>
              <p className="text-sm text-slate-500 mb-6 font-medium">
                Are you sure you want to delete this task? This action cannot be undone.
              </p>
              
              <div className="flex w-full gap-3">
                <Button 
                  variant="outline"
                  onClick={handleClose}
                  disabled={isDeleting}
                  className="flex-1 bg-white border-slate-200 text-slate-700 hover:bg-slate-50 h-10"
                >
                  Cancel
                </Button>
                <Button 
                  variant="destructive"
                  onClick={handleDelete}
                  disabled={isDeleting}
                  className={`flex-1 bg-red-600 hover:bg-red-700 text-white h-10 ${isDeleting ? 'opacity-70 cursor-not-allowed' : ''}`}
                >
                  {isDeleting ? (
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Deleting...
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <Trash2 className="w-4 h-4" />
                      Delete
                    </div>
                  )}
                </Button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
