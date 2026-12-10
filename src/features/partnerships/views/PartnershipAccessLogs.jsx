import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Search, Calendar, Loader2, User, BookOpen, CheckCircle, Clock } from 'lucide-react';
import api from '../../../utils/api';

const formatDateTime = (dateStr) => {
  if (!dateStr) return '-';
  const d = new Date(dateStr);
  const now = new Date();
  
  const isYesterday = d.getDate() === now.getDate() - 1 && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  if (isYesterday) {
    return `Yesterday at ${d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`;
  }
  
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) + ', ' + d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
};

export default function PartnershipAccessLogs() {
  const { classId, partnershipId } = useParams();
  const targetClassId = classId || partnershipId;
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFilter, setDateFilter] = useState('');

  useEffect(() => {
    const fetchLogs = async () => {
      try {
        setLoading(true);
        const response = await api.get('/partner/access-logs', { params: { class_id: targetClassId } });
        const rawLogs = Array.isArray(response.data) ? response.data : [];
        setLogs(rawLogs);
      } catch (err) {
        console.error("Failed to fetch access logs:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchLogs();
  }, [targetClassId]);

  const filteredLogs = logs.filter(log => {
    const isOpened = log.is_opened || log.opened_at || log.email_status === 'opened' || log.email_status === 'OPENED';
    
    // By default (no date filter selected), only show OPENED logs.
    // If a specific date is selected, show all logs (both OPENED & UNOPENED) for that date.
    if (!dateFilter && !isOpened) {
      return false;
    }

    const matchesSearch = !searchQuery ||
      (log.student_name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (log.parent_name || '').toLowerCase().includes(searchQuery.toLowerCase());
    const matchesDate = !dateFilter ||
      (log.report_date && log.report_date.startsWith(dateFilter));
    return matchesSearch && matchesDate;
  });

  return (
    <div className="space-y-6 pb-4">
      <div className="space-y-6">

      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8">
        <div>
          <span className="text-[10px] font-black uppercase tracking-widest text-[#1865F2] block mb-1">
            Partnership Class Reports
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-800 tracking-tight">
            Parent Access Logs
          </h1>
        </div>
        
        <div className="flex flex-wrap items-center gap-3 self-start sm:self-auto shrink-0">
           <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input 
                type="text" 
                placeholder="Search logs..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-[#1865F2]/40 focus:ring-2 focus:ring-[#1865F2]/10 w-full md:w-64 transition-all"
              />
           </div>
           <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-xl border border-slate-200 shadow-2xs h-10">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5 select-none">
                 <Calendar className="w-4 h-4 text-[#1865F2]" />
                 Date:
              </span>
              <input 
                type="date" 
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="pl-2 pr-3 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-700 focus:outline-none focus:border-[#1865F2]/50 focus:bg-white h-7 transition-all cursor-pointer"
              />
           </div>
        </div>
      </div>



      <div className="bg-white border border-slate-150 rounded-2xl overflow-hidden shadow-[0_4px_25px_rgba(244,63,94,0.01)]">
         <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left min-w-[950px]">
               <thead>
                  <tr className="bg-slate-50/50 border-b border-slate-200">
                     <th className="py-4 px-6 font-black text-[10px] uppercase tracking-widest text-slate-400">Student & Parent</th>
                     <th className="py-4 px-6 font-black text-[10px] uppercase tracking-widest text-slate-400">Camp</th>
                     <th className="py-4 px-6 font-black text-[10px] uppercase tracking-widest text-slate-400">Report Date</th>
                     <th className="py-4 px-6 font-black text-[10px] uppercase tracking-widest text-slate-400">Sent Time</th>
                     <th className="py-4 px-6 font-black text-[10px] uppercase tracking-widest text-slate-400">Status</th>
                  </tr>
               </thead>
               <tbody className="divide-y divide-slate-100 text-xs font-semibold text-slate-700">
                  {loading ? (
                     <tr>
                        <td colSpan="6" className="px-6 py-12 text-center text-slate-400">
                           <Loader2 className="w-8 h-8 animate-spin mx-auto mb-3 text-[#1865F2]" />
                           <p className="font-bold">Loading access logs...</p>
                        </td>
                     </tr>
                   ) : filteredLogs.length === 0 ? (
                      <tr>
                         <td colSpan="5" className="px-6 py-12 text-center text-slate-400">
                            <p className="font-bold">{logs.length === 0 ? 'No opened emails found for this class.' : 'No logs match your search.'}</p>
                         </td>
                      </tr>
                   ) : filteredLogs.map((log, i) => (
                     <tr key={log.log_id || i} className="hover:bg-slate-50/50 transition-colors">
                        <td className="py-4 px-6">
                           <div className="flex flex-col min-w-0">
                              <span className="font-extrabold text-slate-800 text-[12px] truncate flex items-center gap-1">
                                 <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                 {log.student_name}
                              </span>
                              <span className="text-[10px] text-slate-500 font-bold truncate mt-0.5">
                                 Parent: {log.parent_name}
                              </span>
                           </div>
                        </td>
                        <td className="py-4 px-6">
                         <div className="flex items-center gap-2">
                            <BookOpen className="w-4 h-4 text-slate-400" />
                            <span className="text-[13px] font-extrabold text-slate-700">{log.className || log.camp_name || log.class_name}</span>
                         </div>
                      </td>
                       <td className="py-4 px-6 text-slate-655 font-bold text-[11px] whitespace-nowrap">
                          <span className="flex items-center gap-1">
                             <Calendar className="w-3.5 h-3.5 text-slate-400" />
                             {log.report_date ? new Date(log.report_date).toLocaleDateString('en-US', {month: 'short', day: 'numeric', year: 'numeric'}) : '-'}
                          </span>
                       </td>
                        <td className="py-4 px-6 text-slate-500 text-[11px] whitespace-nowrap">
                           {formatDateTime(log.email_sent_at)}
                        </td>
                        <td className="py-4 px-6">
                           {log.is_opened || log.opened_at || log.email_status === 'opened' || log.email_status === 'OPENED' ? (
                              <div className="flex flex-col gap-1">
                                 <span className="w-fit inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-100/60 text-emerald-600">
                                    <CheckCircle className="w-3.5 h-3.5" />
                                    OPENED
                                 </span>
                                 <span className="text-[10px] text-slate-400 font-semibold whitespace-nowrap">
                                    {formatDateTime(log.opened_at || log.email_sent_at)}
                                 </span>
                              </div>
                           ) : (
                              <span className="w-fit inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-slate-100 text-slate-600">
                                 <Clock className="w-3.5 h-3.5 text-slate-400" />
                                 {log.email_status && log.email_status !== 'sent' ? log.email_status.toUpperCase() : 'UNOPENED'}
                              </span>
                           )}
                        </td>
                    </tr>
                  ))}
               </tbody>
            </table>
         </div>
      </div>
      </div>
    </div>
  );
}
