import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowRightLeft,
  CheckCircle2,
  X
} from 'lucide-react';
import api from '../../services/api';
import { useDataStore } from '../../store/useDataStore';

export default function TransferAlertModal({ isOpen, onClose, onAlertResolved }) {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [resolvingId, setResolvingId] = useState(null);
  const [selectedTargetCamps, setSelectedTargetCamps] = useState({});
  const { camps } = useDataStore();

  const fetchAlerts = async () => {
    try {
      setLoading(true);
      const res = await api.get('/admin/transfer-alerts', { params: { status: 'PENDING' } });
      const data = Array.isArray(res.data) ? res.data : [];
      setAlerts(data);
      
      // Default selected target camp hints
      const initialTargets = {};
      data.forEach(a => {
        initialTargets[a.alert_id] = a.to_camp_id_hint || '';
      });
      setSelectedTargetCamps(initialTargets);
    } catch (err) {
      console.error('Failed to fetch transfer alerts:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      fetchAlerts();
    }
  }, [isOpen]);

  const handleResolve = async (alertId) => {
    const targetCampId = selectedTargetCamps[alertId];
    if (!targetCampId) {
      alert('Please select a target camp to transfer this student into.');
      return;
    }

    try {
      setResolvingId(alertId);
      await api.post(`/admin/transfer-alerts/${alertId}/resolve`, {
        target_camp_id: targetCampId,
        note: 'Approved by Admin'
      });
      
      // Remove from list
      setAlerts(prev => prev.filter(a => a.alert_id !== alertId));
      if (onAlertResolved) onAlertResolved();
    } catch (err) {
      console.error('Failed to resolve transfer alert:', err);
      alert('Failed to transfer student: ' + (err.response?.data?.detail || err.message));
    } finally {
      setResolvingId(null);
    }
  };

  const handleDismiss = async (alertId) => {
    try {
      setResolvingId(alertId);
      await api.post(`/admin/transfer-alerts/${alertId}/dismiss`, { note: 'Dismissed by Admin' });
      
      setAlerts(prev => prev.filter(a => a.alert_id !== alertId));
      if (onAlertResolved) onAlertResolved();
    } catch (err) {
      console.error('Failed to dismiss alert:', err);
      alert('Failed to dismiss alert: ' + (err.response?.data?.detail || err.message));
    } finally {
      setResolvingId(null);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm"
        />

        {/* Modal Container */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden z-10 max-h-[85vh] flex flex-col"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100 bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-amber-500/20 text-amber-700 flex items-center justify-center font-bold">
                <ArrowRightLeft className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900 tracking-tight flex items-center gap-2">
                  Student Camp Transfer Alerts
                  {alerts.length > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-xs font-black">
                      {alerts.length} Pending
                    </span>
                  )}
                </h3>
                <p className="text-xs text-slate-500 font-medium mt-0.5">
                  Teachers reported that these students moved to a different camp room.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-all cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            {loading ? (
              <div className="flex flex-col items-center justify-center py-12 gap-3">
                <div className="w-8 h-8 border-3 border-amber-500/20 border-t-amber-600 rounded-full animate-spin" />
                <p className="text-xs font-bold text-slate-400">Loading pending alerts...</p>
              </div>
            ) : alerts.length === 0 ? (
              <div className="text-center py-12">
                <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-3">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h4 className="text-sm font-black text-slate-800">All Caught Up!</h4>
                <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                  There are no pending student camp transfer alerts from teachers right now.
                </p>
              </div>
            ) : (
              alerts.map((alert) => {
                const targetVal = selectedTargetCamps[alert.alert_id] || '';
                const isResolving = resolvingId === alert.alert_id;

                return (
                  <div
                    key={alert.alert_id}
                    className="p-5 rounded-2xl border border-amber-200/80 bg-amber-50/40 space-y-4 transition-all shadow-xs"
                  >
                    {/* Student and Report Info */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-amber-200/40 pb-3">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-900 flex items-center justify-center font-black text-xs">
                          {alert.student_name?.charAt(0) || 'S'}
                        </div>
                        <div>
                          <h4 className="text-sm font-black text-slate-900">
                            {alert.student_name}
                          </h4>
                          <div className="flex items-center gap-2 text-[11px] text-slate-500 font-semibold mt-0.5">
                            <span>From: <strong className="text-slate-800">{alert.from_camp_name}</strong></span>
                            <span>•</span>
                            <span>Date: <strong className="text-slate-800">{alert.alert_date}</strong></span>
                          </div>
                        </div>
                      </div>

                      {alert.reported_by_name && (
                        <span className="text-[10px] font-bold text-amber-800 bg-amber-100 px-2.5 py-1 rounded-lg self-start sm:self-auto">
                          Reported by {alert.reported_by_name}
                        </span>
                      )}
                    </div>

                    {/* Teacher's Note */}
                    {alert.note && (
                      <div className="p-3 bg-white/80 rounded-xl border border-amber-100 text-xs text-slate-700">
                        <span className="font-bold text-amber-900 block mb-0.5">Teacher's Note:</span>
                        <p className="italic">"{alert.note}"</p>
                      </div>
                    )}

                    {/* Transfer Target Dropdown */}
                    <div className="space-y-1.5">
                      <label className="block text-[11px] font-black text-slate-700 uppercase tracking-wider">
                        Reassign Student to Camp:
                      </label>
                      <select
                        value={targetVal}
                        onChange={(e) => setSelectedTargetCamps({
                          ...selectedTargetCamps,
                          [alert.alert_id]: e.target.value
                        })}
                        className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1865F2]/20 focus:border-[#1865F2]"
                      >
                        <option value="">-- Select Target Camp --</option>
                        {camps.map(c => (
                          <option key={c.id} value={c.id}>
                            {c.name} {c.id === alert.to_camp_id_hint ? '★ (Teacher Suggested)' : ''}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex items-center justify-end gap-2 pt-2">
                      <button
                        type="button"
                        disabled={isResolving}
                        onClick={() => handleDismiss(alert.alert_id)}
                        className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-600 hover:text-slate-800 transition-all cursor-pointer disabled:opacity-50"
                      >
                        Dismiss Alert
                      </button>

                      <button
                        type="button"
                        disabled={isResolving || !targetVal}
                        onClick={() => handleResolve(alert.alert_id)}
                        className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition-all shadow-sm hover:scale-[1.02] active:scale-[0.98] cursor-pointer disabled:opacity-50 disabled:pointer-events-none flex items-center gap-1.5"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>{isResolving ? 'Transferring...' : 'Confirm & Transfer Student'}</span>
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer */}
          <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex items-center justify-between text-xs text-slate-500">
            <span>Updating enrollment immediately stops wrong reports from sending.</span>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold rounded-xl transition-colors cursor-pointer"
            >
              Close
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
