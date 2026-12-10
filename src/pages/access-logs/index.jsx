import { useState, useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useParams } from 'react-router-dom';
import { campService } from '../../features/camp/services/campApi';
import { useDataStore } from '../../store/useDataStore';
import {
  MailOpen,
  MousePointerClick,
  KeyRound,
  RotateCw,
  RotateCcw,
  ChevronDown,
  Check,
  Sparkles,
  Clock,
} from 'lucide-react';
import { useAccessLogs } from './hooks/useAccessLogs';
import AccessLogsTable from './components/AccessLogsTable';
import AccessLogFilters from './components/AccessLogFilters';
import noDataIllustration from '../../assets/student-no-data.png';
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

export default function AccessLogs() {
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
    logsLoading,
    hasFetched,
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
    statusFilter,
    setStatusFilter,
    refetch,
  } = useAccessLogs();

  const handleResetFilters = () => {
    setStatusFilter('email_opened');
    setFromDate('');
    setToDate('');
  };

  const { beltClasses, fetchBeltClasses } = useDataStore();
  const [fetchedCampDetails, setFetchedCampDetails] = useState(null);
  const [isStatusOpen, setIsStatusOpen] = useState(false);
  const statusRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (statusRef.current && !statusRef.current.contains(event.target)) {
        setIsStatusOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const isBeltClass = Boolean(
    selectedCampId && beltClasses && beltClasses.some(c => String(c.id || c.class_id) === String(selectedCampId))
  );

  useEffect(() => {
    fetchBeltClasses();
  }, [fetchBeltClasses]);

  useEffect(() => {
    if (selectedCampId && !isBeltClass) {
      campService.getCamp(selectedCampId)
        .then((res) => {
          setFetchedCampDetails(res);
        })
        .catch(() => {
          // Silently catch to avoid console spam
        });
    }
  }, [selectedCampId, isBeltClass]);

  const { campusName, campusId } = useParams();
  const handleTabChange = (targetTab) => {
    const search = searchParams.toString();
    const prefix = campusName && campusId ? `/${campusName}/${campusId}` : '';
    navigate(`${prefix}/access-logs/${targetTab}${search ? '?' + search : ''}`);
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

  const statusLabelMap = {
    all: 'All Status',
    logged_in: 'Site Logged In',
    clicked: 'Button Clicked',
    email_opened: 'Email Opened',
    opened: 'Any Opened',
    unopened: 'Unopened',
  };
  const currentLabel = statusLabelMap[statusFilter] || 'All Status';

  const statusOptions = [
    { value: 'all', label: 'All Status', icon: Sparkles, color: 'text-slate-600' },
    { value: 'logged_in', label: 'Site Logged In', icon: KeyRound, color: 'text-emerald-600' },
    { value: 'clicked', label: 'Button Clicked', icon: MousePointerClick, color: 'text-indigo-600' },
    { value: 'email_opened', label: 'Email Opened', icon: MailOpen, color: 'text-sky-600' },
    { value: 'unopened', label: 'Unopened / Pending', icon: Clock, color: 'text-slate-500' },
  ];
  const isDataEmpty = hasFetched && !logsLoading && !isPartialSearch && rowsToDisplay.length === 0;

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
            Parent Access Logs
          </h2>
        </div>

        <div className="flex flex-col items-end gap-3 shrink-0">
          <div className="flex items-center gap-4">
            <AccessLogFilters
              activeTab={activeTab}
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



      <div className="flex flex-col shrink-0">
        <div className="border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            {isBeltClass ? (
              <button
                className="pb-3 text-xs font-bold tracking-wider uppercase border-b-2 border-[#1865F2] text-[#1865F2]"
              >
                Belt Reports
              </button>
            ) : (
              <>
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
              </>
            )}
          </div>

          {/* Report View & Status Filter Dropdown on Right Side */}
          <div className="pb-2 flex flex-wrap items-center gap-3">
            {!isBeltClass && (activeTab === 'daily' || activeTab === 'weekly') && (
              <div className="flex items-center gap-2">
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

            <div className="relative inline-block text-left" ref={statusRef}>
              <button
                type="button"
                onClick={() => setIsStatusOpen(!isStatusOpen)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-white border-2 border-[#2b3649] hover:border-[#1865F2] text-[11px] font-extrabold text-[#1e293b] transition-all duration-200 shadow-3xs cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#1865F2]/20"
              >
                <span>{currentLabel}</span>
                <ChevronDown className={`w-3.5 h-3.5 text-[#2b3649] transition-transform duration-200 ${isStatusOpen ? 'rotate-180 text-[#1865F2]' : ''}`} />
              </button>

              <AnimatePresence>
                {isStatusOpen && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: -4 }}
                    animate={{ opacity: 1, scale: 1, y: 4 }}
                    exit={{ opacity: 0, scale: 0.95, y: -4 }}
                    transition={{ duration: 0.12 }}
                    className="absolute right-0 mt-1.5 w-48 bg-white border border-slate-200 rounded-xl shadow-xl z-50 p-1.5 space-y-0.5 normal-case tracking-normal"
                  >
                    {statusOptions.map((option) => {
                      const isSelected = (statusFilter || 'all') === option.value;
                      const OptionIcon = option.icon;
                      return (
                        <button
                          key={option.value}
                          type="button"
                          onClick={() => {
                            setStatusFilter(option.value);
                            setIsStatusOpen(false);
                          }}
                          className={`w-full text-left px-3 py-1.5 text-[11px] font-extrabold rounded-lg flex items-center justify-between transition-colors cursor-pointer ${
                            isSelected
                              ? 'bg-blue-50 text-[#1865F2]'
                              : 'text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <span className="flex items-center gap-2">
                            <OptionIcon className={`w-3.5 h-3.5 ${option.color}`} />
                            {option.label}
                          </span>
                          {isSelected && <Check className="w-3.5 h-3.5 text-[#1865F2]" />}
                        </button>
                      );
                    })}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>

      {(logsLoading || !hasFetched) ? (
        <div
          className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden flex-1 flex flex-col min-h-0"
        >
          <div className="flex-1 overflow-hidden relative bg-white">
            <table className="w-full border-collapse text-left min-w-[950px]">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-150 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                  <th className="py-4 px-6 bg-slate-50">Student & Parent</th>
                  <th className="py-4 px-6 bg-slate-50">Camp</th>
                  <th className="py-4 px-6 bg-slate-50">Report & Sent / Open Date</th>
                  <th className="py-4 px-6 bg-slate-50">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {[...Array(7)].map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="py-3.5 px-6">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-slate-200/80 shrink-0" />
                        <div className="space-y-1.5 flex-1">
                          <div className="h-3.5 bg-slate-200/80 rounded-md w-28" />
                          <div className="h-2.5 bg-slate-150 rounded-md w-20" />
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-6">
                      <div className="space-y-1.5">
                        <div className="h-3.5 bg-slate-200/80 rounded-md w-32" />
                        <div className="h-2.5 bg-slate-150 rounded-md w-24" />
                      </div>
                    </td>
                    <td className="py-3.5 px-6">
                      <div className="space-y-1.5">
                        <div className="h-3.5 bg-slate-200/80 rounded-md w-24" />
                        <div className="h-2.5 bg-slate-150 rounded-md w-28" />
                        <div className="h-2 bg-slate-150/70 rounded-md w-20" />
                      </div>
                    </td>
                    <td className="py-3.5 px-6">
                      <div className="h-6 bg-slate-200/80 rounded-full w-20" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : isPartialSearch ? (
        <div
          className="bg-white rounded-3xl border border-slate-100/90 shadow-[0_4px_30px_-4px_rgba(0,0,0,0.03)] flex-1 min-h-0 overflow-y-auto p-8 sm:p-12 md:p-16 flex flex-col items-center justify-center text-center relative"
        >
          <div className="relative mb-6 flex justify-center items-center">
            <img
              src={noDataIllustration}
              alt="Select a camp"
              className="w-72 sm:w-80 max-w-full h-auto object-contain select-none pointer-events-none"
              draggable="false"
            />
          </div>
          <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-2 tracking-tight">
            Select a Camp
          </h3>
          <p className="text-slate-500 text-sm sm:text-base max-w-md mx-auto leading-relaxed font-normal">
            To view access logs for a specific camp, please select the camp class above.
          </p>
        </div>
      ) : isDataEmpty ? (
        <div
          className="bg-white rounded-3xl border border-slate-100/90 shadow-[0_4px_30px_-4px_rgba(0,0,0,0.03)] flex-1 min-h-0 overflow-y-auto p-8 sm:p-12 md:p-16 flex flex-col items-center justify-center text-center relative"
        >
          {/* 3D Illustration */}
          <div className="relative mb-6 flex justify-center items-center">
            <img
              src={noDataIllustration}
              alt="No reports found"
              className="w-72 sm:w-80 md:w-96 max-w-full h-auto object-contain select-none pointer-events-none"
              draggable="false"
            />
          </div>

          {/* Heading */}
          <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mb-2">
            {fromDate || toDate
              ? "No reports for this date range"
              : statusFilter !== 'all'
              ? `No ${currentLabel} logs found`
              : "No reports found"}
          </h3>

          {/* Subtitle */}
          <p className="text-slate-500 text-sm sm:text-base max-w-lg mx-auto mb-8 leading-relaxed font-normal">
            {fromDate || toDate
              ? "No reports have been generated or sent for the selected date range. Try clearing your date range."
              : statusFilter !== 'all'
              ? `No parent activity matched the "${currentLabel}" filter. Try switching back to all statuses.`
              : "No access logs matched your current filters. Try refining your selections or refreshing the logs."}
          </p>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 mb-14">
            {(statusFilter !== 'all' || fromDate || toDate) && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1865F2] hover:bg-blue-600 text-white font-semibold text-sm shadow-md shadow-blue-500/20 active:scale-[0.98] transition-all cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Reset All Filters</span>
              </button>
            )}
            <button
              type="button"
              onClick={refetch}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm transition-all cursor-pointer active:scale-[0.98] ${
                (statusFilter !== 'all' || fromDate || toDate)
                  ? 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                  : 'bg-[#1865F2] hover:bg-blue-600 text-white shadow-md shadow-blue-500/20'
              }`}
            >
              <RotateCw className="w-4 h-4" />
              <span>Refresh Logs</span>
            </button>
          </div>

          {/* Bottom Quick-Guide / Feature Highlights */}
          <div className="w-full max-w-2xl pt-8 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-6 text-left">
            {/* Email Opens */}
            <div
              onClick={() => setStatusFilter('email_opened')}
              className="flex items-center gap-3.5 p-3 rounded-2xl hover:bg-slate-50/70 transition-all cursor-pointer group"
              title="Filter by Email Opened"
            >
              <div className="w-12 h-12 rounded-2xl bg-sky-50/90 text-sky-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <MailOpen className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-slate-900 group-hover:text-sky-600 transition-colors">Email Opens</div>
                <div className="text-xs text-slate-500 truncate">Opened in inbox</div>
              </div>
            </div>

            {/* CTA Button Clicks */}
            <div
              onClick={() => setStatusFilter('clicked')}
              className="flex items-center gap-3.5 p-3 rounded-2xl hover:bg-slate-50/70 transition-all cursor-pointer group"
              title="Filter by Button Clicked"
            >
              <div className="w-12 h-12 rounded-2xl bg-indigo-50/90 text-indigo-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <MousePointerClick className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-slate-900 group-hover:text-indigo-600 transition-colors">Button Enters</div>
                <div className="text-xs text-slate-500 truncate">Clicked CTA button</div>
              </div>
            </div>

            {/* Site Logins */}
            <div
              onClick={() => setStatusFilter('logged_in')}
              className="flex items-center gap-3.5 p-3 rounded-2xl hover:bg-slate-50/70 transition-all cursor-pointer group"
              title="Filter by Site Logged In"
            >
              <div className="w-12 h-12 rounded-2xl bg-emerald-50/90 text-emerald-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <KeyRound className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-slate-900 group-hover:text-emerald-600 transition-colors">Site Logins</div>
                <div className="text-xs text-slate-500 truncate">Unlocked report</div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div
          className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden flex-1 flex flex-col min-h-0"
        >
          <AccessLogsTable
            activeTab={activeTab}
            rowsToDisplay={rowsToDisplay}
            students={students}
            currentUser={currentUser}
            allowedCampuses={allowedCampuses}
            formatDateTime={formatDateTime}
          />
        </div>
      )}
    </div>
  );
}
