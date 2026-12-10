import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuthStore } from '../../../store/useAuthStore';
import { Search, Plus, Eye, Edit2, Trash2, Image, Send, FileText } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertConfirmModal } from '../../../components/ui/AlertConfirmModal';
import PartnershipShareModal from '../components/PartnershipShareModal';
import { partnershipService } from '../services/partnershipApi';

export default function PartnershipReportsList() {
  const navigate = useNavigate();
  const { partnershipId, campusId, classId, campusName } = useParams();
  const _campusName = campusName || sessionStorage.getItem('activeCampusNameSlug') || 'campus';
  const campusPrefix = `/${_campusName}/${campusId}`;

  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [className, setClassName] = useState('Partnership Class');
  const [searchQuery, setSearchQuery] = useState('');

  const [modalConfig, setModalConfig] = useState({ open: false, title: '', message: '', type: 'confirm', onConfirm: null, isDanger: false });
  const [shareModalConfig, setShareModalConfig] = useState({ open: false, report: null });
  const [isDeleting, setIsDeleting] = useState(false);
  const pollingRef = useRef(null);

  const fetchReports = useCallback(async (silent = false) => {
    if (!classId) return;
    if (!silent) setLoading(true);
    try {
      const res = await partnershipService.getReports(classId);
      let data = Array.isArray(res.data) ? res.data : [];

      // Filter out only truly deleted reports
      data = data.filter(r =>
        r.isDeleted !== true &&
        r.is_deleted !== true &&
        r.is_deleted !== 1 &&
        String(r.isDeleted).toLowerCase() !== 'true' &&
        String(r.is_deleted).toLowerCase() !== 'true' &&
        String(r.is_deleted) !== '1'
      );

      // Filter by classId if report specifies a class_id
      if (classId) {
        data = data.filter(r => {
          const rClassId = r.class_id || r.classId;
          return !rClassId || String(rClassId) === String(classId);
        });
      }

      // Deduplicate by ID
      const uniqueReports = [];
      const seenIds = new Set();
      data.forEach(r => {
        const id = r.report_id || r.id;
        if (id && !seenIds.has(id)) {
          seenIds.add(id);
          uniqueReports.push(r);
        } else if (!id) {
          uniqueReports.push(r);
        }
      });

      setReports(uniqueReports);

    } catch (error) {
      console.error('Error fetching reports:', error);
      if (!silent) setReports([]);
    } finally {
      setLoading(false);
    }
  }, [classId]);

  // Refresh when window regains focus — catches background auto-saves from the create form
  useEffect(() => {
    const onFocus = () => fetchReports(true);
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [fetchReports]);

  // Poll every 15 seconds while the page is visible
  useEffect(() => {
    pollingRef.current = setInterval(() => {
      if (!document.hidden) fetchReports(true);
    }, 15000);
    return () => clearInterval(pollingRef.current);
  }, [fetchReports]);

  useEffect(() => {
    const fetchClassDetails = async () => {
      if (!classId) return;
      try {
        const res = await partnershipService.getClassesOverview().catch(() => ({ data: [] }));
        const all = Array.isArray(res.data) ? res.data : [];
        const found = all.find(c => String(c.class_id || c.id) === String(classId));
        if (found) {
          setClassName(found.partnership_name || found.program_name || 'Partnership Class');
        }
      } catch (err) {
        console.error('Failed to fetch class details:', err);
      }
    };

    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchReports();
    fetchClassDetails();
  }, [classId, fetchReports]);

  const handleDelete = (reportId) => {
    setModalConfig({
      open: true,
      title: 'Delete Weekly Report',
      message: 'Are you sure you want to delete this weekly report? This action cannot be undone.',
      type: 'confirm',
      isDanger: true,
      onConfirm: async () => {
        setIsDeleting(true);
        try {
          await partnershipService.deleteReport(classId, reportId);
          setReports(prev => prev.filter(r => r.id !== reportId && r.report_id !== reportId));
          setModalConfig({ open: false });
        } catch (error) {
          console.error('Failed to delete report:', error);
          setModalConfig({
            open: true,
            title: 'Delete Failed',
            message: 'Failed to delete report: ' + (error.response?.data?.detail || error.message),
            type: 'error'
          });
        } finally {
          setIsDeleting(false);
        }
      }
    });
  };

  const filteredReports = reports.filter(r => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const title = (r.report_title || r.reportTitle || r.title || '').toLowerCase();
    const summary = (r.lesson_summary || r.summary || '').toLowerCase();
    return title.includes(q) || summary.includes(q);
  });

  const draftReports = filteredReports.filter(r => !(r.isSent === true || r.is_sent === true || r.is_sent === 1));
  const publishedReports = filteredReports.filter(r => r.isSent === true || r.is_sent === true || r.is_sent === 1);


  const formatDateBadge = (dateStr) => {
    if (!dateStr) return { day: '--', month: '---', year: '', full: 'Date not set' };
    try {
      const cleanDateStr = dateStr.includes('T') ? dateStr : `${dateStr}T12:00:00`;
      const date = new Date(cleanDateStr);
      if (isNaN(date.getTime())) return { day: '--', month: '---', year: '', full: dateStr };
      const month = date.toLocaleDateString('en-US', { month: 'short' }).toUpperCase();
      const day = date.getDate();
      const year = date.getFullYear();
      const weekday = date.toLocaleDateString('en-US', { weekday: 'short' });
      return { day, month, year, weekday, full: `${month} ${day}, ${year}` };
    } catch {
      return { day: '--', month: '---', year: '', full: dateStr };
    }
  };

  const renderReportCard = (report) => {
    const reportId = report.id || report.report_id;
    const isShared = report.isSent === true || report.is_sent === true || report.is_sent === 1;
    const rawDate = report.session_date || report.classDate || report.class_date;
    const dateObj = formatDateBadge(rawDate);

    return (
      <motion.div
        key={reportId}
        layout
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="relative bg-white rounded-2xl border border-[#1865F2]/15 shadow-[0_8px_32px_rgba(24,101,242,0.08)] hover:shadow-[0_12px_40px_rgba(24,101,242,0.15)] hover:border-[#1865F2]/30 transition-all duration-300 overflow-hidden group hover:-translate-y-0.5 flex flex-col justify-between"
      >
        <div className={`absolute left-0 top-0 bottom-0 w-[4px] ${isShared ? 'bg-emerald-500' : 'bg-red-500'}`} />

        <div className="p-4 pl-5 flex-1 flex flex-col justify-between gap-3">
          <div>
            {/* Prominent Date Banner Header & Status */}
            <div className="flex items-center justify-between gap-3 mb-3 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-3">
                {/* Large Calendar Date Badge */}
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-100/80 flex flex-col items-center justify-center shrink-0 shadow-xs group-hover:border-[#1865F2]/30 transition-colors">
                  <span className="text-[9px] font-black tracking-widest text-[#1865F2] uppercase leading-none">
                    {dateObj.month}
                  </span>
                  <span className="text-base font-black text-slate-800 leading-tight">
                    {dateObj.day}
                  </span>
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-black text-slate-800 tracking-tight">
                      {dateObj.weekday ? `${dateObj.weekday}, ${dateObj.full}` : dateObj.full}
                    </span>
                  </div>
                  <span className="text-[10px] font-extrabold text-[#1865F2] block mt-0.5">
                    {className}
                  </span>
                </div>
              </div>

              {isShared ? (
                <span className="shrink-0 text-[9px] font-black px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-100/60">
                  Published
                </span>
              ) : (
                <span className="shrink-0 text-[9px] font-black px-2 py-0.5 rounded-lg bg-rose-50 text-rose-600 border border-rose-100/60">
                  Draft
                </span>
              )}
            </div>

            {/* Report Title */}
            <h3 className="font-black text-slate-800 text-sm leading-snug line-clamp-1 group-hover:text-[#1865F2] transition-colors mb-1">
              {report.report_title || report.reportTitle || report.title || 'Weekly Report'}
            </h3>

            {/* Description */}
            <p className="text-[11px] font-medium text-slate-500 line-clamp-2 leading-relaxed mb-2">
              {report.lesson_summary || report.summary || 'No summary provided.'}
            </p>

            {/* Meta Info */}
            {report.moments_photos?.length > 0 && (
              <div className="mb-2">
                <span className="inline-flex items-center gap-1 text-[9px] bg-slate-50 text-slate-500 font-extrabold px-2 py-0.5 rounded-md border border-slate-200/60">
                  <Image className="w-3 h-3 text-slate-400" />
                  {report.moments_photos.length} photo{report.moments_photos.length > 1 ? 's' : ''}
                </span>
              </div>
            )}

            {/* Teacher Notes */}
            <div className="px-2.5 py-1.5 bg-slate-50/80 rounded-xl border border-slate-100/80">
              <p className="text-[9px] font-black text-slate-400 uppercase tracking-wide">Teacher Notes</p>
              <p className="text-[10px] font-semibold text-slate-600 line-clamp-1 mt-0.5">
                {report.instructor_notes || report.instructorNotes || "Excellent participation and teamwork observed."}
              </p>
            </div>
          </div>

          {/* Actions Row */}
          <div className="flex items-center gap-1.5 border-t border-slate-100 pt-2.5 mt-1">
            <button
              title="View Report"
              onClick={() => {
                const token = useAuthStore.getState().accessToken;
                const isTeacherRole = useAuthStore.getState().user?.role === 'teacher';
                const tokenParam = isTeacherRole ? `teacherToken=${token}` : `adminToken=${token}`;
                window.open(`/parent-portal/partnership-classes/${classId}/weekly-reports/${reportId}?${tokenParam}`, '_blank');
              }}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-[10px] font-bold text-[#1865F2] bg-[#1865F2]/8 hover:bg-[#1865F2] hover:text-white transition-all duration-300 border border-[#1865F2]/10 hover:border-transparent hover:shadow-sm hover:shadow-[#1865F2]/20 active:scale-95"
            >
              <Eye className="w-3.5 h-3.5" />
              View
            </button>
            {(!isShared && useAuthStore.getState().user?.role !== 'teacher') && (
              <button
                title="Publish"
                onClick={() => setShareModalConfig({ open: true, report })}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-[10px] font-bold text-emerald-600 bg-emerald-50 hover:bg-emerald-600 hover:text-white transition-all duration-300 border border-emerald-100 hover:border-transparent hover:shadow-sm hover:shadow-emerald-600/20 active:scale-95"
              >
                <Send className="w-3.5 h-3.5" />
                Publish
              </button>
            )}

            <div className="flex-1" />

            {!isShared && (
              <button
                title="Edit"
                onClick={() => navigate(`${campusPrefix}/partnerships/${partnershipId}/classes/${classId}/reports/create`, { state: { editReportId: reportId, classDate: report.session_date || report.class_date || report.classDate } })}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-all duration-150"
              >
                <Edit2 className="w-3.5 h-3.5" />
              </button>
            )}
            {(!isShared && useAuthStore.getState().user?.role !== 'teacher') && (
              <button
                title="Delete"
                onClick={() => handleDelete(reportId)}
                className="p-1.5 rounded-lg text-slate-300 hover:text-red-500 hover:bg-red-50 transition-all duration-150"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </motion.div>
    );
  };

  return (
    <div className="space-y-6 pb-4">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-[32px] font-extrabold text-slate-900 tracking-tight">Reports</h1>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search reports..."
              className="pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:border-[#1865F2] focus:ring-1 focus:ring-[#1865F2] w-full md:w-64 text-slate-600 placeholder:text-slate-400 shadow-sm"
            />
          </div>
          <button
            onClick={() => navigate(`${campusPrefix}/partnerships/${partnershipId}/classes/${classId}/reports/create`)}
            className="flex items-center gap-2 px-5 py-2.5 bg-[#1865F2] text-white font-black text-sm rounded-xl hover:bg-blue-600 transition-all shadow-md whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" strokeWidth={3} />
            Create Report
          </button>
        </div>
      </div>

      {/* ── Draft Reports Section ────────────────────────────────────── */}
      <AnimatePresence>
        {!loading && draftReports.length > 0 && (
          <motion.section
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="bg-amber-50/80 border border-amber-200/80 rounded-2xl p-5"
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="w-8 h-8 rounded-xl bg-amber-100 flex items-center justify-center shrink-0">
                <FileText className="w-4 h-4 text-amber-600" />
              </div>
              <div>
                <h3 className="text-sm font-black text-amber-800">
                  {draftReports.length} Draft Report{draftReports.length > 1 ? 's' : ''} — Not Yet Published
                </h3>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              <AnimatePresence>
                {draftReports.map(report => renderReportCard(report))}
              </AnimatePresence>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* ── Published / All Reports ─────────────────────────────────── */}
      <div className="space-y-4">
        {!loading && publishedReports.length > 0 && (
          <div className="flex items-center gap-4 mb-2">
            <h3 className="text-sm font-extrabold text-slate-900">
              Published Reports <span className="text-[#1865F2] ml-1">{publishedReports.length} reports</span>
            </h3>
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-16">
            <div className="flex flex-col items-center gap-3">
              <div className="w-8 h-8 border-3 border-[#1865F2]/20 border-t-[#1865F2] rounded-full animate-spin" />
              <p className="text-xs font-bold text-slate-400">Loading reports...</p>
            </div>
          </div>
        ) : filteredReports.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 bg-white rounded-3xl border border-dashed border-slate-200 shadow-sm mt-4">
            <div className="w-12 h-12 bg-blue-50 text-[#1865F2] rounded-xl flex items-center justify-center mb-3">
              <Plus className="w-6 h-6 stroke-[2.5px]" />
            </div>
            <h3 className="text-lg font-black text-slate-900 mb-1.5">No Reports Found</h3>
            <p className="text-sm text-slate-500 font-medium mb-5 max-w-md text-center">
              {searchQuery
                ? 'No reports match your search.'
                : "It looks like there are no weekly reports for this class yet. Start by creating the first one."}
            </p>
            {!searchQuery && (
              <button
                onClick={() => navigate(`${campusPrefix}/partnerships/${partnershipId}/classes/${classId}/reports/create`)}
                className="bg-[#1865F2] text-white hover:bg-blue-700 px-6 py-2.5 rounded-xl font-black text-sm flex items-center gap-2 shadow-sm transition-all hover:-translate-y-0.5"
              >
                <Plus className="w-4 h-4 stroke-[3px]" />
                Create First Report
              </button>
            )}
          </div>
        ) : publishedReports.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <AnimatePresence>
              {publishedReports.map(report => renderReportCard(report))}
            </AnimatePresence>
          </div>
        ) : null}
      </div>

      <AlertConfirmModal
        open={modalConfig.open}
        title={modalConfig.title}
        message={modalConfig.message}
        type={modalConfig.type}
        isDanger={modalConfig.isDanger}
        isLoading={isDeleting}
        onConfirm={modalConfig.onConfirm}
        onCancel={() => setModalConfig({ ...modalConfig, open: false })}
      />
      <PartnershipShareModal
        open={shareModalConfig.open}
        onClose={() => setShareModalConfig({ open: false, report: null })}
        report={shareModalConfig.report}
        classId={classId}
        className={className}
        triggerNotification={(msg) => setModalConfig({
          open: true,
          title: 'Success',
          message: msg,
          type: 'success',
          isDanger: false,
          onConfirm: null
        })}
        onSuccess={() => {
          setReports(prev => prev.map(r =>
            (r.id === shareModalConfig.report?.id || r.report_id === shareModalConfig.report?.report_id || r.report_id === shareModalConfig.report?.id || r.id === shareModalConfig.report?.report_id)
              ? { ...r, is_sent: true, isSent: true }
              : r
          ));
        }}
      />
    </div>
  );
}
