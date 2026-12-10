import { getReceiptDisplayUrl } from '../../../utils/imageCompressor';

let XLSX = null;
let xlsxLoadPromise = null;

const loadXLSX = async () => {
  if (XLSX) return XLSX;
  if (!xlsxLoadPromise) {
    xlsxLoadPromise = import('xlsx-js-style').then((mod) => {
      XLSX = mod.default || mod;
      return XLSX;
    });
  }
  return xlsxLoadPromise;
};

export const isSafeReceiptUrl = (url) => {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  return (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('data:image/') ||
    trimmed.startsWith('data:application/pdf')
  );
};

export const getExpenseReceiptUrls = (expense) => {
  if (!expense) return [];
  const rawList = [];
  if (Array.isArray(expense.receipt_urls)) {
    rawList.push(...expense.receipt_urls);
  } else if (typeof expense.receipt_urls === 'string' && expense.receipt_urls.trim()) {
    try {
      const parsed = JSON.parse(expense.receipt_urls);
      if (Array.isArray(parsed)) rawList.push(...parsed);
    } catch {
      // ignore invalid JSON
    }
  }
  if (expense.receipt_url) {
    rawList.push(expense.receipt_url);
  }

  const seen = new Set();
  const resolved = [];
  rawList.forEach((raw) => {
    const displayUrl = getReceiptDisplayUrl(raw);
    if (displayUrl && isSafeReceiptUrl(displayUrl) && !seen.has(displayUrl)) {
      seen.add(displayUrl);
      resolved.push(displayUrl);
    }
  });
  return resolved;
};

const BORDER_LIGHT = { style: 'thin', color: { rgb: 'E2E8F0' } };
const BORDER_MED = { style: 'thin', color: { rgb: 'CBD5E1' } };
const BORDER_ACCENT = { style: 'medium', color: { rgb: '1865F2' } };

const thinBorder = (edgeColor = BORDER_LIGHT) => ({
  top: edgeColor,
  bottom: edgeColor,
  left: edgeColor,
  right: edgeColor,
});

const applyCellStyle = (ws, r, c, style, numFmt = null) => {
  const ref = XLSX.utils.encode_cell({ r, c });
  if (!ws[ref]) {
    ws[ref] = { t: 's', v: '' };
  }
  ws[ref].s = numFmt ? { ...style, numFmt } : style;
  if (numFmt) {
    ws[ref].z = numFmt;
  }
};

const styleRange = (ws, rStart, cStart, rEnd, cEnd, style, numFmt = null) => {
  for (let r = rStart; r <= rEnd; r++) {
    for (let c = cStart; c <= cEnd; c++) {
      applyCellStyle(ws, r, c, style, numFmt);
    }
  }
};

const getStatusStyle = (rawStatus) => {
  const s = String(rawStatus || 'Approved').toLowerCase().trim();
  if (s === 'approved' || s === 'complete' || s === 'paid') {
    return {
      fill: { patternType: 'solid', fgColor: { rgb: 'ECFDF5' } },
      font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: '047857' } },
      alignment: { horizontal: 'center', vertical: 'center' },
      border: thinBorder(),
    };
  }
  if (s === 'rejected' || s === 'denied' || s === 'red') {
    return {
      fill: { patternType: 'solid', fgColor: { rgb: 'FFF1F2' } },
      font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: 'BE123C' } },
      alignment: { horizontal: 'center', vertical: 'center' },
      border: thinBorder(),
    };
  }
  return {
    fill: { patternType: 'solid', fgColor: { rgb: 'FFFBEB' } },
    font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: 'B45309' } },
    alignment: { horizontal: 'center', vertical: 'center' },
    border: thinBorder(),
  };
};

/**
 * Build styled Raw Transactions sheet (1st tab).
 */
const buildRawTransactionsSheet = ({
  expensesList,
  includeStaffDetails = false,
  includeReceiptLinks = false,
}) => {
  const ledgerHeaders = [
    'Date',
    'Purpose / Title',
    'Categories',
    'Amount ($)',
    'Payment Method',
    ...(includeStaffDetails ? ['Logged By'] : []),
    'Status',
    'Receipt Attached',
    ...(includeStaffDetails ? ['Receipt Filename'] : []),
    ...(includeReceiptLinks ? ['Receipt URL'] : []),
    'Notes',
  ];

  const ledgerRows = expensesList.map((e) => {
    const receiptUrls = getExpenseReceiptUrls(e);
    const hasReceipt = receiptUrls.length > 0 || Boolean(e.receipt_name);
    return [
      e.expense_date || '',
      e.purpose || '',
      Array.isArray(e.categories) && e.categories.length > 0
        ? e.categories.join('; ')
        : e.category || 'Other',
      Number(e.amount || 0),
      e.payment_method || 'Company Card',
      ...(includeStaffDetails ? [e.created_by || e.user_name || 'Staff'] : []),
      e.status || 'Approved',
      hasReceipt ? 'Yes' : 'No',
      ...(includeStaffDetails
        ? [e.receipt_name || (receiptUrls.length > 1 ? `${receiptUrls.length} files` : '')]
        : []),
      ...(includeReceiptLinks ? [receiptUrls.join(' ; ')] : []),
      e.notes || '',
    ];
  });

  const totalAmount = expensesList.reduce((sum, e) => sum + Number(e.amount || 0), 0);
  const amountColIdx = ledgerHeaders.indexOf('Amount ($)');
  const statusColIdx = ledgerHeaders.indexOf('Status');
  const receiptAttachedColIdx = ledgerHeaders.indexOf('Receipt Attached');
  const receiptUrlColIdx = ledgerHeaders.indexOf('Receipt URL');
  const dateColIdx = 0;

  const totalRow = ledgerHeaders.map((_, idx) => {
    if (idx === 0) return 'TOTAL';
    if (idx === 1) return `${expensesList.length} Transaction${expensesList.length === 1 ? '' : 's'}`;
    if (idx === amountColIdx) return totalAmount;
    return '';
  });

  const allRows = [ledgerHeaders, ...ledgerRows, totalRow];
  const wsLedger = XLSX.utils.aoa_to_sheet(allRows);

  const colWidths = [
    { wch: 14 }, // Date
    { wch: 36 }, // Purpose / Title
    { wch: 24 }, // Categories
    { wch: 15 }, // Amount ($)
    { wch: 18 }, // Payment Method
    ...(includeStaffDetails ? [{ wch: 18 }] : []), // Logged By
    { wch: 15 }, // Status
    { wch: 16 }, // Receipt Attached
    ...(includeStaffDetails ? [{ wch: 24 }] : []), // Receipt Filename
    ...(includeReceiptLinks ? [{ wch: 44 }] : []), // Receipt URL
    { wch: 32 }, // Notes
  ];
  wsLedger['!cols'] = colWidths;

  const totalRowIdx = ledgerRows.length + 1;
  wsLedger['!rows'] = [
    { hpt: 28 },
    ...ledgerRows.map(() => ({ hpt: 22 })),
    { hpt: 25 },
  ];

  // Header row styling
  const headerStyleBase = {
    fill: { patternType: 'solid', fgColor: { rgb: '1E3A8A' } },
    font: { name: 'Calibri', sz: 11, bold: true, color: { rgb: 'FFFFFF' } },
    border: thinBorder({ style: 'thin', color: { rgb: '1E3A8A' } }),
  };

  ledgerHeaders.forEach((_, c) => {
    const horizontal =
      c === amountColIdx
        ? 'right'
        : c === dateColIdx || c === statusColIdx || c === receiptAttachedColIdx
          ? 'center'
          : 'left';
    applyCellStyle(wsLedger, 0, c, {
      ...headerStyleBase,
      alignment: { horizontal, vertical: 'center', wrapText: true },
    });
  });

  // Data row styling
  ledgerRows.forEach((row, idx) => {
    const r = idx + 1;
    const zebraFill =
      idx % 2 === 1
        ? { patternType: 'solid', fgColor: { rgb: 'F8FAFC' } }
        : { patternType: 'solid', fgColor: { rgb: 'FFFFFF' } };

    ledgerHeaders.forEach((_, c) => {
      if (c === statusColIdx) {
        applyCellStyle(wsLedger, r, c, getStatusStyle(row[c]));
        return;
      }

      const horizontal =
        c === amountColIdx
          ? 'right'
          : c === dateColIdx || c === receiptAttachedColIdx
            ? 'center'
            : 'left';
      const isBold = c === amountColIdx;
      const numFmt = c === amountColIdx ? '$#,##0.00' : null;
      const fontColor =
        c === receiptUrlColIdx && row[c]
          ? '1865F2'
          : c === receiptAttachedColIdx
            ? row[c] === 'Yes'
              ? '047857'
              : '64748B'
            : '0F172A';

      applyCellStyle(
        wsLedger,
        r,
        c,
        {
          fill: zebraFill,
          font: {
            name: 'Calibri',
            sz: 10,
            bold: isBold || (c === receiptAttachedColIdx && row[c] === 'Yes'),
            underline: c === receiptUrlColIdx && Boolean(row[c]),
            color: { rgb: fontColor },
          },
          alignment: { horizontal, vertical: 'center', wrapText: true },
          border: thinBorder(),
        },
        numFmt
      );
    });

    if (includeReceiptLinks && receiptUrlColIdx >= 0) {
      const receiptUrls = getExpenseReceiptUrls(expensesList[idx]);
      const primaryUrl = receiptUrls.find(
        (u) => u.startsWith('http://') || u.startsWith('https://')
      );
      if (primaryUrl) {
        const cellRef = XLSX.utils.encode_cell({ r, c: receiptUrlColIdx });
        if (wsLedger[cellRef]) {
          wsLedger[cellRef].l = { Target: primaryUrl, Tooltip: 'Open Receipt' };
        }
      }
    }
  });

  // Total row styling
  ledgerHeaders.forEach((_, c) => {
    const horizontal = c === amountColIdx ? 'right' : c === 0 ? 'center' : 'left';
    const numFmt = c === amountColIdx ? '$#,##0.00' : null;
    applyCellStyle(
      wsLedger,
      totalRowIdx,
      c,
      {
        fill: { patternType: 'solid', fgColor: { rgb: 'EFF6FF' } },
        font: {
          name: 'Calibri',
          sz: 11,
          bold: true,
          color: { rgb: c === amountColIdx ? '1865F2' : '0F172A' },
        },
        alignment: { horizontal, vertical: 'center' },
        border: {
          top: BORDER_ACCENT,
          bottom: BORDER_MED,
          left: BORDER_LIGHT,
          right: BORDER_LIGHT,
        },
      },
      numFmt
    );
  });

  if (ledgerRows.length > 0) {
    wsLedger['!autofilter'] = {
      ref: XLSX.utils.encode_range({
        s: { r: 0, c: 0 },
        e: { r: ledgerRows.length, c: ledgerHeaders.length - 1 },
      }),
    };
  }

  return wsLedger;
};

/**
 * Build richly styled Executive Financial Summary sheet (2nd / final tab).
 */
const buildFinancialSummarySheet = ({
  reportData,
  campusDisplayName,
  teamName,
  phone,
  periodLabel,
}) => {
  const summary = reportData?.summary || {};
  const categoryBreakdown = reportData?.category_breakdown || [];
  const monthlyBreakdown = (reportData?.monthly_breakdown || []).filter(
    (m) => (m.total_amount || 0) > 0 || (m.count || 0) > 0
  );

  const totalCategorySpend = categoryBreakdown.reduce(
    (acc, c) => acc + Number(c.total_amount || 0),
    0
  );
  const totalCategoryCount = categoryBreakdown.reduce(
    (acc, c) => acc + Number(c.count || 0),
    0
  );
  const totalMonthlySpend = monthlyBreakdown.reduce(
    (acc, m) => acc + Number(m.total_amount || 0),
    0
  );
  const totalMonthlyCount = monthlyBreakdown.reduce(
    (acc, m) => acc + Number(m.count || 0),
    0
  );

  const peakMonthName = summary.highest_month?.month_name || 'N/A';
  const peakMonthAmount = Number(summary.highest_month?.amount || 0);

  const aoa = [];
  const merges = [];
  const rowHeights = [];

  const pushRow = (cells, height = 22) => {
    const idx = aoa.length;
    aoa.push(cells);
    rowHeights.push({ hpt: height });
    return idx;
  };

  // Title Banner (Rows 0-1)
  const titleRow = pushRow(['LevelUp Academy — Executive Financial Expense Report', '', '', ''], 34);
  merges.push({ s: { r: titleRow, c: 0 }, e: { r: titleRow, c: 3 } });

  const subtitleRow = pushRow(
    [`${campusDisplayName}  •  Reporting Period: ${periodLabel}`, '', '', ''],
    22
  );
  merges.push({ s: { r: subtitleRow, c: 0 }, e: { r: subtitleRow, c: 3 } });

  pushRow(['', '', '', ''], 10);

  // Metadata Info Card (Rows 3-5)
  const metaStart = pushRow(
    ['Center / Campus', campusDisplayName, 'Reporting Period', periodLabel],
    22
  );
  pushRow(
    ['Responsible Team', teamName || 'LevelUp Academy Team', 'Contact Phone', phone || '—'],
    22
  );
  const metaEnd = pushRow(
    ['Generated On', new Date().toLocaleString(), 'Statement Type', 'Approved Expense Summary'],
    22
  );

  pushRow(['', '', '', ''], 12);

  // Section 1: Executive Financial Summary
  const sec1Banner = pushRow(['1. EXECUTIVE FINANCIAL SUMMARY', '', '', ''], 25);
  merges.push({ s: { r: sec1Banner, c: 0 }, e: { r: sec1Banner, c: 3 } });

  const sec1Header = pushRow(['KPI Metric', 'Value', 'Benchmark / Notes', ''], 22);
  merges.push({ s: { r: sec1Header, c: 2 }, e: { r: sec1Header, c: 3 } });

  const kpiRowsMeta = [
    {
      label: 'Total Expenditures ($)',
      value: Number(summary.total_spend || 0),
      note: 'Total expenditures recorded for period',
      numFmt: '$#,##0.00',
      accent: true,
    },
    {
      label: 'Total Transactions',
      value: Number(summary.total_count || 0),
      note: 'Itemized expense records included',
      numFmt: '#,##0',
      accent: false,
    },
    {
      label: 'Monthly Average Spend ($)',
      value: Number(summary.monthly_average || 0),
      note: 'Average spend per month in period',
      numFmt: '$#,##0.00',
      accent: false,
    },
    {
      label: 'Peak Spending Month',
      value: peakMonthName,
      note:
        peakMonthName !== 'N/A'
          ? `Highest monthly spend ($${peakMonthAmount.toLocaleString('en-US', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })})`
          : 'No peak month recorded',
      numFmt: null,
      accent: false,
    },
  ];

  const sec1DataStart = aoa.length;
  kpiRowsMeta.forEach((item) => {
    const rIdx = pushRow([item.label, item.value, item.note, ''], 22);
    merges.push({ s: { r: rIdx, c: 2 }, e: { r: rIdx, c: 3 } });
  });
  const sec1DataEnd = aoa.length - 1;

  pushRow(['', '', '', ''], 12);

  // Section 2: Category Breakdown
  const sec2Banner = pushRow(['2. EXPENSE ALLOCATION BY CATEGORY', '', '', ''], 25);
  merges.push({ s: { r: sec2Banner, c: 0 }, e: { r: sec2Banner, c: 3 } });

  const sec2Header = pushRow(
    ['Category Name', 'Total Spend ($)', 'Budget Share (%)', 'Transactions'],
    22
  );

  const sec2DataStart = aoa.length;
  if (categoryBreakdown.length > 0) {
    categoryBreakdown.forEach((c) => {
      pushRow(
        [
          c.category || 'Other',
          Number(c.total_amount || 0),
          Number(c.percentage || 0) / 100,
          Number(c.count || 0),
        ],
        21
      );
    });
  } else {
    const emptyCatRow = pushRow(['No category breakdown available for this period.', '', '', ''], 21);
    merges.push({ s: { r: emptyCatRow, c: 0 }, e: { r: emptyCatRow, c: 3 } });
  }
  const sec2DataEnd = aoa.length - 1;

  const sec2TotalRow =
    categoryBreakdown.length > 0
      ? pushRow(['Total Across Categories', totalCategorySpend, 1, totalCategoryCount], 23)
      : null;

  pushRow(['', '', '', ''], 12);

  // Section 3: Monthly Expenditure Breakdown
  const sec3Banner = pushRow(['3. MONTHLY EXPENDITURE BREAKDOWN', '', '', ''], 25);
  merges.push({ s: { r: sec3Banner, c: 0 }, e: { r: sec3Banner, c: 3 } });

  const sec3Header = pushRow(['Month', 'Year', 'Total Amount ($)', 'Transactions'], 22);

  const sec3DataStart = aoa.length;
  if (monthlyBreakdown.length > 0) {
    monthlyBreakdown.forEach((m) => {
      pushRow(
        [
          m.month_name || '',
          Number(m.year || 0) || m.year || '',
          Number(m.total_amount || 0),
          Number(m.count || 0),
        ],
        21
      );
    });
  } else {
    const emptyMonRow = pushRow(['No monthly expenditures recorded for this period.', '', '', ''], 21);
    merges.push({ s: { r: emptyMonRow, c: 0 }, e: { r: emptyMonRow, c: 3 } });
  }
  const sec3DataEnd = aoa.length - 1;

  const sec3TotalRow =
    monthlyBreakdown.length > 0
      ? pushRow(['Total Period Expenditures', '', totalMonthlySpend, totalMonthlyCount], 23)
      : null;

  pushRow(['', '', '', ''], 10);

  // Footer
  const footerRow = pushRow(
    [
      `Official Financial Statement  •  ${teamName || 'LevelUp Academy Team'}  •  LevelUp Academy Management Portal`,
      '',
      '',
      '',
    ],
    22
  );
  merges.push({ s: { r: footerRow, c: 0 }, e: { r: footerRow, c: 3 } });

  const wsSummary = XLSX.utils.aoa_to_sheet(aoa);
  wsSummary['!merges'] = merges;
  wsSummary['!rows'] = rowHeights;
  wsSummary['!cols'] = [
    { wch: 32 },
    { wch: 24 },
    { wch: 24 },
    { wch: 26 },
  ];

  // Style Title & Subtitle
  styleRange(wsSummary, titleRow, 0, titleRow, 3, {
    fill: { patternType: 'solid', fgColor: { rgb: '1865F2' } },
    font: { name: 'Calibri', sz: 15, bold: true, color: { rgb: 'FFFFFF' } },
    alignment: { horizontal: 'left', vertical: 'center' },
    border: thinBorder({ style: 'thin', color: { rgb: '1865F2' } }),
  });

  styleRange(wsSummary, subtitleRow, 0, subtitleRow, 3, {
    fill: { patternType: 'solid', fgColor: { rgb: 'EFF6FF' } },
    font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: '1E3A8A' } },
    alignment: { horizontal: 'left', vertical: 'center' },
    border: {
      top: BORDER_LIGHT,
      bottom: BORDER_ACCENT,
      left: BORDER_MED,
      right: BORDER_MED,
    },
  });

  // Style Metadata Card
  for (let r = metaStart; r <= metaEnd; r++) {
    [0, 2].forEach((c) => {
      applyCellStyle(wsSummary, r, c, {
        fill: { patternType: 'solid', fgColor: { rgb: 'F8FAFC' } },
        font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: '475569' } },
        alignment: { horizontal: 'left', vertical: 'center' },
        border: thinBorder(BORDER_MED),
      });
    });
    [1, 3].forEach((c) => {
      applyCellStyle(wsSummary, r, c, {
        fill: { patternType: 'solid', fgColor: { rgb: 'FFFFFF' } },
        font: { name: 'Calibri', sz: 10, bold: false, color: { rgb: '0F172A' } },
        alignment: { horizontal: 'left', vertical: 'center', wrapText: true },
        border: thinBorder(BORDER_MED),
      });
    });
  }

  // Helper for Section Header Bars
  const styleSectionBanner = (r, bgHex = '0F172A') => {
    styleRange(wsSummary, r, 0, r, 3, {
      fill: { patternType: 'solid', fgColor: { rgb: bgHex } },
      font: { name: 'Calibri', sz: 11, bold: true, color: { rgb: 'FFFFFF' } },
      alignment: { horizontal: 'left', vertical: 'center' },
      border: thinBorder({ style: 'thin', color: { rgb: bgHex } }),
    });
  };

  const styleTableHeader = (r, alignments) => {
    alignments.forEach((horizontal, c) => {
      applyCellStyle(wsSummary, r, c, {
        fill: { patternType: 'solid', fgColor: { rgb: 'E2E8F0' } },
        font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: '1E293B' } },
        alignment: { horizontal, vertical: 'center' },
        border: {
          top: BORDER_MED,
          bottom: BORDER_MED,
          left: BORDER_LIGHT,
          right: BORDER_LIGHT,
        },
      });
    });
  };

  // Style Section 1
  styleSectionBanner(sec1Banner, '0F172A');
  styleTableHeader(sec1Header, ['left', 'right', 'left', 'left']);

  for (let r = sec1DataStart; r <= sec1DataEnd; r++) {
    const meta = kpiRowsMeta[r - sec1DataStart];
    const zebraFill =
      (r - sec1DataStart) % 2 === 1
        ? { patternType: 'solid', fgColor: { rgb: 'F8FAFC' } }
        : { patternType: 'solid', fgColor: { rgb: 'FFFFFF' } };

    applyCellStyle(wsSummary, r, 0, {
      fill: zebraFill,
      font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: '1E293B' } },
      alignment: { horizontal: 'left', vertical: 'center' },
      border: thinBorder(),
    });

    applyCellStyle(
      wsSummary,
      r,
      1,
      {
        fill: zebraFill,
        font: {
          name: 'Calibri',
          sz: meta.accent ? 12 : 10,
          bold: true,
          color: { rgb: meta.accent ? '1865F2' : '0F172A' },
        },
        alignment: { horizontal: 'right', vertical: 'center' },
        border: thinBorder(),
      },
      meta.numFmt
    );

    styleRange(wsSummary, r, 2, r, 3, {
      fill: zebraFill,
      font: { name: 'Calibri', sz: 10, color: { rgb: '475569' } },
      alignment: { horizontal: 'left', vertical: 'center', wrapText: true },
      border: thinBorder(),
    });
  }

  // Style Section 2
  styleSectionBanner(sec2Banner, '1E3A8A');
  styleTableHeader(sec2Header, ['left', 'right', 'right', 'center']);

  if (categoryBreakdown.length > 0) {
    for (let r = sec2DataStart; r <= sec2DataEnd; r++) {
      const idx = r - sec2DataStart;
      const zebraFill =
        idx % 2 === 1
          ? { patternType: 'solid', fgColor: { rgb: 'F8FAFC' } }
          : { patternType: 'solid', fgColor: { rgb: 'FFFFFF' } };

      applyCellStyle(wsSummary, r, 0, {
        fill: zebraFill,
        font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: '0F172A' } },
        alignment: { horizontal: 'left', vertical: 'center' },
        border: thinBorder(),
      });
      applyCellStyle(
        wsSummary,
        r,
        1,
        {
          fill: zebraFill,
          font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: '0F172A' } },
          alignment: { horizontal: 'right', vertical: 'center' },
          border: thinBorder(),
        },
        '$#,##0.00'
      );
      applyCellStyle(
        wsSummary,
        r,
        2,
        {
          fill: zebraFill,
          font: { name: 'Calibri', sz: 10, color: { rgb: '475569' } },
          alignment: { horizontal: 'right', vertical: 'center' },
          border: thinBorder(),
        },
        '0.0%'
      );
      applyCellStyle(
        wsSummary,
        r,
        3,
        {
          fill: zebraFill,
          font: { name: 'Calibri', sz: 10, color: { rgb: '334155' } },
          alignment: { horizontal: 'center', vertical: 'center' },
          border: thinBorder(),
        },
        '#,##0'
      );
    }

    if (sec2TotalRow !== null) {
      const totalFormats = [null, '$#,##0.00', '0.0%', '#,##0'];
      const totalAligns = ['left', 'right', 'right', 'center'];
      totalAligns.forEach((horizontal, c) => {
        applyCellStyle(
          wsSummary,
          sec2TotalRow,
          c,
          {
            fill: { patternType: 'solid', fgColor: { rgb: 'EFF6FF' } },
            font: {
              name: 'Calibri',
              sz: 10,
              bold: true,
              color: { rgb: c === 1 ? '1865F2' : '0F172A' },
            },
            alignment: { horizontal, vertical: 'center' },
            border: {
              top: BORDER_ACCENT,
              bottom: BORDER_MED,
              left: BORDER_LIGHT,
              right: BORDER_LIGHT,
            },
          },
          totalFormats[c]
        );
      });
    }
  } else {
    styleRange(wsSummary, sec2DataStart, 0, sec2DataStart, 3, {
      fill: { patternType: 'solid', fgColor: { rgb: 'F8FAFC' } },
      font: { name: 'Calibri', sz: 10, italic: true, color: { rgb: '64748B' } },
      alignment: { horizontal: 'center', vertical: 'center' },
      border: thinBorder(),
    });
  }

  // Style Section 3
  styleSectionBanner(sec3Banner, '1E3A8A');
  styleTableHeader(sec3Header, ['left', 'center', 'right', 'center']);

  if (monthlyBreakdown.length > 0) {
    for (let r = sec3DataStart; r <= sec3DataEnd; r++) {
      const idx = r - sec3DataStart;
      const zebraFill =
        idx % 2 === 1
          ? { patternType: 'solid', fgColor: { rgb: 'F8FAFC' } }
          : { patternType: 'solid', fgColor: { rgb: 'FFFFFF' } };

      applyCellStyle(wsSummary, r, 0, {
        fill: zebraFill,
        font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: '0F172A' } },
        alignment: { horizontal: 'left', vertical: 'center' },
        border: thinBorder(),
      });
      applyCellStyle(wsSummary, r, 1, {
        fill: zebraFill,
        font: { name: 'Calibri', sz: 10, color: { rgb: '475569' } },
        alignment: { horizontal: 'center', vertical: 'center' },
        border: thinBorder(),
      });
      applyCellStyle(
        wsSummary,
        r,
        2,
        {
          fill: zebraFill,
          font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: '0F172A' } },
          alignment: { horizontal: 'right', vertical: 'center' },
          border: thinBorder(),
        },
        '$#,##0.00'
      );
      applyCellStyle(
        wsSummary,
        r,
        3,
        {
          fill: zebraFill,
          font: { name: 'Calibri', sz: 10, color: { rgb: '334155' } },
          alignment: { horizontal: 'center', vertical: 'center' },
          border: thinBorder(),
        },
        '#,##0'
      );
    }

    if (sec3TotalRow !== null) {
      const totalFormats = [null, null, '$#,##0.00', '#,##0'];
      const totalAligns = ['left', 'center', 'right', 'center'];
      totalAligns.forEach((horizontal, c) => {
        applyCellStyle(
          wsSummary,
          sec3TotalRow,
          c,
          {
            fill: { patternType: 'solid', fgColor: { rgb: 'EFF6FF' } },
            font: {
              name: 'Calibri',
              sz: 10,
              bold: true,
              color: { rgb: c === 2 ? '1865F2' : '0F172A' },
            },
            alignment: { horizontal, vertical: 'center' },
            border: {
              top: BORDER_ACCENT,
              bottom: BORDER_MED,
              left: BORDER_LIGHT,
              right: BORDER_LIGHT,
            },
          },
          totalFormats[c]
        );
      });
    }
  } else {
    styleRange(wsSummary, sec3DataStart, 0, sec3DataStart, 3, {
      fill: { patternType: 'solid', fgColor: { rgb: 'F8FAFC' } },
      font: { name: 'Calibri', sz: 10, italic: true, color: { rgb: '64748B' } },
      alignment: { horizontal: 'center', vertical: 'center' },
      border: thinBorder(),
    });
  }

  // Footer styling
  styleRange(wsSummary, footerRow, 0, footerRow, 3, {
    fill: { patternType: 'solid', fgColor: { rgb: 'F8FAFC' } },
    font: { name: 'Calibri', sz: 9, italic: true, color: { rgb: '64748B' } },
    alignment: { horizontal: 'center', vertical: 'center' },
    border: thinBorder(BORDER_MED),
  });

  return wsSummary;
};

/**
 * Create a styled 2-sheet Excel workbook with Raw Transactions first and Financial Summary second.
 */
export const createExpenseReportWorkbook = ({
  reportData,
  campusDisplayName,
  teamName,
  phone,
  periodLabel,
  includeStaffDetails = false,
  includeReceiptLinks = false,
}) => {
  const expensesList = reportData?.expenses || [];

  const wsLedger = buildRawTransactionsSheet({
    expensesList,
    includeStaffDetails,
    includeReceiptLinks,
  });

  const wsSummary = buildFinancialSummarySheet({
    reportData,
    campusDisplayName,
    teamName,
    phone,
    periodLabel,
  });

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, wsLedger, 'Raw Transactions');
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Financial Summary');
  return wb;
};

/**
 * Build and download the styled 2-sheet Expense Report workbook.
 */
export const exportExpenseReportExcel = async ({
  reportData,
  campusDisplayName,
  teamName,
  phone,
  periodLabel,
  fileName,
  includeStaffDetails = false,
  includeReceiptLinks = false,
}) => {
  await loadXLSX();
  const wb = createExpenseReportWorkbook({
    reportData,
    campusDisplayName,
    teamName,
    phone,
    periodLabel,
    includeStaffDetails,
    includeReceiptLinks,
  });
  XLSX.writeFile(wb, fileName);
};
