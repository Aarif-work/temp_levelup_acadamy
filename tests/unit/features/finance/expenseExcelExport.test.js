import { describe, it, expect } from 'vitest';
import XLSX from 'xlsx-js-style';
import { createExpenseReportWorkbook } from '../../../../src/features/finance/utils/expenseExcelExport';

const sampleReportData = {
  summary: {
    campus_name: 'Bellevue Campus',
    team_name: 'Bellevue Campus Team',
    phone: '(425) 256-2131',
    start_date: '2026-10-01',
    end_date: '2026-11-29',
    total_spend: 771.37,
    total_count: 2,
    monthly_average: 385.69,
    highest_month: { month_name: 'Nov', amount: 598.5 },
  },
  category_breakdown: [
    { category: 'Vendor Kickback', total_amount: 598.5, percentage: 77.6, count: 1 },
    { category: 'Supplies', total_amount: 172.87, percentage: 22.4, count: 1 },
  ],
  monthly_breakdown: [
    { month_name: 'Oct', year: 2026, total_amount: 172.87, count: 1 },
    { month_name: 'Nov', year: 2026, total_amount: 598.5, count: 1 },
  ],
  expenses: [
    {
      expense_id: 'exp-123',
      expense_date: '2026-11-15',
      campus_name: 'Bellevue Campus',
      purpose: 'VendorKickback-Chestnut Hill Academy',
      categories: ['Vendor Kickback'],
      amount: 598.5,
      payment_method: 'Company Card',
      vendor: 'Chestnut Hill Academy',
      created_by: 'Staff Member',
      status: 'Approved',
      receipt_url: 'https://example.com/receipt1.pdf',
      receipt_name: 'receipt1.pdf',
      notes: 'Q4 partnership',
    },
    {
      expense_id: 'exp-456',
      expense_date: '2026-10-19',
      campus_name: 'Bellevue Campus',
      purpose: 'Classroom Supplies',
      categories: ['Supplies'],
      amount: 172.87,
      payment_method: 'Company Card',
      vendor: 'Staples',
      created_by: 'Staff Member',
      status: 'Pending',
      receipt_url: '',
      notes: '',
    },
  ],
};

describe('expenseExcelExport', () => {
  it('places Raw Transactions first and Financial Summary second without omitted columns', () => {
    const wb = createExpenseReportWorkbook({
      reportData: sampleReportData,
      campusDisplayName: 'Bellevue Campus',
      teamName: 'Bellevue Campus Team',
      phone: '(425) 256-2131',
      periodLabel: '2026-10-01 to 2026-11-29',
      includeStaffDetails: true,
      includeReceiptLinks: true,
    });

    expect(wb.SheetNames).toEqual(['Raw Transactions', 'Financial Summary']);

    const wsLedger = wb.Sheets['Raw Transactions'];
    const ledgerRows = XLSX.utils.sheet_to_json(wsLedger, { header: 1 });
    const headers = ledgerRows[0];

    expect(headers).not.toContain('Expense ID');
    expect(headers).not.toContain('Campus');
    expect(headers).not.toContain('Vendor / Payee');
    expect(headers).toContain('Date');
    expect(headers).toContain('Purpose / Title');
    expect(headers).toContain('Amount ($)');
    expect(headers).toContain('Receipt URL');

    // Verify hyperlink is attached to the exact Receipt URL column on row 1 (idx 0)
    const receiptColIdx = headers.indexOf('Receipt URL');
    const receiptCellRef = XLSX.utils.encode_cell({ r: 1, c: receiptColIdx });
    expect(wsLedger[receiptCellRef]?.l?.Target).toBe('https://example.com/receipt1.pdf');

    // Verify total row on Raw Transactions
    const totalRow = ledgerRows[ledgerRows.length - 1];
    expect(totalRow[0]).toBe('TOTAL');
    expect(totalRow[headers.indexOf('Amount ($)')]).toBeCloseTo(771.37, 2);

    // Verify Financial Summary styling, merges, and formatting
    const wsSummary = wb.Sheets['Financial Summary'];
    expect(wsSummary['!merges']?.length).toBeGreaterThanOrEqual(5);
    expect(wsSummary.A1?.v).toContain('Executive Financial Expense Report');
    expect(wsSummary.A1?.s?.fill?.fgColor?.rgb).toBe('1865F2');
    expect(wsSummary.A1?.s?.font?.bold).toBe(true);
    expect(wsSummary.A1?.s?.font?.color?.rgb).toBe('FFFFFF');

    // Check serialized workbook bytes round-trip cleanly
    const binary = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
    expect(binary.length).toBeGreaterThan(1000);
  });
});
