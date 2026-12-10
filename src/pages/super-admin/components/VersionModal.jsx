import { useState, useEffect } from 'react';
import { Modal } from '../../../components/ui/Modal';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { Tag, Plus, CheckCircle, Clock, ShieldAlert, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { versionService } from '../../../services/versionService';

export default function VersionModal({ open, onClose, triggerToast }) {
  const [versionNumber, setVersionNumber] = useState('');
  const [description, setDescription] = useState('');
  const [isCurrent, setIsCurrent] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [modalError, setModalError] = useState('');
  const [versionsList, setVersionsList] = useState([]);
  const [isLoadingVersions, setIsLoadingVersions] = useState(false);

  useEffect(() => {
    if (!open) return;
    let isMounted = true;
    versionService.getVersions().then((data) => {
      if (isMounted) {
        setVersionsList(data || []);
        setIsLoadingVersions(false);
      }
    }).catch(() => {
      if (isMounted) {
        setVersionsList([]);
        setIsLoadingVersions(false);
      }
    });
    return () => { isMounted = false; };
  }, [open]);

  const handleClose = () => {
    setVersionNumber('');
    setDescription('');
    setIsCurrent(true);
    setModalError('');
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!versionNumber.trim()) {
      setModalError('Version number is required (e.g. v1.2.0)');
      return;
    }

    setModalError('');
    setIsSubmitting(true);
    try {
      const payload = {
        version_number: versionNumber.trim(),
        description: description.trim() || null,
        is_current: isCurrent,
      };

      await versionService.createVersion(payload);

      // Save locally
      if (isCurrent) {
        localStorage.setItem('app_version', versionNumber.trim());
      }

      triggerToast(`Successfully deployed system version "${versionNumber.trim()}"`, 'success');
      onClose();
      
      if (isCurrent) {
        setTimeout(() => {
          window.location.reload(true);
        }, 800);
      }
    } catch (err) {
      console.error('Create version error:', err);
      const msg = err.response?.data?.message || err.response?.data?.error || 'Failed to create system version. Please check payload and permissions.';
      setModalError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="System Release Versions"
      size="lg"
    >
      <div className="space-y-6">
        {/* Create Version Form */}
        <form onSubmit={handleSubmit} className="bg-slate-50/70 border border-slate-200/70 rounded-2xl p-4.5 space-y-4">
          <div className="flex items-center gap-2 text-slate-800 text-xs font-black uppercase tracking-wider">
            <Sparkles className="w-4 h-4 text-[#1865F2]" />
            <span>Deploy New Version Record (POST /versions)</span>
          </div>

          <AnimatePresence mode="wait">
            {modalError && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-600 text-xs font-bold flex items-center gap-2"
              >
                <ShieldAlert className="w-4 h-4 text-red-500 shrink-0" />
                <span>{modalError}</span>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Input
                label="Version Number *"
                placeholder="e.g. v1.2.0"
                value={versionNumber}
                onChange={(e) => setVersionNumber(e.target.value)}
                icon={Tag}
                required
              />
            </div>
            <div className="flex flex-col justify-end">
              <label className="flex items-center gap-2.5 cursor-pointer bg-white border border-slate-200 rounded-xl p-3 h-[42px] hover:border-slate-300 transition-all">
                <input
                  type="checkbox"
                  checked={isCurrent}
                  onChange={(e) => setIsCurrent(e.target.checked)}
                  className="w-4 h-4 text-[#1865F2] rounded focus:ring-blue-500 cursor-pointer"
                />
                <div className="flex flex-col">
                  <span className="text-xs font-bold text-slate-800">Set as Current Active Version</span>
                  <span className="text-[10px] text-slate-400 font-medium">Deactivates older version records</span>
                </div>
              </label>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
              Release Notes / Description (Optional)
            </label>
            <textarea
              rows={2}
              placeholder="e.g. Released system update with new attendance reports and auto reload"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1865F2]/20 focus:border-[#1865F2] transition-all placeholder:text-slate-400"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="h-9 px-4 text-xs"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="accent"
              size="sm"
              icon={Plus}
              isLoading={isSubmitting}
              className="h-9 px-4 text-xs font-bold shadow-sm shadow-[#1865F2]/20"
            >
              Publish & Deploy Version
            </Button>
          </div>
        </form>

        {/* Existing Versions History */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              Version History
            </span>
            <span className="text-[11px] font-bold text-slate-400">
              {versionsList.length} release records
            </span>
          </div>

          {isLoadingVersions ? (
            <div className="py-8 text-center text-xs text-slate-400 animate-pulse">
              Loading version history...
            </div>
          ) : versionsList.length === 0 ? (
            <div className="py-6 text-center text-xs text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
              No version history records found.
            </div>
          ) : (
            <div className="max-h-[220px] overflow-y-auto space-y-2 pr-1 custom-scrollbar">
              {versionsList.map((ver, idx) => {
                const isCur = ver.is_current === true || ver.is_current === 1;
                return (
                  <div
                    key={ver.id || ver.version_number || idx}
                    className={`flex items-center justify-between p-3 rounded-xl border text-xs transition-all ${
                      isCur
                        ? 'bg-emerald-50/60 border-emerald-200 text-emerald-950 shadow-2xs'
                        : 'bg-white border-slate-200 text-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-extrabold font-mono text-xs px-2 py-0.5 rounded-md bg-slate-100 text-slate-800 border border-slate-200">
                        {ver.version_number || ver.version || 'v1.0.0'}
                      </span>
                      <div>
                        <p className="font-semibold text-slate-800 text-xs">
                          {ver.description || 'No release notes provided'}
                        </p>
                        {ver.created_at && (
                          <p className="text-[10px] text-slate-400 mt-0.5">
                            Released: {new Date(ver.created_at).toLocaleString()}
                          </p>
                        )}
                      </div>
                    </div>

                    {isCur ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-emerald-700 bg-emerald-100/80 px-2 py-0.5 rounded-full border border-emerald-300/60">
                        <CheckCircle className="w-3 h-3 text-emerald-600" />
                        Active
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold text-slate-400">
                        Archived
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
