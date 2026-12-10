import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { exportExpenseReportExcel } from '../utils/expenseExcelExport';
import { 
  Calendar, Download, Printer, TrendingUp, BarChart3, 
  DollarSign, Receipt, RefreshCw, AlertCircle, Building2,
  CheckCircle2, Filter, Eye, ChevronDown, FileSpreadsheet, FileText
} from 'lucide-react';
import api from '../../../utils/api';
import { useDataStore } from '../../../store/useDataStore';

const CATEGORY_THEMES = {
  Software: {
    bg: 'bg-indigo-50/80',
    text: 'text-indigo-700',
    border: 'border-indigo-200/80',
    dot: 'bg-indigo-500',
    gradient: 'from-indigo-500 to-blue-600',
    barColor: '#6366f1'
  },
  Supplies: {
    bg: 'bg-emerald-50/80',
    text: 'text-emerald-700',
    border: 'border-emerald-200/80',
    dot: 'bg-emerald-500',
    gradient: 'from-emerald-500 to-teal-600',
    barColor: '#10b981'
  },
  Marketing: {
    bg: 'bg-rose-50/80',
    text: 'text-rose-700',
    border: 'border-rose-200/80',
    dot: 'bg-rose-500',
    gradient: 'from-rose-500 to-pink-600',
    barColor: '#f43f5e'
  },
  Utilities: {
    bg: 'bg-amber-50/80',
    text: 'text-amber-700',
    border: 'border-amber-200/80',
    dot: 'bg-amber-500',
    gradient: 'from-amber-500 to-orange-600',
    barColor: '#f59e0b'
  },
  Curriculum: {
    bg: 'bg-cyan-50/80',
    text: 'text-cyan-700',
    border: 'border-cyan-200/80',
    dot: 'bg-cyan-500',
    gradient: 'from-cyan-500 to-blue-600',
    barColor: '#06b6d4'
  },
  Other: {
    bg: 'bg-slate-50/80',
    text: 'text-slate-700',
    border: 'border-slate-200/80',
    dot: 'bg-slate-500',
    gradient: 'from-slate-500 to-slate-600',
    barColor: '#64748b'
  },
};

const getCategoryTheme = (catName) => {
  return CATEGORY_THEMES[catName] || CATEGORY_THEMES.Other;
};

export default function ExpenseReportView({ campusId: initialCampusId, onViewReceipt, onOpenExportModal }) {
  const { campuses } = useDataStore();
  const currentYear = new Date().getFullYear();

  const isSingleCampusContext = Boolean(initialCampusId && initialCampusId !== 'all');

  // Filters
  const [selectedCampusId, setSelectedCampusId] = useState(initialCampusId || 'all');
  const [filterMode, setFilterMode] = useState('year'); // 'year' | 'month' | 'custom'
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [startDate, setStartDate] = useState(`${currentYear}-01-01`);
  const [endDate, setEndDate] = useState(`${currentYear}-12-31`);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [hoveredMonth, setHoveredMonth] = useState(null);
  const [isExportDropdownOpen, setIsExportDropdownOpen] = useState(false);
  const exportDropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (exportDropdownRef.current && !exportDropdownRef.current.contains(e.target)) {
        setIsExportDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Data state
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const currentCampusObj = useMemo(() => {
    if (!initialCampusId || initialCampusId === 'all') return null;
    return campuses?.find(c => String(c.id || c.campus_id) === String(initialCampusId));
  }, [campuses, initialCampusId]);

  const summary = reportData?.summary || {};
  const currentCampusName = currentCampusObj?.name || currentCampusObj?.campus_name || summary.campus_name || 'Campus';

  // Keep campus in sync
  useEffect(() => {
    if (initialCampusId) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSelectedCampusId(initialCampusId);
    }
  }, [initialCampusId]);

  // Fetch report
  const fetchReport = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const effectiveCampusId = isSingleCampusContext ? initialCampusId : selectedCampusId;

      const params = {
        campus_id: effectiveCampusId !== 'all' ? effectiveCampusId : undefined,
        category: selectedCategory !== 'All' ? selectedCategory : undefined,
      };

      if (filterMode === 'year') {
        params.year = selectedYear;
      } else if (filterMode === 'month') {
        const mm = String(selectedMonth).padStart(2, '0');
        const lastDay = new Date(selectedYear, selectedMonth, 0).getDate();
        params.start_date = `${selectedYear}-${mm}-01`;
        params.end_date = `${selectedYear}-${mm}-${String(lastDay).padStart(2, '0')}`;
      } else if (filterMode === 'custom') {
        if (startDate) params.start_date = startDate;
        if (endDate) params.end_date = endDate;
      }

      const res = await api.get('/expenses/report', { params });
      setReportData(res.data);
    } catch (err) {
      console.error('Failed to load expense report:', err);
      setError('Unable to load expense report data. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [isSingleCampusContext, initialCampusId, selectedCampusId, filterMode, selectedYear, selectedMonth, startDate, endDate, selectedCategory]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchReport();
  }, [fetchReport]);

  const handleApplyPreset = (preset) => {
    const today = new Date();
    const thisYear = today.getFullYear();

    if (preset === 'this_year') {
      setFilterMode('year');
      setSelectedYear(thisYear);
    } else if (preset === 'last_year') {
      setFilterMode('year');
      setSelectedYear(thisYear - 1);
    } else if (preset === 'this_month') {
      setFilterMode('month');
      setSelectedYear(thisYear);
      setSelectedMonth(today.getMonth() + 1);
    } else if (preset === 'last_30_days') {
      const past30 = new Date();
      past30.setDate(today.getDate() - 30);
      setFilterMode('custom');
      setStartDate(past30.toISOString().split('T')[0]);
      setEndDate(today.toISOString().split('T')[0]);
    } else if (preset === 'last_90_days') {
      const past90 = new Date();
      past90.setDate(today.getDate() - 90);
      setFilterMode('custom');
      setStartDate(past90.toISOString().split('T')[0]);
      setEndDate(today.toISOString().split('T')[0]);
    }
  };

  const handleExportCSV = () => {
    if (!reportData || !reportData.expenses || reportData.expenses.length === 0) {
      alert('No expense records to export for this period.');
      return;
    }

    const summary = reportData.summary;
    const campusTitle = summary.campus_name || 'All Campuses';
    const periodLabel = filterMode === 'year' 
      ? `Full Year ${selectedYear}`
      : `${summary.start_date} to ${summary.end_date}`;

    let csvContent = 'data:text/csv;charset=utf-8,';
    csvContent += `LevelUp Academy Campus Financial Expense Report\r\n`;
    csvContent += `Center:,"${campusTitle}"\r\n`;
    csvContent += `Team:,"${summary.team_name || 'LevelUp Academy Team'}"\r\n`;
    csvContent += `Contact:,"${summary.phone || ''}"\r\n`;
    csvContent += `Period:,"${periodLabel}"\r\n`;
    csvContent += `Total Spend:,"$${summary.total_spend?.toFixed(2)}"\r\n`;
    csvContent += `Monthly Average:,"$${summary.monthly_average?.toFixed(2)}"\r\n`;
    csvContent += `Total Transactions:,"${summary.total_count}"\r\n\r\n`;

    csvContent += `Monthly Breakdown\r\n`;
    csvContent += `Month,Year,Amount,Transactions\r\n`;
    reportData.monthly_breakdown.forEach(m => {
      csvContent += `"${m.month_name}",${m.year},"${m.total_amount.toFixed(2)}",${m.count}\r\n`;
    });
    csvContent += `\r\n`;

    csvContent += `Category Breakdown\r\n`;
    csvContent += `Category,Total Spend,Percentage,Transactions\r\n`;
    reportData.category_breakdown.forEach(c => {
      csvContent += `"${c.category}","${c.total_amount.toFixed(2)}","${c.percentage}%",${c.count}\r\n`;
    });
    csvContent += `\r\n`;

    csvContent += `Itemized Transactions\r\n`;
    csvContent += `Date,Purpose,Category,Amount,Status,Receipt Name\r\n`;
    reportData.expenses.forEach(e => {
      const cats = Array.isArray(e.categories) && e.categories.length > 0 
        ? e.categories.join('; ') 
        : (e.category || 'Other');
      csvContent += `"${e.expense_date}","${(e.purpose || '').replace(/"/g, '""')}","${cats}","${Number(e.amount || 0).toFixed(2)}","${e.status || 'Approved'}","${e.receipt_name || ''}"\r\n`;
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    const cleanCampus = campusTitle.toLowerCase().replace(/[^a-z0-9]/g, '_');
    link.setAttribute('download', `levelUp_expense_report_${cleanCampus}_${filterMode === 'year' ? selectedYear : 'custom'}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExportExcel = () => {
    if (!reportData || !reportData.expenses || reportData.expenses.length === 0) {
      alert('No expense records to export for this period.');
      return;
    }

    const summaryData = reportData.summary || {};
    const campusTitle = summaryData.campus_name || currentCampusName || 'All Campuses';
    const periodLabel = filterMode === 'year'
      ? `Full Year ${selectedYear}`
      : `${summaryData.start_date || startDate} to ${summaryData.end_date || endDate}`;
    const cleanCampus = campusTitle.toLowerCase().replace(/[^a-z0-9]/g, '_');

    exportExpenseReportExcel({
      reportData,
      campusDisplayName: campusTitle,
      teamName: summaryData.team_name || 'LevelUp Academy Team',
      phone: summaryData.phone || '',
      periodLabel,
      fileName: `levelUp_Expense_Report_${cleanCampus}_${filterMode === 'year' ? selectedYear : 'custom'}.xlsx`,
      includeStaffDetails: false,
      includeReceiptLinks: false,
    });
  };

  const monthlyBreakdown = reportData?.monthly_breakdown || [];
  const expensesList = reportData?.expenses || [];

  const activeMonths = useMemo(() => {
    return (reportData?.monthly_breakdown || []).filter(m => (m.total_amount || 0) > 0 || (m.count || 0) > 0);
  }, [reportData]);

  const activeCategories = useMemo(() => {
    return (reportData?.category_breakdown || []).filter(c => (c.total_amount || 0) > 0 || (c.count || 0) > 0);
  }, [reportData]);

  const hasData = expensesList.length > 0 || activeMonths.length > 0 || (summary.total_spend || 0) > 0;

  const maxMonthAmount = useMemo(() => {
    const list = reportData?.monthly_breakdown || [];
    if (!list.length) return 1;
    const maxVal = Math.max(...list.map(m => m.total_amount || 0));
    return maxVal > 0 ? maxVal : 1;
  }, [reportData]);

  return (
    <div className="space-y-6 print:space-y-4 print:p-2 font-sans">
      {/* Print-Only Corporate Header */}
      <div className="hidden print:block border-b-2 border-slate-900 pb-5 mb-5">
        <div className="flex justify-between items-start">
          <div>
            <div className="inline-block px-2.5 py-1 rounded bg-slate-900 text-white font-black text-xs uppercase tracking-wider mb-2">
              Official Statement
            </div>
            <h1 className="text-3xl font-black text-slate-900 tracking-tight">Campus Expense Report</h1>
            <p className="text-sm font-semibold text-slate-700 mt-1">
              Center: <span className="font-bold">{summary.campus_name || 'All Campuses'}</span>
            </p>
            <p className="text-xs text-slate-500 mt-0.5">
              Period: {filterMode === 'year' ? `Calendar Year ${selectedYear}` : `${summary.start_date} to ${summary.end_date}`}
            </p>
          </div>
          <div className="text-right">
            <p className="text-base font-black text-slate-900">{summary.team_name || 'LevelUp Academy Team'}</p>
            {summary.phone && <p className="text-xs font-semibold text-slate-600 mt-0.5">Phone: {summary.phone}</p>}
            <p className="text-[11px] text-slate-400 mt-2">Generated on {new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</p>
          </div>
        </div>
      </div>

      {/* Modern Filter & Controls Card (Hidden during print) */}
      <div className="bg-white border border-slate-200/90 rounded-[24px] p-4 sm:p-5 shadow-[0_2px_16px_rgb(0,0,0,0.03)] space-y-4 print:hidden">
        {/* Controls Row */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Campus Context Display (Locked if inside a specific campus, selector otherwise) */}
            {isSingleCampusContext ? (
              <div className="flex items-center gap-2 bg-slate-50 border border-slate-200/90 rounded-2xl px-3.5 py-2 shadow-2xs">
                <Building2 className="w-4 h-4 text-[#1865F2] shrink-0" />
                <span className="text-xs font-black text-slate-800">
                  {currentCampusName}
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-2 bg-slate-50 hover:bg-slate-100/70 border border-slate-200 rounded-2xl px-3 py-2 transition-all">
                <Building2 className="w-4 h-4 text-[#1865F2] shrink-0" />
                <select
                  value={selectedCampusId}
                  onChange={(e) => setSelectedCampusId(e.target.value)}
                  className="bg-transparent text-xs font-bold text-slate-800 focus:outline-none cursor-pointer pr-1"
                >
                  <option value="all">All Centers (Consolidated)</option>
                  {campuses?.map((c) => (
                    <option key={c.id || c.campus_id} value={c.id || c.campus_id}>
                      {c.name || c.campus_name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* View Mode Segmented Switcher */}
            <div className="inline-flex items-center bg-slate-100/90 p-1 rounded-2xl border border-slate-200/80">
              <button
                type="button"
                onClick={() => setFilterMode('year')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  filterMode === 'year'
                    ? 'bg-white text-[#1865F2] shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Full Year
              </button>
              <button
                type="button"
                onClick={() => setFilterMode('month')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  filterMode === 'month'
                    ? 'bg-white text-[#1865F2] shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Month View
              </button>
              <button
                type="button"
                onClick={() => setFilterMode('custom')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  filterMode === 'custom'
                    ? 'bg-white text-[#1865F2] shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Custom Range
              </button>
            </div>

            {/* Year Selector */}
            {(filterMode === 'year' || filterMode === 'month') && (
              <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-2xl px-3 py-2">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(Number(e.target.value))}
                  className="bg-transparent text-xs font-bold text-slate-800 focus:outline-none cursor-pointer"
                >
                  {[currentYear, currentYear - 1, currentYear - 2, currentYear - 3].map((y) => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
              </div>
            )}

            {/* Month Selector */}
            {filterMode === 'month' && (
              <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-2xl px-3 py-2">
                <select
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(Number(e.target.value))}
                  className="bg-transparent text-xs font-bold text-slate-800 focus:outline-none cursor-pointer"
                >
                  {['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'].map((mName, idx) => (
                    <option key={idx + 1} value={idx + 1}>{mName}</option>
                  ))}
                </select>
              </div>
            )}

            {/* Custom Date Pickers */}
            {filterMode === 'custom' && (
              <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-2xl px-3 py-1.5">
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="bg-transparent text-xs font-bold text-slate-800 focus:outline-none"
                />
                <span className="text-xs text-slate-400 font-bold">&rarr;</span>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="bg-transparent text-xs font-bold text-slate-800 focus:outline-none"
                />
              </div>
            )}

            {/* Category Filter */}
            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-2xl px-3 py-2">
              <Filter className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="bg-transparent text-xs font-bold text-slate-800 focus:outline-none cursor-pointer"
              >
                <option value="All">All Categories</option>
                <option value="Software">Software</option>
                <option value="Supplies">Supplies</option>
                <option value="Marketing">Marketing</option>
                <option value="Utilities">Utilities</option>
                <option value="Curriculum">Curriculum</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>

          {/* Action Buttons: Refresh, CSV Export, Print */}
          <div className="flex items-center gap-2 self-end xl:self-auto shrink-0">
            <button
              type="button"
              onClick={fetchReport}
              disabled={loading}
              title="Refresh report"
              className="p-2.5 rounded-2xl text-slate-500 hover:text-[#1865F2] hover:bg-blue-50 border border-slate-200 transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>

            {/* Export Dropdown Menu */}
            <div className="relative" ref={exportDropdownRef}>
              <button
                type="button"
                onClick={() => setIsExportDropdownOpen(prev => !prev)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl text-xs font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100/80 border border-emerald-200/80 shadow-2xs transition-all cursor-pointer"
                title="Export report in Excel, CSV, or Custom Range"
              >
                <Download className="w-3.5 h-3.5 text-emerald-700" />
                <span>Export</span>
                <ChevronDown className={`w-3.5 h-3.5 text-emerald-600 transition-transform ${isExportDropdownOpen ? 'rotate-180' : ''}`} />
              </button>

              {isExportDropdownOpen && (
                <div className="absolute right-0 top-full mt-2 w-60 bg-white rounded-2xl shadow-xl border border-slate-200 p-1.5 z-50 animate-in fade-in zoom-in-95">
                  <button
                    type="button"
                    onClick={() => {
                      setIsExportDropdownOpen(false);
                      handleExportExcel();
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left hover:bg-emerald-50 text-slate-800 transition-colors cursor-pointer"
                  >
                    <div className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                      <FileSpreadsheet className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-extrabold text-slate-900">Excel (.xlsx)</div>
                      <div className="text-[10px] text-slate-500">2 Tabs: Raw Ledger & Summary</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsExportDropdownOpen(false);
                      handleExportCSV();
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left hover:bg-indigo-50 text-slate-800 transition-colors cursor-pointer"
                  >
                    <div className="w-7 h-7 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-extrabold text-slate-900">CSV (.csv)</div>
                      <div className="text-[10px] text-slate-500">QuickBooks & Xero ready</div>
                    </div>
                  </button>

                  {onOpenExportModal && (
                    <div className="pt-1 mt-1 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => {
                          setIsExportDropdownOpen(false);
                          onOpenExportModal();
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left hover:bg-blue-50 text-slate-800 transition-colors cursor-pointer"
                      >
                        <div className="w-7 h-7 rounded-lg bg-blue-100 text-[#1865F2] flex items-center justify-center shrink-0">
                          <Download className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="text-xs font-extrabold text-slate-900">Custom Export...</div>
                          <div className="text-[10px] text-slate-500">Select range & custom options</div>
                        </div>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl text-xs font-bold text-white bg-[#1865F2] hover:bg-blue-600 shadow-sm shadow-blue-500/20 active:scale-95 transition-all cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Statement</span>
            </button>
          </div>
        </div>

        {/* Quick Presets Strip */}
        <div className="flex items-center gap-2 pt-2 border-t border-slate-100/80 flex-wrap">
          <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Presets:</span>
          {[
            { id: 'this_year', label: `Year ${currentYear}` },
            { id: 'last_year', label: `Year ${currentYear - 1}` },
            { id: 'this_month', label: 'Current Month' },
            { id: 'last_30_days', label: 'Past 30 Days' },
            { id: 'last_90_days', label: 'Past Quarter (90 Days)' },
          ].map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => handleApplyPreset(preset.id)}
              className="px-2.5 py-1 rounded-xl text-[11px] font-bold bg-slate-100 hover:bg-blue-50 text-slate-600 hover:text-[#1865F2] transition-colors cursor-pointer"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Error Notice */}
      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-between text-xs font-semibold text-rose-800">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            onClick={fetchReport}
            className="px-3 py-1 bg-white border border-rose-200 rounded-lg text-rose-700 font-bold hover:bg-rose-100 transition-colors"
          >
            Retry
          </button>
        </div>
      )}

      {/* Modern Bento Summary Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 print:grid-cols-4">
        {/* Metric 1: Total Period Spend */}
        <div className="bg-white border border-slate-200/80 rounded-[24px] p-5 shadow-[0_4px_24px_rgba(0,0,0,0.02)] relative overflow-hidden group hover:border-blue-200 transition-all">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-black uppercase tracking-wider text-slate-400">Total Period Spend</span>
            <div className="w-10 h-10 rounded-2xl bg-blue-50 text-[#1865F2] flex items-center justify-center border border-blue-100/60 shadow-2xs">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-black text-slate-900 tracking-tight">
            ${Number(summary.total_spend || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="flex items-center gap-1.5 mt-2 text-xs font-semibold text-slate-500">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span className="truncate">{summary.campus_name || 'All Campuses'}</span>
          </div>
        </div>

        {/* Metric 2: Monthly Run Rate */}
        <div className="bg-white border border-slate-200/80 rounded-[24px] p-5 shadow-[0_4px_24px_rgba(0,0,0,0.02)] relative overflow-hidden group hover:border-emerald-200 transition-all">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-black uppercase tracking-wider text-slate-400">Monthly Run Rate</span>
            <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-100/60 shadow-2xs">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-black text-slate-900 tracking-tight">
            ${Number(summary.monthly_average || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="text-xs font-medium text-slate-500 mt-2">
            Average across active period
          </div>
        </div>

        {/* Metric 3: Peak Spend Month */}
        <div className="bg-white border border-slate-200/80 rounded-[24px] p-5 shadow-[0_4px_24px_rgba(0,0,0,0.02)] relative overflow-hidden group hover:border-purple-200 transition-all">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-black uppercase tracking-wider text-slate-400">Peak Month</span>
            <div className="w-10 h-10 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center border border-purple-100/60 shadow-2xs">
              <BarChart3 className="w-5 h-5" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black text-slate-900 tracking-tight">
              {summary.highest_month ? summary.highest_month.month_name : '—'}
            </span>
            {summary.highest_month && (
              <span className="text-xs font-bold text-purple-700 bg-purple-50 border border-purple-200/60 px-2 py-0.5 rounded-lg">
                ${Number(summary.highest_month.amount).toLocaleString('en-US', { minimumFractionDigits: 0 })}
              </span>
            )}
          </div>
          <div className="text-xs font-medium text-slate-500 mt-2">
            Highest expense volume
          </div>
        </div>

        {/* Metric 4: Total Logged Entries */}
        <div className="bg-white border border-slate-200/80 rounded-[24px] p-5 shadow-[0_4px_24px_rgba(0,0,0,0.02)] relative overflow-hidden group hover:border-amber-200 transition-all">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-black uppercase tracking-wider text-slate-400">Total Entries</span>
            <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center border border-amber-100/60 shadow-2xs">
              <Receipt className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-black text-slate-900 tracking-tight">
            {summary.total_count || 0}
          </div>
          <div className="text-xs font-medium text-slate-500 mt-2">
            Approved ledger records
          </div>
        </div>
      </div>

      {!hasData ? (
        /* Clean Zero-Data Empty State (Replaces empty charts and 0.00 tables) */
        <div className="bg-white border border-slate-200/80 rounded-[28px] p-12 sm:p-16 text-center flex flex-col items-center justify-center space-y-3 shadow-[0_4px_30px_rgb(0,0,0,0.02)]">
          <div className="w-16 h-16 rounded-3xl bg-blue-50 text-[#1865F2] flex items-center justify-center border border-blue-100 shadow-2xs mb-2">
            <Receipt className="w-7 h-7" />
          </div>
          <h4 className="text-lg font-black text-slate-800 tracking-tight">No Expenses Recorded</h4>
          <p className="text-xs text-slate-500 max-w-md font-medium leading-relaxed">
            There are no expenses recorded for <span className="font-bold text-slate-700">{currentCampusName}</span> during the selected timeframe. Try selecting a different period or preset above.
          </p>
        </div>
      ) : (
        <>
      {/* Monthly Expenditure Chart Card */}
      <div className="bg-white border border-slate-200/80 rounded-[28px] p-6 shadow-[0_4px_30px_rgb(0,0,0,0.03)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
          <div>
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-full bg-[#1865F2]" />
              <h3 className="text-lg font-black text-slate-900 tracking-tight">
                Monthly Expense Trajectory
              </h3>
            </div>
            <p className="text-xs font-medium text-slate-500 mt-1">
              Visual spend distribution for {summary.campus_name || 'selected center'}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200/60">
              <span className="text-slate-400">Annual Sum:</span>
              <span className="text-slate-900 font-black">
                ${Number(summary.total_spend || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </span>
            </div>
          </div>
        </div>

        {monthlyBreakdown.length > 0 ? (
          <div>
            {/* Interactive SVG / Bar Chart Grid */}
            <div className="relative h-56 w-full flex items-end gap-2 sm:gap-3 px-2 pt-8 pb-3 border-b border-slate-100">
              {/* Y-Axis Guide Lines */}
              <div className="absolute inset-x-0 top-0 border-b border-slate-100/80 text-[10px] font-bold text-slate-400 pl-1">
                ${maxMonthAmount > 999 ? `${(maxMonthAmount / 1000).toFixed(1)}k` : maxMonthAmount.toFixed(0)}
              </div>
              <div className="absolute inset-x-0 top-1/2 border-b border-slate-100/60 text-[10px] font-bold text-slate-400 pl-1">
                ${(maxMonthAmount / 2) > 999 ? `${(maxMonthAmount / 2000).toFixed(1)}k` : (maxMonthAmount / 2).toFixed(0)}
              </div>

              {/* Monthly Columns */}
              {monthlyBreakdown.map((m) => {
                const amt = m.total_amount || 0;
                const heightPct = Math.max(Math.round((amt / maxMonthAmount) * 100), 5);
                const isPeak = summary.highest_month && summary.highest_month.month === m.month && summary.highest_month.year === m.year && amt > 0;
                const isHovered = hoveredMonth === `${m.year}-${m.month}`;

                return (
                  <div
                    key={`${m.year}-${m.month}`}
                    onMouseEnter={() => setHoveredMonth(`${m.year}-${m.month}`)}
                    onMouseLeave={() => setHoveredMonth(null)}
                    className="flex-1 flex flex-col items-center h-full justify-end relative group cursor-pointer z-10"
                  >
                    {/* Hover Floating Stat Bubble */}
                    <div className={`absolute -top-12 transition-all duration-200 pointer-events-none whitespace-nowrap z-20 ${
                      isHovered ? 'opacity-100 scale-100' : 'opacity-0 scale-95'
                    }`}>
                      <div className="bg-slate-900 text-white text-[10px] font-black px-2.5 py-1 rounded-xl shadow-xl flex items-center gap-1.5">
                        <span>{m.month_name}:</span>
                        <span className="text-emerald-400">${amt.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                        <span className="text-slate-400">({m.count} exp)</span>
                      </div>
                      <div className="w-2 h-2 bg-slate-900 rotate-45 mx-auto -mt-1" />
                    </div>

                    {/* Bar Pillar */}
                    <div 
                      style={{ height: `${heightPct}%` }}
                      className={`w-full max-w-[42px] rounded-t-xl transition-all duration-300 ${
                        isPeak
                          ? 'bg-gradient-to-t from-blue-600 to-indigo-500 shadow-md shadow-blue-500/25 ring-2 ring-blue-400/40'
                          : amt > 0
                          ? 'bg-gradient-to-t from-blue-400 to-blue-300 group-hover:from-blue-500 group-hover:to-blue-400'
                          : 'bg-slate-100/90'
                      }`}
                    />

                    {/* Month Label */}
                    <span className={`text-[10px] font-black mt-2.5 uppercase tracking-wider transition-colors ${
                      isPeak 
                        ? 'text-blue-600 font-extrabold' 
                        : isHovered 
                        ? 'text-slate-900' 
                        : 'text-slate-400'
                    }`}>
                      {m.month_name}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Monthly Data Table */}
            <div className="mt-5 overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 text-slate-400 font-black uppercase text-[10px] tracking-wider">
                    <th className="py-2.5 px-3">Month</th>
                    <th className="py-2.5 px-3 text-right">Spend</th>
                    <th className="py-2.5 px-3 text-right">% of Total</th>
                    <th className="py-2.5 px-3 text-center">Entries</th>
                    <th className="py-2.5 px-3 w-40 text-center">Distribution</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100/80">
                  {activeMonths.map((m) => {
                    const pct = summary.total_spend > 0 
                      ? ((m.total_amount / summary.total_spend) * 100).toFixed(1) 
                      : '0.0';
                    const isPeak = summary.highest_month && summary.highest_month.month === m.month && summary.highest_month.year === m.year && m.total_amount > 0;

                    return (
                      <tr key={`${m.year}-${m.month}`} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-2.5 px-3 font-bold text-slate-800 flex items-center gap-2">
                          {isPeak && <span className="w-1.5 h-1.5 rounded-full bg-blue-600" />}
                          <span>{m.month_name} {m.year}</span>
                        </td>
                        <td className="py-2.5 px-3 text-right font-black text-slate-900">
                          ${m.total_amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold text-slate-500">
                          {pct}%
                        </td>
                        <td className="py-2.5 px-3 text-center font-medium text-slate-600">
                          {m.count}
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                            <div 
                              className={`h-full rounded-full ${isPeak ? 'bg-blue-600' : 'bg-blue-400'}`}
                              style={{ width: `${Math.min(Number(pct), 100)}%` }}
                            />
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="py-12 text-center text-slate-400 text-xs">
            No expenses recorded for this period.
          </div>
        )}
      </div>

      {/* Category Spend Distribution (Multi-color bar + Bento cards) */}
      <div className="bg-white border border-slate-200/80 rounded-[28px] p-6 shadow-[0_4px_30px_rgb(0,0,0,0.03)]">
        <div className="flex items-center justify-between mb-4">
          <div>
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-full bg-purple-600" />
              <h3 className="text-lg font-black text-slate-900 tracking-tight">
                Spend by Operational Category
              </h3>
            </div>
            <p className="text-xs font-medium text-slate-500 mt-1">
              Resource allocation across center departments
            </p>
          </div>
        </div>

        {activeCategories.length > 0 ? (
          <div className="space-y-4">
            {/* Multi-Segment Stacked Progress Bar */}
            <div className="w-full bg-slate-100 rounded-2xl h-3.5 overflow-hidden flex shadow-inner">
              {activeCategories.map((cat) => {
                const theme = getCategoryTheme(cat.category);
                return (
                  <div
                    key={cat.category}
                    title={`${cat.category}: ${cat.percentage}% ($${cat.total_amount.toFixed(2)})`}
                    style={{ width: `${cat.percentage}%`, backgroundColor: theme.barColor }}
                    className="h-full transition-all hover:opacity-85 cursor-pointer"
                  />
                );
              })}
            </div>

            {/* Category Cards Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-2">
              {activeCategories.map((cat) => {
                const theme = getCategoryTheme(cat.category);
                return (
                  <div 
                    key={cat.category} 
                    className={`border rounded-2xl p-4 transition-all hover:shadow-sm ${theme.bg} ${theme.border}`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full ${theme.dot}`} />
                        <span className={`text-xs font-black ${theme.text}`}>{cat.category}</span>
                      </div>
                      <span className="text-[11px] font-black text-slate-700 bg-white/90 border border-slate-200/60 px-2 py-0.5 rounded-lg">
                        {cat.percentage}%
                      </span>
                    </div>

                    <div className="text-xl font-black text-slate-900 tracking-tight mb-1">
                      ${Number(cat.total_amount).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </div>

                    <div className="text-[11px] font-semibold text-slate-500">
                      {cat.count} {cat.count === 1 ? 'transaction' : 'transactions'}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="py-6 text-center text-slate-400 text-xs">
            No category distribution available for this period.
          </div>
        )}
      </div>

      {/* Itemized Transactions Ledger Table */}
      <div className="bg-white border border-slate-200/80 rounded-[28px] shadow-[0_4px_30px_rgb(0,0,0,0.03)] overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
              <h3 className="text-lg font-black text-slate-900 tracking-tight">
                Itemized Transactions Ledger
              </h3>
            </div>
            <p className="text-xs font-medium text-slate-500 mt-1">
              Showing {expensesList.length} expense records for selected timeframe
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs min-w-[700px]">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-100 text-slate-400 font-black uppercase text-[10px] tracking-wider">
                <th className="py-3.5 px-5">Date</th>
                <th className="py-3.5 px-5">Purpose</th>
                <th className="py-3.5 px-5">Categories</th>
                <th className="py-3.5 px-5 text-right">Amount</th>
                <th className="py-3.5 px-5 text-center">Receipt</th>
                <th className="py-3.5 px-5 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100/90">
              {expensesList.length > 0 ? (
                expensesList.map((exp) => {
                  const cats = Array.isArray(exp.categories) && exp.categories.length > 0
                    ? exp.categories
                    : (exp.category ? [exp.category] : ['Other']);
                  const hasReceipt = Boolean(exp.receipt_url || (exp.receipt_urls && exp.receipt_urls.length > 0));

                  return (
                    <tr key={exp.expense_id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-5 font-bold text-slate-700 whitespace-nowrap">
                        {exp.expense_date}
                      </td>
                      <td className="py-3.5 px-5 font-semibold text-slate-800">
                        {exp.purpose}
                      </td>
                      <td className="py-3.5 px-5">
                        <div className="flex flex-wrap gap-1">
                          {cats.map((c, i) => {
                            const theme = getCategoryTheme(c);
                            return (
                              <span 
                                key={i} 
                                className={`inline-flex px-2 py-0.5 rounded-lg text-[10px] font-bold border ${theme.bg} ${theme.text} ${theme.border}`}
                              >
                                {c}
                              </span>
                            );
                          })}
                        </div>
                      </td>
                      <td className="py-3.5 px-5 text-right font-black text-slate-900 whitespace-nowrap text-sm">
                        ${Number(exp.amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-3.5 px-5 text-center">
                        {hasReceipt ? (
                          <button
                            type="button"
                            onClick={() => onViewReceipt && onViewReceipt(exp)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[10px] font-bold text-[#1865F2] bg-blue-50 border border-blue-200/60 hover:bg-blue-100 transition-colors cursor-pointer"
                          >
                            <Eye className="w-3 h-3" />
                            <span>Receipt</span>
                          </button>
                        ) : (
                          <span className="text-[11px] text-slate-400 font-medium">None</span>
                        )}
                      </td>
                      <td className="py-3.5 px-5 text-center">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[10px] font-black bg-emerald-50 text-emerald-700 border border-emerald-200/80">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          <span>{exp.status || 'Approved'}</span>
                        </span>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400 text-xs">
                    No matching expenses found for this report period.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      </>
      )}

      {/* Official Campus Team Attribution Footer (Strict rule adherence) */}
      <div className="p-4 bg-slate-50 border border-slate-200/80 rounded-2xl flex flex-col sm:flex-row items-center justify-between text-xs text-slate-600 gap-2 print:border-t-2 print:border-slate-900 print:bg-white print:rounded-none">
        <div className="flex items-center gap-2">
          <Building2 className="w-4 h-4 text-[#1865F2] shrink-0" />
          <span className="font-bold text-slate-800">{summary.team_name || 'LevelUp Academy Sammamish & Lynnwood Team'}</span>
          {summary.phone && <span>&bull; {summary.phone}</span>}
        </div>
        <div className="text-[11px] text-slate-400">
          Center Financial Management &bull; LevelUp Academy
        </div>
      </div>
    </div>
  );
}
