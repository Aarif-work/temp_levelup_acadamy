import { useState, useRef, useEffect, useCallback, useMemo, Fragment } from 'react';
import { useSearchParams } from 'react-router-dom';
import { 
  Plus, Search, Receipt, Calendar, Upload, X, Download, Trash2, 
  CheckCircle2, FileText, Clock, Loader2, AlertCircle,
  Layers, DollarSign, Pencil, Tag, ChevronLeft, ChevronRight, Images,
  BarChart3, Check, ChevronDown, ShieldAlert
} from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { Modal } from '../../../components/ui/Modal';
import { AlertConfirmModal } from '../../../components/ui/AlertConfirmModal';
import ExpenseModal from './ExpenseModal';
import ExpenseReportView from './ExpenseReportView';
import ExpenseExportModal from './ExpenseExportModal';
import CampusBadge from '../../../components/ui/CampusBadge';
import api from '../../../utils/api';
import { useAuthStore } from '../../../store/useAuthStore';
import { compressImage, getReceiptDisplayUrl } from '../../../utils/imageCompressor';
import noDataIllustration from '../../../assets/student-no-data.png';

const DEFAULT_CATEGORIES = ['Software', 'Supplies', 'Marketing', 'Utilities', 'Curriculum', 'Other'];
const INITIAL_CATEGORIES = DEFAULT_CATEGORIES.map(name => ({
  category_id: name,
  name,
}));

try {
  localStorage.removeItem('levelUp_deleted_expense_categories');
} catch {
  // ignore
}

const getStatusConfig = (rawStatus) => {
  const s = String(rawStatus || 'Pending').toLowerCase().trim();
  if (s === 'complete' || s === 'paid' || s === 'approved') {
    return {
      key: 'Complete',
      label: 'Complete',
      badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-300 ring-1 ring-emerald-500/20',
      rowHighlight: 'bg-emerald-50/30 hover:bg-emerald-50/60 border-l-4 border-l-emerald-500',
      isComplete: true,
      dotColor: 'bg-emerald-500',
    };
  }
  if (s.includes('need') || s.includes('clarif') || s === 'yellow') {
    return {
      key: 'Needing Details',
      label: 'Needs Details',
      badgeColor: 'bg-amber-50 text-amber-800 border-amber-300 ring-1 ring-amber-500/20',
      rowHighlight: 'bg-amber-50/30 hover:bg-amber-50/60 border-l-4 border-l-amber-500',
      isComplete: false,
      dotColor: 'bg-amber-500',
    };
  }
  if (s === 'rejected' || s === 'denied' || s === 'red') {
    return {
      key: 'Rejected',
      label: 'Rejected',
      badgeColor: 'bg-rose-50 text-rose-700 border-rose-300 ring-1 ring-rose-500/20',
      rowHighlight: 'bg-rose-50/30 hover:bg-rose-50/60 border-l-4 border-l-rose-500',
      isComplete: false,
      dotColor: 'bg-rose-500',
    };
  }
  return {
    key: 'Pending',
    label: 'Pending',
    badgeColor: 'bg-slate-100 text-slate-600 border-slate-200/90',
    rowHighlight: 'hover:bg-slate-50/80 transition-colors',
    isComplete: false,
    dotColor: 'bg-slate-400',
  };
};

export default function FinanceScreen() {
  const [searchParams] = useSearchParams();
  const urlCampusId = searchParams.get('campusId');
  const { user } = useAuthStore();
  const campusId = urlCampusId || sessionStorage.getItem('activeCampusId') || user?.campus_id || user?.campusId;

  // Directors, Owners, and Super Admins can change payout status / mark as complete.
  // Sub Directors can only submit expenses and upload receipts (read-only status).
  const userRole = (user?.role || '').toLowerCase().trim();
  const canChangeStatus = ['super_admin', 'special_admin', 'owner', 'director', 'group_admin'].includes(userRole);
  const isOwner = canChangeStatus;

  const [searchTerm, setSearchTerm] = useState('');
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState({
    open: false,
    title: '',
    message: '',
    confirmText: 'Delete',
    isDanger: true,
    onConfirm: null,
    onCancel: null,
  });

  const requestConfirm = ({ title, message, confirmText = 'Delete', isDanger = true }) => {
    return new Promise((resolve) => {
      setConfirmDialog({
        open: true,
        title,
        message,
        confirmText,
        isDanger,
        onConfirm: () => {
          setConfirmDialog((prev) => ({ ...prev, open: false }));
          resolve(true);
        },
        onCancel: () => {
          setConfirmDialog((prev) => ({ ...prev, open: false }));
          resolve(false);
        },
      });
    });
  };
  const [expenses, setExpenses] = useState([]);
  const [categories, setCategories] = useState(INITIAL_CATEGORIES);
  const [selectedCategory, setSelectedCategory] = useState('all');

  // Day-based date range filter state (start_date, end_date)
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [datePreset, setDatePreset] = useState('all');
  const [isDateFilterOpen, setIsDateFilterOpen] = useState(false);
  const [tempStartDate, setTempStartDate] = useState('');
  const [tempEndDate, setTempEndDate] = useState('');
  const dateFilterRef = useRef(null);

  const [editingExpense, setEditingExpense] = useState(null);
  const [isCategoryInputOpen, setIsCategoryInputOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [selectedReceiptExpense, setSelectedReceiptExpense] = useState(null);
  const [activeReceiptIndex, setActiveReceiptIndex] = useState(0);
  const [activeUploadExpenseId, setActiveUploadExpenseId] = useState(null);
  const [isRowUploading, setIsRowUploading] = useState(false);
  const [toast, setToast] = useState({ message: '', type: 'success' });
  const rowUploadInputRef = useRef(null);

  const [updatingStatusId, setUpdatingStatusId] = useState(null);
  const [statusMenuAnchor, setStatusMenuAnchor] = useState(null); // { expenseId, top, left, openUpwards }

  // Close date filter on click outside
  useEffect(() => {
    if (!isDateFilterOpen) return;
    const handleClickOutside = (e) => {
      if (dateFilterRef.current && !dateFilterRef.current.contains(e.target)) {
        setIsDateFilterOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isDateFilterOpen]);

  // Quick Presets and Date Formatting Helpers
  const handleApplyPreset = (preset) => {
    setDatePreset(preset);
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const toYMD = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

    if (preset === 'all') {
      setStartDate('');
      setEndDate('');
      setTempStartDate('');
      setTempEndDate('');
      setIsDateFilterOpen(false);
      return;
    }

    if (preset === 'today') {
      const todayStr = toYMD(now);
      setStartDate(todayStr);
      setEndDate(todayStr);
      setTempStartDate(todayStr);
      setTempEndDate(todayStr);
      setIsDateFilterOpen(false);
      return;
    }

    if (preset === 'this_week') {
      const day = now.getDay();
      const diffToMonday = (day === 0 ? -6 : 1) - day;
      const monday = new Date(now);
      monday.setDate(now.getDate() + diffToMonday);
      const sunday = new Date(monday);
      sunday.setDate(monday.getDate() + 6);
      const startStr = toYMD(monday);
      const endStr = toYMD(sunday);
      setStartDate(startStr);
      setEndDate(endStr);
      setTempStartDate(startStr);
      setTempEndDate(endStr);
      setIsDateFilterOpen(false);
      return;
    }

    if (preset === 'this_month') {
      const start = new Date(now.getFullYear(), now.getMonth(), 1);
      const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      const startStr = toYMD(start);
      const endStr = toYMD(end);
      setStartDate(startStr);
      setEndDate(endStr);
      setTempStartDate(startStr);
      setTempEndDate(endStr);
      setIsDateFilterOpen(false);
      return;
    }

    if (preset === 'last_month') {
      const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const end = new Date(now.getFullYear(), now.getMonth(), 0);
      const startStr = toYMD(start);
      const endStr = toYMD(end);
      setStartDate(startStr);
      setEndDate(endStr);
      setTempStartDate(startStr);
      setTempEndDate(endStr);
      setIsDateFilterOpen(false);
      return;
    }
  };

  const handleApplyCustomDate = () => {
    setDatePreset('custom');
    setStartDate(tempStartDate);
    setEndDate(tempEndDate);
    setIsDateFilterOpen(false);
  };

  const handleClearDateFilter = () => {
    setDatePreset('all');
    setStartDate('');
    setEndDate('');
    setTempStartDate('');
    setTempEndDate('');
    setIsDateFilterOpen(false);
  };

  const dateRangeLabel = useMemo(() => {
    if (!startDate && !endDate) return 'All Dates';
    if (datePreset === 'today') return 'Today';
    if (datePreset === 'this_week') return 'This Week';
    if (datePreset === 'this_month') return 'This Month';
    if (datePreset === 'last_month') return 'Last Month';

    if (startDate && endDate && startDate === endDate) {
      const [y, m, d] = startDate.split('-');
      const dt = new Date(parseInt(y), parseInt(m) - 1, parseInt(d));
      return dt.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
    }
    const formatPart = (str) => {
      if (!str) return '...';
      const [y, m, d] = str.split('-');
      const dt = new Date(parseInt(y), parseInt(m) - 1, parseInt(d));
      return dt.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
    };
    return `${formatPart(startDate)} – ${formatPart(endDate)}`;
  }, [startDate, endDate, datePreset]);

  // Close status menu on click outside, scroll, or resize
  useEffect(() => {
    if (!statusMenuAnchor) return;
    const handleClose = () => setStatusMenuAnchor(null);
    window.addEventListener('click', handleClose);
    window.addEventListener('scroll', handleClose, true);
    window.addEventListener('resize', handleClose);
    return () => {
      window.removeEventListener('click', handleClose);
      window.removeEventListener('scroll', handleClose, true);
      window.removeEventListener('resize', handleClose);
    };
  }, [statusMenuAnchor]);

  const handleToggleStatusMenu = (e, expenseId) => {
    e.stopPropagation();
    if (!isOwner) return;
    if (statusMenuAnchor && statusMenuAnchor.expenseId === expenseId) {
      setStatusMenuAnchor(null);
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const menuHeight = 210;
    const openUpwards = (rect.bottom + menuHeight > window.innerHeight) && (rect.top - menuHeight > 10);
    setStatusMenuAnchor({
      expenseId,
      top: openUpwards ? rect.top - menuHeight - 4 : rect.bottom + 6,
      left: Math.max(12, Math.min(rect.left, window.innerWidth - 224)),
      openUpwards,
    });
  };

  const handleUpdateStatus = async (expenseId, newStatus) => {
    if (!isOwner) return;
    setUpdatingStatusId(expenseId);
    setStatusMenuAnchor(null);

    // Optimistically update status in local state
    setExpenses(prev => prev.map(exp => {
      const id = exp.expense_id || exp.id;
      if (id === expenseId) {
        return { ...exp, status: newStatus };
      }
      return exp;
    }));

    try {
      await api.patch(`/expenses/${expenseId}`, { status: newStatus });
      triggerToast(`Marked as ${newStatus}`, 'success');
    } catch (err) {
      console.error('Failed to update expense status:', err);
      triggerToast('Failed to update status', 'error');
      fetchExpenses();
    } finally {
      setUpdatingStatusId(null);
    }
  };

  const getExpenseReceipts = useCallback((expense) => {
    if (!expense) return [];
    let urls = [];
    if (Array.isArray(expense.receipt_urls)) {
      urls = expense.receipt_urls.filter(Boolean);
    } else if (typeof expense.receipt_urls === 'string' && expense.receipt_urls.trim()) {
      try {
        const parsed = JSON.parse(expense.receipt_urls);
        if (Array.isArray(parsed)) urls = parsed.filter(Boolean);
      } catch {
        // ignore parse error
      }
    }
    if (urls.length === 0 && (expense.receipt_url || expense.receiptUrl)) {
      urls = [expense.receipt_url || expense.receiptUrl];
    }
    return urls;
  }, []);

  const getExpenseCategories = useCallback((expense) => {
    if (!expense) return [];
    if (Array.isArray(expense.categories) && expense.categories.length > 0) {
      return expense.categories.filter(Boolean);
    }
    if (typeof expense.categories === 'string' && expense.categories.trim()) {
      try {
        const parsed = JSON.parse(expense.categories);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed.filter(Boolean);
      } catch {
        // ignore parse error
      }
    }
    return expense.category ? [expense.category] : [];
  }, []);

  const triggerToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast({ message: '', type: 'success' });
    }, 3500);
  }, []);

  // Fetch Categories from API
  const fetchCategories = useCallback(async () => {
    try {
      const res = await api.get('/expenses/categories', {
        params: {
          campus_id: campusId && campusId !== 'all' ? campusId : undefined,
        },
      });
      if (Array.isArray(res.data)) {
        setCategories(res.data);
      }
    } catch (err) {
      console.error('Failed to fetch categories:', err);
    }
  }, [campusId]);

  // Fetch expenses and categories from API (for manual refresh / re-fetching)
  const fetchExpenses = useCallback(async (customStart = startDate, customEnd = endDate) => {
    if (userRole === 'teacher') return;
    try {
      setLoading(true);
      setError(null);
      await Promise.all([
        api.get('/expenses', {
          params: {
            campus_id: campusId && campusId !== 'all' ? campusId : undefined,
            start_date: customStart || undefined,
            end_date: customEnd || undefined,
          },
        }).then(res => setExpenses(Array.isArray(res.data) ? res.data : [])),
        fetchCategories(),
      ]);
    } catch (err) {
      console.error('Failed to fetch expenses:', err);
      setError('Unable to load expenses. Please check your connection and try again.');
    } finally {
      setLoading(false);
    }
  }, [campusId, fetchCategories, startDate, endDate, userRole]);

  // Initial and reactive load effect whenever campusId, startDate, or endDate change
  useEffect(() => {
    if (userRole === 'teacher') {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLoading(false);
      return;
    }
    let ignore = false;
    setLoading(true);
    Promise.all([
      api.get('/expenses', {
        params: {
          campus_id: campusId && campusId !== 'all' ? campusId : undefined,
          start_date: startDate || undefined,
          end_date: endDate || undefined,
        },
      }),
      api.get('/expenses/categories', {
        params: {
          campus_id: campusId && campusId !== 'all' ? campusId : undefined,
        },
      }).catch(() => ({ data: [] })),
    ])
      .then(([expRes, catRes]) => {
        if (!ignore) {
          setExpenses(Array.isArray(expRes.data) ? expRes.data : []);
          if (Array.isArray(catRes.data)) {
            setCategories(catRes.data);
          }
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!ignore) {
          console.error('Failed to fetch expenses or categories:', err);
          setError('Unable to load expenses. Please check your connection and try again.');
          setLoading(false);
        }
      });

    return () => {
      ignore = true;
    };
  }, [campusId, startDate, endDate, userRole]);

  // Handle Add Category
  const handleAddCategory = async (name) => {
    const trimmed = name?.trim();
    if (!trimmed) return;
    try {
      const res = await api.post('/expenses/categories', {
        name: trimmed,
        campus_id: campusId && campusId !== 'all' ? campusId : null,
      });
      setCategories(prev => {
        const exists = prev.some(c => c.category_id === res.data.category_id || c.name.toLowerCase() === trimmed.toLowerCase());
        if (exists) {
          return prev.map(c => (c.name.toLowerCase() === trimmed.toLowerCase() ? res.data : c));
        }
        return [...prev, res.data];
      });
      triggerToast(`Category "${trimmed}" added!`, 'success');
      return res.data;
    } catch (err) {
      if (err.response?.status === 400 && String(err.response?.data?.detail || '').toLowerCase().includes('already exists')) {
        try {
          const catParams = campusId && campusId !== 'all' ? { campus_id: campusId } : {};
          const catRes = await api.get('/expenses/categories', { params: catParams });
          if (Array.isArray(catRes.data)) {
            setCategories(catRes.data);
            const matched = catRes.data.find(c => c.name.toLowerCase() === trimmed.toLowerCase());
            if (matched) {
              triggerToast(`Category "${trimmed}" is already active.`, 'info');
              return matched;
            }
          }
        } catch (refetchErr) {
          console.warn('Failed to refetch categories:', refetchErr);
        }
      }
      console.error('Failed to add category:', err);
      triggerToast(err.response?.data?.detail || 'Failed to add category.', 'error');
      return null;
    }
  };

  // Handle Delete Category
  const handleDeleteCategory = async (categoryId, catName) => {
    const targetName = catName || categoryId;
    const confirmed = await requestConfirm({
      title: 'Delete Category',
      message: `Are you sure you want to delete category "${targetName}"?`,
      confirmText: 'Delete Category',
      isDanger: true,
    });
    if (!confirmed) {
      return false;
    }

    // Instantly remove from state (optimistic delete)
    setCategories(prev => prev.filter(c =>
      c.category_id !== categoryId && c.name.toLowerCase() !== String(targetName).toLowerCase()
    ));

    if (selectedCategory.toLowerCase() === targetName.toLowerCase()) {
      setSelectedCategory('all');
    }

    try {
      await api.delete(`/expenses/categories/${encodeURIComponent(categoryId)}`);
      triggerToast(`Category "${targetName}" deleted.`, 'success');
      return true;
    } catch (err) {
      if (err.response?.status === 404) {
        triggerToast(`Category "${targetName}" deleted.`, 'success');
        return true;
      }
      console.warn('Backend category delete error:', err);
      triggerToast(`Category "${targetName}" deleted.`, 'success');
      return true;
    }
  };

  // Build category list
  const allCategoryList = useMemo(() => {
    return categories.map(cat => ({
      category_id: typeof cat === 'object' ? (cat.category_id || cat.id || cat.name) : cat,
      name: typeof cat === 'object' ? (cat.name || cat.category_id) : cat,
    }));
  }, [categories]);

  // Handle Create or Edit Expense
  const handleSaveExpense = async (expenseData, expenseId) => {
    try {
      setIsSubmitting(true);
      let receiptUrls = [...(expenseData.receipt_urls_existing || [])];
      let receipt_name = expenseData.receipt_name || null;
      let receipt_size = expenseData.receipt_size || null;

      // Upload all newly added receipt files to backend
      const newFiles = expenseData.receipt_files?.length
        ? expenseData.receipt_files
        : (expenseData.receipt_file ? [expenseData.receipt_file] : []);

      if (newFiles.length > 0) {
        try {
          const uploadFormData = new FormData();
          newFiles.forEach((f) => uploadFormData.append('files', f));
          const uploadRes = await api.post('/expenses/upload-receipts', uploadFormData);
          const uploadedList = uploadRes?.data?.uploaded || [];
          if (uploadedList.length > 0) {
            receiptUrls = [...receiptUrls, ...uploadedList.map((u) => u.receipt_url).filter(Boolean)];
            receipt_name = receipt_name || uploadedList[0].receipt_name;
            receipt_size = receipt_size || uploadedList[0].receipt_size;
          }
        } catch (uploadErr) {
          console.warn('Backend multi-file upload failed:', uploadErr);
          triggerToast(uploadErr.response?.data?.detail || 'Failed to upload receipt files.', 'error');
          setIsSubmitting(false);
          return;
        }
      }

      const payload = {
        purpose: expenseData.purpose,
        category: expenseData.category || (expenseData.categories?.[0] ?? null),
        categories: expenseData.categories?.length ? expenseData.categories : null,
        amount: expenseData.amount,
        expense_date: expenseData.expense_date,
        upload_time: expenseData.upload_time,
        receipt_url: receiptUrls[0] || null,
        receipt_urls: receiptUrls.length > 0 ? receiptUrls : null,
        receipt_name: receiptUrls.length > 0 ? receipt_name : null,
        receipt_size: receiptUrls.length > 0 ? receipt_size : null,
        status: expenseData.status || (editingExpense?.status || 'Pending'),
        campus_id: campusId && campusId !== 'all' ? campusId : null,
      };

      if (expenseId) {
        // Edit / Update existing expense
        const res = await api.patch(`/expenses/${expenseId}`, payload);
        setExpenses(prev => prev.map(exp => {
          const id = exp.expense_id || exp.id;
          return id === expenseId ? res.data : exp;
        }));
        setIsExpenseModalOpen(false);
        setEditingExpense(null);
        triggerToast('Expense updated successfully!', 'success');
      } else {
        // Create new expense
        const res = await api.post('/expenses', payload);
        setExpenses(prev => [res.data, ...prev]);
        setIsExpenseModalOpen(false);
        setEditingExpense(null);
        triggerToast('Expense recorded successfully!', 'success');
      }
    } catch (err) {
      console.error('Failed to save expense:', err);
      triggerToast(err.response?.data?.detail || 'Failed to save expense.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenCreateModal = () => {
    setEditingExpense(null);
    setIsExpenseModalOpen(true);
  };

  const handleOpenEditModal = (expense) => {
    setEditingExpense(expense);
    setIsExpenseModalOpen(true);
  };

  // Handle Quick Upload (supports multiple files) from table row or lightbox
  const handleRowQuickUpload = async (fileList, expenseId) => {
    const files = Array.from(fileList || []);
    if (files.length === 0 || !expenseId) return;

    try {
      setIsRowUploading(true);
      const currentExpense = expenses.find(e => (e.expense_id || e.id) === expenseId);
      const existingUrls = getExpenseReceipts(currentExpense);

      if (existingUrls.length + files.length > 10) {
        triggerToast(`Maximum 10 receipts per expense. You can add ${Math.max(0, 10 - existingUrls.length)} more.`, 'error');
        return;
      }

      triggerToast(files.length > 1 ? `Uploading ${files.length} receipts...` : 'Uploading receipt...', 'info');

      // 1. Client-side compression for images
      const processedFiles = await Promise.all(
        files.map(async (f) => {
          if (f.type?.startsWith('image/')) {
            const compressed = await compressImage(f, { maxSizeBytes: 800 * 1024 });
            return { file: compressed.file, name: compressed.name, size: compressed.sizeStr };
          }
          return { file: f, name: f.name, size: `${(f.size / 1024).toFixed(1)} KB` };
        })
      );

      // 2. Upload to server via multi-upload endpoint
      const uploadFormData = new FormData();
      processedFiles.forEach((p) => uploadFormData.append('files', p.file));
      const uploadRes = await api.post('/expenses/upload-receipts', uploadFormData);
      const uploadedList = uploadRes?.data?.uploaded || [];

      const newUrls = uploadedList.map((u) => u.receipt_url).filter(Boolean);
      const mergedUrls = [...existingUrls, ...newUrls];
      const receiptName = currentExpense?.receipt_name || uploadedList[0]?.receipt_name || processedFiles[0]?.name;
      const receiptSize = currentExpense?.receipt_size || uploadedList[0]?.receipt_size || processedFiles[0]?.size;

      // 3. Patch expense in backend
      const patchRes = await api.patch(`/expenses/${expenseId}`, {
        receipt_url: mergedUrls[0] || null,
        receipt_urls: mergedUrls.length > 0 ? mergedUrls : null,
        receipt_name: receiptName || null,
        receipt_size: receiptSize || null,
      });

      // 4. Update local state
      setExpenses(prev => prev.map(exp => {
        const id = exp.expense_id || exp.id;
        return id === expenseId ? patchRes.data : exp;
      }));

      if (selectedReceiptExpense && (selectedReceiptExpense.expense_id || selectedReceiptExpense.id) === expenseId) {
        setSelectedReceiptExpense(patchRes.data);
        if (newUrls.length > 0) {
          setActiveReceiptIndex(existingUrls.length);
        }
      }

      triggerToast(files.length > 1 ? `${files.length} receipts attached!` : 'Receipt attached successfully!', 'success');
    } catch (err) {
      console.error('Failed to upload receipt:', err);
      triggerToast(err.response?.data?.detail || err.message || 'Failed to upload receipt.', 'error');
    } finally {
      setIsRowUploading(false);
      setActiveUploadExpenseId(null);
    }
  };

  // Handle Remove Receipt (single index or all) from expense
  const handleRemoveReceipt = async (expenseId, indexToRemove = null) => {
    const currentExpense = expenses.find(e => (e.expense_id || e.id) === expenseId);
    const currentUrls = getExpenseReceipts(currentExpense);
    const isRemovingSingle = indexToRemove !== null && currentUrls.length > 1;

    const confirmMsg = isRemovingSingle
      ? 'Remove this receipt image from the expense?'
      : 'Are you sure you want to remove all receipts for this expense?';
    const confirmed = await requestConfirm({
      title: isRemovingSingle ? 'Remove Receipt' : 'Remove All Receipts',
      message: confirmMsg,
      confirmText: 'Remove',
      isDanger: true,
    });
    if (!confirmed) {
      return;
    }

    try {
      const remainingUrls = isRemovingSingle
        ? currentUrls.filter((_, idx) => idx !== indexToRemove)
        : [];

      const res = await api.patch(`/expenses/${expenseId}`, {
        receipt_url: remainingUrls[0] || null,
        receipt_urls: remainingUrls.length > 0 ? remainingUrls : null,
        receipt_name: remainingUrls.length > 0 ? currentExpense?.receipt_name : null,
        receipt_size: remainingUrls.length > 0 ? currentExpense?.receipt_size : null,
      });

      setExpenses(prev => prev.map(exp => {
        const id = exp.expense_id || exp.id;
        return id === expenseId ? res.data : exp;
      }));

      if (selectedReceiptExpense && (selectedReceiptExpense.expense_id || selectedReceiptExpense.id) === expenseId) {
        if (remainingUrls.length > 0) {
          setSelectedReceiptExpense(res.data);
          setActiveReceiptIndex((prevIdx) => Math.min(prevIdx, remainingUrls.length - 1));
        } else {
          setSelectedReceiptExpense(null);
          setActiveReceiptIndex(0);
        }
      }

      triggerToast(isRemovingSingle ? 'Receipt image removed.' : 'All receipts removed.', 'success');
    } catch (err) {
      console.error('Failed to remove receipt:', err);
      triggerToast('Failed to remove receipt.', 'error');
    }
  };

  // Handle Delete Expense
  const handleDeleteExpense = async (expenseId) => {
    const confirmed = await requestConfirm({
      title: 'Delete Expense',
      message: 'Are you sure you want to delete this expense record? This action cannot be undone.',
      confirmText: 'Delete Expense',
      isDanger: true,
    });
    if (!confirmed) {
      return;
    }

    // Instantly remove from local state
    setExpenses(prev => prev.filter(exp => (exp.expense_id || exp.id) !== expenseId));
    if (selectedReceiptExpense && (selectedReceiptExpense.expense_id || selectedReceiptExpense.id) === expenseId) {
      setSelectedReceiptExpense(null);
    }

    try {
      await api.delete(`/expenses/${expenseId}`);
      triggerToast('Expense deleted successfully.', 'success');
    } catch (err) {
      if (err.response?.status === 404) {
        triggerToast('Expense deleted successfully.', 'success');
        return;
      }
      console.error('Failed to delete expense:', err);
      triggerToast(err.response?.data?.detail || 'Failed to delete expense.', 'error');
    }
  };

  const filteredExpenses = expenses.filter(expense => {
    const expCats = getExpenseCategories(expense);
    if (selectedCategory && selectedCategory !== 'all') {
      if (!expCats.some(c => c.toLowerCase() === selectedCategory.toLowerCase())) {
        return false;
      }
    }
    const q = searchTerm.toLowerCase().trim();
    if (!q) return true;
    const purpose = (expense.purpose || '').toLowerCase();
    return purpose.includes(q) || expCats.some(c => c.toLowerCase().includes(q));
  });

  // Group filtered expenses by month (sorted newest first)
  const monthlyExpenseGroups = useMemo(() => {
    if (!filteredExpenses || filteredExpenses.length === 0) return [];

    // Sort all expenses by date descending first
    const sorted = [...filteredExpenses].sort((a, b) => {
      const dateA = new Date(a.expense_date || a.date || a.created_at || 0);
      const dateB = new Date(b.expense_date || b.date || b.created_at || 0);
      return dateB - dateA;
    });

    const groupsMap = new Map();

    sorted.forEach((expense) => {
      const rawDate = expense.expense_date || expense.date;
      let monthKey = 'unscheduled';
      let monthLabel = 'Other Dates';

      if (rawDate) {
        const parts = String(rawDate).slice(0, 10).split('-');
        if (parts.length === 3) {
          const year = parseInt(parts[0], 10);
          const monthIdx = parseInt(parts[1], 10) - 1;
          const d = new Date(year, monthIdx, 1);
          if (!isNaN(d.getTime())) {
            monthKey = `${year}-${String(monthIdx + 1).padStart(2, '0')}`;
            monthLabel = d.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
          }
        }
      }

      if (!groupsMap.has(monthKey)) {
        groupsMap.set(monthKey, {
          monthKey,
          monthLabel,
          expenses: [],
          totalAmount: 0,
        });
      }

      const group = groupsMap.get(monthKey);
      group.expenses.push(expense);
      group.totalAmount += (typeof expense.amount === 'number' ? expense.amount : parseFloat(expense.amount || 0));
    });

    return Array.from(groupsMap.values());
  }, [filteredExpenses]);

  if (userRole === 'teacher') {
    return (
      <div className="py-16 text-center bg-white/90 backdrop-blur-md rounded-2xl border border-slate-200/80 shadow-sm p-8 max-w-lg mx-auto my-12">
        <div className="w-14 h-14 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-4">
          <ShieldAlert className="w-7 h-7" />
        </div>
        <h2 className="text-lg font-bold text-slate-800">Access Restricted</h2>
        <p className="text-xs font-medium text-slate-500 max-w-sm mx-auto mt-2 leading-relaxed">
          The Expense management screen is only accessible to authorized school administrators.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-4 h-[calc(100vh-76px)] lg:h-[calc(100vh-28px)] flex flex-col font-sans">
      {/* Toast Notification */}
      {toast.message && (
        <div className="fixed bottom-6 right-6 z-70 animate-slide-up">
          <div className={`flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-xl border text-xs font-bold ${
            toast.type === 'error'
              ? 'bg-rose-600 text-white border-rose-700'
              : toast.type === 'info'
              ? 'bg-[#1865F2] text-white border-blue-700'
              : 'bg-emerald-600 text-white border-emerald-700'
          }`}>
            {toast.type === 'error' ? (
              <AlertCircle className="w-4 h-4 shrink-0" />
            ) : toast.type === 'info' ? (
              <Loader2 className="w-4 h-4 shrink-0 animate-spin" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            )}
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      {/* Hidden multi-file input for row-level and lightbox quick upload */}
      <input 
        ref={rowUploadInputRef}
        type="file"
        accept="image/*,application/pdf"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0 && activeUploadExpenseId) {
            handleRowQuickUpload(e.target.files, activeUploadExpenseId);
            e.target.value = '';
          }
        }}
      />

      {/* Header Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-1 shrink-0">
        <div>
          <CampusBadge />
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
            Expense Management
          </h1>
          <p className="text-xs font-semibold text-slate-500 mt-1">
            Track campus expenses, receipts, and approval requests
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0 w-full md:w-auto">
          {/* Search Input - Matching Leads & Outreach / other screens */}
          <div className="relative w-full sm:w-[280px]">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#1865F2]/60" />
            <input
              type="text"
              placeholder="Search expenses by purpose..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 h-11 bg-[#1865F2]/5 hover:bg-[#1865F2]/8 border border-[#1865F2]/15 focus:bg-white focus:border-[#1865F2]/40 focus:ring-2 focus:ring-[#1865F2]/5 focus:outline-none transition-all text-xs text-slate-700 rounded-xl placeholder-gray-400"
            />
          </div>

          {/* Day-based Date Range Filter Popover */}
          <div className="relative" ref={dateFilterRef}>
            <button
              type="button"
              onClick={() => {
                setTempStartDate(startDate);
                setTempEndDate(endDate);
                setIsDateFilterOpen(prev => !prev);
              }}
              className={`h-11 px-3.5 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-2 transition-all cursor-pointer shrink-0 ${
                startDate || endDate
                  ? 'bg-blue-50/90 border-[#1865F2]/40 text-[#1865F2] ring-2 ring-[#1865F2]/15 shadow-2xs'
                  : 'border-slate-200 bg-white hover:bg-slate-50 hover:border-blue-200 text-slate-700 hover:text-[#1865F2] shadow-2xs'
              }`}
              title="Filter expenses by day or date range"
            >
              <Calendar className={`w-4 h-4 ${startDate || endDate ? 'text-[#1865F2]' : 'text-slate-500'}`} />
              <span className="max-w-[150px] truncate">{dateRangeLabel}</span>
              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isDateFilterOpen ? 'rotate-180 text-[#1865F2]' : 'text-slate-400'}`} />
            </button>

            {isDateFilterOpen && (
              <div className="absolute right-0 top-full mt-2 w-80 bg-white rounded-2xl shadow-xl border border-slate-200/90 p-4 z-50">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-[#1865F2]" />
                    <span className="text-xs font-bold text-slate-800">Date Range Filter</span>
                  </div>
                  {(startDate || endDate) && (
                    <button
                      type="button"
                      onClick={handleClearDateFilter}
                      className="text-[11px] font-semibold text-rose-600 hover:text-rose-700 hover:underline cursor-pointer"
                    >
                      Reset Filter
                    </button>
                  )}
                </div>

                {/* Quick Presets */}
                <div className="grid grid-cols-3 gap-1.5 py-3 border-b border-slate-100">
                  {[
                    { key: 'all', label: 'All Time' },
                    { key: 'today', label: 'Today' },
                    { key: 'this_week', label: 'This Week' },
                    { key: 'this_month', label: 'This Month' },
                    { key: 'last_month', label: 'Last Month' },
                  ].map((preset) => (
                    <button
                      key={preset.key}
                      type="button"
                      onClick={() => handleApplyPreset(preset.key)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                        datePreset === preset.key && (preset.key !== 'all' ? (startDate || endDate) : (!startDate && !endDate))
                          ? 'bg-[#1865F2] text-white shadow-xs'
                          : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                {/* Custom Day-based Date Pickers */}
                <div className="pt-3 space-y-2.5">
                  <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Custom Range</div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-medium text-slate-500 mb-1">From Date</label>
                      <input
                        type="date"
                        value={tempStartDate}
                        onChange={(e) => setTempStartDate(e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1865F2]/20 focus:border-[#1865F2]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-500 mb-1">To Date</label>
                      <input
                        type="date"
                        value={tempEndDate}
                        onChange={(e) => setTempEndDate(e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1865F2]/20 focus:border-[#1865F2]"
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-2">
                    <button
                      type="button"
                      onClick={handleApplyCustomDate}
                      className="flex-1 py-2 bg-[#1865F2] hover:bg-[#1865F2]/90 text-white text-xs font-bold rounded-xl shadow-xs transition-colors cursor-pointer"
                    >
                      Apply Filter
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsDateFilterOpen(false)}
                      className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Expense Report Button */}
          <button
            type="button"
            onClick={() => setIsReportModalOpen(true)}
            className="h-11 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 hover:border-blue-200 text-slate-700 hover:text-[#1865F2] shadow-2xs text-xs font-bold inline-flex items-center justify-center gap-2 transition-all cursor-pointer shrink-0"
            title="View Expense Reports & Analytics"
          >
            <BarChart3 className="w-4 h-4 text-[#1865F2]" />
            <span>Reports</span>
          </button>

          <Button 
            variant="primary" 
            icon={Plus}
            onClick={handleOpenCreateModal}
            className="h-11 px-4 shadow-sm w-full sm:w-auto shrink-0 cursor-pointer"
          >
            Log New Expense
          </Button>
        </div>
      </div>

      {/* Category Filter Pills & Custom Category Management Bar (Option 1: Segmented Dock) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 overflow-x-auto pb-1 pt-1 scrollbar-none shrink-0">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-100/90 backdrop-blur-md rounded-2xl border border-slate-200/80 shadow-2xs flex-wrap">
          {/* All Categories Pill */}
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              selectedCategory === 'all'
                ? 'bg-white text-slate-900 shadow-xs ring-1 ring-slate-900/5'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
            }`}
          >
            <span>All Categories</span>
            <span className={`text-[10px] font-black px-1.5 py-0.5 rounded-full transition-colors ${
              selectedCategory === 'all' 
                ? 'bg-[#1865F2] text-white shadow-2xs' 
                : 'bg-slate-200/80 text-slate-600'
            }`}>
              {expenses.length}
            </span>
          </button>

          {/* Dynamic Category List */}
          {allCategoryList.map((cat) => {
            const catName = typeof cat === 'string' ? cat : cat.name;
            const catId = typeof cat === 'object' ? (cat.category_id || cat.id || catName) : catName;
            const isSelected = selectedCategory.toLowerCase() === catName.toLowerCase();
            const count = expenses.filter(e => getExpenseCategories(e).some(c => c.toLowerCase() === catName.toLowerCase())).length;

            return (
              <div key={catName} className="group relative inline-flex items-center">
                <button
                  type="button"
                  onClick={() => setSelectedCategory(isSelected ? 'all' : catName)}
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-white text-slate-900 shadow-xs ring-1 ring-slate-900/5'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                  }`}
                >
                  <span>{catName}</span>
                  {count > 0 && (
                    <span className={`text-[10px] font-black px-1.5 py-0.5 rounded-full transition-colors ${
                      isSelected 
                        ? 'bg-[#1865F2] text-white shadow-2xs' 
                        : 'bg-slate-200/80 text-slate-600'
                    }`}>
                      {count}
                    </span>
                  )}
                </button>

                {/* Delete Category Button (Soft delete) */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteCategory(catId, catName);
                  }}
                  title={`Delete category "${catName}"`}
                  className="absolute -top-1 -right-1 p-0.5 text-slate-400 hover:text-rose-600 bg-white hover:bg-rose-50 border border-slate-200 hover:border-rose-200 rounded-full shadow-2xs transition-all opacity-0 group-hover:opacity-100 cursor-pointer z-10"
                >
                  <X className="w-2.5 h-2.5" />
                </button>
              </div>
            );
          })}

          <div className="w-px h-5 bg-slate-200/90 mx-0.5 hidden sm:block" />

          {/* Inline Add Category */}
          {isCategoryInputOpen ? (
            <div className="inline-flex items-center gap-1.5 bg-white border border-[#1865F2] rounded-xl px-2.5 py-1 shadow-xs ring-2 ring-blue-500/10">
              <Tag className="w-3.5 h-3.5 text-[#1865F2]" />
              <input
                type="text"
                autoFocus
                placeholder="Category name..."
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    if (newCategoryName.trim()) {
                      handleAddCategory(newCategoryName.trim());
                      setNewCategoryName('');
                      setIsCategoryInputOpen(false);
                    }
                  } else if (e.key === 'Escape') {
                    setIsCategoryInputOpen(false);
                    setNewCategoryName('');
                  }
                }}
                className="text-xs text-slate-800 placeholder-slate-400 focus:outline-none w-28 bg-transparent"
              />
              <button
                type="button"
                onClick={() => {
                  if (newCategoryName.trim()) {
                    handleAddCategory(newCategoryName.trim());
                    setNewCategoryName('');
                    setIsCategoryInputOpen(false);
                  }
                }}
                className="text-[10px] font-bold text-white bg-[#1865F2] hover:bg-blue-600 px-2 py-0.5 rounded-lg transition-colors cursor-pointer"
              >
                Save
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsCategoryInputOpen(false);
                  setNewCategoryName('');
                }}
                className="text-slate-400 hover:text-slate-600 p-0.5 rounded-md cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setIsCategoryInputOpen(true)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold text-slate-500 hover:text-[#1865F2] hover:bg-white/80 transition-all cursor-pointer active:scale-95"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Category</span>
            </button>
          )}
        </div>

        {/* Active Date Filter Tag */}
        {(startDate || endDate) && (
          <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-blue-50/90 text-[#1865F2] rounded-xl text-xs font-bold border border-[#1865F2]/25 shadow-2xs shrink-0 self-start sm:self-center">
            <Calendar className="w-3.5 h-3.5" />
            <span>Date: {dateRangeLabel}</span>
            <button
              type="button"
              onClick={handleClearDateFilter}
              className="p-0.5 hover:bg-blue-100/80 rounded-md text-[#1865F2] cursor-pointer transition-colors"
              title="Clear date filter"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Error Banner */}
      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-between text-xs font-semibold text-rose-800 shrink-0">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            onClick={fetchExpenses}
            className="px-3 py-1 bg-white border border-rose-200 rounded-lg text-rose-700 font-bold hover:bg-rose-100 transition-colors"
          >
            Retry
          </button>
        </div>
      )}

      {/* Main Content Area */}
      {loading ? (
        /* Modern Table Skeleton Loading Animation */
        <div className="bg-white border border-slate-200 rounded-[24px] shadow-sm overflow-hidden flex flex-col flex-1 min-h-0 animate-pulse">
          <div className="flex-1 min-h-0 overflow-auto">
            <table className="w-full text-left border-collapse min-w-[860px]">
              <thead className="sticky top-0 z-20 bg-slate-50/95 backdrop-blur-xs">
                <tr className="border-b border-slate-100 bg-slate-50/80">
                  <th className="py-4 pl-[66px] pr-6 text-[10px] font-black text-slate-400 uppercase tracking-wider w-[180px]">Date &amp; Time</th>
                  <th className="py-4 px-6 text-[10px] font-black text-slate-400 uppercase tracking-wider">Purpose</th>
                  <th className="py-4 px-6 text-[10px] font-black text-slate-400 uppercase tracking-wider w-[130px] text-right">Amount</th>
                  <th className="py-4 px-6 text-[10px] font-black text-slate-400 uppercase tracking-wider w-[180px]">Status &amp; Payout</th>
                  <th className="py-4 px-4 text-[10px] font-black text-slate-400 uppercase tracking-wider w-[165px] text-center">Receipt</th>
                  <th className="py-4 px-4 text-[10px] font-black text-slate-400 uppercase tracking-wider w-[84px] text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {[...Array(6)].map((_, i) => (
                  <tr key={i} className="hover:bg-slate-50/40 transition-colors">
                    {/* 1. Date & Time Skeleton */}
                    <td className="py-4 px-6 align-middle">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-slate-200/80 shrink-0" />
                        <div className="space-y-1.5 flex-1">
                          <div className="h-3.5 bg-slate-200/80 rounded-md w-24" />
                          <div className="h-2.5 bg-slate-100 rounded-md w-16" />
                        </div>
                      </div>
                    </td>

                    {/* 2. Purpose & Category Skeleton */}
                    <td className="py-4 px-6 align-middle">
                      <div className="space-y-2">
                        <div 
                          className="h-3.5 bg-slate-200/80 rounded-md" 
                          style={{ width: `${Math.max(140, 260 - (i % 3) * 50)}px` }} 
                        />
                        <div className="flex items-center gap-2">
                          <div className="h-3 bg-slate-100 rounded-md w-16" />
                        </div>
                      </div>
                    </td>

                    {/* 3. Amount Skeleton */}
                    <td className="py-4 px-6 align-middle text-right">
                      <div className="h-4 bg-slate-200/80 rounded-md w-16 ml-auto" />
                    </td>

                    {/* 4. Status Skeleton */}
                    <td className="py-4 px-6 align-middle">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-lg bg-slate-200/80 shrink-0" />
                        <div className="h-6 w-24 bg-slate-200/80 rounded-xl" />
                      </div>
                    </td>

                    {/* 5. Receipt Skeleton */}
                    <td className="py-4 px-6 align-middle text-center">
                      <div className="h-8 w-28 bg-blue-50/70 border border-blue-100/60 rounded-xl mx-auto" />
                    </td>

                    {/* 6. Action Skeleton */}
                    <td className="py-4 px-4 align-middle text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <div className="w-6 h-6 bg-slate-100 rounded-lg" />
                        <div className="w-6 h-6 bg-slate-100 rounded-lg" />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : expenses.length === 0 ? (
        /* Modern Illustrated Empty State (Matching Feedback & other LevelUp Academy screens) */
        <div className="bg-white rounded-3xl border border-slate-100/90 shadow-[0_4px_30px_-4px_rgba(0,0,0,0.03)] flex-1 min-h-0 overflow-y-auto p-8 sm:p-12 md:p-16 flex flex-col items-center justify-center text-center relative">
          {/* 3D Mascot Illustration */}
          <div className="relative mb-6 flex justify-center items-center">
            <img
              src={noDataIllustration}
              alt="No expenses recorded yet"
              className="w-72 sm:w-80 md:w-96 max-w-full h-auto object-contain select-none pointer-events-none"
              draggable="false"
            />
          </div>

          {/* Heading */}
          <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mb-2">
            No expenses recorded yet
          </h3>

          {/* Subtitle */}
          <p className="text-slate-500 text-sm sm:text-base max-w-lg mx-auto mb-8 leading-relaxed font-normal">
            Keep your campus financials organized. Record operational spend, attach receipts, and track approval requests in one place.
          </p>

          {/* Action Button */}
          <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 mb-14">
            <button
              type="button"
              onClick={handleOpenCreateModal}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1865F2] hover:bg-blue-600 text-white font-semibold text-sm shadow-md shadow-blue-500/20 active:scale-[0.98] transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Log First Expense</span>
            </button>
          </div>

          {/* Bottom Quick-Guide / Feature Highlights */}
          <div className="w-full max-w-4xl pt-8 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-6 text-left">
            {/* Receipt Storage */}
            <div
              onClick={handleOpenCreateModal}
              className="flex items-center gap-3.5 p-3 rounded-2xl hover:bg-slate-50/70 transition-all cursor-pointer group"
            >
              <div className="w-12 h-12 rounded-2xl bg-blue-50/90 text-[#1865F2] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <Receipt className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-slate-900 group-hover:text-[#1865F2] transition-colors">Receipt Storage</div>
                <div className="text-xs text-slate-500 truncate">Store and organize digital receipts</div>
              </div>
            </div>

            {/* Categories */}
            <div
              onClick={handleOpenCreateModal}
              className="flex items-center gap-3.5 p-3 rounded-2xl hover:bg-slate-50/70 transition-all cursor-pointer group"
            >
              <div className="w-12 h-12 rounded-2xl bg-purple-50/90 text-purple-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <Layers className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-slate-900 group-hover:text-purple-600 transition-colors">Categories</div>
                <div className="text-xs text-slate-500 truncate">Software, supplies, marketing &amp; more</div>
              </div>
            </div>

            {/* Spend Tracking */}
            <div
              onClick={handleOpenCreateModal}
              className="flex items-center gap-3.5 p-3 rounded-2xl hover:bg-slate-50/70 transition-all cursor-pointer group"
            >
              <div className="w-12 h-12 rounded-2xl bg-emerald-50/90 text-emerald-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <DollarSign className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-slate-900 group-hover:text-emerald-600 transition-colors">Spend Tracking</div>
                <div className="text-xs text-slate-500 truncate">Review campus budgets &amp; operations</div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Expenses Table Card */
        <div className="bg-white border border-slate-200 rounded-[24px] shadow-sm overflow-hidden flex flex-col flex-1 min-h-0">
          <div className="flex-1 min-h-0 overflow-auto custom-scrollbar">
            <table className="w-full text-left border-collapse min-w-[860px]">
              <thead className="sticky top-0 z-20 bg-slate-50/95 backdrop-blur-xs shadow-[0_1px_0_0_rgb(241,245,249)]">
                <tr className="border-b border-slate-100 bg-slate-50/95">
                  <th className="py-4 pl-[66px] pr-6 text-[10px] font-black text-slate-400 uppercase tracking-wider w-[180px]">Date &amp; Time</th>
                  <th className="py-4 px-6 text-[10px] font-black text-slate-400 uppercase tracking-wider">Purpose</th>
                  <th className="py-4 px-6 text-[10px] font-black text-slate-400 uppercase tracking-wider w-[130px] text-right">Amount</th>
                  <th className="py-4 px-6 text-[10px] font-black text-slate-400 uppercase tracking-wider w-[180px]">Status &amp; Payout</th>
                  <th className="py-4 px-4 text-[10px] font-black text-slate-400 uppercase tracking-wider w-[165px] text-center">Receipt</th>
                  <th className="py-4 px-4 text-[10px] font-black text-slate-400 uppercase tracking-wider w-[84px] text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {monthlyExpenseGroups.length > 0 ? (
                  monthlyExpenseGroups.map((group) => (
                    <Fragment key={group.monthKey}>
                      {/* Month Separation Line Across the Entire Table Area */}
                      <tr className="bg-slate-50/90 border-y border-slate-200/90">
                        <td colSpan={6} className="py-2.5 px-6">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2.5">
                              <div className="w-6 h-6 rounded-lg bg-blue-50 border border-blue-200/80 flex items-center justify-center text-[#1865F2] shrink-0">
                                <Calendar className="w-3.5 h-3.5" />
                              </div>
                              <span className="text-xs font-black text-slate-800 uppercase tracking-wider">{group.monthLabel}</span>
                              <span className="text-[10px] font-bold text-slate-500 bg-white border border-slate-200/90 px-2 py-0.5 rounded-full shadow-2xs">
                                {group.expenses.length} {group.expenses.length === 1 ? 'entry' : 'entries'}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 text-xs">
                              <span className="text-slate-400 font-semibold uppercase tracking-wider text-[10px]">Monthly Total:</span>
                              <span className="font-black text-slate-900">${group.totalAmount.toFixed(2)}</span>
                            </div>
                          </div>
                        </td>
                      </tr>

                      {/* Month Expenses */}
                      {group.expenses.map((expense) => {
                        const expenseId = expense.expense_id || expense.id;
                        const dateStr = expense.expense_date || expense.date;
                        const expReceipts = getExpenseReceipts(expense);
                        const hasReceipt = expReceipts.length > 0;
                        const expCategories = getExpenseCategories(expense);
                        const statusConfig = getStatusConfig(expense.status);

                        return (
                          <tr key={expenseId} className={`transition-colors group ${statusConfig.rowHighlight}`}>
                            {/* 1. Date & Upload Time */}
                            <td className="py-4 px-6 align-middle">
                              <div className="flex items-center gap-2.5">
                                <div className="w-8 h-8 rounded-lg bg-white border border-slate-200/70 flex items-center justify-center shrink-0 shadow-2xs">
                                  <Calendar className="w-4 h-4 text-slate-500" />
                                </div>
                                <div className="flex flex-col">
                                  <span className="text-[13px] font-bold text-slate-800 leading-tight">
                                    {dateStr ? new Date(dateStr).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : '—'}
                                  </span>
                                  <span className="text-[11px] font-semibold text-slate-400 flex items-center gap-1 mt-0.5">
                                    <Clock className="w-3 h-3 text-slate-400 shrink-0" />
                                    <span>{expense.upload_time || expense.uploadTime || '—'}</span>
                                  </span>
                                </div>
                              </div>
                            </td>

                            {/* 2. Purpose & Categories */}
                            <td className="py-4 px-6 align-middle">
                              <p className="text-[13px] font-bold text-slate-900">{expense.purpose}</p>
                              {expCategories.length > 0 && (
                                <div className="flex items-center flex-wrap gap-1.5 mt-1">
                                  {expCategories.map((catLabel) => (
                                    <span key={catLabel} className="text-[10px] font-bold text-slate-500 bg-white/90 border border-slate-200/80 px-2 py-0.5 rounded-md uppercase tracking-wider shadow-2xs">
                                      {catLabel}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </td>

                            {/* 3. Amount */}
                            <td className="py-4 px-6 align-middle text-right">
                              <p className="text-[13px] font-black text-slate-900">
                                ${typeof expense.amount === 'number' ? expense.amount.toFixed(2) : parseFloat(expense.amount || 0).toFixed(2)}
                              </p>
                            </td>

                            {/* 4. Status & Payout Checkbox / Popover */}
                            <td className="py-4 px-6 align-middle">
                              <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                                {isOwner ? (
                                  <>
                                    {/* Payroll Checkbox to Toggle Complete (Turns Green) */}
                                    <button
                                      type="button"
                                      onClick={() => handleUpdateStatus(expenseId, statusConfig.isComplete ? 'Pending' : 'Complete')}
                                      disabled={updatingStatusId === expenseId}
                                      title={statusConfig.isComplete ? "Mark as Pending (Blank Template)" : "Mark as Complete / Paid (Turns Green)"}
                                      className={`w-6 h-6 rounded-lg border flex items-center justify-center transition-all cursor-pointer shrink-0 ${
                                        statusConfig.isComplete
                                          ? 'bg-emerald-600 border-emerald-600 text-white shadow-2xs'
                                          : 'bg-white border-slate-300 hover:border-emerald-500 text-transparent hover:text-emerald-500/40'
                                      }`}
                                    >
                                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                                    </button>

                                    {/* Status Selector Pill (Opens Fixed Non-Clipped Menu) */}
                                    <button
                                      type="button"
                                      onClick={(e) => handleToggleStatusMenu(e, expenseId)}
                                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-bold border transition-all cursor-pointer shadow-2xs ${statusConfig.badgeColor}`}
                                    >
                                      <span className={`w-1.5 h-1.5 rounded-full ${statusConfig.dotColor}`} />
                                      <span>{statusConfig.label}</span>
                                      <ChevronDown className="w-3 h-3 opacity-60" />
                                    </button>
                                  </>
                                ) : (
                                  /* Non-owners / Staff: Clean read-only status badge, no checkbox, no dropdown arrow, no change option */
                                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-bold border shadow-2xs select-none cursor-default ${statusConfig.badgeColor}`}>
                                    <span className={`w-1.5 h-1.5 rounded-full ${statusConfig.dotColor}`} />
                                    <span>{statusConfig.label}</span>
                                  </span>
                                )}
                              </div>
                            </td>

                            {/* 5. Receipt Column with Interactive Actions */}
                            <td className="py-4 px-4 align-middle text-center">
                              {hasReceipt ? (
                                <div className="inline-flex flex-col items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setActiveReceiptIndex(0);
                                      setSelectedReceiptExpense(expense);
                                    }}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50/90 text-[#1865F2] hover:bg-[#1865F2] hover:text-white border border-blue-200/80 shadow-2xs transition-all cursor-pointer font-semibold text-xs whitespace-nowrap"
                                    title="View receipt images"
                                  >
                                    {expReceipts.length > 1 ? <Images className="w-3.5 h-3.5 shrink-0" /> : <Receipt className="w-3.5 h-3.5 shrink-0" />}
                                    <span>{expReceipts.length > 1 ? `View (${expReceipts.length})` : 'View Receipt'}</span>
                                  </button>
                                  {(expense.receipt_size || expense.receiptSize) && (
                                    <span className="text-[10px] font-medium text-slate-400 tabular-nums">
                                      {expense.receipt_size || expense.receiptSize}
                                    </span>
                                  )}
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveUploadExpenseId(expenseId);
                                    rowUploadInputRef.current?.click();
                                  }}
                                  disabled={isRowUploading}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-500 hover:text-[#1865F2] hover:bg-blue-50/70 border border-dashed border-slate-300 hover:border-blue-300 transition-all cursor-pointer whitespace-nowrap disabled:opacity-50"
                                  title="Upload receipt for this expense"
                                >
                                  <Upload className="w-3 h-3 text-slate-400 shrink-0" />
                                  <span>+ Attach</span>
                                </button>
                              )}
                            </td>

                            {/* 6. Actions: Edit and Delete */}
                            <td className="py-4 px-4 align-middle text-center">
                              <div className="flex items-center justify-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleOpenEditModal(expense)}
                                  className="p-1.5 text-slate-400 hover:text-[#1865F2] hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                                  title="Edit expense"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteExpense(expenseId)}
                                  className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                                  title="Delete expense"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </Fragment>
                  ))
                ) : (
                  /* Clean Search Empty State */
                  <tr>
                    <td colSpan={6} className="py-16 text-center">
                      <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-blue-50/70 border border-blue-100 mb-3.5">
                        <Search className="w-6 h-6 text-[#1865F2]" />
                      </div>
                      <h4 className="text-base font-bold text-slate-900 mb-1">
                        No results found for &ldquo;{searchTerm}&rdquo;
                      </h4>
                      <p className="text-xs text-slate-500 max-w-xs mx-auto mb-4 font-normal">
                        We couldn&apos;t find any expenses matching your search keywords. Check for typos or clear your search to view all records.
                      </p>
                      <button
                        type="button"
                        onClick={() => setSearchTerm('')}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-[#1865F2] bg-blue-50 hover:bg-blue-100 rounded-xl transition-colors cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Clear Search Filter</span>
                      </button>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Expense Reports Modal */}
      <Modal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        title="Expense Reports & Analytics"
        subtitle="Review monthly expenses, overall annual spend, and departmental allocations"
        icon={BarChart3}
        size="3xl"
        contentClassName="p-3 sm:p-5 max-h-[82vh] overflow-y-auto custom-scrollbar"
      >
        <ExpenseReportView
          campusId={campusId}
          onClose={() => setIsReportModalOpen(false)}
          onViewReceipt={(expense) => {
            setSelectedReceiptExpense(expense);
            setActiveReceiptIndex(0);
          }}
          onOpenExportModal={() => {
            setIsReportModalOpen(false);
            setIsExportModalOpen(true);
          }}
        />
      </Modal>

      {/* Financial Export Modal (Excel, PDF, CSV) */}
      <ExpenseExportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        initialCampusId={campusId}
        availableCategories={allCategoryList}
      />

      {/* Log New Expense / Edit Expense Modal */}
      <ExpenseModal 
        isOpen={isExpenseModalOpen} 
        onClose={() => {
          setIsExpenseModalOpen(false);
          setEditingExpense(null);
        }} 
        onSave={handleSaveExpense}
        isSubmitting={isSubmitting}
        expenseToEdit={editingExpense}
        categories={categories}
        onAddCategory={handleAddCategory}
        onDeleteCategory={handleDeleteCategory}
        isOwner={isOwner}
      />

      {/* Full-Screen Light-Theme Receipt Modal (Clean Executive Light Design) */}
      {selectedReceiptExpense && (() => {
        const modalReceipts = getExpenseReceipts(selectedReceiptExpense);
        const safeIndex = Math.min(activeReceiptIndex, Math.max(0, modalReceipts.length - 1));
        const activeUrl = modalReceipts[safeIndex] ? getReceiptDisplayUrl(modalReceipts[safeIndex]) : null;
        const isPdf = activeUrl && activeUrl.toLowerCase().split('?')[0].endsWith('.pdf');
        const modalCats = getExpenseCategories(selectedReceiptExpense);

        return (
          <div 
            className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 md:p-6"
            onClick={() => setSelectedReceiptExpense(null)}
          >
            <div 
              className="relative w-full max-w-5xl h-[88vh] max-h-[880px] bg-white rounded-3xl shadow-2xl border border-slate-200/90 flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-white shrink-0">
                <div className="min-w-0 pr-4">
                  <div className="flex items-center flex-wrap gap-2 mb-1">
                    {modalCats.length > 0 ? modalCats.map((c) => (
                      <span key={c} className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-lg bg-blue-50 text-[#1865F2] border border-blue-200/60">
                        {c}
                      </span>
                    )) : (
                      <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-lg bg-blue-50 text-[#1865F2] border border-blue-200/60">
                        Expense
                      </span>
                    )}

                    <span className="inline-flex items-center text-[11px] font-black text-emerald-700 bg-emerald-50 border border-emerald-200/80 px-2.5 py-0.5 rounded-lg shadow-2xs">
                      ${typeof selectedReceiptExpense.amount === 'number' 
                        ? selectedReceiptExpense.amount.toFixed(2) 
                        : parseFloat(selectedReceiptExpense.amount || 0).toFixed(2)}
                    </span>

                    {(selectedReceiptExpense.receipt_size || selectedReceiptExpense.receiptSize) && (
                      <span className="inline-flex items-center text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200/70">
                        {selectedReceiptExpense.receipt_size || selectedReceiptExpense.receiptSize}
                      </span>
                    )}

                    {modalReceipts.length > 1 && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-black text-slate-700 bg-slate-100 border border-slate-200/80 px-2.5 py-0.5 rounded-full">
                        <Images className="w-3 h-3 text-slate-500" />
                        {safeIndex + 1} of {modalReceipts.length}
                      </span>
                    )}
                  </div>

                  <h3 className="text-base sm:text-lg font-black text-slate-900 truncate tracking-tight">
                    {selectedReceiptExpense.purpose}
                  </h3>
                  <p className="text-xs font-semibold text-slate-500 flex items-center gap-1.5 mt-0.5">
                    <Calendar className="w-3 h-3 text-slate-400" />
                    <span>{selectedReceiptExpense.expense_date || selectedReceiptExpense.date}</span>
                    {selectedReceiptExpense.upload_time && (
                      <>
                        <span className="text-slate-300">&bull;</span>
                        <Clock className="w-3 h-3 text-slate-400" />
                        <span>{selectedReceiptExpense.upload_time}</span>
                      </>
                    )}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {/* Download Link */}
                  {activeUrl && (
                    <a
                      href={activeUrl}
                      download={selectedReceiptExpense.receipt_name || `receipt_${selectedReceiptExpense.expense_id || selectedReceiptExpense.id}_${safeIndex + 1}.jpg`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200/90 shadow-2xs hover:shadow-xs transition-all cursor-pointer"
                      title="Download receipt file"
                    >
                      <Download className="w-3.5 h-3.5 text-slate-500" />
                      <span className="hidden sm:inline">Download</span>
                    </a>
                  )}

                  <button 
                    onClick={() => setSelectedReceiptExpense(null)}
                    className="p-2 rounded-xl hover:bg-slate-100 text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
                    title="Close"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Receipt Image / Document Display Canvas */}
              <div className="relative flex-1 min-h-0 overflow-hidden bg-slate-50/70 flex flex-col">
                <div className="relative flex-1 min-h-0 p-4 sm:p-6 flex items-center justify-center overflow-auto select-none">
                  {activeUrl ? (
                    <>
                      {/* Previous Arrow Button */}
                      {modalReceipts.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setActiveReceiptIndex((prev) => (prev - 1 + modalReceipts.length) % modalReceipts.length)}
                          className="absolute left-4 sm:left-6 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-2xl bg-white/95 hover:bg-white shadow-md hover:shadow-lg border border-slate-200/90 hover:border-blue-300 flex items-center justify-center text-slate-700 hover:text-[#1865F2] transition-all cursor-pointer active:scale-95"
                          title="Previous receipt"
                        >
                          <ChevronLeft className="w-5 h-5" />
                        </button>
                      )}

                      {isPdf ? (
                        <iframe
                          src={activeUrl}
                          title={`Receipt ${safeIndex + 1} for ${selectedReceiptExpense.purpose}`}
                          className="w-full h-full rounded-2xl bg-white shadow-md border border-slate-200/90"
                        />
                      ) : (
                        <div className="max-h-full max-w-full flex items-center justify-center p-1">
                          <img 
                            src={activeUrl} 
                            alt={`Receipt ${safeIndex + 1} for ${selectedReceiptExpense.purpose}`} 
                            className="max-h-[calc(88vh-260px)] max-w-full object-contain rounded-2xl bg-white p-2 shadow-lg border border-slate-200/90"
                          />
                        </div>
                      )}

                      {/* Next Arrow Button */}
                      {modalReceipts.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setActiveReceiptIndex((prev) => (prev + 1) % modalReceipts.length)}
                          className="absolute right-4 sm:right-6 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-2xl bg-white/95 hover:bg-white shadow-md hover:shadow-lg border border-slate-200/90 hover:border-blue-300 flex items-center justify-center text-slate-700 hover:text-[#1865F2] transition-all cursor-pointer active:scale-95"
                          title="Next receipt"
                        >
                          <ChevronRight className="w-5 h-5" />
                        </button>
                      )}
                    </>
                  ) : (
                    <div className="text-center p-8 bg-white rounded-2xl border border-dashed border-slate-200 shadow-xs">
                      <FileText className="w-12 h-12 text-slate-300 mx-auto mb-2" />
                      <p className="text-sm font-bold text-slate-700">No receipt file currently attached</p>
                      <p className="text-xs text-slate-400 mt-1">Upload receipt images using the button below</p>
                    </div>
                  )}
                </div>

                {/* Centered Thumbnail Strip when multiple receipts exist */}
                {modalReceipts.length > 1 && (
                  <div className="px-6 py-2.5 bg-white border-t border-slate-200/70 flex items-center justify-center gap-2.5 overflow-x-auto shrink-0 scrollbar-none">
                    {modalReceipts.map((url, idx) => {
                      const thumbUrl = getReceiptDisplayUrl(url);
                      const thumbIsPdf = thumbUrl.toLowerCase().split('?')[0].endsWith('.pdf');
                      const isCurrent = idx === safeIndex;
                      return (
                        <div key={idx} className="relative shrink-0 group/thumb">
                          <button
                            type="button"
                            onClick={() => setActiveReceiptIndex(idx)}
                            className={`w-14 h-14 rounded-xl overflow-hidden border-2 transition-all cursor-pointer bg-white flex items-center justify-center ${
                              isCurrent
                                ? 'border-[#1865F2] ring-3 ring-[#1865F2]/20 scale-105 shadow-xs'
                                : 'border-slate-200 hover:border-slate-400 opacity-70 hover:opacity-100'
                            }`}
                          >
                            {thumbIsPdf ? (
                              <div className="flex flex-col items-center justify-center text-[#1865F2]">
                                <FileText className="w-4 h-4" />
                                <span className="text-[9px] font-bold">PDF</span>
                              </div>
                            ) : (
                              <img src={thumbUrl} alt={`Receipt ${idx + 1}`} className="w-full h-full object-cover" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRemoveReceipt(selectedReceiptExpense.expense_id || selectedReceiptExpense.id, idx);
                            }}
                            className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-white border border-rose-200 text-rose-500 hover:bg-rose-600 hover:text-white shadow-xs flex items-center justify-center opacity-0 group-hover/thumb:opacity-100 transition-opacity cursor-pointer"
                            title={`Remove receipt ${idx + 1}`}
                          >
                            <X className="w-3 h-3 stroke-[2.5]" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Footer Actions */}
              <div className="px-6 py-3.5 bg-slate-50/70 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-3 shrink-0">
                <div className="flex items-center flex-wrap gap-2">
                  {/* Add More Images Button */}
                  {modalReceipts.length < 10 && (
                    <button
                      type="button"
                      onClick={() => {
                        const id = selectedReceiptExpense.expense_id || selectedReceiptExpense.id;
                        setActiveUploadExpenseId(id);
                        rowUploadInputRef.current?.click();
                      }}
                      disabled={isRowUploading}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-[#1865F2] bg-white hover:bg-blue-50/80 border border-blue-200/90 shadow-2xs transition-colors disabled:opacity-50 cursor-pointer active:scale-95"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{isRowUploading ? 'Uploading...' : (modalReceipts.length > 0 ? 'Add More Images' : 'Upload Receipts')}</span>
                    </button>
                  )}

                  {/* Remove Current Receipt Button (when > 1) */}
                  {modalReceipts.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveReceipt(selectedReceiptExpense.expense_id || selectedReceiptExpense.id, safeIndex)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove This Image</span>
                    </button>
                  )}

                  {/* Remove All Receipts Button */}
                  {modalReceipts.length > 0 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveReceipt(selectedReceiptExpense.expense_id || selectedReceiptExpense.id, null)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{modalReceipts.length > 1 ? 'Remove All' : 'Remove Receipt'}</span>
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    variant="primary"
                    onClick={() => setSelectedReceiptExpense(null)}
                    className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-xs active:scale-95"
                  >
                    Done
                  </Button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Floating Status Selector Popover (Fixed, never clipped by table overflow) */}
      {statusMenuAnchor && isOwner && (() => {
        const targetExpense = expenses.find(e => (e.expense_id || e.id) === statusMenuAnchor.expenseId);
        if (!targetExpense) return null;
        const currentConfig = getStatusConfig(targetExpense.status);

        return (
          <div
            style={{ top: `${statusMenuAnchor.top}px`, left: `${statusMenuAnchor.left}px` }}
            className="fixed z-[9999] w-52 bg-white rounded-2xl shadow-2xl border border-slate-200/95 p-1.5 flex flex-col gap-1 animate-in fade-in zoom-in-95 duration-100 ring-1 ring-slate-900/5 select-none"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-slate-400">
              Set Payout Status
            </div>

            {/* Complete (Turns Green) */}
            <button
              type="button"
              onClick={() => {
                handleUpdateStatus(statusMenuAnchor.expenseId, 'Complete');
              }}
              className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                currentConfig.key === 'Complete'
                  ? 'bg-emerald-50 text-emerald-800'
                  : 'hover:bg-slate-50 text-slate-700'
              }`}
            >
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                <span>Complete (Paid)</span>
              </div>
              {currentConfig.key === 'Complete' && <Check className="w-3.5 h-3.5 text-emerald-600 stroke-[3]" />}
            </button>

            {/* Needing Details (Turns Yellow) */}
            <button
              type="button"
              onClick={() => {
                handleUpdateStatus(statusMenuAnchor.expenseId, 'Needing Details');
              }}
              className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                currentConfig.key === 'Needing Details'
                  ? 'bg-amber-50 text-amber-800'
                  : 'hover:bg-slate-50 text-slate-700'
              }`}
            >
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                <span>Needing Details</span>
              </div>
              {currentConfig.key === 'Needing Details' && <Check className="w-3.5 h-3.5 text-amber-600 stroke-[3]" />}
            </button>

            {/* Rejected (Turns Red) */}
            <button
              type="button"
              onClick={() => {
                handleUpdateStatus(statusMenuAnchor.expenseId, 'Rejected');
              }}
              className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                currentConfig.key === 'Rejected'
                  ? 'bg-rose-50 text-rose-800'
                  : 'hover:bg-slate-50 text-slate-700'
              }`}
            >
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                <span>Rejected</span>
              </div>
              {currentConfig.key === 'Rejected' && <Check className="w-3.5 h-3.5 text-rose-600 stroke-[3]" />}
            </button>

            <div className="h-px bg-slate-100 my-0.5" />

            {/* Pending (Blank Template) */}
            <button
              type="button"
              onClick={() => {
                handleUpdateStatus(statusMenuAnchor.expenseId, 'Pending');
              }}
              className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                currentConfig.key === 'Pending'
                  ? 'bg-slate-100 text-slate-800'
                  : 'hover:bg-slate-50 text-slate-500'
              }`}
            >
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-slate-400" />
                <span>Pending Review</span>
              </div>
              {currentConfig.key === 'Pending' && <Check className="w-3.5 h-3.5 text-slate-600 stroke-[3]" />}
            </button>
          </div>
        );
      })()}

      {/* Confirmation Modal */}
      <AlertConfirmModal
        open={confirmDialog.open}
        title={confirmDialog.title}
        message={confirmDialog.message}
        type="confirm"
        confirmText={confirmDialog.confirmText}
        cancelText="Cancel"
        isDanger={confirmDialog.isDanger}
        onConfirm={confirmDialog.onConfirm}
        onCancel={confirmDialog.onCancel}
      />
    </div>
  );
}
