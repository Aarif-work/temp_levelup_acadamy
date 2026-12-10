import { useState, useMemo, useEffect, useRef } from 'react';
import {
  Download,
  FileSpreadsheet,
  FileText,
  Building2,
  Filter,
  Check,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Paperclip,
  Link2,
  Archive
} from 'lucide-react';
import { Modal } from '../../../components/ui/Modal';
import api from '../../../utils/api';
import { useDataStore } from '../../../store/useDataStore';
import { exportExpenseReportExcel, getExpenseReceiptUrls } from '../utils/expenseExcelExport';

const escapeHtml = (val) =>
  String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const MONTHS_LIST = [
  { value: 1, label: 'January' },
  { value: 2, label: 'February' },
  { value: 3, label: 'March' },
  { value: 4, label: 'April' },
  { value: 5, label: 'May' },
  { value: 6, label: 'June' },
  { value: 7, label: 'July' },
  { value: 8, label: 'August' },
  { value: 9, label: 'September' },
  { value: 10, label: 'October' },
  { value: 11, label: 'November' },
  { value: 12, label: 'December' },
];

export default function ExpenseExportModal({
  isOpen,
  onClose,
  initialCampusId,
  availableCategories = []
}) {
  const { campuses } = useDataStore();
  const currentYear = new Date().getFullYear();
  const currentMonth = new Date().getMonth() + 1;

  // Selected format: 'xlsx' | 'pdf' | 'csv'
  const [selectedFormat, setSelectedFormat] = useState('xlsx');

  // Time-frame mode: 'year' | 'month' | 'custom'
  const [rangeMode, setRangeMode] = useState('month');

  // Year & Month selections
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);

  // Custom date range
  const [startDate, setStartDate] = useState(`${currentYear}-${String(currentMonth).padStart(2, '0')}-01`);
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);

  // Campus selection
  const [selectedCampusId, setSelectedCampusId] = useState(initialCampusId || 'all');

  // Category filter
  const [selectedCategory, setSelectedCategory] = useState('All');

  // Receipt attachment handling: 'none' | 'links' | 'zip'
  const [receiptOption, setReceiptOption] = useState('none');

  // Live receipt preview stats for the selected filters
  const [previewStats, setPreviewStats] = useState({
    loading: false,
    totalTransactions: 0,
    totalReceipts: 0,
    missingReceipts: 0,
  });
  const cachedReportRef = useRef({ key: '', data: null });

  // Export progress states
  const [isExporting, setIsExporting] = useState(false);
  const [zipProgress, setZipProgress] = useState(null);
  const [exportSuccess, setExportSuccess] = useState(null);
  const [errorMessage, setErrorMessage] = useState(null);

  const yearsList = [currentYear + 1, currentYear, currentYear - 1, currentYear - 2, currentYear - 3];

  const currentCampusObj = useMemo(() => {
    if (!selectedCampusId || selectedCampusId === 'all') return null;
    return campuses?.find(c => String(c.id || c.campus_id) === String(selectedCampusId));
  }, [campuses, selectedCampusId]);

  const campusDisplayName = currentCampusObj?.name || currentCampusObj?.campus_name || (selectedCampusId === 'all' ? 'All Campuses' : 'Campus');

  // Campus-specific team phone & signature rule
  const getCampusTeamInfo = (campusName) => {
    const lower = (campusName || '').toLowerCase();
    if (lower.includes('sammamish') && lower.includes('lynnwood')) {
      return { team: 'LevelUp Academy Sammamish & Lynnwood Team', phone: '(425) 256-2131' };
    }
    if (lower.includes('sammamish')) {
      return { team: 'LevelUp Academy Sammamish Team', phone: '(425) 256-2131' };
    }
    if (lower.includes('lynnwood')) {
      return { team: 'LevelUp Academy Lynnwood Team', phone: '(425) 361-4125' };
    }
    if (lower.includes('bothell')) {
      return { team: 'LevelUp Academy Bothell Team', phone: '(425) 616-8133' };
    }
    return { team: 'LevelUp Academy Team', phone: '(425) 256-2131' };
  };

  // Quick Preset Handlers
  const handleApplyPreset = (presetKey) => {
    const today = new Date();
    const thisYear = today.getFullYear();
    const thisMonth = today.getMonth() + 1;

    if (presetKey === 'this_month') {
      setRangeMode('month');
      setSelectedYear(thisYear);
      setSelectedMonth(thisMonth);
    } else if (presetKey === 'last_month') {
      setRangeMode('month');
      if (thisMonth === 1) {
        setSelectedYear(thisYear - 1);
        setSelectedMonth(12);
      } else {
        setSelectedYear(thisYear);
        setSelectedMonth(thisMonth - 1);
      }
    } else if (presetKey === 'this_year') {
      setRangeMode('year');
      setSelectedYear(thisYear);
    } else if (presetKey === 'last_year') {
      setRangeMode('year');
      setSelectedYear(thisYear - 1);
    } else if (presetKey === 'q1') {
      setRangeMode('custom');
      setStartDate(`${thisYear}-01-01`);
      setEndDate(`${thisYear}-03-31`);
    } else if (presetKey === 'q2') {
      setRangeMode('custom');
      setStartDate(`${thisYear}-04-01`);
      setEndDate(`${thisYear}-06-30`);
    } else if (presetKey === 'q3') {
      setRangeMode('custom');
      setStartDate(`${thisYear}-07-01`);
      setEndDate(`${thisYear}-09-30`);
    } else if (presetKey === 'q4') {
      setRangeMode('custom');
      setStartDate(`${thisYear}-10-01`);
      setEndDate(`${thisYear}-12-31`);
    }
  };

  // Label for human-friendly period
  const periodSummaryLabel = useMemo(() => {
    if (rangeMode === 'year') {
      return `Full Year ${selectedYear}`;
    }
    if (rangeMode === 'month') {
      const monthObj = MONTHS_LIST.find(m => m.value === selectedMonth);
      return `${monthObj?.label || 'Month'} ${selectedYear}`;
    }
    return `${startDate} to ${endDate}`;
  }, [rangeMode, selectedYear, selectedMonth, startDate, endDate]);

  const buildReportParams = useMemo(() => {
    const params = {
      campus_id: selectedCampusId !== 'all' ? selectedCampusId : undefined,
      category: selectedCategory !== 'All' ? selectedCategory : undefined,
    };
    if (rangeMode === 'year') {
      params.year = selectedYear;
    } else if (rangeMode === 'month') {
      const mm = String(selectedMonth).padStart(2, '0');
      const lastDay = new Date(selectedYear, selectedMonth, 0).getDate();
      params.start_date = `${selectedYear}-${mm}-01`;
      params.end_date = `${selectedYear}-${mm}-${String(lastDay).padStart(2, '0')}`;
    } else if (rangeMode === 'custom') {
      if (startDate) params.start_date = startDate;
      if (endDate) params.end_date = endDate;
    }
    return params;
  }, [selectedCampusId, selectedCategory, rangeMode, selectedYear, selectedMonth, startDate, endDate]);

  useEffect(() => {
    if (!isOpen) return undefined;
    let cancelled = false;
    const paramsKey = JSON.stringify(buildReportParams);

    const timer = setTimeout(async () => {
      try {
        setPreviewStats((prev) => ({ ...prev, loading: true }));
        const res = await api.get('/expenses/report', { params: buildReportParams, skipGlobalErrorLogging: true });
        if (cancelled) return;
        const data = res.data;
        cachedReportRef.current = { key: paramsKey, data };
        const expensesList = data?.expenses || [];
        let totalReceipts = 0;
        let missingReceipts = 0;
        expensesList.forEach((exp) => {
          const urls = getExpenseReceiptUrls(exp);
          if (urls.length > 0) {
            totalReceipts += urls.length;
          } else {
            missingReceipts += 1;
          }
        });
        setPreviewStats({
          loading: false,
          totalTransactions: expensesList.length,
          totalReceipts,
          missingReceipts,
        });
      } catch {
        if (!cancelled) {
          setPreviewStats({ loading: false, totalTransactions: 0, totalReceipts: 0, missingReceipts: 0 });
        }
      }
    }, 250);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [isOpen, buildReportParams]);

  // Main Export Dispatcher
  const handleExecuteExport = async () => {
    try {
      setIsExporting(true);
      setZipProgress(null);
      setErrorMessage(null);
      setExportSuccess(null);

      const params = buildReportParams;
      const paramsKey = JSON.stringify(params);

      let reportData = cachedReportRef.current.key === paramsKey ? cachedReportRef.current.data : null;
      if (!reportData) {
        const res = await api.get('/expenses/report', { params });
        reportData = res.data;
        cachedReportRef.current = { key: paramsKey, data: reportData };
      }
      const expensesList = reportData?.expenses || [];

      if (!expensesList || expensesList.length === 0) {
        setErrorMessage('No expense records found for the selected period and campus.');
        setIsExporting(false);
        return;
      }

      const teamInfo = getCampusTeamInfo(campusDisplayName);
      const cleanCampusSlug = campusDisplayName.toLowerCase().replace(/[^a-z0-9]/g, '_');
      const cleanPeriodSlug = periodSummaryLabel.toLowerCase().replace(/[^a-z0-9]/g, '_');

      // Dispatch to format handler
      if (selectedFormat === 'xlsx') {
        exportToExcel(reportData, teamInfo, cleanCampusSlug, cleanPeriodSlug, receiptOption === 'links');
      } else if (selectedFormat === 'csv') {
        exportToCsv(reportData, teamInfo, cleanCampusSlug, cleanPeriodSlug, receiptOption === 'links');
      } else if (selectedFormat === 'pdf') {
        exportToPdfPrintable(reportData, teamInfo, receiptOption === 'links');
      }

      if (receiptOption === 'zip') {
        setZipProgress('Packaging receipt attachments into ZIP...');
        const zipRes = await api.get('/expenses/report/receipts-zip', {
          params,
          responseType: 'blob',
        });

        const blob = new Blob([zipRes.data], { type: 'application/zip' });
        const zipUrl = URL.createObjectURL(blob);
        const zipLink = document.createElement('a');
        zipLink.href = zipUrl;
        zipLink.setAttribute('download', `levelUp_Receipts_${cleanCampusSlug}_${cleanPeriodSlug}.zip`);
        document.body.appendChild(zipLink);
        zipLink.click();
        document.body.removeChild(zipLink);
        URL.revokeObjectURL(zipUrl);

        const downloadedCount = Number(zipRes.headers?.['x-receipts-downloaded'] ?? 0);
        const failedCount = Number(zipRes.headers?.['x-receipts-failed'] ?? 0);

        if (failedCount > 0) {
          setExportSuccess(
            `Generated ${selectedFormat.toUpperCase()} report & ZIP (${downloadedCount} receipt(s) downloaded, ${failedCount} failed — check manifest.csv).`
          );
        } else {
          setExportSuccess(
            `Successfully generated ${selectedFormat.toUpperCase()} report & ZIP (${downloadedCount} receipt(s) included)!`
          );
        }
      } else {
        setExportSuccess(`Successfully generated ${selectedFormat.toUpperCase()} report!`);
      }

      setTimeout(() => {
        setExportSuccess(null);
      }, 5000);
    } catch (err) {
      console.error('Export failed:', err);
      setErrorMessage(err.response?.data?.detail || err.message || 'Failed to export expense data.');
    } finally {
      setIsExporting(false);
      setZipProgress(null);
    }
  };

  // 1. EXCEL EXPORT (.xlsx) with 2 Tabs (Raw Transactions first, styled Financial Summary second)
  const exportToExcel = (reportData, teamInfo, campusSlug, periodSlug, includeReceiptLinks = false) => {
    exportExpenseReportExcel({
      reportData,
      campusDisplayName,
      teamName: teamInfo.team,
      phone: teamInfo.phone,
      periodLabel: periodSummaryLabel,
      fileName: `levelUp_Expense_Report_${campusSlug}_${periodSlug}.xlsx`,
      includeStaffDetails: true,
      includeReceiptLinks,
    });
  };

  // 2. CSV EXPORT (.csv) QuickBooks / Xero Ready
  const exportToCsv = (reportData, teamInfo, campusSlug, periodSlug, includeReceiptLinks = false) => {
    const expensesList = reportData.expenses || [];

    const headers = [
      'Date',
      'Description',
      'Category',
      'Amount',
      'Currency',
      'Payment Method',
      'Submitted By',
      'Status',
      'Receipt Attached',
      'Notes',
      ...(includeReceiptLinks ? ['Receipt URL'] : [])
    ];

    const escapeCsv = (val) => {
      if (val === null || val === undefined) return '""';
      const str = String(val).replace(/"/g, '""');
      return `"${str}"`;
    };

    let csv = '\uFEFF'; // UTF-8 BOM for Excel / QuickBooks
    csv += headers.join(',') + '\r\n';

    expensesList.forEach(e => {
      const cats = Array.isArray(e.categories) && e.categories.length > 0 
        ? e.categories.join('; ') 
        : (e.category || 'Other');
      const receiptUrls = getExpenseReceiptUrls(e);
      const hasReceipt = receiptUrls.length > 0 || Boolean(e.receipt_name);
      
      const row = [
        escapeCsv(e.expense_date || ''),
        escapeCsv(e.purpose || ''),
        escapeCsv(cats),
        Number(e.amount || 0).toFixed(2),
        escapeCsv('USD'),
        escapeCsv(e.payment_method || 'Company Card'),
        escapeCsv(e.created_by || e.user_name || 'Staff'),
        escapeCsv(e.status || 'Approved'),
        escapeCsv(hasReceipt ? 'Yes' : 'No'),
        escapeCsv(e.notes || ''),
        ...(includeReceiptLinks ? [escapeCsv(receiptUrls.join('; '))] : [])
      ];
      csv += row.join(',') + '\r\n';
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `levelUp_Expenses_QuickBooks_${campusSlug}_${periodSlug}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // 3. PDF EXPORT (.pdf) Formal Branded Printable Statement
  const exportToPdfPrintable = (reportData, teamInfo, includeReceiptLinks = false) => {
    const summary = reportData.summary || {};
    const categoryBreakdown = reportData.category_breakdown || [];
    const expensesList = reportData.expenses || [];

    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      alert('Please allow popups to generate the printable PDF statement.');
      return;
    }

    const categoryRowsHtml = categoryBreakdown
      .map(
        c => `
      <tr>
        <td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0; font-weight: 600;">${c.category}</td>
        <td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0; text-align: right; font-weight: 700;">$${Number(c.total_amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
        <td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0; text-align: right; color: #64748b;">${Number(c.percentage || 0).toFixed(1)}%</td>
        <td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0; text-align: center;">${c.count}</td>
      </tr>
    `
      )
      .join('');

    const itemizedRowsHtml = expensesList
      .slice(0, 150) // High-fidelity printable limit
      .map(
        e => {
          const receiptUrls = getExpenseReceiptUrls(e);
          const hasReceipt = receiptUrls.length > 0 || Boolean(e.receipt_name);
          const statusLabel = hasReceipt
            ? (receiptUrls.length > 1 ? `Verified (${receiptUrls.length})` : 'Verified')
            : 'No Receipt';
          const linksHtml = includeReceiptLinks && receiptUrls.length > 0
            ? `<div style="margin-top: 3px;">${receiptUrls
                .map(
                  (u, idx) =>
                    `<a href="${escapeHtml(u)}" target="_blank" rel="noopener noreferrer" style="color: #1865F2; font-weight: 700; text-decoration: underline; margin-right: 4px;">Receipt${receiptUrls.length > 1 ? ` ${idx + 1}` : ''}</a>`
                )
                .join('')}</div>`
            : '';

          return `
      <tr>
        <td style="padding: 8px 10px; border-bottom: 1px solid #e2e8f0; white-space: nowrap; font-size: 11px;">${escapeHtml(e.expense_date)}</td>
        <td style="padding: 8px 10px; border-bottom: 1px solid #e2e8f0; font-weight: 600; font-size: 12px;">${escapeHtml(e.purpose)}</td>
        <td style="padding: 8px 10px; border-bottom: 1px solid #e2e8f0; font-size: 11px; color: #475569;">${escapeHtml(Array.isArray(e.categories) ? e.categories.join(', ') : (e.category || 'Other'))}</td>
        <td style="padding: 8px 10px; border-bottom: 1px solid #e2e8f0; text-align: right; font-weight: 800; font-size: 12px;">$${Number(e.amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
        <td style="padding: 8px 10px; border-bottom: 1px solid #e2e8f0; text-align: center; font-size: 11px;">${statusLabel}${linksHtml}</td>
        <td style="padding: 8px 10px; border-bottom: 1px solid #e2e8f0; text-align: center; font-size: 11px;">${escapeHtml(e.status || 'Approved')}</td>
      </tr>
    `;
        }
      )
      .join('');

    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>LevelUp Academy — Expense Financial Report</title>
        <style>
          @page {
            size: letter;
            margin: 14mm 14mm 16mm 14mm;
          }
          body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            color: #0f172a;
            margin: 0;
            padding: 0;
            line-height: 1.4;
          }
          .header-table {
            width: 100%;
            border-bottom: 2px solid #1e293b;
            padding-bottom: 14px;
            margin-bottom: 18px;
          }
          .kpi-grid {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 12px;
            margin-bottom: 20px;
          }
          .kpi-card {
            border: 1px solid #cbd5e1;
            border-radius: 10px;
            padding: 12px 14px;
            background: #f8fafc;
          }
          .kpi-label {
            font-size: 10px;
            font-weight: 700;
            text-transform: uppercase;
            color: #64748b;
            letter-spacing: 0.5px;
          }
          .kpi-value {
            font-size: 20px;
            font-weight: 900;
            color: #0f172a;
            margin-top: 2px;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 22px;
          }
          th {
            background-color: #f1f5f9;
            text-align: left;
            padding: 8px 10px;
            font-size: 10px;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            color: #475569;
            border-bottom: 1px solid #cbd5e1;
          }
          .signature-box {
            margin-top: 36px;
            border-top: 1px solid #cbd5e1;
            padding-top: 20px;
            display: flex;
            justify-content: space-between;
          }
          .sig-line {
            width: 44%;
            border-top: 1px solid #334155;
            padding-top: 6px;
            font-size: 11px;
            color: #475569;
          }
          @media print {
            body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          }
        </style>
      </head>
      <body>
        <table class="header-table">
          <tr>
            <td>
              <div style="font-size: 22px; font-weight: 900; color: #1865F2; letter-spacing: -0.5px;">LevelUp Academy</div>
              <div style="font-size: 13px; font-weight: 700; color: #1e293b; margin-top: 2px;">Campus Expense & Financial Audit Report</div>
              <div style="font-size: 11px; color: #64748b;">${teamInfo.team} &bull; ${teamInfo.phone}</div>
            </td>
            <td style="text-align: right; vertical-align: top;">
              <div style="font-size: 11px; font-weight: 700; color: #334155;">Center: ${campusDisplayName}</div>
              <div style="font-size: 11px; color: #64748b;">Period: ${periodSummaryLabel}</div>
              <div style="font-size: 10px; color: #94a3b8; margin-top: 3px;">Date: ${new Date().toLocaleDateString()}</div>
            </td>
          </tr>
        </table>

        <!-- Executive KPI Cards -->
        <div class="kpi-grid">
          <div class="kpi-card">
            <div class="kpi-label">Total Expenditure</div>
            <div class="kpi-value" style="color: #1865F2;">$${Number(summary.total_spend || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Verified Transactions</div>
            <div class="kpi-value">${Number(summary.total_count || 0)} Receipts</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Monthly Average Spend</div>
            <div class="kpi-value">$${Number(summary.monthly_average || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</div>
          </div>
        </div>

        <!-- Category Breakdown -->
        <div style="font-size: 12px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px; color: #1e293b; margin-bottom: 6px;">
          Expenditure by Department / Category
        </div>
        <table>
          <thead>
            <tr>
              <th>Category</th>
              <th style="text-align: right;">Total Amount</th>
              <th style="text-align: right;">Allocation %</th>
              <th style="text-align: center;">Transactions</th>
            </tr>
          </thead>
          <tbody>
            ${categoryRowsHtml}
          </tbody>
        </table>

        <!-- Itemized Transactions -->
        <div style="font-size: 12px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px; color: #1e293b; margin-bottom: 6px;">
          Itemized Transactions (${expensesList.length} records)
        </div>
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Purpose / Title</th>
              <th>Category</th>
              <th style="text-align: right;">Amount</th>
              <th style="text-align: center;">Receipt</th>
              <th style="text-align: center;">Status</th>
            </tr>
          </thead>
          <tbody>
            ${itemizedRowsHtml}
          </tbody>
        </table>

        <!-- Official Approval & Audit Sign-Off -->
        <div class="signature-box">
          <div class="sig-line">
            <strong>Prepared By (Staff / Administrator)</strong><br />
            Signature: __________________________ Date: ___________
          </div>
          <div class="sig-line">
            <strong>Approved By (Campus Director / Owner)</strong><br />
            Signature: __________________________ Date: ___________
          </div>
        </div>

        <div style="margin-top: 20px; font-size: 9px; color: #94a3b8; text-align: center;">
          Official Document &bull; ${teamInfo.team} &bull; Generated via LevelUp Academy Management Portal
        </div>

        <script>
          window.onload = function() {
            window.print();
          };
        </script>
      </body>
      </html>
    `;

    printWindow.document.open();
    printWindow.document.write(htmlContent);
    printWindow.document.close();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Export Financial Expense Report"
      subtitle="Export structured financial reports for accountants, audits, or QuickBooks"
      icon={Download}
      size="2xl"
    >
      <div className="space-y-6 font-sans">
        {/* Format Selector Cards */}
        <div>
          <label className="text-xs font-black uppercase tracking-wider text-slate-500 mb-2.5 block">
            1. Select Export Format
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* Excel Card */}
            <div
              onClick={() => setSelectedFormat('xlsx')}
              className={`p-3.5 rounded-2xl border-2 transition-all cursor-pointer relative flex flex-col justify-between ${
                selectedFormat === 'xlsx'
                  ? 'border-emerald-500 bg-emerald-50/40 shadow-sm shadow-emerald-500/10'
                  : 'border-slate-200 hover:border-slate-300 bg-white'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                    <FileSpreadsheet className="w-4 h-4" />
                  </div>
                  <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-md bg-emerald-100/80 text-emerald-800">
                    Recommended
                  </span>
                </div>
                <h4 className="text-sm font-extrabold text-slate-900">Excel (.xlsx)</h4>
                <p className="text-[11px] text-slate-500 mt-1 leading-snug">
                  2 Tabs: Raw Ledger & Styled Summary. Ideal for accountants and formula editing.
                </p>
              </div>
              <div className="mt-3 pt-2 border-t border-slate-100 flex items-center text-[10px] font-bold text-emerald-700">
                <Check className={`w-3.5 h-3.5 mr-1 ${selectedFormat === 'xlsx' ? 'opacity-100' : 'opacity-0'}`} />
                <span>Multi-Sheet Workbook</span>
              </div>
            </div>

            {/* PDF Card */}
            <div
              onClick={() => setSelectedFormat('pdf')}
              className={`p-3.5 rounded-2xl border-2 transition-all cursor-pointer relative flex flex-col justify-between ${
                selectedFormat === 'pdf'
                  ? 'border-blue-500 bg-blue-50/40 shadow-sm shadow-blue-500/10'
                  : 'border-slate-200 hover:border-slate-300 bg-white'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="w-8 h-8 rounded-xl bg-blue-100 text-[#1865F2] flex items-center justify-center">
                    <FileText className="w-4 h-4" />
                  </div>
                  <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-md bg-blue-100/80 text-blue-800">
                    Printable
                  </span>
                </div>
                <h4 className="text-sm font-extrabold text-slate-900">PDF (.pdf)</h4>
                <p className="text-[11px] text-slate-500 mt-1 leading-snug">
                  Executive statement with LevelUp Academy header and formal director approval sign-off.
                </p>
              </div>
              <div className="mt-3 pt-2 border-t border-slate-100 flex items-center text-[10px] font-bold text-[#1865F2]">
                <Check className={`w-3.5 h-3.5 mr-1 ${selectedFormat === 'pdf' ? 'opacity-100' : 'opacity-0'}`} />
                <span>Formal Audit Statement</span>
              </div>
            </div>

            {/* CSV Card */}
            <div
              onClick={() => setSelectedFormat('csv')}
              className={`p-3.5 rounded-2xl border-2 transition-all cursor-pointer relative flex flex-col justify-between ${
                selectedFormat === 'csv'
                  ? 'border-indigo-500 bg-indigo-50/40 shadow-sm shadow-indigo-500/10'
                  : 'border-slate-200 hover:border-slate-300 bg-white'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="w-8 h-8 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center">
                    <Download className="w-4 h-4" />
                  </div>
                  <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-md bg-indigo-100/80 text-indigo-800">
                    QuickBooks
                  </span>
                </div>
                <h4 className="text-sm font-extrabold text-slate-900">CSV (.csv)</h4>
                <p className="text-[11px] text-slate-500 mt-1 leading-snug">
                  Clean tabular file formatted for seamless import into QuickBooks or Xero.
                </p>
              </div>
              <div className="mt-3 pt-2 border-t border-slate-100 flex items-center text-[10px] font-bold text-indigo-700">
                <Check className={`w-3.5 h-3.5 mr-1 ${selectedFormat === 'csv' ? 'opacity-100' : 'opacity-0'}`} />
                <span>Software Import Ready</span>
              </div>
            </div>
          </div>
        </div>

        {/* Time Frame Selection */}
        <div className="bg-slate-50/70 border border-slate-200/80 rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <label className="text-xs font-black uppercase tracking-wider text-slate-500">
              2. Select Date Range
            </label>

            {/* Range Mode Segmented Tabs */}
            <div className="inline-flex items-center bg-slate-200/70 p-1 rounded-xl gap-1">
              <button
                type="button"
                onClick={() => setRangeMode('month')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                  rangeMode === 'month'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Specific Month
              </button>
              <button
                type="button"
                onClick={() => setRangeMode('year')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                  rangeMode === 'year'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Full Year
              </button>
              <button
                type="button"
                onClick={() => setRangeMode('custom')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                  rangeMode === 'custom'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Date Range
              </button>
            </div>
          </div>

          {/* Range Controls Based on Mode */}
          {rangeMode === 'year' && (
            <div className="flex items-center gap-3">
              <span className="text-xs font-bold text-slate-600">Select Fiscal Year:</span>
              <div className="flex gap-2">
                {yearsList.map(y => (
                  <button
                    key={y}
                    type="button"
                    onClick={() => setSelectedYear(y)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold border transition-all ${
                      selectedYear === y
                        ? 'bg-[#1865F2] text-white border-[#1865F2] shadow-sm'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {y}
                  </button>
                ))}
              </div>
            </div>
          )}

          {rangeMode === 'month' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-bold text-slate-500 block mb-1">Month</label>
                <select
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(Number(e.target.value))}
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1865F2]/20"
                >
                  {MONTHS_LIST.map(m => (
                    <option key={m.value} value={m.value}>{m.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-500 block mb-1">Year</label>
                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(Number(e.target.value))}
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1865F2]/20"
                >
                  {yearsList.map(y => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {rangeMode === 'custom' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-bold text-slate-500 block mb-1">Start Date</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1865F2]/20"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-500 block mb-1">End Date</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1865F2]/20"
                />
              </div>
            </div>
          )}

          {/* Quick Presets Ribbon */}
          <div className="pt-2 border-t border-slate-200/60 flex items-center gap-1.5 flex-wrap">
            <span className="text-[10px] font-black uppercase text-slate-400 mr-1">Quick Presets:</span>
            {[
              { id: 'this_month', label: 'Current Month' },
              { id: 'last_month', label: 'Last Month' },
              { id: 'q3', label: 'Summer Camp (Q3)' },
              { id: 'this_year', label: `Year ${currentYear}` },
              { id: 'last_year', label: `Year ${currentYear - 1}` },
            ].map(p => (
              <button
                key={p.id}
                type="button"
                onClick={() => handleApplyPreset(p.id)}
                className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-white hover:bg-blue-50 text-slate-600 hover:text-[#1865F2] border border-slate-200/80 transition-colors shadow-3xs"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Campus & Category Scope Filter */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-black uppercase tracking-wider text-slate-500 mb-1.5 block">
              3. Campus Scope
            </label>
            <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-3 py-2">
              <Building2 className="w-4 h-4 text-slate-400 shrink-0" />
              <select
                value={selectedCampusId}
                onChange={(e) => setSelectedCampusId(e.target.value)}
                disabled={Boolean(initialCampusId && initialCampusId !== 'all')}
                className="w-full bg-transparent text-xs font-bold text-slate-800 focus:outline-none cursor-pointer disabled:opacity-60"
              >
                <option value="all">All Assigned Campuses</option>
                {campuses?.map(c => (
                  <option key={c.id || c.campus_id} value={c.id || c.campus_id}>
                    {c.name || c.campus_name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-black uppercase tracking-wider text-slate-500 mb-1.5 block">
              4. Category Filter
            </label>
            <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-3 py-2">
              <Filter className="w-4 h-4 text-slate-400 shrink-0" />
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full bg-transparent text-xs font-bold text-slate-800 focus:outline-none cursor-pointer"
              >
                <option value="All">All Categories</option>
                {availableCategories.map(cat => {
                  const name = typeof cat === 'string' ? cat : (cat.name || cat.category_id);
                  return <option key={name} value={name}>{name}</option>;
                })}
              </select>
            </div>
          </div>
        </div>

        {/* 5. Include Receipt Attachments */}
        <div className="bg-slate-50/70 border border-slate-200/80 rounded-2xl p-4 sm:p-5 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <label className="text-xs font-black uppercase tracking-wider text-slate-500">
              5. Include Receipt Attachments
            </label>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-white border border-slate-200/80 text-slate-700">
              <Paperclip className="w-3 h-3 text-[#1865F2]" />
              {previewStats.loading
                ? 'Checking receipts...'
                : `${previewStats.totalReceipts} receipt file${previewStats.totalReceipts === 1 ? '' : 's'} available (${previewStats.totalTransactions} txns)`}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {[
              {
                id: 'none',
                title: "Don't Include Receipt Files",
                desc: 'Transaction data, Yes/No status, and filenames only.',
                icon: FileText,
              },
              {
                id: 'links',
                title: 'Include Receipt Links',
                desc: 'Clickable URLs in Excel/PDF and Receipt URL column in CSV.',
                icon: Link2,
              },
              {
                id: 'zip',
                title: 'Download Receipts as ZIP',
                desc: 'Export report plus a ZIP folder of all receipt files.',
                icon: Archive,
              },
            ].map((opt) => {
              const IconComp = opt.icon;
              const active = receiptOption === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setReceiptOption(opt.id)}
                  className={`text-left p-3 rounded-xl border-2 transition-all cursor-pointer flex flex-col justify-between ${
                    active
                      ? 'border-[#1865F2] bg-blue-50/50 shadow-2xs'
                      : 'border-slate-200/80 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${active ? 'bg-[#1865F2] text-white' : 'bg-slate-100 text-slate-500'}`}>
                      <IconComp className="w-3.5 h-3.5" />
                    </div>
                    {active && <Check className="w-4 h-4 text-[#1865F2] shrink-0" />}
                  </div>
                  <div className="text-xs font-extrabold text-slate-900">{opt.title}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5 leading-snug">{opt.desc}</div>
                </button>
              );
            })}
          </div>

          {!previewStats.loading && previewStats.totalTransactions > 0 && previewStats.missingReceipts > 0 && (
            <div className="p-2.5 rounded-xl bg-amber-50/90 border border-amber-200/80 text-amber-800 text-[11px] font-semibold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                {previewStats.missingReceipts} of {previewStats.totalTransactions} selected transaction{previewStats.missingReceipts === 1 ? '' : 's'} have no receipt attached.
              </span>
            </div>
          )}

          {receiptOption === 'zip' && (
            <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-200/70 text-[11px] text-slate-700 space-y-1">
              <div className="font-bold text-[#1865F2] flex items-center gap-1.5">
                <Archive className="w-3.5 h-3.5" />
                <span>ZIP Archive Structure</span>
              </div>
              <p className="text-slate-600 leading-relaxed">
                Downloads your <strong>{selectedFormat.toUpperCase()}</strong> report plus a separate ZIP organized as{' '}
                <code className="px-1 py-0.5 rounded bg-white border border-blue-100 text-[10px]">Receipts/&lt;Campus&gt;/&lt;Expense_ID&gt;/filename</code>{' '}
                along with <code className="px-1 py-0.5 rounded bg-white border border-blue-100 text-[10px]">manifest.csv</code> tracking every receipt status.
              </p>
            </div>
          )}
        </div>

        {/* Live Feedback Messages */}
        {errorMessage && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs font-semibold flex items-center gap-2 animate-in fade-in">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {exportSuccess && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-semibold flex items-center gap-2 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{exportSuccess}</span>
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex items-center justify-between pt-4 border-t border-slate-200">
          <div className="text-[11px] text-slate-400 font-medium">
            Exporting <strong className="text-slate-700">{periodSummaryLabel}</strong> for <strong className="text-slate-700">{campusDisplayName}</strong>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={isExporting}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              Close
            </button>
            <button
              type="button"
              onClick={handleExecuteExport}
              disabled={isExporting}
              className="px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-[#1865F2] hover:bg-blue-600 shadow-md shadow-blue-500/20 active:scale-95 transition-all inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isExporting ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>{zipProgress || `Generating ${selectedFormat.toUpperCase()}...`}</span>
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  <span>
                    {receiptOption === 'zip'
                      ? `Download ${selectedFormat.toUpperCase()} + Receipts ZIP`
                      : `Download ${selectedFormat.toUpperCase()}`}
                  </span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
