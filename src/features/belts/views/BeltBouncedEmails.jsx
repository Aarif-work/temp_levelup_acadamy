import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { AlertCircle, Search, Calendar, Loader2, User, Mail, ShieldAlert, BookOpen, Clock } from 'lucide-react';
import api from '../../../utils/api';
import { Modal } from '../../../components/ui/Modal';
import { useDataStore } from '../../../store/useDataStore';

export default function BeltBouncedEmails() {
  const { classId, beltId } = useParams();
  const targetClassId = classId || beltId;
  const [bounces, setBounces] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const { parents, fetchParents, updateParent } = useDataStore();

  const [selectedLog, setSelectedLog] = useState(null);
  const [editedEmail, setEditedEmail] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);
  const [updateError, setUpdateError] = useState('');

  const fetchBounces = useCallback(async () => {
    try {
      setLoading(true);
      const response = await api.get('/dashboard/belt/bounced-emails', { params: { class_id: targetClassId } });
      const rawData = Array.isArray(response.data) ? response.data : [];
      const grouped = Object.values(
        rawData.reduce((acc, log) => {
          const key = `${log.parent_id}-${log.bounced_email || log.parent_email}`;
          if (!acc[key]) {
            acc[key] = { ...log, count: 0 };
          }
          acc[key].count += 1;
          return acc;
        }, {})
      );
      setBounces(grouped);
    } catch (err) {
      console.error("Failed to fetch bounced emails:", err);
    } finally {
      setLoading(false);
    }
  }, [targetClassId]);

  useEffect(() => {
    if (parents.length === 0) fetchParents();
  }, [parents.length, fetchParents]);

  useEffect(() => {
    let isMounted = true;
    const loadBounces = async () => {
      await fetchBounces();
    };
    if (isMounted) {
      loadBounces();
    }
    return () => {
      isMounted = false;
    };
  }, [targetClassId, fetchBounces]);

  return (
    <div className="space-y-6 pb-4">
      <div className="space-y-6">


      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight flex items-center gap-3">
             <div className="w-10 h-10 rounded-xl bg-rose-100 flex items-center justify-center text-rose-600">
                <AlertCircle className="w-5 h-5" />
             </div>
             Belt Bounced Emails
          </h1>
        </div>
        
        <div className="flex gap-3">
           <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input 
                type="text" 
                placeholder="Search emails..." 
                className="pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:border-[#1865F2] focus:ring-1 focus:ring-[#1865F2] w-full md:w-64"
              />
           </div>
        </div>
      </div>

      <div className="bg-white border border-slate-150 rounded-2xl overflow-hidden shadow-[0_4px_25px_rgba(244,63,94,0.01)]">
         <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left min-w-[950px]">
               <thead>
                  <tr className="bg-slate-50 border-b border-slate-150 text-[10px] font-black text-rose-600/70 uppercase tracking-widest">
                     <th className="py-4 px-6">Parent</th>
                     <th className="py-4 px-6">Report</th>
                     <th className="py-4 px-6">Date & Time</th>
                     <th className="py-4 px-6">Status & Reason</th>
                     <th className="py-4 px-6 text-right">Actions</th>
                  </tr>
               </thead>
               <tbody className="divide-y divide-slate-100 text-xs font-semibold text-slate-700">
                  {loading ? (
                     <tr>
                        <td colSpan="5" className="px-6 py-12 text-center text-slate-400">
                           <Loader2 className="w-8 h-8 animate-spin mx-auto mb-3 text-rose-500" />
                           <p className="font-bold">Loading bounced emails...</p>
                        </td>
                     </tr>
                  ) : bounces.length === 0 ? (
                     <tr>
                        <td colSpan="5" className="px-6 py-12 text-center text-slate-500 font-medium">
                           No bounced emails to display.
                        </td>
                     </tr>
                  ) : bounces.map((bounce, i) => (
                    <tr key={bounce.log_id || i} className="hover:bg-rose-50/10 transition-colors cursor-pointer group"
                        onClick={() => {
                           setSelectedLog(bounce);
                           setEditedEmail(bounce.bounced_email || bounce.parent_email || '');
                           setUpdateError('');
                        }}>
                       <td className="py-3 px-6">
                          <div className="flex flex-col min-w-0">
                             <span className="font-bold text-slate-800 text-[11px] truncate flex items-center gap-1">
                                <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                {bounce.parent_name || 'Unknown Parent'}
                                {bounce.student_names && (
                                   <span className="text-slate-500 font-semibold text-[10px] ml-1">
                                      ({bounce.student_names})
                                   </span>
                                )}
                                {bounce.count > 1 && (
                                   <span className="ml-2 inline-flex items-center justify-center bg-rose-100 text-rose-600 text-[9px] font-black h-4 px-1.5 rounded-full">
                                      {bounce.count}
                                   </span>
                                )}
                             </span>
                             <span className="text-[9.5px] text-slate-450 font-medium truncate flex items-center gap-1 mt-0.5">
                                <Mail className="w-3 h-3 text-slate-350 shrink-0" />
                                {bounce.bounced_email || bounce.parent_email || '-'}
                             </span>
                          </div>
                       </td>
                       <td className="py-3 px-6">
                          <div className="flex flex-col">
                             <span className="text-slate-800 font-bold text-[11px] flex items-center gap-1 leading-normal">
                                <BookOpen className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                {bounce.report_title || bounce.class_name || bounce.camp_name || 'Weekly Report'}
                             </span>
                          </div>
                       </td>
                       <td className="py-3 px-6">
                          <div className="flex flex-col">
                             <span className="text-slate-600 font-bold text-[11px] whitespace-nowrap flex items-center gap-1">
                                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                                {bounce.email_sent_at ? new Date(bounce.email_sent_at).toLocaleDateString() : (bounce.report_date || '-')}
                             </span>
                             <span className="text-[9.5px] text-slate-400 font-medium whitespace-nowrap flex items-center gap-1 mt-0.5">
                                <Clock className="w-3 h-3 text-slate-350" />
                                {bounce.email_sent_at ? new Date(bounce.email_sent_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-'}
                             </span>
                          </div>
                       </td>
                       <td className="py-3 px-6">
                          <div className="flex flex-col">
                             <span className="text-[9.5px] font-black text-rose-500 bg-rose-50/50 border border-rose-100/30 px-2 py-0.5 rounded-lg uppercase tracking-wider block w-max">
                                Bounced
                             </span>
                             <span className="text-[10px] text-slate-500 italic truncate max-w-[200px] mt-0.5 font-medium block" title={bounce.bounce_reason || 'Failed to deliver'}>
                                {bounce.bounce_reason || 'Failed to deliver'}
                             </span>
                          </div>
                       </td>
                       <td className="py-3 px-6 text-right" onClick={(e) => e.stopPropagation()}>
                          <div className="flex justify-end items-center gap-1.5">
                             <button 
                               onClick={() => {
                                 setSelectedLog(bounce);
                                 setEditedEmail(bounce.bounced_email || bounce.parent_email || '');
                                 setUpdateError('');
                               }}
                               className="px-2 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-[10px] font-black transition-all cursor-pointer shadow-xs"
                             >
                                Fix & Retry
                             </button>
                          </div>
                       </td>
                    </tr>
                  ))}
               </tbody>
            </table>
         </div>
      </div>
      </div>

      <Modal
        open={!!selectedLog}
        onClose={() => setSelectedLog(null)}
        title="Bounced Email Details"
        icon={AlertCircle}
        size="lg"
      >
        {selectedLog && (
          <div className="space-y-6">
            <div className="p-4 bg-rose-50 border border-rose-100 rounded-2xl flex items-start gap-3.5">
              <div className="p-2.5 bg-rose-500 text-white rounded-xl shadow-md shadow-rose-500/10 shrink-0">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-black text-rose-950">Email Delivery Failed</h4>
                <p className="text-xs text-rose-700/90 font-medium mt-0.5 leading-relaxed">
                  A report email sent to <strong className="font-bold">{selectedLog.bounced_email || selectedLog.parent_email}</strong> bounced and was not delivered.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 bg-slate-50/50 border border-slate-150 rounded-2xl space-y-3">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Recipient Info</span>
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
                    <User className="w-4 h-4 text-slate-400 shrink-0" />
                    <div>
                      <span className="block text-[10px] text-slate-400 font-bold uppercase leading-none mb-0.5">Parent Name</span>
                      <span className="text-slate-800 font-bold">{selectedLog.parent_name}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
                    <Mail className="w-4 h-4 text-slate-400 shrink-0" />
                    <div>
                      <span className="block text-[10px] text-slate-400 font-bold uppercase leading-none mb-0.5">Bounced Email</span>
                      <span className="font-mono text-slate-800 font-bold">{selectedLog.bounced_email || selectedLog.parent_email}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-4 bg-slate-50/50 border border-slate-150 rounded-2xl space-y-3">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Class Details</span>
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
                    <BookOpen className="w-4 h-4 text-slate-400 shrink-0" />
                    <div>
                      <span className="block text-[10px] text-slate-400 font-bold uppercase leading-none mb-0.5">Report</span>
                      <span className="text-slate-800 font-bold">{selectedLog.report_title || selectedLog.class_name || selectedLog.camp_name || 'Weekly Report'}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
                    <Clock className="w-4 h-4 text-slate-400 shrink-0" />
                    <div>
                      <span className="block text-[10px] text-slate-400 font-bold uppercase leading-none mb-0.5">Attempted Sent Time</span>
                      <span className="text-[#1865F2] font-black uppercase tracking-wider text-[11px]">
                        {selectedLog.email_sent_at ? new Date(selectedLog.email_sent_at).toLocaleString() : '-'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-4 bg-blue-50/40 border border-blue-100/60 rounded-2xl space-y-3">
              <h5 className="text-xs font-black text-blue-950 uppercase tracking-wider">Troubleshoot & Resolve</h5>
              
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider leading-none">
                    Correct Parent Email Address
                  </label>
                  <input
                    type="email"
                    value={editedEmail}
                    onChange={(e) => setEditedEmail(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 focus:border-[#1865F2]/45 focus:outline-none transition-all text-xs font-semibold rounded-xl text-slate-800 focus:ring-4 focus:ring-blue-500/5 h-10"
                    placeholder="parent@example.com"
                  />
                </div>

                {updateError && (
                  <p className="text-[11px] font-semibold text-red-650">{updateError}</p>
                )}

                <div className="flex flex-col sm:flex-row gap-3">
                  <button
                    type="button"
                    disabled={isUpdating || !editedEmail}
                    onClick={async () => {
                      setIsUpdating(true);
                      setUpdateError('');
                      try {
                        let parentObj = parents.find((p) => String(p.id) === String(selectedLog.parent_id));
                        
                        if (parentObj) {
                          const isSecondary = parentObj.parentEmail2 && 
                            (selectedLog.bounced_email || '').toLowerCase() === parentObj.parentEmail2.toLowerCase();

                          const updates = {
                            parent_name: parentObj.name,
                            parent_email: isSecondary ? parentObj.email : editedEmail,
                            parent_phone: parentObj.phone,
                            parent_email_2: isSecondary ? editedEmail : parentObj.parentEmail2,
                            parentFirstName2: parentObj.parentFirstName2,
                            parentLastName2: parentObj.parentLastName2,
                            parentPhone2: parentObj.parentPhone2,
                          };

                          await updateParent(selectedLog.parent_id, updates);
                        } else {
                          // Fallback direct update
                          await api.put(`/admin/parents/${selectedLog.parent_id}`, {
                            parent_email: editedEmail
                          });
                        }
                        
                        // Update email status log to "sent"
                        await api.patch(`/belt-weekly-reports/access-logs/${selectedLog.log_id}/status`, {
                          email_status: "sent"
                        });

                        await fetchBounces();
                        setSelectedLog(null);
                      } catch (err) {
                        console.error(err);
                        setUpdateError(err.response?.data?.detail || err.response?.data?.message || err.message || 'Failed to update parent email');
                      } finally {
                        setIsUpdating(false);
                      }
                    }}
                    className="flex-1 py-2.5 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white rounded-xl font-bold text-xs shadow-xs transition-all cursor-pointer disabled:opacity-50 flex items-center justify-center h-10"
                  >
                    {isUpdating ? 'Saving...' : 'Save Email & Mark as Sent'}
                  </button>

                  <button
                    type="button"
                    disabled={isUpdating}
                    onClick={async () => {
                      setIsUpdating(true);
                      setUpdateError('');
                      try {
                        await api.patch(`/belt-weekly-reports/access-logs/${selectedLog.log_id}/status`, {
                          email_status: "sent"
                        });
                        await fetchBounces();
                        setSelectedLog(null);
                      } catch (err) {
                        console.error(err);
                        setUpdateError(err.response?.data?.detail || err.response?.data?.message || err.message || 'Failed to update log status');
                      } finally {
                        setIsUpdating(false);
                      }
                    }}
                    className="py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold text-xs transition-all cursor-pointer disabled:opacity-50 h-10"
                  >
                    Mark as Sent
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </Modal>

    </div>
  );
}
