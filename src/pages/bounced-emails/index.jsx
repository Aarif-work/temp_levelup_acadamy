
import { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useParams } from 'react-router-dom';
import { campService } from '../../features/camp/services/campApi';
import { useDataStore } from '../../store/useDataStore';
import {
  Mail,
  RotateCw,
  RotateCcw,
  MailCheck,
  Inbox,
  CheckCircle,
} from 'lucide-react';
import noDataIllustration from '../../assets/student-no-data.png';
import { useBouncedEmails } from './hooks/useBouncedEmails';
import { Modal } from '../../components/ui/Modal';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import EmailFilters from './components/EmailFilters';
import BouncedEmailsTable from './components/BouncedEmailsTable';
import api from '../../utils/api';
import { AlertConfirmModal } from '../../components/ui/AlertConfirmModal';
import CampusBadge from '../../components/ui/CampusBadge';
const formatDateRange = (startDateStr, endDateStr) => {
  if (!startDateStr) return "";
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const parseDate = (dStr) => {
    const parts = dStr.split("-");
    if (parts.length === 3) {
      const monthIndex = parseInt(parts[1], 10) - 1;
      const day = parseInt(parts[2], 10);
      return { month: months[monthIndex], day };
    }
    const d = new Date(dStr);
    return { month: months[d.getMonth()], day: d.getDate() };
  };
  try {
    const startObj = parseDate(startDateStr);
    if (endDateStr) {
      const endObj = parseDate(endDateStr);
      if (startObj.month === endObj.month) {
        return `${startObj.month} ${startObj.day} - ${endObj.day}`;
      } else {
        return `${startObj.month} ${startObj.day} - ${endObj.month} ${endObj.day}`;
      }
    }
    return `${startObj.month} ${startObj.day}`;
  } catch {
    return "";
  }
};

export default function BouncedEmails() {
  const {
    currentUser,
    searchParams,
    selectedCampusId,
    setSelectedCampusId,
    selectedCampId,
    setSelectedClassId,
    fromDate,
    setFromDate,
    toDate,
    setToDate,
    selectedLog,
    setSelectedLog,
    isUpdating,
    setIsUpdating,
    updateError,
    setUpdateError,
    isFixMode,
    setIsFixMode,
    bouncedLoading,
    navigate,
    activeTab,
    campSubTab,
    setCampSubTab,
    isContextClass,
    isContextCampus,
    allowedCampuses,
    filteredClasses,
    resolvedLogs,
    students,
    camps,
    campuses,
    isLoading,
    updateParent,
    parents,
    refetch,
  } = useBouncedEmails();

  const hasActiveFilters = Boolean(fromDate || toDate || selectedCampId);
  const handleResetFilters = () => {
    setFromDate('');
    setToDate('');
    setSelectedClassId('');
  };

  const { beltClasses, fetchBeltClasses } = useDataStore();
  const [fetchedCampDetails, setFetchedCampDetails] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState({ show: false, logId: null });

  useEffect(() => {
    fetchBeltClasses();
  }, [fetchBeltClasses]);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showEmailPreview, setShowEmailPreview] = useState(false);

  const [emailsState, setEmailsState] = useState({
    parent_email: '',
    parent_work_email: '',
    parent_email_2: '',
    parent_work_email_2: '',
  });

  useEffect(() => {
    if (selectedLog && isFixMode) {
      const parentObj = parents.find(p => String(p.id) === String(selectedLog.parent_id));
      if (parentObj) {
        /* eslint-disable react-hooks/set-state-in-effect */
        setEmailsState({
          parent_email: parentObj.email || '',
          parent_work_email: parentObj.parentWorkEmail || '',
          parent_email_2: parentObj.parentEmail2 || '',
          parent_work_email_2: parentObj.parentWorkEmail2 || '',
        });
        /* eslint-enable react-hooks/set-state-in-effect */
      }
    }
  }, [selectedLog, isFixMode, parents]);

  const setEditedEmail = () => {};

  const [bouncedReportDetails, setBouncedReportDetails] = useState(null);

  useEffect(() => {
    if (selectedLog && isFixMode) {
      /* eslint-disable react-hooks/set-state-in-effect */
      setBouncedReportDetails(null);
      /* eslint-enable react-hooks/set-state-in-effect */

      const safeDateStr = selectedLog.report_date ? String(selectedLog.report_date).split('T')[0] : '';
      
      // Fetch report details only if report_id or camp_id is available
      if (selectedLog.report_type === 'weekly') {
        if (selectedLog.report_id) {
          api.get(`/weekly-reports/${selectedLog.report_id}`)
            .then(res => {
              setBouncedReportDetails(res.data);
            })
            .catch(() => {});
        }
      } else if (selectedLog.report_type === 'belt') {
        if (selectedLog.report_id) {
          api.get(`/belt-weekly-reports/${selectedLog.report_id}`)
            .then(res => {
              setBouncedReportDetails(res.data);
            })
            .catch(() => {});
        }
      } else {
        if (selectedLog.camp_id && safeDateStr) {
          api.get(`/teacher/camps/${selectedLog.camp_id}/reports/${safeDateStr}`)
            .then(res => {
              setBouncedReportDetails(res.data);
            })
            .catch(() => {});
        }
      }
    }
  }, [selectedLog, isFixMode]);

  const handleDeleteLog = (logId) => {
    setDeleteConfirm({ show: true, logId });
  };

  const confirmDeleteLog = async () => {
    if (!deleteConfirm.logId) return;
    setIsDeleting(true);
    try {
      await api.delete(`/admin/reports/access-logs/${deleteConfirm.logId}`);
      window.location.reload();
    } catch (err) {
      alert("Failed to delete log: " + (err.response?.data?.detail || err.message));
    } finally {
      setIsDeleting(false);
      setDeleteConfirm({ show: false, logId: null });
    }
  };

  useEffect(() => {
    if (selectedCampId) {
      const isBeltClass = beltClasses && beltClasses.some(c => String(c.id || c.class_id) === String(selectedCampId));
      if (!isBeltClass) {
        campService.getCamp(selectedCampId)
          .then((res) => {
            setFetchedCampDetails(res);
          })
          .catch(() => {
            // Silently catch to avoid console spam
          });
      }
    }
  }, [selectedCampId, beltClasses]);

  const { campusName, campusId } = useParams();
  const handleTabChange = (targetTab) => {
    const search = searchParams.toString();
    const prefix = campusName && campusId ? `/${campusName}/${campusId}` : '';
    navigate(`${prefix}/bounced-emails/${targetTab}${search ? '?' + search : ''}`);
  };

  const formattedCampusName = campusName ? campusName.replace(/-/g, ' ').toUpperCase() : '';
  const contextCampusName = (() => {
    const campus = campuses.find((c) => String(c.campus_id || c.id) === String(selectedCampusId));
    const campusNameStr = campus?.name || formattedCampusName || 'Campus';
    if (selectedCampId) {
      const camp = camps.find((c) => String(c.id || c.camp_id || c.class_id) === String(selectedCampId)) || fetchedCampDetails;
      const campNameStr = camp?.name || camp?.camp_name || 'Camp';
      const dateRange = formatDateRange(camp?.startDate || camp?.start_date, camp?.endDate || camp?.end_date);
      const dateSuffix = dateRange ? ` (${dateRange})` : "";
      return `${campusNameStr} / ${campNameStr}${dateSuffix}`;
    }
    return campusNameStr;
  })();

  const isPartialSearch = isContextClass && !selectedCampId;
  const rowsToDisplay = isPartialSearch ? [] : resolvedLogs;

  const emailFieldsMap = [
    { type: "Primary Parent Email", key: "parent_email", label: "Primary Parent Email Address" },
    { type: "Primary Parent Work Email", key: "parent_work_email", label: "Primary Parent Work Email Address" },
    { type: "Secondary Parent Email", key: "parent_email_2", label: "Secondary Parent Email Address" },
    { type: "Secondary Parent Work Email", key: "parent_work_email_2", label: "Secondary Parent Work Email Address" },
  ];

  const bouncedTypes = selectedLog?.bounced_email_type
    ? String(selectedLog.bounced_email_type).split(',').map(s => s.trim())
    : [];

  const activeFields = emailFieldsMap.filter(f => bouncedTypes.includes(f.type));
  const fieldsToShow = activeFields.length > 0 ? activeFields : [emailFieldsMap[0]];

  const emailBodyText = (() => {
    if (!selectedLog) return '';
    const safeDateStr = selectedLog.report_date ? String(selectedLog.report_date).split('T')[0] : '';
    
    let activityDesc = "";
    if (bouncedReportDetails?.what_we_learned) {
      activityDesc = `Summary of Activities:\n-----------------------------------------\n${bouncedReportDetails.what_we_learned}\n-----------------------------------------\n\n`;
    }
    
    let previewLink;
    if (selectedLog.report_type === 'belt') {
      previewLink = selectedLog.report_id 
        ? `${window.location.origin}/parent-portal/belt-classes/${selectedLog.camp_id || selectedLog.class_id}/weekly-reports/${selectedLog.report_id}`
        : "Preview link unavailable (Backend update required)";
    } else if (selectedLog.report_type === 'weekly') {
      previewLink = selectedLog.report_id
        ? `${window.location.origin}/parent-portal/camps/${selectedLog.camp_id}/weekly-report-access`
        : "Preview link unavailable (Backend update required)";
    } else {
      previewLink = safeDateStr
        ? `${window.location.origin}/teacher/camp-report/preview/${encodeURIComponent(selectedLog.camp_name || '')}/${safeDateStr}?campId=${selectedLog.camp_id}`
        : "Preview link unavailable";
    }
    
    let linkLine = `Interactive Class Report Link: ${previewLink}`;
    
    return `${activityDesc}${linkLine}`;
  })();

  const handleUpdateEmail = async (e) => {
    e.preventDefault();
    if (!selectedLog) return;
    setIsUpdating(true);
    setUpdateError('');
    try {
      // Build payload containing ONLY the fields we want to update
      const payload = {};
      
      // Add the corrected email fields
      fieldsToShow.forEach(field => {
        payload[field.key] = emailsState[field.key].trim();
      });
      // 1. Update parent details in the database
      await updateParent(selectedLog.parent_id, payload);

      // 2. Automatically trigger actual resending of the report email to the corrected email address(es) only
      const targetEmails = fieldsToShow.map(field => emailsState[field.key].trim());
      await api.patch(`/admin/reports/access-logs/${selectedLog.log_id || selectedLog.bounced_email_id}/status`, {
        email_status: "sent",
        target_emails: targetEmails
      });

      setIsFixMode(false);
      setSelectedLog(null);
      window.location.reload();
    } catch (err) {
      setUpdateError(err.response?.data?.detail || err.response?.data?.message || err.message || 'Failed to update email address.');
    } finally {
      setIsUpdating(false);
    }
  };

  const formatDateTime = (dateStr) => {
    if (!dateStr) return '—';
    const parsedStr = dateStr.endsWith('Z') || dateStr.includes('+') ? dateStr : dateStr + 'Z';
    const d = new Date(parsedStr);
    if (isNaN(d.getTime())) return '—';

    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);

    const formatTime = (dateObj) => {
      let hours = dateObj.getHours();
      const minutes = String(dateObj.getMinutes()).padStart(2, '0');
      const ampm = hours >= 12 ? 'PM' : 'AM';
      hours = hours % 12;
      hours = hours ? hours : 12;
      const formattedHours = String(hours).padStart(2, '0');
      return `${formattedHours}:${minutes} ${ampm}`;
    };

    if (diffMs >= 0 && diffHours < 24) {
      if (diffMins < 1) return 'Just now';
      if (diffMins < 60) return `${diffMins}m ago`;
      return `${diffHours}h ago`;
    }

    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const compareDate = new Date(d.getFullYear(), d.getMonth(), d.getDate());

    if (compareDate.getTime() === yesterday.getTime()) {
      return `Yesterday at ${formatTime(d)}`;
    }

    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${monthNames[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}, ${formatTime(d)}`;
  };

  return (
    <div className="flex flex-col h-[calc(100vh-76px)] lg:h-[calc(100vh-28px)] space-y-4 font-sans text-slate-800">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 shrink-0">
        <div>
          <CampusBadge name={contextCampusName} />
          <h2 className="text-3xl font-extrabold tracking-tight text-slate-900">
            Bounced Email Failures
          </h2>
        </div>

        <div className="flex flex-col items-end gap-3 shrink-0">
          <div className="flex items-center gap-4">
            <EmailFilters
              allowedCampuses={allowedCampuses}
              isContextCampus={isContextCampus}
              selectedCampusId={selectedCampusId}
              setSelectedCampusId={setSelectedCampusId}
              setSelectedClassId={setSelectedClassId}
              selectedCampId={selectedCampId}
              isContextClass={isContextClass}
              filteredClasses={filteredClasses}
              fromDate={fromDate}
              setFromDate={setFromDate}
              toDate={toDate}
              setToDate={setToDate}
            />
          </div>
        </div>
      </div>



      {(!selectedCampId || (selectedCampId && !beltClasses?.some(c => String(c.id || c.class_id) === String(selectedCampId)))) && (
        <div className="flex flex-col shrink-0">
          <div className="border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-6">
              <button
                onClick={() => handleTabChange(campSubTab || 'daily')}
                className={`pb-3 text-xs font-bold tracking-wider uppercase border-b-2 transition-all ${
                  activeTab === 'daily' || activeTab === 'weekly'
                    ? 'border-[#1865F2] text-[#1865F2]'
                    : 'border-transparent text-slate-400 hover:text-slate-600'
                }`}
              >
                Camp Reports
              </button>

              {!selectedCampId && (
                <button
                  onClick={() => handleTabChange('belt')}
                  className={`pb-3 text-xs font-bold tracking-wider uppercase border-b-2 transition-all ${
                    activeTab === 'belt'
                      ? 'border-[#1865F2] text-[#1865F2]'
                      : 'border-transparent text-slate-400 hover:text-slate-600'
                  }`}
                >
                  Belt Reports
                </button>
              )}

              {!selectedCampId && (
                <button
                  onClick={() => handleTabChange('partnership')}
                  className={`pb-3 text-xs font-bold tracking-wider uppercase border-b-2 transition-all ${
                    activeTab === 'partnership'
                      ? 'border-[#1865F2] text-[#1865F2]'
                      : 'border-transparent text-slate-400 hover:text-slate-600'
                  }`}
                >
                  Partnership Reports
                </button>
              )}
            </div>

            {(activeTab === 'daily' || activeTab === 'weekly') && (
              <div className="pb-2 flex items-center gap-2">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest hidden sm:inline">Report View:</span>
                <div className="inline-flex p-0.5 bg-slate-100 rounded-lg border border-slate-200">
                  <button
                    onClick={() => {
                      setCampSubTab('daily');
                      handleTabChange('daily');
                    }}
                    className={`px-3 py-1 text-xs font-extrabold rounded-md transition-all cursor-pointer ${
                      activeTab === 'daily'
                        ? 'bg-white text-[#1865F2] shadow-xs'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    Daily Reports
                  </button>
                  <button
                    onClick={() => {
                      setCampSubTab('weekly');
                      handleTabChange('weekly');
                    }}
                    className={`px-3 py-1 text-xs font-extrabold rounded-md transition-all cursor-pointer ${
                      activeTab === 'weekly'
                        ? 'bg-white text-[#1865F2] shadow-xs'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    Weekly Reports
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <AnimatePresence mode="wait">
        <motion.div
          key={`${activeTab}-${selectedCampusId}-${selectedCampId}-${fromDate}-${toDate}-${rowsToDisplay.length === 0 ? 'empty' : 'list'}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.12 }}
          className="flex-1 flex flex-col min-h-0"
        >
          {bouncedLoading || isLoading ? (
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden flex-1 flex flex-col min-h-0 p-6 space-y-3">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="flex items-center justify-between py-3 border-b border-slate-50">
                  <div className="h-4 bg-slate-200/70 rounded-md w-1/4" />
                  <div className="h-4 bg-slate-150/70 rounded-md w-1/4" />
                  <div className="h-4 bg-slate-150/70 rounded-md w-1/5" />
                  <div className="h-4 bg-slate-200/70 rounded-md w-1/6" />
                </div>
              ))}
            </div>
          ) : isPartialSearch ? (
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden flex-1 flex flex-col items-center justify-center py-24 px-4 text-center">
              <div className="relative mb-6">
                <div className="absolute inset-0 bg-[#1865F2] blur-[24px] opacity-10 rounded-full" />
                <div className="relative w-20 h-20 bg-white border border-slate-200/80 rounded-3xl shadow-3xs flex items-center justify-center">
                  <Mail className="w-9 h-9 text-[#1865F2]" />
                </div>
              </div>
              <h3 className="text-lg font-black text-slate-800 mb-2 tracking-tight">
                Select a Camp
              </h3>
              <p className="text-xs font-bold text-slate-400 max-w-xs mx-auto leading-relaxed">
                To view delivery logs for a specific camp, please select the Camp class.
              </p>
            </div>
          ) : rowsToDisplay.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-100/90 shadow-[0_4px_30px_-4px_rgba(0,0,0,0.03)] p-8 sm:p-12 md:p-16 flex flex-col items-center justify-center text-center relative overflow-hidden flex-1">
              {/* 3D Illustration */}
              <div className="relative mb-6 flex justify-center items-center">
                <img
                  src={noDataIllustration}
                  alt="No bounced emails"
                  className="w-72 sm:w-80 md:w-96 max-w-full h-auto object-contain select-none pointer-events-none"
                  draggable="false"
                />
              </div>

              {/* Heading */}
              <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mb-2">
                {fromDate || toDate ? "No failures for this date range" : "No bounces found"}
              </h3>

              {/* Subtitle */}
              <p className="text-slate-500 text-sm sm:text-base max-w-lg mx-auto mb-8 leading-relaxed font-normal">
                {fromDate || toDate
                  ? "All report delivery attempts in this date range succeeded with zero bounce errors."
                  : `All parent report emails were delivered successfully! There are no bounced or failed delivery attempts recorded for ${activeTab === 'daily' ? 'daily' : activeTab === 'weekly' ? 'weekly' : activeTab === 'belt' ? 'belt' : 'partnership'} reports.`}
              </p>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 mb-14">
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1865F2] hover:bg-blue-600 text-white font-semibold text-sm shadow-md shadow-blue-500/20 active:scale-[0.98] transition-all cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Reset Filters</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => refetch && refetch()}
                  className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm transition-all cursor-pointer active:scale-[0.98] ${
                    hasActiveFilters
                      ? 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                      : 'bg-[#1865F2] hover:bg-blue-600 text-white shadow-md shadow-blue-500/20'
                  }`}
                >
                  <RotateCw className="w-4 h-4" />
                  <span>Refresh Bounces</span>
                </button>
              </div>

              {/* Bottom Quick-Guide / Feature Highlights */}
              <div className="w-full max-w-2xl pt-8 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-6 text-left">
                {/* 100% Delivery */}
                <div className="flex items-center gap-3.5 p-3 rounded-2xl hover:bg-slate-50/70 transition-all cursor-default group">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-50/90 text-emerald-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                    <MailCheck className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-900 group-hover:text-emerald-600 transition-colors">100% Delivery</div>
                    <div className="text-xs text-slate-500 truncate">Reports delivered smoothly</div>
                  </div>
                </div>

                {/* Bounce Monitor */}
                <div className="flex items-center gap-3.5 p-3 rounded-2xl hover:bg-slate-50/70 transition-all cursor-default group">
                  <div className="w-12 h-12 rounded-2xl bg-blue-50/90 text-blue-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                    <Inbox className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-900 group-hover:text-blue-600 transition-colors">Bounce Monitor</div>
                    <div className="text-xs text-slate-500 truncate">Instant failure detection</div>
                  </div>
                </div>

                {/* Quick Resolution */}
                <div className="flex items-center gap-3.5 p-3 rounded-2xl hover:bg-slate-50/70 transition-all cursor-default group">
                  <div className="w-12 h-12 rounded-2xl bg-purple-50/90 text-purple-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                    <CheckCircle className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-900 group-hover:text-purple-600 transition-colors">Quick Address Fix</div>
                    <div className="text-xs text-slate-500 truncate">Fix and retry delivery</div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden flex-1 flex flex-col min-h-0">
              <BouncedEmailsTable
                rowsToDisplay={rowsToDisplay}
                students={students}
                currentUser={currentUser}
                allowedCampuses={allowedCampuses}
                formatDateTime={formatDateTime}
                setSelectedLog={setSelectedLog}
                setEditedEmail={setEditedEmail}
                setIsFixMode={setIsFixMode}
                handleDeleteLog={handleDeleteLog}
              />
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      {/* Edit Parent Email Modal */}
      <Modal
        open={isFixMode}
        onClose={() => {
          setIsFixMode(false);
          setSelectedLog(null);
        }}
        title="Update Parent Email Address"
        subtitle={`Update delivery details for ${selectedLog?.parent_name || 'Parent'}`}
        size="md"
      >
        <form onSubmit={handleUpdateEmail} className="space-y-4">
          {updateError && (
            <div className="p-3 bg-rose-50 border border-rose-100 text-rose-700 text-xs rounded-xl font-medium">
              {updateError}
            </div>
          )}
          
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-450 uppercase tracking-wider block">
              Bounced Target Email Address
            </label>
            <div className="bg-slate-50 border border-slate-150 rounded-xl px-3.5 py-2.5 text-xs font-bold text-slate-500">
              {selectedLog?.bounced_email}
            </div>
          </div>

          {selectedLog?.bounce_reason && (
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-450 uppercase tracking-wider block">
                Bounce Reason / Error Details
              </label>
              <div className="bg-rose-50/40 border border-rose-100/65 rounded-xl px-3.5 py-2.5 text-xs font-bold text-rose-800 break-words leading-relaxed">
                {selectedLog.bounce_reason}
              </div>
            </div>
          )}

          {fieldsToShow.map((field) => (
            <Input
              key={field.key}
              label={field.label}
              type="email"
              placeholder="parent@domain.com"
              value={emailsState[field.key]}
              onChange={(e) => setEmailsState(prev => ({ ...prev, [field.key]: e.target.value }))}
              required
              icon={Mail}
            />
          ))}

          <div className="border border-slate-150 rounded-2xl overflow-hidden mt-4">
            <button
              type="button"
              onClick={() => setShowEmailPreview(!showEmailPreview)}
              className="w-full bg-slate-50 px-4 py-3 flex items-center justify-between text-xs font-bold text-slate-700 hover:bg-slate-100 transition-colors"
            >
              <span>Preview Outgoing Email</span>
              <span className="text-blue-600 font-extrabold">{showEmailPreview ? "Hide" : "Show"}</span>
            </button>
            {showEmailPreview && (
              <div className="p-4 bg-white border-t border-slate-150 space-y-3 text-xs text-left">
                <div>
                  <span className="font-extrabold text-[10px] text-slate-450 uppercase tracking-wider block">Recipient</span>
                  <span className="font-bold text-slate-700">{fieldsToShow.map(f => emailsState[f.key]).join(', ') || 'No corrected emails entered yet'}</span>
                </div>
                <div>
                  <span className="font-extrabold text-[10px] text-slate-455 uppercase tracking-wider block">Subject</span>
                  <span className="font-bold text-slate-700">
                    {selectedLog?.report_type === 'weekly' 
                      ? `LevelUp Academy - Weekly Report for ${selectedLog?.camp_name || 'Camp'}`
                      : selectedLog?.report_type === 'belt'
                        ? `LevelUp Academy - Weekly Report for ${selectedLog?.camp_name || 'Class'}`
                        : selectedLog?.report_title || `LevelUp Academy Daily Report - ${selectedLog?.camp_name || 'Camp'} (${selectedLog?.report_date ? selectedLog.report_date.split('T')[0] : ''})`
                    }
                  </span>
                </div>
                <div>
                  <span className="font-extrabold text-[10px] text-slate-455 uppercase tracking-wider block">Email Body Preview</span>
                  <pre className="mt-1 bg-slate-50 border border-slate-100 rounded-xl p-3 text-[11px] font-medium text-slate-600 leading-relaxed font-sans whitespace-pre-wrap max-h-48 overflow-y-auto">
{emailBodyText}
                  </pre>
                </div>
              </div>
            )}
          </div>

          <div className="flex gap-3 justify-end pt-3 border-t border-slate-100">
            <Button
              type="button"
              variant="ghost"
              className="px-5 py-2 text-xs font-bold text-slate-500 hover:bg-slate-100 rounded-xl"
              onClick={() => {
                setIsFixMode(false);
                setSelectedLog(null);
              }}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="accent"
              className="px-6 py-2 text-xs font-bold"
              loading={isUpdating}
            >
              Update & Resolve
            </Button>
          </div>
        </form>
      </Modal>

      <AlertConfirmModal
        open={deleteConfirm.show}
        title="Delete Bounced Log"
        message="Are you sure you want to delete this bounced email failure log? This action cannot be undone."
        onConfirm={confirmDeleteLog}
        onCancel={() => setDeleteConfirm({ show: false, logId: null })}
        confirmText="Delete"
        cancelText="Cancel"
        isDanger={true}
        isLoading={isDeleting}
      />
    </div>
  );
}
