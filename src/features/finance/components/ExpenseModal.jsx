import { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { 
  X, 
  Upload, 
  Calendar, 
  DollarSign, 
  FileText, 
  Image as ImageIcon, 
  Trash2, 
  Eye, 
  Loader2, 
  Laptop, 
  Package, 
  Megaphone, 
  Lightbulb, 
  GraduationCap, 
  Tag, 
  Check, 
  Receipt,
  RotateCcw,
  Plus,
  Pencil
} from 'lucide-react';
import { Modal } from '../../../components/ui/Modal';
import { compressImage } from '../../../utils/imageCompressor';

const DEFAULT_CATEGORY_OPTIONS = [
  { 
    id: 'Software', 
    label: 'Software', 
    icon: Laptop, 
    activeClass: 'border-blue-500 bg-blue-50/80 text-blue-700 shadow-sm ring-1 ring-blue-500/20',
    iconColor: 'text-blue-600',
    badgeBg: 'bg-blue-100/70 text-blue-700'
  },
  { 
    id: 'Supplies', 
    label: 'Supplies', 
    icon: Package, 
    activeClass: 'border-purple-500 bg-purple-50/80 text-purple-700 shadow-sm ring-1 ring-purple-500/20',
    iconColor: 'text-purple-600',
    badgeBg: 'bg-purple-100/70 text-purple-700'
  },
  { 
    id: 'Marketing', 
    label: 'Marketing', 
    icon: Megaphone, 
    activeClass: 'border-amber-500 bg-amber-50/80 text-amber-700 shadow-sm ring-1 ring-amber-500/20',
    iconColor: 'text-amber-600',
    badgeBg: 'bg-amber-100/70 text-amber-700'
  },
  { 
    id: 'Utilities', 
    label: 'Utilities', 
    icon: Lightbulb, 
    activeClass: 'border-emerald-500 bg-emerald-50/80 text-emerald-700 shadow-sm ring-1 ring-emerald-500/20',
    iconColor: 'text-emerald-600',
    badgeBg: 'bg-emerald-100/70 text-emerald-700'
  },
  { 
    id: 'Curriculum', 
    label: 'Curriculum', 
    icon: GraduationCap, 
    activeClass: 'border-indigo-500 bg-indigo-50/80 text-indigo-700 shadow-sm ring-1 ring-indigo-500/20',
    iconColor: 'text-indigo-600',
    badgeBg: 'bg-indigo-100/70 text-indigo-700'
  },
  { 
    id: 'Other', 
    label: 'Other', 
    icon: Tag, 
    activeClass: 'border-slate-500 bg-slate-100/90 text-slate-800 shadow-sm ring-1 ring-slate-500/20',
    iconColor: 'text-slate-600',
    badgeBg: 'bg-slate-200/70 text-slate-700'
  },
];

const getCategoryMeta = (name) => {
  const lower = (name || '').toLowerCase().trim();
  switch (lower) {
    case 'software':
      return {
        icon: Laptop,
        activeClass: 'border-blue-500 bg-blue-50/80 text-blue-700 shadow-sm ring-1 ring-blue-500/20',
        iconColor: 'text-blue-600',
        badgeBg: 'bg-blue-100/70 text-blue-700',
      };
    case 'supplies':
      return {
        icon: Package,
        activeClass: 'border-purple-500 bg-purple-50/80 text-purple-700 shadow-sm ring-1 ring-purple-500/20',
        iconColor: 'text-purple-600',
        badgeBg: 'bg-purple-100/70 text-purple-700',
      };
    case 'marketing':
      return {
        icon: Megaphone,
        activeClass: 'border-amber-500 bg-amber-50/80 text-amber-700 shadow-sm ring-1 ring-amber-500/20',
        iconColor: 'text-amber-600',
        badgeBg: 'bg-amber-100/70 text-amber-700',
      };
    case 'utilities':
      return {
        icon: Lightbulb,
        activeClass: 'border-emerald-500 bg-emerald-50/80 text-emerald-700 shadow-sm ring-1 ring-emerald-500/20',
        iconColor: 'text-emerald-600',
        badgeBg: 'bg-emerald-100/70 text-emerald-700',
      };
    case 'curriculum':
      return {
        icon: GraduationCap,
        activeClass: 'border-indigo-500 bg-indigo-50/80 text-indigo-700 shadow-sm ring-1 ring-indigo-500/20',
        iconColor: 'text-indigo-600',
        badgeBg: 'bg-indigo-100/70 text-indigo-700',
      };
    case 'other':
      return {
        icon: Tag,
        activeClass: 'border-slate-500 bg-slate-100/90 text-slate-800 shadow-sm ring-1 ring-slate-500/20',
        iconColor: 'text-slate-600',
        badgeBg: 'bg-slate-200/70 text-slate-700',
      };
    default:
      return {
        icon: Tag,
        activeClass: 'border-blue-500 bg-blue-50/80 text-blue-700 shadow-sm ring-1 ring-blue-500/20',
        iconColor: 'text-[#1865F2]',
        badgeBg: 'bg-blue-100/70 text-blue-700',
      };
  }
};

const QUICK_AMOUNT_PRESETS = [10, 25, 50, 100, 250];

export default function ExpenseModal({ 
  isOpen, 
  onClose, 
  onSave, 
  isSubmitting = false,
  expenseToEdit = null,
  categories = [],
  onAddCategory,
  onDeleteCategory,
  isOwner = false,
}) {
  const [formData, setFormData] = useState({
    purpose: '',
    categories: [],   // ← multi-select array
    amount: '',
    date: new Date().toISOString().slice(0, 10),
  });

  const [receipts, setReceipts] = useState([]); // array of { file, name, size, originalSize, type, dataUrl, wasCompressed, isExisting }
  const [isCompressing, setIsCompressing] = useState(false);
  const [compressError, setCompressError] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [previewReceipt, setPreviewReceipt] = useState(null); // the receipt object being previewed
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [newCatInput, setNewCatInput] = useState('');
  const fileInputRef = useRef(null);

  const resetForm = useCallback(() => {
    setFormData({
      purpose: '',
      categories: [],
      amount: '',
      date: new Date().toISOString().slice(0, 10),
      status: 'Pending',
    });
    setReceipts([]);
    setIsCompressing(false);
    setCompressError(null);
    setIsDragging(false);
    setPreviewReceipt(null);
  }, []);

  // Sync state when editing or opening
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (expenseToEdit) {
      // Support both legacy `category` string and new `categories` array
      const editCats = expenseToEdit.categories?.length
        ? expenseToEdit.categories
        : expenseToEdit.category
        ? [expenseToEdit.category]
        : [];

      setFormData({
        purpose: expenseToEdit.purpose || '',
        categories: editCats,
        amount: expenseToEdit.amount != null ? String(expenseToEdit.amount) : '',
        date: expenseToEdit.expense_date ? String(expenseToEdit.expense_date).slice(0, 10) : new Date().toISOString().slice(0, 10),
        status: expenseToEdit.status || 'Pending',
      });

      // Load existing receipts — support both single and multiple
      const existingReceipts = [];
      if (expenseToEdit.receipt_urls?.length) {
        expenseToEdit.receipt_urls.forEach((url, i) => {
          existingReceipts.push({
            file: null,
            name: expenseToEdit.receipt_name || `Receipt ${i + 1}`,
            size: expenseToEdit.receipt_size || '',
            dataUrl: url,
            isExisting: true,
          });
        });
      } else if (expenseToEdit.receipt_url) {
        existingReceipts.push({
          file: null,
          name: expenseToEdit.receipt_name || 'Attached Receipt',
          size: expenseToEdit.receipt_size || '',
          dataUrl: expenseToEdit.receipt_url,
          isExisting: true,
        });
      }
      setReceipts(existingReceipts);
    } else {
      resetForm();
    }
  }, [expenseToEdit, isOpen, resetForm]);
  /* eslint-enable react-hooks/set-state-in-effect */

  // Combined categories list (dynamic from backend with fallback)
  const effectiveCategories = useMemo(() => {
    const rawList = (Array.isArray(categories) && categories.length > 0)
      ? categories.map((cat) => {
          const catName = typeof cat === 'string' ? cat : cat.name;
          const catId = typeof cat === 'object' ? (cat.category_id || cat.id || catName) : catName;
          const meta = getCategoryMeta(catName);
          return {
            id: catId,
            categoryId: catId,
            label: catName,
            ...meta,
          };
        })
      : DEFAULT_CATEGORY_OPTIONS.map((opt) => ({
          ...opt,
          categoryId: opt.id,
        }));

    const list = [...rawList];

    // Restore any selected categories that may not be in the list
    if (expenseToEdit && formData.categories?.length) {
      formData.categories.forEach((selCat) => {
        if (!list.some((item) => item.label.toLowerCase() === selCat.toLowerCase())) {
          const meta = getCategoryMeta(selCat);
          list.push({ id: selCat, categoryId: selCat, label: selCat, ...meta });
        }
      });
    }

    return list;
  }, [categories, formData.categories, expenseToEdit]);

  const handleFileProcess = async (files) => {
    if (!files || files.length === 0) return;
    setCompressError(null);
    setIsCompressing(true);

    try {
      const fileArray = Array.from(files);
      const MAX_RECEIPTS = 10;

      if (receipts.length + fileArray.length > MAX_RECEIPTS) {
        setCompressError(`Maximum ${MAX_RECEIPTS} receipts allowed. You already have ${receipts.length}.`);
        setIsCompressing(false);
        return;
      }

      const processed = await Promise.all(
        fileArray.map(async (file) => {
          const isImage = file.type.startsWith('image/');
          if (isImage) {
            const compressed = await compressImage(file, { maxSizeBytes: 800 * 1024 });
            return {
              file: compressed.file,
              name: compressed.name,
              size: compressed.sizeStr,
              originalSize: compressed.originalSizeStr,
              type: compressed.type,
              dataUrl: compressed.dataUrl,
              wasCompressed: compressed.wasCompressed,
              isExisting: false,
            };
          } else {
            // PDF / non-image
            const dataUrl = await new Promise((resolve) => {
              const reader = new FileReader();
              reader.onload = (e) => resolve(e.target.result);
              reader.readAsDataURL(file);
            });
            return {
              file,
              name: file.name,
              size: `${(file.size / 1024).toFixed(1)} KB`,
              type: file.type,
              dataUrl,
              isExisting: false,
            };
          }
        })
      );

      setReceipts((prev) => [...prev, ...processed]);
    } catch (err) {
      console.error('Receipt compression error:', err);
      setCompressError(err.message || 'Failed to process receipt image.');
    } finally {
      setIsCompressing(false);
    }
  };

  const handleRemoveReceipt = (index) => {
    setReceipts((prev) => prev.filter((_, i) => i !== index));
    setCompressError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFileProcess(e.dataTransfer.files);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDeleteCat = async (cat) => {
    const catId = cat.categoryId || cat.category_id || cat.id || cat.label;
    const catName = cat.label || cat.name || catId;

    if (formData.categories?.some(c => c.toLowerCase() === catName.toLowerCase())) {
      setFormData((prev) => ({ ...prev, categories: prev.categories.filter(c => c.toLowerCase() !== catName.toLowerCase()) }));
    }

    if (onDeleteCategory) {
      try {
        await onDeleteCategory(catId, catName);
      } catch (err) {
        console.error('Failed to delete category:', err);
      }
    }
  };

  const handleModalClose = () => {
    if (isSubmitting) return;
    resetForm();
    onClose();
  };

  const handleAddPresetAmount = (val) => {
    setFormData((prev) => {
      const current = parseFloat(prev.amount) || 0;
      const updated = (current + val).toFixed(2).replace(/\.00$/, '');
      return { ...prev, amount: updated };
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.purpose?.trim() || !formData.amount) return;

    // Separate new files vs existing URLs
    const newFiles = receipts.filter(r => !r.isExisting && r.file).map(r => r.file);
    const existingUrls = receipts.filter(r => r.isExisting).map(r => r.dataUrl);

    onSave({
      purpose: formData.purpose.trim(),
      // Send both for backward compatibility
      category: formData.categories?.[0] || null,
      categories: formData.categories?.length ? formData.categories : null,
      amount: parseFloat(formData.amount),
      expense_date: formData.date,
      upload_time: expenseToEdit?.upload_time || new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true }),
      // Multiple receipts
      receipt_files: newFiles,
      receipt_urls_existing: existingUrls,
      // Legacy single receipt support
      receipt_file: newFiles[0] || null,
      receipt_url: receipts[0] ? (receipts[0].isExisting ? receipts[0].dataUrl : null) : null,
      receipt_name: receipts[0]?.name || null,
      receipt_size: receipts[0]?.size || null,
      status: formData.status || expenseToEdit?.status || 'Pending',
    }, expenseToEdit ? (expenseToEdit.expense_id || expenseToEdit.id) : null);
  };

  const isFormValid = Boolean(formData.purpose?.trim() && formData.amount && parseFloat(formData.amount) > 0);

  return (
    <>
      <Modal
        open={isOpen}
        onClose={handleModalClose}
        title={expenseToEdit ? "Edit Expense" : "Log New Expense"}
        subtitle={expenseToEdit ? "Update expense details and attached receipt" : "Record campus operational expenses and attach receipts"}
        icon={expenseToEdit ? Pencil : Receipt}
        size="lg"
        className="max-w-[580px]"
        footer={
          <div className="flex items-center justify-between w-full gap-3">
            <button
              type="button"
              onClick={handleModalClose}
              disabled={isSubmitting || isCompressing}
              className="px-5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-600 hover:bg-slate-100 hover:text-slate-800 transition-all disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={isSubmitting || isCompressing || !isFormValid}
              className="px-6 py-2.5 rounded-xl bg-[#1865F2] hover:bg-blue-600 text-white text-sm font-bold shadow-md shadow-blue-500/25 active:scale-[0.98] transition-all disabled:opacity-50 disabled:pointer-events-none flex items-center gap-2"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-white" />
                  <span>{expenseToEdit ? 'Updating Expense...' : 'Saving Expense...'}</span>
                </>
              ) : (
                <>
                  <Check className="w-4 h-4 stroke-[2.5]" />
                  <span>{expenseToEdit ? 'Update Expense' : 'Save Expense'}</span>
                </>
              )}
            </button>
          </div>
        }
      >
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Hero Amount Input Card */}
          <div className="relative bg-gradient-to-br from-slate-50/90 via-blue-50/20 to-slate-50/70 border border-slate-200/90 rounded-2xl p-4.5 transition-all focus-within:border-[#1865F2] focus-within:ring-4 focus-within:ring-[#1865F2]/10 focus-within:bg-white shadow-2xs">
            <div className="flex items-center justify-between mb-2">
              <label 
                htmlFor="expense-amount-input"
                className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5"
              >
                Amount <span className="text-rose-500">*</span>
              </label>
              <span className="text-[10px] font-bold text-slate-500 bg-white px-2 py-0.5 rounded-md border border-slate-200/70 shadow-2xs">
                USD ($)
              </span>
            </div>

            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-xl bg-white border border-slate-200/80 shadow-2xs flex items-center justify-center shrink-0 text-slate-400 group-focus-within:text-[#1865F2]">
                <DollarSign className="w-5 h-5 text-slate-500" />
              </div>
              <input
                id="expense-amount-input"
                type="number"
                step="0.01"
                min="0.01"
                required
                placeholder="0.00"
                value={formData.amount}
                onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                className="w-full text-3xl font-black text-slate-900 placeholder:text-slate-300 bg-transparent border-none outline-none focus:ring-0 p-0 tracking-tight"
              />
            </div>

            {/* Quick Amount Preset Chips */}
            <div className="flex items-center gap-1.5 mt-3 pt-2.5 border-t border-slate-200/60 flex-wrap">
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mr-1">
                Quick Add:
              </span>
              {QUICK_AMOUNT_PRESETS.map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => handleAddPresetAmount(val)}
                  className="text-[11px] font-bold text-slate-600 bg-white hover:bg-[#1865F2] hover:text-white border border-slate-200/80 hover:border-[#1865F2] px-2.5 py-1 rounded-lg transition-all shadow-2xs active:scale-95"
                >
                  +${val}
                </button>
              ))}
              {formData.amount && (
                <button
                  type="button"
                  onClick={() => setFormData((prev) => ({ ...prev, amount: '' }))}
                  className="ml-auto text-[11px] font-semibold text-slate-400 hover:text-rose-600 transition-colors flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" /> Clear
                </button>
              )}
            </div>
          </div>

          {/* Purpose & Description */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label 
                htmlFor="expense-purpose-input"
                className="text-[11px] font-bold text-slate-600 uppercase tracking-wider block"
              >
                Purpose / Description <span className="text-rose-500">*</span>
              </label>
            </div>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <FileText className="w-4 h-4" />
              </div>
              <input
                id="expense-purpose-input"
                type="text"
                required
                placeholder="e.g. Printer ink, LEGO bricks, Canva Pro subscription"
                value={formData.purpose}
                onChange={(e) => setFormData({ ...formData, purpose: e.target.value })}
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50/60 border border-slate-200 rounded-xl text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1865F2]/20 focus:border-[#1865F2] focus:bg-white transition-all placeholder:text-slate-400 placeholder:font-normal"
              />
            </div>
          </div>

          {/* Category Selector — Multi Select */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wider block">
                Category{' '}
                <span className="text-[10px] text-slate-400 font-semibold normal-case tracking-normal ml-1">(Optional · Multi-select)</span>
              </label>
              <div className="flex items-center gap-2">
                {formData.categories?.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setFormData((prev) => ({ ...prev, categories: [] }))}
                    className="text-[10px] font-bold text-slate-500 hover:text-rose-600 bg-slate-100 hover:bg-rose-50 border border-slate-200 hover:border-rose-200 px-2 py-0.5 rounded-md transition-colors cursor-pointer"
                  >
                    Clear All
                  </button>
                )}
              </div>
            </div>

            {/* Selected badges */}
            {formData.categories?.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mb-2.5">
                {formData.categories.map((cat) => {
                  const meta = getCategoryMeta(cat);
                  return (
                    <span key={cat} className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full border ${meta.badgeBg} border-current/20`}>
                      {cat}
                      <button
                        type="button"
                        onClick={() => setFormData((prev) => ({ ...prev, categories: prev.categories.filter(c => c !== cat) }))}
                        className="ml-0.5 hover:opacity-70 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  );
                })}
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {effectiveCategories.map((cat) => {
                const IconComponent = cat.icon || Tag;
                const isSelected = Boolean(formData.categories?.some(c => c.toLowerCase() === cat.label.toLowerCase()));

                return (
                  <div key={cat.id} className="relative group/cat">
                    <button
                      type="button"
                      onClick={() => setFormData((prev) => ({
                        ...prev,
                        categories: isSelected
                          ? prev.categories.filter(c => c.toLowerCase() !== cat.label.toLowerCase())
                          : [...(prev.categories || []), cat.label],
                      }))}
                      className={`w-full relative p-2.5 rounded-xl border text-left transition-all flex items-center gap-2.5 cursor-pointer ${
                        isSelected
                          ? cat.activeClass
                          : 'border-slate-200/80 bg-white hover:bg-slate-50/90 text-slate-700'
                      }`}
                    >
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                        isSelected ? 'bg-white shadow-2xs' : 'bg-slate-100/70 text-slate-500'
                      }`}>
                        <IconComponent className={`w-4 h-4 ${isSelected ? cat.iconColor : 'text-slate-500'}`} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className={`text-xs font-bold leading-tight truncate ${isSelected ? '' : 'text-slate-800'}`}>
                          {cat.label}
                        </p>
                      </div>
                      {isSelected && (
                        <div className="w-4 h-4 rounded-full bg-[#1865F2] text-white flex items-center justify-center shrink-0 shadow-2xs">
                          <Check className="w-2.5 h-2.5 stroke-[3]" />
                        </div>
                      )}
                    </button>
                    {onDeleteCategory && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteCat(cat);
                        }}
                        className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-white border border-rose-200 text-rose-500 hover:text-white hover:bg-rose-600 shadow-sm rounded-full flex items-center justify-center transition-all z-20 cursor-pointer"
                        title={`Delete category "${cat.label}"`}
                      >
                        <X className="w-3 h-3 stroke-[2.5]" />
                      </button>
                    )}
                  </div>
                );
              })}

              {/* Add Custom Category */}
              {isAddingCategory ? (
                <div className="p-2 rounded-xl border border-blue-300 bg-blue-50/50 flex items-center gap-1.5">
                  <input
                    type="text"
                    placeholder="Category name..."
                    value={newCatInput}
                    onChange={(e) => setNewCatInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        if (newCatInput.trim()) {
                          const val = newCatInput.trim();
                          if (onAddCategory) onAddCategory(val);
                          setFormData((prev) => ({ ...prev, categories: [...(prev.categories || []), val] }));
                          setNewCatInput('');
                          setIsAddingCategory(false);
                        }
                      } else if (e.key === 'Escape') {
                        setIsAddingCategory(false);
                      }
                    }}
                    autoFocus
                    className="w-full text-xs font-bold text-slate-800 bg-transparent outline-none placeholder-slate-400 px-1"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (newCatInput.trim()) {
                        const val = newCatInput.trim();
                        if (onAddCategory) onAddCategory(val);
                        setFormData((prev) => ({ ...prev, categories: [...(prev.categories || []), val] }));
                        setNewCatInput('');
                        setIsAddingCategory(false);
                      }
                    }}
                    className="p-1 rounded bg-[#1865F2] text-white hover:bg-blue-600 transition-colors shrink-0 cursor-pointer"
                  >
                    <Check className="w-3 h-3 stroke-[3]" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsAddingCategory(false)}
                    className="p-1 rounded hover:bg-slate-200 text-slate-500 transition-colors shrink-0 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsAddingCategory(true)}
                  className="p-2.5 rounded-xl border border-dashed border-slate-300 hover:border-blue-400 hover:bg-blue-50/50 text-slate-500 hover:text-[#1865F2] text-left transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span className="text-xs font-bold">+ Category</span>
                </button>
              )}
            </div>
          </div>

          {/* Date Picker */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label 
                htmlFor="expense-date-input"
                className="text-[11px] font-bold text-slate-600 uppercase tracking-wider block"
              >
                Expense Date <span className="text-rose-500">*</span>
              </label>
              {formData.date !== new Date().toISOString().slice(0, 10) && (
                <button
                  type="button"
                  onClick={() => setFormData((prev) => ({ ...prev, date: new Date().toISOString().slice(0, 10) }))}
                  className="text-[10px] font-semibold text-[#1865F2] hover:underline cursor-pointer"
                >
                  Set to Today
                </button>
              )}
            </div>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <Calendar className="w-4 h-4" />
              </div>
              <input
                id="expense-date-input"
                type="date"
                required
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50/60 border border-slate-200 rounded-xl text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1865F2]/20 focus:border-[#1865F2] focus:bg-white transition-all"
              />
            </div>
          </div>

          {/* Status & Payout Selection - Only Owner & Super Admin can set/modify */}
          {isOwner && (
            <div>
              <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wider block mb-1.5">
                Status &amp; Payout
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  { id: 'Pending', label: 'Pending', activeClass: 'border-slate-800 bg-slate-900 text-white shadow-xs' },
                  { id: 'Complete', label: 'Complete (Paid)', activeClass: 'border-emerald-600 bg-emerald-600 text-white shadow-xs shadow-emerald-500/20' },
                  { id: 'Needing Details', label: 'Needing Details', activeClass: 'border-amber-500 bg-amber-500 text-white shadow-xs shadow-amber-500/20' },
                  { id: 'Rejected', label: 'Rejected', activeClass: 'border-rose-600 bg-rose-600 text-white shadow-xs shadow-rose-500/20' },
                ].map((s) => {
                  const isSelected = (formData.status || 'Pending').toLowerCase() === s.id.toLowerCase();
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setFormData(prev => ({ ...prev, status: s.id }))}
                      className={`px-3 py-2 rounded-xl text-xs font-bold transition-all border text-center cursor-pointer ${
                        isSelected ? s.activeClass : 'bg-white hover:bg-slate-50 text-slate-600 border-slate-200'
                      }`}
                    >
                      {s.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Receipt / Invoice — Multi Upload */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-1.5">
                <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                  Receipts / Invoices
                </label>
                <span className="text-[10px] font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200/60">
                  Optional
                </span>
              </div>
              <span className="text-[10px] font-semibold text-slate-400">
                {receipts.length}/10 · JPG, PNG, PDF
              </span>
            </div>

            {/* Hidden multi-file input */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,application/pdf"
              multiple
              className="hidden"
              onChange={(e) => {
                if (e.target.files && e.target.files.length > 0) {
                  handleFileProcess(e.target.files);
                }
              }}
            />

            {compressError && (
              <div className="p-3 mb-2 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700 flex items-center justify-between">
                <span>{compressError}</span>
                <button
                  type="button"
                  onClick={() => setCompressError(null)}
                  className="p-1 hover:bg-rose-100 rounded-lg text-rose-500"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Uploaded receipts list */}
            {receipts.length > 0 && (
              <div className="space-y-2 mb-2">
                {receipts.map((r, idx) => (
                  <div key={idx} className="border border-slate-200/90 bg-gradient-to-r from-slate-50 via-white to-blue-50/20 rounded-2xl p-3 flex items-center gap-3 shadow-2xs">
                    {/* Thumbnail */}
                    <div
                      onClick={() => setPreviewReceipt(r)}
                      className="relative w-12 h-12 rounded-xl overflow-hidden bg-white border border-slate-200/80 shrink-0 cursor-pointer group shadow-2xs"
                    >
                      {r.type?.startsWith('image/') ? (
                        <img src={r.dataUrl} alt="Receipt" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-200" />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center bg-blue-50 text-[#1865F2]">
                          <ImageIcon className="w-5 h-5" />
                          <span className="text-[9px] font-bold uppercase mt-0.5">PDF</span>
                        </div>
                      )}
                      <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                        <Eye className="w-4 h-4 text-white" />
                      </div>
                    </div>
                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate">{r.name}</p>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200/60">
                          {r.size}
                        </span>
                        {r.isExisting && (
                          <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-200/60">Saved</span>
                        )}
                      </div>
                    </div>
                    {/* Actions */}
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => setPreviewReceipt(r)}
                        className="p-1.5 text-slate-400 hover:text-[#1865F2] hover:bg-blue-50 rounded-xl transition-colors"
                        title="Preview"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveReceipt(idx)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors"
                        title="Remove"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Drop zone — always visible if under 10 */}
            {receipts.length < 10 && (
              isCompressing ? (
                <div className="border border-blue-200 bg-blue-50/40 rounded-2xl p-5 flex flex-col items-center justify-center text-center">
                  <div className="w-10 h-10 rounded-full bg-white shadow-xs border border-blue-100 flex items-center justify-center mb-2.5">
                    <Loader2 className="w-5 h-5 text-[#1865F2] animate-spin" />
                  </div>
                  <p className="text-xs font-bold text-slate-800">Optimizing receipts...</p>
                </div>
              ) : (
                <div
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-2xl p-5 flex flex-col items-center justify-center text-center transition-all cursor-pointer group ${
                    isDragging
                      ? 'border-[#1865F2] bg-blue-50/60 shadow-inner scale-[0.99]'
                      : 'border-slate-200 bg-gradient-to-b from-slate-50/50 to-white hover:bg-blue-50/25 hover:border-blue-300'
                  }`}
                >
                  <div className="w-10 h-10 rounded-2xl bg-white shadow-sm border border-slate-200/80 flex items-center justify-center mb-2 group-hover:scale-105 group-hover:border-[#1865F2]/40 transition-all">
                    <Upload className="w-5 h-5 text-[#1865F2]" />
                  </div>
                  <p className="text-xs font-bold text-slate-800">
                    <span className="text-[#1865F2] underline underline-offset-2">Click to upload</span> or drag &amp; drop
                  </p>
                  <p className="text-[11px] font-medium text-slate-400 mt-0.5">
                    PNG, JPG, WEBP, PDF · Up to {10 - receipts.length} more
                  </p>
                </div>
              )
            )}
          </div>
        </form>
      </Modal>

      {/* Receipt Preview Lightbox — Full Screen with 4-side padding */}
      {previewReceipt && (() => {
        const isPdf = previewReceipt.type?.includes('pdf') ||
          (previewReceipt.dataUrl && previewReceipt.dataUrl.toLowerCase().split('?')[0].endsWith('.pdf')) ||
          (previewReceipt.name && previewReceipt.name.toLowerCase().endsWith('.pdf'));

        return (
          <div
            className="fixed inset-0 z-[120] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 md:p-8"
            onClick={() => setPreviewReceipt(null)}
          >
            <div
              className="relative w-full h-full bg-white rounded-2xl p-4 sm:p-5 shadow-2xl flex flex-col overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3 shrink-0">
                <div className="min-w-0 pr-4">
                  <h4 className="text-sm font-bold text-slate-900 truncate">{previewReceipt.name}</h4>
                  {previewReceipt.size && (
                    <p className="text-xs text-slate-500 font-medium">{previewReceipt.size}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewReceipt(null)}
                  className="p-2 text-slate-400 hover:text-slate-700 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="flex-1 min-h-0 overflow-auto flex items-center justify-center bg-slate-50 rounded-xl p-2 sm:p-4">
                {isPdf ? (
                  <iframe src={previewReceipt.dataUrl} title="Receipt document" className="w-full h-full rounded-lg border-0 bg-white" />
                ) : (
                  <img src={previewReceipt.dataUrl} alt="Receipt full" className="max-w-full max-h-full object-contain rounded-lg shadow-sm" />
                )}
              </div>
            </div>
          </div>
        );
      })()}
    </>
  );
}
