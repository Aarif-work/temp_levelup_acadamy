import { useState, useEffect, useMemo, useCallback } from 'react';
import { Card } from '../../../components/ui/Card';
import { Skeleton } from '../../../components/ui/Skeleton';
import { Modal } from '../../../components/ui/Modal';
import {
  Clock,
  Calendar,
  Building,
  LogIn,
  LogOut,
  RefreshCw,
  AlertCircle,
  Search,
  Award,
  Laptop,
  Building2,
  Tag,
  BarChart2,
  ChevronLeft,
  ChevronRight,
  Eye,
  RotateCcw,
  Users
} from 'lucide-react';
import { tapTimeService } from '../../../services/tapTimeApi';

export default function TapTimeReport({
  activeCampusName,
  campusId,
  startDate: propStartDate,
  endDate: propEndDate,
  externalSearchQuery
}) {
  const getTodayStr = () => new Date().toISOString().split('T')[0];
  const getDaysAgoStr = (days) => {
    const d = new Date();
    d.setDate(d.getDate() - days);
    return d.toISOString().split('T')[0];
  };

  const [internalStartDate, setInternalStartDate] = useState(() => getDaysAgoStr(7));
  const [internalEndDate, setInternalEndDate] = useState(getTodayStr);

  const getInitialCompany = (name) => {
    if (name) {
      const lower = name.toLowerCase();
      if (lower.includes('lynnwood')) return 'lynnwood';
      if (lower.includes('sammamish')) return 'sammamish';
      if (lower.includes('bothell')) return 'bothell';
    }
    return 'sammamish';
  };

  const [selectedCompanyOverride, setSelectedCompanyOverride] = useState('');

  const companyIdentifier = useMemo(() => {
    if (selectedCompanyOverride) return selectedCompanyOverride;
    return getInitialCompany(activeCampusName);
  }, [activeCampusName, selectedCompanyOverride]);

  // View modes: 'salary' | 'summary' | 'logs'
  const [viewMode, setViewMode] = useState('salary');

  // Salary Report state
  const [salaryPayload, setSalaryPayload] = useState(null);
  const [historyPeriods, setHistoryPeriods] = useState([]);
  // 'current' | 'custom' | index string into historyPeriods ('0', '1', ...)
  const [selectedPeriodMode, setSelectedPeriodMode] = useState('current');
  const [customRangeStart, setCustomRangeStart] = useState(() => getDaysAgoStr(13));
  const [customRangeEnd, setCustomRangeEnd] = useState(getTodayStr);

  // Summary / Detailed Logs state
  const [reportData, setReportData] = useState([]);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  // Search & Type Filter
  const [localSearch, setLocalSearch] = useState('');
  const activeSearch = externalSearchQuery || localSearch;
  const [selectedTypeFilter, setSelectedTypeFilter] = useState('all');

  // Staff punches modal state
  const [selectedStaff, setSelectedStaff] = useState(null);
  const [staffPunches, setStaffPunches] = useState([]);
  const [isLoadingPunches, setIsLoadingPunches] = useState(false);

  const activeStartDate = propStartDate || internalStartDate;
  const activeEndDate = propEndDate || internalEndDate;

  // Unwrap res.data.data or res.data
  const unwrapSalaryPayload = (res) => {
    if (!res) return null;
    if (res.data && res.data.data) return res.data.data;
    if (res.data && (res.data.items || res.data.periods || res.data.period)) return res.data;
    return res;
  };

  // Load salary history periods when campus/company changes
  useEffect(() => {
    let isMounted = true;
    tapTimeService
      .getSalaryHistory({
        company_id: companyIdentifier,
        campus_id: campusId
      })
      .then((res) => {
        if (!isMounted) return;
        const payload = unwrapSalaryPayload(res);
        const list =
          (Array.isArray(payload) && payload) ||
          payload?.periods ||
          payload?.items ||
          payload?.history ||
          [];
        setHistoryPeriods(Array.isArray(list) ? list : []);
      })
      .catch((err) => {
        console.warn('[TapTimeReport] Could not fetch salary history:', err);
        if (isMounted) setHistoryPeriods([]);
      });
    return () => {
      isMounted = false;
    };
  }, [companyIdentifier, campusId]);

  const fetchTapTimeReport = useCallback(() => {
    setIsLoading(true);
    setRefreshTrigger((prev) => prev + 1);
  }, []);

  // Main data fetch effect
  useEffect(() => {
    let isMounted = true;

    if (viewMode === 'salary') {
      let requestPromise;
      if (selectedPeriodMode === 'current') {
        requestPromise = tapTimeService.getCurrentSalaryReport({
          company_id: companyIdentifier,
          campus_id: campusId
        });
      } else if (['this_week', 'past_week', 'bi_weekly', 'this_month'].includes(selectedPeriodMode)) {
        requestPromise = tapTimeService.getPeriodSalaryReport({
          company_id: companyIdentifier,
          campus_id: campusId,
          period_type: selectedPeriodMode
        });
      } else if (selectedPeriodMode === 'custom') {
        requestPromise = tapTimeService.getPeriodSalaryReport({
          company_id: companyIdentifier,
          campus_id: campusId,
          start_date: customRangeStart,
          end_date: customRangeEnd
        });
      } else {
        const idx = Number(selectedPeriodMode);
        const targetPeriod = historyPeriods[idx];
        if (targetPeriod?.start_date && targetPeriod?.end_date) {
          requestPromise = tapTimeService.getPeriodSalaryReport({
            company_id: companyIdentifier,
            campus_id: campusId,
            start_date: targetPeriod.start_date,
            end_date: targetPeriod.end_date
          });
        } else {
          requestPromise = tapTimeService.getCurrentSalaryReport({
            company_id: companyIdentifier,
            campus_id: campusId
          });
        }
      }

      requestPromise
        .then((res) => {
          if (!isMounted) return;
          const payload = unwrapSalaryPayload(res);
          setSalaryPayload(payload || null);
          setReportData(Array.isArray(payload?.items) ? payload.items : []);
          setError('');
          setIsLoading(false);
        })
        .catch((err) => {
          if (!isMounted) return;
          console.error('[TapTimeReport] Error fetching salary report:', err);
          const errMsg =
            err.response?.data?.detail ||
            err.response?.data?.message ||
            'Failed to load Salary Report.';
          setError(errMsg);
          setSalaryPayload(null);
          setReportData([]);
          setIsLoading(false);
        });
    } else {
      tapTimeService
        .getReport({
          company_identifier: companyIdentifier,
          campus_id: campusId,
          start_date: activeStartDate,
          end_date: activeEndDate,
          type: selectedTypeFilter === 'all' ? undefined : selectedTypeFilter,
          summary: viewMode === 'summary'
        })
        .then((res) => {
          if (!isMounted) return;
          if (res && Array.isArray(res.data)) {
            setReportData(res.data);
          } else if (Array.isArray(res)) {
            setReportData(res);
          } else {
            setReportData([]);
          }
          setError('');
          setIsLoading(false);
        })
        .catch((err) => {
          if (!isMounted) return;
          console.error('[TapTimeReport] Error fetching report:', err);
          const errMsg =
            err.response?.data?.detail ||
            err.response?.data?.message ||
            'Failed to load TapTime report. Please ensure you are logged in with admin privileges.';
          setError(errMsg);
          setReportData([]);
          setIsLoading(false);
        });
    }

    return () => {
      isMounted = false;
    };
  }, [
    companyIdentifier,
    campusId,
    viewMode,
    selectedPeriodMode,
    customRangeStart,
    customRangeEnd,
    historyPeriods,
    activeStartDate,
    activeEndDate,
    selectedTypeFilter,
    refreshTrigger
  ]);

  const filteredData = useMemo(() => {
    let result = reportData;
    if (activeSearch && activeSearch.trim()) {
      const q = activeSearch.toLowerCase();
      result = result.filter((item) => {
        const nameMatch = item.name && item.name.toLowerCase().includes(q);
        const pinMatch = item.pin && String(item.pin).includes(q);
        const emailMatch = item.email && item.email.toLowerCase().includes(q);
        const typeMatch = item.type && item.type.toLowerCase().includes(q);
        return nameMatch || pinMatch || emailMatch || typeMatch;
      });
    }

    if (viewMode === 'logs') {
      return [...result].sort((a, b) => {
        const timeA = a.check_in_time ? new Date(a.check_in_time).getTime() : 0;
        const timeB = b.check_in_time ? new Date(b.check_in_time).getTime() : 0;
        return timeB - timeA;
      });
    }

    return result;
  }, [reportData, activeSearch, viewMode]);

  const activeSalaryPeriod = useMemo(() => {
    if (salaryPayload?.period) return salaryPayload.period;
    if (selectedPeriodMode === 'custom') {
      return { start_date: customRangeStart, end_date: customRangeEnd, is_current: false };
    }
    const idx = Number(selectedPeriodMode);
    if (!isNaN(idx) && historyPeriods[idx]) {
      return historyPeriods[idx];
    }
    return { start_date: activeStartDate, end_date: activeEndDate, is_current: true };
  }, [salaryPayload, selectedPeriodMode, customRangeStart, customRangeEnd, historyPeriods, activeStartDate, activeEndDate]);

  const handleOpenPunches = async (item) => {
    setSelectedStaff(item);
    setStaffPunches([]);
    setIsLoadingPunches(true);
    try {
      const res = await tapTimeService.getReport({
        company_identifier: companyIdentifier,
        campus_id: campusId,
        start_date: activeSalaryPeriod?.start_date || activeStartDate,
        end_date: activeSalaryPeriod?.end_date || activeEndDate,
        emp_id: item.emp_id,
        pin: item.pin
      });
      const rows = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
      const sorted = [...rows].sort((a, b) => {
        const tA = a.check_in_time ? new Date(a.check_in_time).getTime() : 0;
        const tB = b.check_in_time ? new Date(b.check_in_time).getTime() : 0;
        return tB - tA;
      });
      setStaffPunches(sorted);
    } catch (err) {
      console.error('[TapTimeReport] Error loading staff punches:', err);
      setStaffPunches([]);
    } finally {
      setIsLoadingPunches(false);
    }
  };

  const handlePrevPeriod = () => {
    if (historyPeriods.length === 0) return;
    setIsLoading(true);
    if (selectedPeriodMode === 'current' || selectedPeriodMode === 'custom') {
      setSelectedPeriodMode('0');
    } else {
      const idx = Number(selectedPeriodMode);
      if (idx + 1 < historyPeriods.length) {
        setSelectedPeriodMode(String(idx + 1));
      }
    }
  };

  const handleNextPeriod = () => {
    setIsLoading(true);
    if (selectedPeriodMode === 'custom') {
      setSelectedPeriodMode('current');
      return;
    }
    const idx = Number(selectedPeriodMode);
    if (!isNaN(idx)) {
      if (idx <= 0) {
        setSelectedPeriodMode('current');
      } else {
        setSelectedPeriodMode(String(idx - 1));
      }
    }
  };

  const canGoPrev =
    historyPeriods.length > 0 &&
    (selectedPeriodMode === 'current' ||
      selectedPeriodMode === 'custom' ||
      Number(selectedPeriodMode) < historyPeriods.length - 1);

  const canGoNext = selectedPeriodMode !== 'current';

  const formatDateTimeParts = (isoString) => {
    if (!isoString) return { dateStr: '-', timeStr: '' };
    try {
      const d = new Date(isoString);
      if (isNaN(d.getTime())) return { dateStr: isoString, timeStr: '' };
      const dateStr = d.toLocaleDateString('en-US', {
        month: 'short',
        day: '2-digit',
        year: 'numeric'
      });
      const timeStr = d.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      });
      return { dateStr, timeStr };
    } catch {
      return { dateStr: isoString, timeStr: '' };
    }
  };

  const formatAmericanDateOnly = (dateStr) => {
    if (!dateStr) return '';
    try {
      const parts = dateStr.split('-');
      if (parts.length !== 3) return dateStr;
      const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
      return d.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
    } catch {
      return dateStr;
    }
  };

  const renderTypeBadge = (typeStr) => {
    if (!typeStr) return <span className="text-slate-400">-</span>;
    const lower = typeStr.toLowerCase();

    if (lower.includes('belt')) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg text-[11px] font-black uppercase tracking-wider text-blue-700 bg-blue-50 border border-blue-200/80 shadow-3xs">
          <Award className="w-3.5 h-3.5 text-blue-600 shrink-0" />
          Belt
        </span>
      );
    }

    if (lower.includes('camp')) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg text-[11px] font-black uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200/80 shadow-3xs">
          <Laptop className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
          Camp
        </span>
      );
    }

    if (lower.includes('reception') || lower.includes('front')) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg text-[11px] font-black uppercase tracking-wider text-purple-700 bg-purple-50 border border-purple-200/80 shadow-3xs">
          <Building2 className="w-3.5 h-3.5 text-purple-600 shrink-0" />
          {typeStr}
        </span>
      );
    }

    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg text-[11px] font-black uppercase tracking-wider text-slate-700 bg-slate-100/90 border border-slate-200/80 shadow-3xs">
        <Tag className="w-3.5 h-3.5 text-slate-500 shrink-0" />
        {typeStr}
      </span>
    );
  };

  return (
    <div className="flex flex-col flex-1 min-h-0 space-y-2 font-sans text-slate-800">
      {/* Top Controls & Filter Bar (Only shown in standalone mode without campus context) */}
      {!campusId && (
        <div className="bg-white border border-slate-200/80 rounded-2xl p-3 shadow-3xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5">
              <Building className="w-4 h-4 text-[#1865F2] shrink-0" />
              <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider">Campus:</span>
              <select
                value={companyIdentifier}
                onChange={(e) => setSelectedCompanyOverride(e.target.value)}
                className="bg-transparent text-xs font-bold text-slate-800 outline-none cursor-pointer"
              >
                <option value="sammamish">Sammamish</option>
                <option value="lynnwood">Lynnwood</option>
                <option value="bothell">Bothell</option>
              </select>
            </div>

            {viewMode !== 'salary' && (
              <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5">
                <Calendar className="w-4 h-4 text-[#1865F2] shrink-0" />
                <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider">Range:</span>
                <input
                  type="date"
                  value={activeStartDate}
                  onChange={(e) => setInternalStartDate(e.target.value)}
                  className="text-xs font-bold text-slate-800 bg-transparent border-none outline-none focus:ring-0 p-0 w-[115px] cursor-pointer"
                />
                <span className="text-xs font-bold text-slate-350">—</span>
                <input
                  type="date"
                  value={activeEndDate}
                  onChange={(e) => setInternalEndDate(e.target.value)}
                  className="text-xs font-bold text-slate-800 bg-transparent border-none outline-none focus:ring-0 p-0 w-[115px] cursor-pointer"
                />
              </div>
            )}
          </div>

          <div className="relative w-full sm:w-[240px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search name, PIN, email..."
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 placeholder-slate-400 outline-none focus:border-[#1865F2] focus:bg-white transition-all"
            />
          </div>
        </div>
      )}

      {/* Main Card View */}
      <Card padding="p-0" className="flex-1 flex flex-col min-h-[calc(100vh-190px)] overflow-hidden border border-slate-200 rounded-2xl bg-white shadow-3xs">
        {/* Card Header & Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 px-4 py-2.5 border-b border-slate-200/80 bg-slate-50/70">
          <div className="flex flex-wrap items-center gap-2.5">
            {/* View Mode Switcher */}
            <div className="inline-flex items-center p-1 bg-slate-200/60 border border-slate-200/80 rounded-xl shadow-3xs">
              <button
                type="button"
                onClick={() => {
                  if (viewMode !== 'salary') {
                    setIsLoading(true);
                    setViewMode('salary');
                  }
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer inline-flex items-center gap-1.5 ${
                  viewMode === 'salary'
                    ? 'bg-white text-[#1865F2] shadow-2xs font-extrabold border border-slate-200/50'
                    : 'text-slate-600 hover:text-slate-900 font-semibold'
                }`}
              >
                <Clock className="w-3.5 h-3.5 text-[#1865F2]" />
                Salary Report ({filteredData.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  if (viewMode !== 'summary') {
                    setIsLoading(true);
                    setViewMode('summary');
                  }
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer inline-flex items-center gap-1.5 ${
                  viewMode === 'summary'
                    ? 'bg-white text-[#1865F2] shadow-2xs font-extrabold border border-slate-200/50'
                    : 'text-slate-600 hover:text-slate-900 font-semibold'
                }`}
              >
                <BarChart2 className="w-3.5 h-3.5" />
                Staff Summary
              </button>
              <button
                type="button"
                onClick={() => {
                  if (viewMode !== 'logs') {
                    setIsLoading(true);
                    setViewMode('logs');
                  }
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer inline-flex items-center gap-1.5 ${
                  viewMode === 'logs'
                    ? 'bg-white text-[#1865F2] shadow-2xs font-extrabold border border-slate-200/50'
                    : 'text-slate-600 hover:text-slate-900 font-semibold'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                Detailed Logs
              </button>
            </div>

            {viewMode !== 'salary' && (
              <>
                <div className="h-5 w-[1px] bg-slate-200 hidden sm:block" />
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-extrabold text-slate-400 uppercase tracking-wider">
                    Type:
                  </span>
                  <div className="inline-flex items-center p-1 bg-slate-200/60 border border-slate-200/80 rounded-xl shadow-3xs">
                    {['all', 'belt', 'camp', 'reception'].map((typeKey) => (
                      <button
                        key={typeKey}
                        type="button"
                        onClick={() => {
                          if (selectedTypeFilter !== typeKey) {
                            setIsLoading(true);
                            setSelectedTypeFilter(typeKey);
                          }
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold capitalize transition-all cursor-pointer ${
                          selectedTypeFilter === typeKey
                            ? 'bg-white text-[#1865F2] shadow-2xs font-extrabold border border-slate-200/50'
                            : 'text-slate-600 hover:text-slate-900 font-semibold'
                        }`}
                      >
                        {typeKey === 'all' ? 'All' : typeKey}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Right Summary Badges */}
          {viewMode === 'salary' && (
            <div className="flex items-center gap-2 flex-wrap">
              {salaryPayload?.frequency && (
                <div className="inline-flex items-center gap-1.5 h-8 px-3 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 shadow-3xs">
                  <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                    Frequency:
                  </span>
                  <span className="text-[#1865F2] font-extrabold">{salaryPayload.frequency}</span>
                </div>
              )}
              {salaryPayload?.totals && (
                <div className="inline-flex items-center gap-2.5 h-8 px-3 rounded-xl bg-blue-50/80 border border-blue-200/80 text-xs font-bold text-slate-700 shadow-3xs">
                  <span className="inline-flex items-center gap-1 text-slate-600">
                    <Users className="w-3.5 h-3.5 text-[#1865F2]" />
                    {salaryPayload.totals.employees ?? filteredData.length} staff
                  </span>
                  <span className="text-blue-200">|</span>
                  <span className="inline-flex items-center gap-1 font-mono font-extrabold text-[#1865F2]">
                    <Clock className="w-3.5 h-3.5" />
                    {salaryPayload.totals.time_worked || '00:00'}
                  </span>
                </div>
              )}
              <button
                type="button"
                onClick={fetchTapTimeReport}
                className="h-8 px-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-600 hover:text-slate-900 text-xs font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer shadow-3xs"
                title="Refresh Salary Report"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-[#1865F2]' : ''}`} />
              </button>
            </div>
          )}
        </div>

        {/* Salary Period Navigation Bar */}
        {viewMode === 'salary' && (
          <div className="px-4 py-2 bg-slate-50/70 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[11px] font-black text-slate-500 uppercase tracking-wider flex items-center gap-1.5 shrink-0">
                <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                Pay Period:
              </span>

              {/* Prev / Current / Next Period Navigator */}
              <div className="inline-flex items-stretch h-9 bg-white border border-slate-200 rounded-xl shadow-3xs overflow-hidden">
                <button
                  type="button"
                  onClick={handlePrevPeriod}
                  disabled={!canGoPrev}
                  className={`px-3 text-xs font-bold transition-all inline-flex items-center gap-1 border-r border-slate-200 ${
                    !canGoPrev
                      ? 'opacity-40 bg-slate-50/50 text-slate-400 cursor-not-allowed'
                      : 'hover:bg-slate-50 text-slate-600 hover:text-slate-900 cursor-pointer'
                  }`}
                  title="Previous Pay Period"
                >
                  <ChevronLeft className="w-3.5 h-3.5 text-slate-400" />
                  <span className="hidden sm:inline">Prev</span>
                </button>

                <div className="px-3.5 flex items-center gap-2 text-xs font-semibold text-slate-800 bg-white">
                  <span className="font-bold text-slate-800">
                    {formatAmericanDateOnly(activeSalaryPeriod?.start_date)}
                  </span>
                  <span className="text-slate-350 font-medium">—</span>
                  <span className="font-bold text-slate-800">
                    {formatAmericanDateOnly(activeSalaryPeriod?.end_date)}
                  </span>
                  <span
                    className={`ml-1 px-2 py-0.5 rounded-md text-[11px] font-bold border ${
                      activeSalaryPeriod?.is_current || selectedPeriodMode === 'current'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80'
                        : 'bg-slate-100 text-slate-700 border-slate-200/80'
                    }`}
                  >
                    {selectedPeriodMode === 'custom'
                      ? 'Custom Range'
                      : activeSalaryPeriod?.is_current || selectedPeriodMode === 'current'
                      ? 'Current Period'
                      : 'Past Period'}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleNextPeriod}
                  disabled={!canGoNext}
                  className={`px-3 text-xs font-bold transition-all inline-flex items-center gap-1 border-l border-slate-200 ${
                    !canGoNext
                      ? 'opacity-40 bg-slate-50/50 text-slate-400 cursor-not-allowed'
                      : 'hover:bg-slate-50 text-slate-600 hover:text-slate-900 cursor-pointer'
                  }`}
                  title="Next Pay Period"
                >
                  <span className="hidden sm:inline">Next</span>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                </button>
              </div>

              {selectedPeriodMode !== 'current' && (
                <button
                  type="button"
                  onClick={() => {
                    setIsLoading(true);
                    setSelectedPeriodMode('current');
                  }}
                  className="h-9 px-3 rounded-xl bg-blue-50 hover:bg-blue-100/80 border border-blue-200 text-[#1865F2] text-xs font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer shadow-3xs"
                  title="Jump to Current Salary Period"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Current</span>
                </button>
              )}
            </div>

            {/* Backend Period Presets + History Dropdown + Custom Date Range */}
            <div className="flex items-center gap-2 flex-wrap">
              <div className="inline-flex items-center gap-1 bg-white border border-slate-200/90 rounded-xl p-1 h-9 shadow-3xs shrink-0">
                {[
                  { id: 'current', label: 'Current' },
                  { id: 'this_week', label: 'This Week' },
                  { id: 'past_week', label: 'Past Week' },
                  { id: 'bi_weekly', label: 'By Week (2W)' },
                  { id: 'this_month', label: 'This Month' },
                  { id: 'custom', label: 'Custom' }
                ].map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      if (selectedPeriodMode !== preset.id) {
                        setIsLoading(true);
                        setSelectedPeriodMode(preset.id);
                      }
                    }}
                    className={`h-7 px-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer inline-flex items-center ${
                      selectedPeriodMode === preset.id
                        ? 'bg-[#1865F2] text-white shadow-2xs font-extrabold'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 font-semibold'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              {historyPeriods.length > 0 && (
                <div className="flex items-center gap-1.5 bg-white border border-slate-200/90 rounded-xl px-2.5 h-9 shadow-3xs">
                  <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">
                    History:
                  </span>
                  <select
                    value={!isNaN(Number(selectedPeriodMode)) ? selectedPeriodMode : ''}
                    onChange={(e) => {
                      if (!e.target.value) return;
                      setIsLoading(true);
                      setSelectedPeriodMode(e.target.value);
                    }}
                    className="text-xs font-bold text-slate-800 bg-transparent border-none outline-none focus:ring-0 cursor-pointer pr-1"
                  >
                    <option value="">Select Past Period...</option>
                    {historyPeriods.map((p, idx) => (
                      <option key={`${p.start_date}_${p.end_date}_${idx}`} value={String(idx)}>
                        {formatAmericanDateOnly(p.start_date)} – {formatAmericanDateOnly(p.end_date)}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {selectedPeriodMode === 'custom' && (
                <div className="flex items-center gap-1.5 bg-white border border-blue-200 rounded-xl px-2.5 h-9 shadow-3xs">
                  <input
                    type="date"
                    value={customRangeStart}
                    onChange={(e) => {
                      setIsLoading(true);
                      setCustomRangeStart(e.target.value);
                    }}
                    className="text-xs font-bold text-slate-800 bg-transparent border-none outline-none focus:ring-0 p-0 w-[112px] cursor-pointer"
                  />
                  <span className="text-xs font-bold text-slate-400">—</span>
                  <input
                    type="date"
                    value={customRangeEnd}
                    onChange={(e) => {
                      setIsLoading(true);
                      setCustomRangeEnd(e.target.value);
                    }}
                    className="text-xs font-bold text-slate-800 bg-transparent border-none outline-none focus:ring-0 p-0 w-[112px] cursor-pointer"
                  />
                </div>
              )}
            </div>
          </div>
        )}

        {/* Loading State */}
        {isLoading ? (
          <div className="overflow-x-auto overflow-y-auto flex-1 min-h-[calc(100vh-270px)] max-h-[calc(100vh-270px)] custom-scrollbar">
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 z-10 bg-slate-50 border-b border-slate-200 shadow-3xs">
                <tr className="text-[11px] font-extrabold text-slate-400 uppercase tracking-wider">
                  <th className="py-2.5 px-4 w-56">Staff Member</th>
                  <th className="py-2.5 px-3 text-center">Time Worked</th>
                  <th className="py-2.5 px-3 text-center">Days</th>
                  <th className="py-2.5 px-3 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {[...Array(6)].map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="py-2.5 px-4">
                      <div className="flex flex-col gap-1">
                        <Skeleton className="h-4 w-32 rounded-md" />
                        <Skeleton className="h-3 w-16 rounded-md" />
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <div className="flex justify-center"><Skeleton className="h-5 w-20 rounded-md" /></div>
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <div className="flex justify-center"><Skeleton className="h-5 w-10 rounded-md" /></div>
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <div className="flex justify-center"><Skeleton className="h-6 w-16 rounded-lg" /></div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : error ? (
          <div className="py-12 px-4 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-red-50 text-red-500 flex items-center justify-center mx-auto">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h4 className="text-sm font-bold text-slate-800">TapTime API Error</h4>
            <p className="text-xs text-red-600 max-w-md mx-auto">{error}</p>
            <button
              type="button"
              onClick={fetchTapTimeReport}
              className="px-4 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-all cursor-pointer inline-flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Try Again
            </button>
          </div>
        ) : filteredData.length === 0 ? (
          <div className="py-16 text-center space-y-2">
            <Clock className="w-10 h-10 text-slate-300 mx-auto" />
            <h4 className="text-xs font-bold text-slate-700">No TapTime records found</h4>
            <p className="text-xs text-slate-400">
              No staff check-in logs for campus <span className="font-semibold text-slate-600">{companyIdentifier}</span> in selected period ({activeSalaryPeriod?.start_date || activeStartDate} to {activeSalaryPeriod?.end_date || activeEndDate}).
            </p>
          </div>
        ) : viewMode === 'salary' ? (
          /* ======================================================== */
          /* SALARY REPORT TABLE                                      */
          /* ======================================================== */
          <div className="overflow-x-auto overflow-y-auto flex-1 min-h-[calc(100vh-270px)] max-h-[calc(100vh-270px)] custom-scrollbar">
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 z-10 bg-slate-50 border-b border-slate-200 shadow-3xs">
                <tr className="text-[11px] font-extrabold text-slate-400 uppercase tracking-wider">
                  <th className="py-2.5 px-4 w-64">Staff Member</th>
                  <th className="py-2.5 px-3 text-center">Time Worked</th>
                  <th className="py-2.5 px-3 text-center">Days</th>
                  <th className="py-2.5 px-3 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs font-medium">
                {filteredData.map((item, index) => (
                  <tr
                    key={`${item.emp_id || item.name}_${item.pin}_${index}`}
                    className="hover:bg-slate-50/70 transition-all duration-150"
                  >
                    <td className="py-2.5 px-4">
                      <div className="flex flex-col">
                        <span className="font-bold text-slate-900 leading-tight">{item.name}</span>
                        <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-0.5">
                          <span className="font-mono">
                            PIN: <strong className="text-slate-700">{item.pin || '—'}</strong>
                          </span>
                          {item.email && (
                            <>
                              <span className="text-slate-300">•</span>
                              <span className="truncate max-w-[200px]">{item.email}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="py-2.5 px-3 text-center">
                      <span className="inline-flex items-center gap-1 font-mono font-bold text-[#1865F2] bg-blue-50/80 border border-blue-200/70 px-2.5 py-1 rounded-lg text-xs">
                        <Clock className="w-3.5 h-3.5 text-[#1865F2]" />
                        {item.time_worked || '00:00'}
                      </span>
                    </td>

                    <td className="py-2.5 px-3 text-center">
                      <span className="font-mono text-xs font-semibold text-slate-700">
                        {item.days ?? 0}d
                      </span>
                    </td>

                    <td className="py-2.5 px-3 text-center">
                      <button
                        type="button"
                        onClick={() => handleOpenPunches(item)}
                        className="px-2.5 py-1 rounded-lg border border-slate-200 hover:border-blue-300 bg-white hover:bg-blue-50/60 text-slate-600 hover:text-[#1865F2] text-xs font-semibold transition-all cursor-pointer inline-flex items-center gap-1"
                        title="View shift punches breakdown"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Punches</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : viewMode === 'summary' ? (
          /* ======================================================== */
          /* STAFF SUMMARY VIEW                                       */
          /* ======================================================== */
          <div className="overflow-x-auto overflow-y-auto flex-1 min-h-[calc(100vh-270px)] max-h-[calc(100vh-270px)] custom-scrollbar">
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 z-10 bg-slate-50 border-b border-slate-200 shadow-3xs">
                <tr className="text-[11px] font-extrabold text-slate-400 uppercase tracking-wider">
                  <th className="py-3.5 px-5">Staff Member</th>
                  <th className="py-3.5 px-4 text-center">PIN</th>
                  <th className="py-3.5 px-4 text-center">Type</th>
                  <th className="py-3.5 px-4 text-center">Days Worked</th>
                  <th className="py-3.5 px-4 text-center">Total Time Worked</th>
                  <th className="py-3.5 px-4 text-center">Total Sessions</th>
                  <th className="py-3.5 px-5 text-right">Last Check-In</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs font-medium">
                {filteredData.map((item, index) => {
                  const { dateStr, timeStr } = formatDateTimeParts(item.last_check_in || item.lastCheckIn);
                  return (
                    <tr key={`${item.name}_${index}`} className="hover:bg-slate-50/70 transition-all duration-150">
                      <td className="py-3.5 px-5">
                        <span className="font-bold text-slate-900">{item.name}</span>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span className="font-mono text-xs font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200/60">
                          {item.pin || '—'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        {renderTypeBadge(item.type)}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span className="inline-flex items-center gap-1.5 font-bold text-[#1865F2] bg-blue-50 border border-blue-200/60 px-2.5 py-1 rounded-lg text-xs">
                          <Calendar className="w-3.5 h-3.5 text-[#1865F2]" />
                          {item.days_worked ?? 0} {(item.days_worked === 1) ? 'day' : 'days'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span className="inline-flex items-center gap-1.5 font-mono font-extrabold text-slate-800 bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200">
                          <Clock className="w-3.5 h-3.5 text-[#1865F2]" />
                          {item.total_hours_formatted || '0h 0m'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span className="font-bold text-slate-700 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-200/60">
                          {item.total_sessions ?? 0} check-ins
                        </span>
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <div className="flex flex-col items-end">
                          <span className="font-bold text-slate-800 text-xs">{dateStr}</span>
                          {timeStr && (
                            <span className="text-[11px] font-semibold text-emerald-600">{timeStr}</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          /* ======================================================== */
          /* DETAILED LOGS VIEW                                       */
          /* ======================================================== */
          <div className="overflow-x-auto overflow-y-auto flex-1 min-h-[calc(100vh-270px)] max-h-[calc(100vh-270px)] custom-scrollbar">
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 z-10 bg-slate-50 border-b border-slate-200 shadow-3xs">
                <tr className="text-[11px] font-extrabold text-slate-400 uppercase tracking-wider">
                  <th className="py-3.5 px-5">Staff Member</th>
                  <th className="py-3.5 px-4 text-center">PIN</th>
                  <th className="py-3.5 px-4 text-center">Type</th>
                  <th className="py-3.5 px-5">Check-In Time</th>
                  <th className="py-3.5 px-5">Check-Out Time</th>
                  <th className="py-3.5 px-4 text-right">Time Worked</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs font-medium">
                {filteredData.map((item, index) => {
                  const isCheckedIn = !item.check_out_time;
                  const rowKey = `${item.emp_id || item.pin || 'staff'}_${item.check_in_time || ''}_${index}`;
                  return (
                    <tr key={rowKey} className="hover:bg-slate-50/70 transition-all duration-150">
                      <td className="py-3.5 px-5">
                        <span className="font-bold text-slate-900">{item.name || 'Unknown Staff'}</span>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span className="font-mono text-xs font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200/60">
                          {item.pin || '—'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        {renderTypeBadge(item.type)}
                      </td>
                      <td className="py-3.5 px-5">
                        {(() => {
                          const { dateStr, timeStr } = formatDateTimeParts(item.check_in_time);
                          return (
                            <div className="flex items-start gap-1.5">
                              <LogIn className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                              <div className="flex flex-col">
                                <span className="font-bold text-slate-800 text-xs">{dateStr}</span>
                                {timeStr && (
                                  <span className="text-[11px] font-semibold text-emerald-600">{timeStr}</span>
                                )}
                              </div>
                            </div>
                          );
                        })()}
                      </td>
                      <td className="py-3.5 px-5">
                        {isCheckedIn ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200/60 shadow-3xs animate-pulse">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
                            Currently In
                          </span>
                        ) : (
                          (() => {
                            const { dateStr, timeStr } = formatDateTimeParts(item.check_out_time);
                            return (
                              <div className="flex items-start gap-1.5">
                                <LogOut className="w-3.5 h-3.5 text-purple-500 shrink-0 mt-0.5" />
                                <div className="flex flex-col">
                                  <span className="font-bold text-slate-800 text-xs">{dateStr}</span>
                                  {timeStr && (
                                    <span className="text-[11px] font-semibold text-purple-600">{timeStr}</span>
                                  )}
                                </div>
                              </div>
                            );
                          })()
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        {item.time_worked ? (
                          <span className="inline-flex items-center gap-1 font-mono font-extrabold text-slate-800 bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200">
                            <Clock className="w-3 h-3 text-[#1865F2]" />
                            {item.time_worked}
                          </span>
                        ) : isCheckedIn ? (
                          <span className="text-slate-400 italic text-[11px]">In progress</span>
                        ) : (
                          <span className="text-slate-300">-</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* ======================================================== */}
      {/* SHIFTS BREAKDOWN MODAL FOR SELECTED STAFF                */}
      {/* ======================================================== */}
      {selectedStaff && (
        <Modal
          isOpen={Boolean(selectedStaff)}
          onClose={() => setSelectedStaff(null)}
          title={`Timesheet Punches: ${selectedStaff.name}`}
          maxWidth="max-w-2xl"
        >
          <div className="space-y-4 text-xs font-sans text-slate-800">
            <div className="p-3.5 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200/80 rounded-2xl flex flex-wrap items-center justify-between gap-3">
              <div>
                <h4 className="text-sm font-extrabold text-slate-900">{selectedStaff.name}</h4>
                <div className="flex items-center gap-2 mt-0.5 text-[11px] text-slate-500">
                  <span>PIN: <strong className="font-mono text-slate-700">{selectedStaff.pin || '—'}</strong></span>
                  {selectedStaff.email && (
                    <>
                      <span>•</span>
                      <span>{selectedStaff.email}</span>
                    </>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="text-right">
                  <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">Days Worked</span>
                  <span className="text-xs font-mono font-extrabold text-slate-800">{selectedStaff.days ?? 0} days</span>
                </div>
                <div className="text-right pl-3 border-l border-blue-200">
                  <span className="text-[10px] font-black uppercase tracking-wider text-blue-700 block">Total Time</span>
                  <span className="text-sm font-mono font-black text-[#1865F2]">
                    {selectedStaff.time_worked || '00:00'}
                  </span>
                </div>
              </div>
            </div>

            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <div className="bg-slate-100/80 px-3 py-2 border-b border-slate-200 font-extrabold text-slate-700 text-xs">
                Punch Records ({formatAmericanDateOnly(activeSalaryPeriod?.start_date)} – {formatAmericanDateOnly(activeSalaryPeriod?.end_date)})
              </div>
              <div className="max-h-64 overflow-y-auto custom-scrollbar">
                {isLoadingPunches ? (
                  <div className="p-4 space-y-2">
                    {[1, 2, 3].map((i) => (
                      <Skeleton key={i} className="h-8 w-full rounded-lg" />
                    ))}
                  </div>
                ) : staffPunches.length > 0 ? (
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="bg-slate-50 text-[10px] font-extrabold text-slate-400 uppercase sticky top-0 border-b border-slate-200">
                      <tr>
                        <th className="py-2 px-3">Date</th>
                        <th className="py-2 px-3">Type</th>
                        <th className="py-2 px-3">Check-In</th>
                        <th className="py-2 px-3">Check-Out</th>
                        <th className="py-2 px-3 text-right">Time Worked</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-medium">
                      {staffPunches.map((p, idx) => {
                        const inParts = formatDateTimeParts(p.check_in_time);
                        const outParts = formatDateTimeParts(p.check_out_time);
                        return (
                          <tr key={idx} className="hover:bg-slate-50/70">
                            <td className="py-2 px-3 font-bold text-slate-800">{inParts.dateStr}</td>
                            <td className="py-2 px-3">{renderTypeBadge(p.type)}</td>
                            <td className="py-2 px-3 text-slate-600">{inParts.timeStr || '—'}</td>
                            <td className="py-2 px-3 text-slate-600">
                              {p.check_out_time ? (
                                outParts.timeStr
                              ) : (
                                <span className="text-emerald-600 font-bold">Active</span>
                              )}
                            </td>
                            <td className="py-2 px-3 text-right font-mono font-bold text-slate-800">
                              {p.time_worked || '—'}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                ) : (
                  <div className="py-8 text-center text-slate-400 text-xs">
                    No punch logs found for this period.
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setSelectedStaff(null)}
                className="px-4 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-all cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
