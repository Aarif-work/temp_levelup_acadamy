import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { useParams } from 'react-router-dom';
import {
  Calendar, Clock, AlertCircle,
  PhoneCall, Star,
  ChevronRight, Users,
  Inbox, CheckCircle2,
  AlertTriangle, RotateCcw, FileText, GraduationCap,
  Sparkles, User, Pencil, Trash2, XCircle, GripVertical
} from 'lucide-react';
import api from '../../../utils/api';
import { useDataStore } from '../../../store/useDataStore';
import { AlertConfirmModal } from '../../../components/ui/AlertConfirmModal';
import { Modal } from '../../../components/ui/Modal';

import FamilyProfileModal from '../components/FamilyProfileModal';
import TrialBookingModal from '../components/TrialBookingModal';
import PreTrialCallModal from '../components/PreTrialCallModal';
import TrialFeedbackModal from '../components/TrialFeedbackModal';
import EditLeadModal from '../components/EditLeadModal';

const KANBAN_COLUMNS = [
  {
    id: 'new',
    title: 'NEW',
    stages: ['New Lead', 'Not Contacted', 'New'],
    defaultStage: 'New Lead',
    gradient: 'from-blue-500 to-indigo-500',
    dotColor: 'bg-blue-500',
    countBadge: 'bg-blue-50 text-blue-700 border-blue-200/70',
    cardBg: 'bg-gradient-to-br from-white via-white to-blue-50/70',
    cardBorder: 'border-blue-200/70 hover:border-blue-300',
    icon: Sparkles,
    emptyText: 'No new leads',
    emptySubtext: 'Awaiting prospective inquiries',
    defaultNextAction: 'First contact: call, text, or email'
  },
  {
    id: 'contacted',
    title: 'CONTACTED',
    stages: ['Contacted', 'Contact Required'],
    defaultStage: 'Contacted',
    gradient: 'from-indigo-500 to-violet-500',
    dotColor: 'bg-indigo-500',
    countBadge: 'bg-indigo-50 text-indigo-700 border-indigo-200/70',
    cardBg: 'bg-gradient-to-br from-white via-white to-indigo-50/70',
    cardBorder: 'border-indigo-200/70 hover:border-indigo-300',
    icon: PhoneCall,
    emptyText: 'No contacted leads',
    emptySubtext: 'Outreach queue is clear',
    defaultNextAction: 'Follow-up call or book free trial class'
  },
  {
    id: 'trial_booked',
    title: 'TRIAL BOOKED',
    stages: ['Trial Booked'],
    defaultStage: 'Trial Booked',
    gradient: 'from-purple-500 to-fuchsia-500',
    dotColor: 'bg-purple-500',
    countBadge: 'bg-purple-50 text-purple-700 border-purple-200/70',
    cardBg: 'bg-gradient-to-br from-white via-white to-purple-50/70',
    cardBorder: 'border-purple-200/70 hover:border-purple-300',
    icon: Calendar,
    emptyText: 'No upcoming trials',
    emptySubtext: 'Book trials to populate',
    defaultNextAction: 'Pre-trial confirmation call & prepare materials'
  },
  {
    id: 'trial_attended',
    title: 'TRIAL ATTENDED',
    stages: ['Trial Attended'],
    defaultStage: 'Trial Attended',
    gradient: 'from-teal-500 to-emerald-500',
    dotColor: 'bg-teal-500',
    countBadge: 'bg-teal-50 text-teal-700 border-teal-200/70',
    cardBg: 'bg-gradient-to-br from-white via-white to-teal-50/70',
    cardBorder: 'border-teal-200/70 hover:border-teal-300',
    icon: CheckCircle2,
    emptyText: 'No attended trials',
    emptySubtext: 'Awaiting completed visits',
    defaultNextAction: 'Same-day follow-up: recommend a class and ask for enrollment'
  },
  {
    id: 'no_show',
    title: 'NO SHOW',
    stages: ['No Show', 'Trial Feedback Pending'],
    defaultStage: 'No Show',
    gradient: 'from-rose-500 to-red-500',
    dotColor: 'bg-rose-500',
    countBadge: 'bg-rose-50 text-rose-700 border-rose-200/70',
    cardBg: 'bg-gradient-to-br from-white via-white to-rose-50/70',
    cardBorder: 'border-rose-200/70 hover:border-rose-300',
    icon: AlertTriangle,
    emptyText: 'Zero missed trials',
    emptySubtext: 'Great attendance record',
    defaultNextAction: 'Rebook: offer another trial time'
  },
  {
    id: 'attempting_recontact',
    title: 'ATTEMPTING TO RECONTACT',
    stages: ['Needs Follow-up', 'Follow-up Required', 'Attempting to Recontact'],
    defaultStage: 'Follow-up Required',
    gradient: 'from-amber-500 to-orange-500',
    dotColor: 'bg-amber-500',
    countBadge: 'bg-amber-50 text-amber-700 border-amber-200/70',
    cardBg: 'bg-gradient-to-br from-white via-white to-amber-50/70',
    cardBorder: 'border-amber-200/70 hover:border-amber-300',
    icon: RotateCcw,
    emptyText: 'No follow-ups pending',
    emptySubtext: 'All follow-ups handled',
    defaultNextAction: 'Secondary outreach: special offer or check-in'
  },
  {
    id: 'enrollment_pending',
    title: 'ENROLLMENT PENDING',
    stages: ['Enrollment Recommended', 'Enrollment Pending'],
    defaultStage: 'Enrollment Pending',
    gradient: 'from-cyan-500 to-blue-500',
    dotColor: 'bg-cyan-500',
    countBadge: 'bg-cyan-50 text-cyan-700 border-cyan-200/70',
    cardBg: 'bg-gradient-to-br from-white via-white to-cyan-50/70',
    cardBorder: 'border-cyan-200/70 hover:border-cyan-300',
    icon: FileText,
    emptyText: 'No pending enrollments',
    emptySubtext: 'Send registration links to close',
    defaultNextAction: 'Send registration link and confirm schedule'
  },
  {
    id: 'enrolled',
    title: 'ENROLLED',
    stages: ['Enrolled'],
    defaultStage: 'Enrolled',
    gradient: 'from-emerald-500 to-green-600',
    dotColor: 'bg-emerald-500',
    countBadge: 'bg-emerald-50 text-emerald-700 border-emerald-200/70',
    cardBg: 'bg-gradient-to-br from-white via-white to-emerald-50/70',
    cardBorder: 'border-emerald-200/70 hover:border-emerald-300',
    icon: GraduationCap,
    emptyText: 'No enrolled students',
    emptySubtext: 'Completed enrollments appear here',
    defaultNextAction: 'Welcome kit, belts & setup parent portal'
  },
  {
    id: 'lost',
    title: 'LOST',
    stages: ['Lost', 'Dead Lead', 'Inactive'],
    defaultStage: 'Lost',
    gradient: 'from-slate-500 to-slate-600',
    dotColor: 'bg-slate-500',
    countBadge: 'bg-slate-100 text-slate-700 border-slate-200/80',
    cardBg: 'bg-gradient-to-br from-white via-white to-slate-100/80',
    cardBorder: 'border-slate-200/90 hover:border-slate-300',
    icon: XCircle,
    emptyText: 'No lost leads',
    emptySubtext: 'Closed or lost inquiries appear here',
    defaultNextAction: 'Follow up later or archive'
  }
];

export default function StatusBoardView({ viewMode = 'board' }) {
  const { campusId: urlCampusId } = useParams();
  const campusFilter = urlCampusId || sessionStorage.getItem('activeCampusId') || 'all';

  const { campuses: rawCampuses } = useDataStore();
  const campuses = Array.isArray(rawCampuses) ? rawCampuses : [];
  const [data, setData] = useState({
    items: [],
    total_families: 0,
    overdue_count: 0,
    due_today_count: 0,
    active_leads_count: 0,
    trials_booked_count: 0,
    enrolled_count: 0
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Active modals
  const [selectedParentId, setSelectedParentId] = useState(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [profileInitialTab, setProfileInitialTab] = useState('overview');

  const [bookingFamily, setBookingFamily] = useState(null);
  const [preTrialTrial, setPreTrialTrial] = useState(null);
  const [feedbackTrial, setFeedbackTrial] = useState(null);
  const [editingLead, setEditingLead] = useState(null);
  const [deletingLead, setDeletingLead] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Stage transition date modal state (when moving a card between columns)
  const [pendingStageMove, setPendingStageMove] = useState(null);
  const [moveDate, setMoveDate] = useState('');
  const [moveNote, setMoveNote] = useState('');
  const [isMovingStage, setIsMovingStage] = useState(false);

  // Drag and Drop States
  const [draggedItem, setDraggedItem] = useState(null);
  const [activeDropColId, setActiveDropColId] = useState(null);
  const [draggedColId, setDraggedColId] = useState(null);
  const [activeDropColSwapId, setActiveDropColSwapId] = useState(null);

  // Custom column order, persisted in localStorage across reloads & logins
  const [columnOrder, setColumnOrder] = useState(() => {
    const defaultIds = KANBAN_COLUMNS.map(c => c.id);
    try {
      const saved = localStorage.getItem('status_board_column_order');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const validSaved = parsed.filter(id => defaultIds.includes(id));
          const missing = defaultIds.filter(id => !validSaved.includes(id));
          return [...validSaved, ...missing];
        }
      }
    } catch (e) {
      console.error('Failed to parse column order:', e);
    }
    return defaultIds;
  });

  const orderedColumns = useMemo(() => {
    const colMap = new Map(KANBAN_COLUMNS.map(c => [c.id, c]));
    return columnOrder.map(id => colMap.get(id)).filter(Boolean);
  }, [columnOrder]);

  const DEFAULT_COLUMN_WIDTH = 280;
  const MIN_COLUMN_WIDTH = 220;
  const MAX_COLUMN_WIDTH = 550;

  // Custom column widths per stage id, saved in localStorage
  const [columnWidths, setColumnWidths] = useState(() => {
    try {
      const saved = localStorage.getItem('status_board_column_widths');
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error('Failed to parse column widths:', e);
    }
    return {};
  });

  const [isResizing, setIsResizing] = useState(false);
  const resizingRef = useRef(null);

  useEffect(() => {
    if (isResizing) {
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';
      return () => {
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
      };
    }
  }, [isResizing]);

  const handleResizeStart = (colId, e) => {
    e.preventDefault();
    e.stopPropagation();

    const startX = e.clientX;
    const initialWidth = columnWidths[colId] || DEFAULT_COLUMN_WIDTH;
    resizingRef.current = { colId, startX, initialWidth };
    setIsResizing(true);

    const onMouseMove = (moveEvent) => {
      if (!resizingRef.current) return;
      const delta = moveEvent.clientX - resizingRef.current.startX;
      const newWidth = Math.max(
        MIN_COLUMN_WIDTH,
        Math.min(MAX_COLUMN_WIDTH, resizingRef.current.initialWidth + delta)
      );

      setColumnWidths((prev) => {
        const next = { ...prev, [colId]: newWidth };
        return next;
      });
    };

    const onMouseUp = () => {
      resizingRef.current = null;
      setIsResizing(false);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);

      setColumnWidths((latest) => {
        try {
          localStorage.setItem('status_board_column_widths', JSON.stringify(latest));
        } catch {
          // Ignore
        }
        return latest;
      });
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  };

  const resetSingleColumnWidth = (colId, e) => {
    if (e) e.stopPropagation();
    setColumnWidths((prev) => {
      const next = { ...prev };
      delete next[colId];
      try {
        localStorage.setItem('status_board_column_widths', JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
  };

  const boardScrollRef = useRef(null);

  const fetchStatusBoard = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params = {
        campus_id: campusFilter !== 'all' ? campusFilter : undefined
      };

      const resp = await api.get('/status-board', { params });
      setData({
        ...(resp.data || {}),
        items: resp.data?.items || []
      });
    } catch (err) {
      console.error('Failed to load status board:', err);
      setError(err.response?.data?.detail || err.message || 'Failed to fetch status board.');
    } finally {
      setIsLoading(false);
    }
  }, [campusFilter]);

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    fetchStatusBoard();
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [fetchStatusBoard]);

  useEffect(() => {
    const handleBoardRefresh = () => {
      fetchStatusBoard();
    };
    window.addEventListener('status-board:refresh', handleBoardRefresh);
    return () => window.removeEventListener('status-board:refresh', handleBoardRefresh);
  }, [fetchStatusBoard]);

  // Drag & Drop Handlers
  const handleDragStart = (e, item, colId) => {
    e.stopPropagation();
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', item.parent_id || item.lead_id || '');
    setDraggedItem({ item, sourceColId: colId });
  };

  const handleDragEnd = () => {
    setDraggedItem(null);
    setActiveDropColId(null);
  };

  // Auto-scroll Kanban board horizontally when dragging a card or column near or past left/right edges
  useEffect(() => {
    if (!draggedItem && !draggedColId) return;
    const container = boardScrollRef.current;
    if (!container) return;

    const prevScrollBehavior = container.style.scrollBehavior;
    container.style.scrollBehavior = 'auto';

    let clientX = null;
    let rafId = null;
    const EDGE_ZONE = 120;
    const MAX_SPEED = 20;

    const onWindowDragOver = (e) => {
      clientX = e.clientX;
    };

    const tick = () => {
      if (clientX !== null && boardScrollRef.current) {
        const rect = boardScrollRef.current.getBoundingClientRect();
        if (clientX < rect.left + EDGE_ZONE) {
          const ratio = Math.min(1.5, (rect.left + EDGE_ZONE - clientX) / EDGE_ZONE);
          boardScrollRef.current.scrollLeft -= Math.max(4, Math.round(MAX_SPEED * ratio));
        } else if (clientX > rect.right - EDGE_ZONE) {
          const ratio = Math.min(1.5, (clientX - (rect.right - EDGE_ZONE)) / EDGE_ZONE);
          boardScrollRef.current.scrollLeft += Math.max(4, Math.round(MAX_SPEED * ratio));
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    window.addEventListener('dragover', onWindowDragOver);
    rafId = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('dragover', onWindowDragOver);
      if (rafId) cancelAnimationFrame(rafId);
      container.style.scrollBehavior = prevScrollBehavior;
    };
  }, [draggedItem, draggedColId]);

  const handleColDragStart = (e, colId) => {
    e.stopPropagation();
    setDraggedColId(colId);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/column-id', colId);
  };

  const handleColDragEnd = () => {
    setDraggedColId(null);
    setActiveDropColSwapId(null);
  };

  const handleDragOver = (e, colId) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (draggedColId) {
      if (activeDropColSwapId !== colId) {
        setActiveDropColSwapId(colId);
      }
      return;
    }
    if (activeDropColId !== colId) {
      setActiveDropColId(colId);
    }
  };

  const handleDrop = async (e, targetColId) => {
    e.preventDefault();
    if (draggedColId) {
      const sourceColId = draggedColId;
      setDraggedColId(null);
      setActiveDropColSwapId(null);
      if (sourceColId === targetColId) return;

      setColumnOrder(prev => {
        const next = [...prev];
        const fromIdx = next.indexOf(sourceColId);
        const toIdx = next.indexOf(targetColId);
        if (fromIdx === -1 || toIdx === -1) return prev;
        const [moved] = next.splice(fromIdx, 1);
        next.splice(toIdx, 0, moved);
        try {
          localStorage.setItem('status_board_column_order', JSON.stringify(next));
        } catch (err) {
          console.error('Failed to save column order:', err);
        }
        return next;
      });
      return;
    }

    setActiveDropColId(null);
    if (!draggedItem) return;

    const { item, sourceColId } = draggedItem;
    setDraggedItem(null);
    if (sourceColId === targetColId) return;

    const targetCol = KANBAN_COLUMNS.find(c => c.id === targetColId);
    if (!targetCol) return;
    const sourceCol = KANBAN_COLUMNS.find(c => c.id === sourceColId);

    // Terminal stages (Enrolled / Lost) do not require a follow-up date popup
    if (targetColId === 'enrolled' || targetColId === 'lost') {
      await executeStageMove({ item, targetColId, targetCol });
      return;
    }

    setPendingStageMove({ item, sourceColId, sourceCol, targetColId, targetCol });
    setMoveDate('');
    setMoveNote('');
  };

  const executeStageMove = async ({ item, targetColId, targetCol, reminderIso = null, note = '' }) => {
    const targetStage = targetCol.defaultStage;

    // 1. Instant optimistic UI update
    setData(prev => {
      const updatedItems = (prev.items || []).map(it => {
        const isMatch = (item.parent_id && it.parent_id === item.parent_id) ||
                        (item.lead_id && it.lead_id === item.lead_id) ||
                        (item.family_id && it.family_id === item.family_id);
        if (!isMatch) return it;
        return {
          ...it,
          current_stage: targetStage,
          ...(reminderIso ? { action_due_date: reminderIso } : {}),
          enrollment_status: targetColId === 'enrolled' ? 'Enrolled' : (it.enrollment_status === 'Enrolled' ? 'Lead' : it.enrollment_status),
          trial_status: targetColId === 'trial_booked' ? 'Booked' : (targetColId === 'trial_attended' ? 'Attended' : (targetColId === 'no_show' ? 'No Show' : null)),
        };
      });
      return { ...prev, items: updatedItems };
    });

    // 2. Persist to API
    try {
      const hasRealParentId =
        item.parent_id &&
        !String(item.parent_id).startsWith('lead_') &&
        !String(item.parent_id).startsWith('student_');
      if (hasRealParentId) {
        await api.patch(`/family-leads/parents/${item.parent_id}/stage`, {
          stage: targetStage,
          ...(reminderIso ? { reminder_date: reminderIso } : {}),
          ...(note ? { notes: note } : {}),
        });
      } else if (item.lead_id) {
        await api.post('/leads/upsert', {
          id: item.lead_id,
          lead_id: item.lead_id,
          status: targetStage,
          ...(reminderIso ? { reminder_date: reminderIso } : {}),
          ...(note ? { notes: note } : {}),
        });
      }
      window.dispatchEvent(new CustomEvent('status-board:refresh'));
      return true;
    } catch (err) {
      console.error('Failed to update stage on drag drop:', err);
      fetchStatusBoard(); // Rollback if error
      return false;
    }
  };

  const handleConfirmStageMove = async (e) => {
    if (e) e.preventDefault();
    if (!pendingStageMove || !moveDate || isMovingStage) return;

    const { item, targetColId, targetCol } = pendingStageMove;
    const reminderIso = new Date(`${moveDate}T09:00:00`).toISOString();

    setIsMovingStage(true);
    const ok = await executeStageMove({
      item,
      targetColId,
      targetCol,
      reminderIso,
      note: moveNote.trim(),
    });
    if (ok) {
      setPendingStageMove(null);
      setMoveDate('');
      setMoveNote('');
    }
    setIsMovingStage(false);
  };

  // Maps lead status to corresponding Kanban column id
  const getColumnIdForItem = useCallback((item) => {
    const stage = (item.current_stage || '').trim();
    const trialStatus = (item.trial_status || '').trim();
    const enrollmentStatus = (item.enrollment_status || '').trim();

    if (stage === 'Enrolled') {
      return 'enrolled';
    }
    if (stage === 'Lost' || stage === 'Dead Lead' || stage === 'Inactive') {
      return 'lost';
    }
    if (stage === 'Enrollment Recommended' || stage === 'Enrollment Pending') {
      return 'enrollment_pending';
    }
    if (stage === 'No Show' || stage === 'Trial Feedback Pending') {
      return 'no_show';
    }
    if (stage === 'Trial Attended') {
      return 'trial_attended';
    }
    if (stage === 'Trial Booked') {
      return 'trial_booked';
    }
    if (stage === 'Needs Follow-up' || stage === 'Follow-up Required' || stage === 'Attempting to Recontact') {
      return 'attempting_recontact';
    }
    if (stage === 'Contacted' || stage === 'Contact Required') {
      return 'contacted';
    }
    if (stage === 'New Lead' || stage === 'Not Contacted' || stage === 'New') {
      return 'new';
    }

    if (enrollmentStatus === 'Enrolled') {
      return 'enrolled';
    }
    if (trialStatus === 'Attended') {
      return 'trial_attended';
    }
    if (trialStatus === 'Booked' || trialStatus === 'Confirmed' || trialStatus === 'Proposed') {
      return 'trial_booked';
    }
    return 'new';
  }, []);

  // Computes precise overdue/due status badge with days count and glowing card accents
  const getOverdueBadge = useCallback((item) => {
    // 1. Enrolled leads
    if (item.current_stage === 'Enrolled' || item.enrollment_status === 'Enrolled') {
      return {
        status: 'enrolled',
        label: 'Enrolled',
        badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200/90 font-bold',
        dotClass: 'bg-emerald-500',
        cardAccent: 'hover:border-emerald-400 hover:shadow-emerald-100/40',
        isOverdue: false,
        shortDate: null,
        dueFormatted: 'Enrolled',
      };
    }

    // 1b. Lost / Closed leads
    if (['Lost', 'Dead Lead', 'Inactive'].includes(item.current_stage)) {
      return {
        status: 'lost',
        label: item.current_stage,
        badgeClass: 'bg-slate-100 text-slate-600 border-slate-200/90 font-bold',
        dotClass: 'bg-slate-400',
        cardAccent: 'hover:border-slate-300 hover:shadow-slate-100/40',
        isOverdue: false,
        shortDate: null,
        dueFormatted: item.current_stage,
      };
    }

    const dueDateStr = item.action_due_date || item.next_required_action?.due_date;
    const now = new Date();

    if (dueDateStr) {
      const dueDate = new Date(dueDateStr);
      const diffMs = now.getTime() - dueDate.getTime();
      const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
      const shortDate = dueDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

      if (diffDays > 0) {
        return {
          status: 'overdue',
          label: `Overdue ${diffDays}d`,
          badgeClass: 'bg-amber-50 text-amber-700 border-amber-300/80 font-bold',
          dotClass: 'bg-amber-500 animate-pulse',
          // Warm amber glowing card border matching reference design
          cardAccent: 'border-amber-400 shadow-[0_0_14px_rgba(245,158,11,0.25)] ring-1 ring-amber-400/40 hover:border-amber-500 hover:shadow-[0_0_20px_rgba(245,158,11,0.35)]',
          isOverdue: true,
          days: diffDays,
          shortDate,
          dueFormatted: `Due ${shortDate} (${diffDays}d ago)`,
        };
      } else if (diffDays === 0) {
        return {
          status: 'due_today',
          label: 'Due today',
          badgeClass: 'bg-amber-100 text-amber-900 border-amber-300 font-bold',
          dotClass: 'bg-amber-500',
          cardAccent: 'border-amber-300 hover:border-amber-400 hover:shadow-amber-100/40',
          isOverdue: false,
          days: 0,
          shortDate,
          dueFormatted: 'Due Today',
        };
      } else {
        const inDays = Math.abs(diffDays);
        return {
          status: 'due_soon',
          label: inDays === 1 ? 'Due in 1d' : `Due in ${inDays}d`,
          badgeClass: 'bg-blue-50 text-[#1865F2] border-blue-200/90 font-bold',
          dotClass: 'bg-[#1865F2]',
          cardAccent: 'hover:border-[#1865F2]/40',
          isOverdue: false,
          days: inDays,
          shortDate,
          dueFormatted: `Due ${shortDate} (in ${inDays}d)`,
        };
      }
    }

    if (item.urgency_indicator === 'overdue' || item.indicator_level === 'overdue' || item.indicator_level === 'urgent') {
      const refDateStr = item.last_contact_date || item.trial_date;
      let diffDays = 1;
      let shortDate = null;
      if (refDateStr) {
        const refDate = new Date(refDateStr);
        const diffMs = now.getTime() - refDate.getTime();
        diffDays = Math.max(1, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
        shortDate = refDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      }
      return {
        status: 'overdue',
        label: `Overdue ${diffDays}d`,
        badgeClass: 'bg-amber-50 text-amber-700 border-amber-300/80 font-bold',
        dotClass: 'bg-amber-500 animate-pulse',
        cardAccent: 'border-amber-400 shadow-[0_0_14px_rgba(245,158,11,0.25)] ring-1 ring-amber-400/40 hover:border-amber-500 hover:shadow-[0_0_20px_rgba(245,158,11,0.35)]',
        isOverdue: true,
        days: diffDays,
        shortDate,
        dueFormatted: shortDate ? `Overdue ${diffDays}d (${shortDate})` : `Overdue ${diffDays}d`,
      };
    }

    if (item.urgency_indicator === 'due_today' || item.indicator_level === 'due_today') {
      return {
        status: 'due_today',
        label: 'Due today',
        badgeClass: 'bg-amber-100 text-amber-900 border-amber-300 font-bold',
        dotClass: 'bg-amber-500',
        cardAccent: 'border-amber-300 hover:border-amber-400',
        isOverdue: false,
        days: 0,
        shortDate: 'Today',
        dueFormatted: 'Due Today',
      };
    }

    return {
      status: 'on_track',
      label: 'On track',
      badgeClass: 'bg-slate-50 text-slate-600 border-slate-200/90 font-semibold',
      dotClass: 'bg-slate-400',
      cardAccent: 'hover:border-slate-300',
      isOverdue: false,
      shortDate: null,
      dueFormatted: null,
    };
  }, []);

  const filteredItems = data.items || [];

  const getColumnItems = (colId) => {
    return filteredItems.filter(item => getColumnIdForItem(item) === colId);
  };

  // Formats student name & age cleanly
  const getStudentDisplay = (item) => {
    if (Array.isArray(item.students) && item.students.length > 0) {
      const parts = item.students.map(s => {
        const name = (s.name || '').trim();
        const age = s.age !== null && s.age !== undefined && s.age !== '' ? `age ${s.age}` : '';
        if (name && age) return `${name}, ${age}`;
        if (name) return name;
        if (age) return age;
        return '';
      }).filter(Boolean);
      if (parts.length > 0) return parts.join(' • ');
    }

    if (item.student_names && item.student_names !== 'Prospective Student') {
      if (item.student_ages) {
        return `${item.student_names}, age ${item.student_ages}`;
      }
      if (item.student_grades) {
        return `${item.student_names} (${item.student_grades})`;
      }
      return item.student_names;
    }

    if (item.student_ages) {
      return `age ${item.student_ages}`;
    }

    return '';
  };

  const getNextActionText = (item, col) => {
    let rawTitle = item.next_action_title || item.next_required_action?.title;

    if (!rawTitle) {
      if (col.id === 'new') return 'First contact: call, text, or email';
      if (col.id === 'contacted') return 'Schedule trial class';
      if (col.id === 'trial_booked') return 'Pre-trial confirmation call';
      if (col.id === 'trial_attended') return 'Post-trial enrollment follow-up';
      if (col.id === 'no_show') return 'Rebook missed trial slot';
      if (col.id === 'enrollment_pending') return 'Send registration & invite';
      if (col.id === 'attempting_recontact') return 'Secondary outreach attempt';
      return col.defaultNextAction || 'Follow-up with family';
    }

    // Clean up repetitive student name formatting, e.g. "Pre-Trial Call: Leo Jenkins" -> "Pre-trial confirmation call"
    const lower = rawTitle.toLowerCase();
    if (lower.startsWith('pre-trial call') || lower.startsWith('pre-trial:')) {
      return 'Pre-trial confirmation call';
    }

    return rawTitle;
  };

  const renderKanbanCard = (item, col) => {
    const overdue = getOverdueBadge(item);
    const studentText = getStudentDisplay(item);
    const nextText = getNextActionText(item, col);

    const isDragging = (draggedItem?.item?.parent_id && draggedItem.item.parent_id === item.parent_id) ||
                       (draggedItem?.item?.lead_id && draggedItem.item.lead_id === item.lead_id);

    return (
      <div
        key={item.parent_id || item.family_id}
        draggable
        onDragStart={(e) => handleDragStart(e, item, col.id)}
        onDragEnd={handleDragEnd}
        onClick={() => {
          setSelectedParentId(item.parent_id);
          setProfileInitialTab('overview');
          setProfileOpen(true);
        }}
        className={`group relative shrink-0 overflow-hidden ${col.cardBg || 'bg-white'} rounded-2xl border ${col.cardBorder || 'border-slate-200/90'} p-4 pt-4.5 shadow-2xs hover:shadow-md transition-all cursor-grab active:cursor-grabbing flex flex-col gap-3 ${
          isDragging
            ? 'opacity-35 scale-[0.98] border-dashed border-[#1865F2] ring-2 ring-[#1865F2]/30 shadow-none'
            : 'hover:-translate-y-0.5'
        } ${overdue.cardAccent}`}
      >
        {/* Column-themed Top Gradient Strip & Corner Glow */}
        <div className={`pointer-events-none absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r ${col.gradient} opacity-80`} />
        <div className={`pointer-events-none absolute -top-8 -right-8 w-24 h-24 rounded-full bg-gradient-to-br ${col.gradient} opacity-[0.10] blur-xl group-hover:opacity-[0.18] transition-opacity`} />

        {/* Top Urgency Header */}
        <div className="flex items-center justify-between gap-2 min-w-0">
          <span className={`px-2 py-0.5 rounded-md text-[10.5px] font-bold border inline-flex items-center gap-1.5 whitespace-nowrap shadow-2xs shrink-0 ${overdue.badgeClass}`}>
            <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${overdue.dotClass}`} />
            {overdue.label}
          </span>

          <div className="flex items-center gap-1.5 min-w-0 shrink-0">
            {overdue.shortDate && (
              <span
                className={`text-[11px] font-medium flex items-center gap-1 whitespace-nowrap ${
                  overdue.isOverdue ? 'text-amber-700 font-semibold' : 'text-slate-400'
                }`}
                title={overdue.dueFormatted || overdue.shortDate}
              >
                <Calendar className="w-3 h-3 text-slate-400 shrink-0" />
                {overdue.shortDate}
              </span>
            )}
          </div>
        </div>

        {/* Parent & Student Details */}
        <div>
          <h4 className="text-[13.5px] font-black text-slate-900 group-hover:text-[#1865F2] transition-colors flex items-center justify-between">
            <span className="truncate">{item.parent_name}</span>
            <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-[#1865F2] opacity-0 group-hover:opacity-100 transition-all -translate-x-1 group-hover:translate-x-0 shrink-0" />
          </h4>

          {studentText && (
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mt-1">
              <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="truncate">{studentText}</span>
            </div>
          )}
        </div>

        {/* Next Required Action - Text Only, No Box, No Icon */}
        <div className="text-xs text-slate-600 leading-snug">
          <span className="font-bold text-slate-900">Next: </span>
          <span className="font-medium text-slate-600">{nextText}</span>
        </div>

        {/* Card Footer Quick Actions */}
        <div
          className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5 pt-2 border-t border-slate-100 text-xs"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setBookingFamily({
                parent_id: item.parent_id,
                parent_name: item.parent_name,
                campus_id: item.campus_id
              })}
              title="Book Trial Class"
              className="p-1 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50 transition-colors cursor-pointer"
            >
              <Calendar className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-1.5 min-w-0">
            {(item.lead_id || item.parent_id) && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setDeletingLead(item);
                  }}
                  title="Delete Lead"
                  className="text-[11px] font-bold text-rose-500 hover:text-rose-700 hover:underline flex items-center gap-0.5 whitespace-nowrap cursor-pointer"
                >
                  <Trash2 className="w-3 h-3 shrink-0" />
                  <span>Delete</span>
                </button>
                <span className="text-slate-200">|</span>
              </>
            )}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setEditingLead(item);
              }}
              className="text-[11px] font-bold text-slate-600 hover:text-[#1865F2] hover:underline flex items-center gap-0.5 whitespace-nowrap cursor-pointer"
            >
              <Pencil className="w-3 h-3 text-slate-400 shrink-0" />
              <span>Edit</span>
            </button>
            <span className="text-slate-200">|</span>
            <button
              type="button"
              onClick={() => {
                setSelectedParentId(item.parent_id);
                setProfileInitialTab('overview');
                setProfileOpen(true);
              }}
              className="text-[11px] font-black text-[#1865F2] hover:underline flex items-center gap-0.5 whitespace-nowrap cursor-pointer"
            >
              Profile
              <ChevronRight className="w-3 h-3 shrink-0" />
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-2">
      {/* Error Banner */}
      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-2xl flex items-center gap-3 text-xs text-red-600 font-medium">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Main View: Kanban Board vs Table Skeleton */}
      {isLoading ? (
        viewMode === 'board' ? (
          <div className="overflow-x-auto no-scrollbar pb-2 pt-1 -mx-1 px-1 h-[calc(100vh-140px)] sm:h-[calc(100vh-125px)] lg:h-[calc(100vh-115px)] min-h-[520px]">
            <div className="flex gap-3.5 min-w-max items-stretch h-full">
              {KANBAN_COLUMNS.map((col, idx) => (
                <div
                  key={col.id}
                  style={{ width: `${columnWidths[col.id] || DEFAULT_COLUMN_WIDTH}px` }}
                  className="flex flex-col rounded-2xl bg-slate-50/80 border border-slate-200/80 p-3 h-full animate-pulse select-none"
                >
                  {/* Column Header Skeleton */}
                  <div className="flex items-center justify-between pb-3 border-b border-slate-200/70 mb-3">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-lg bg-slate-200/80" />
                      <div className="h-3.5 w-24 bg-slate-200/80 rounded-md" />
                    </div>
                    <div className="w-6 h-5 rounded-full bg-slate-200/80" />
                  </div>

                  {/* Column Cards Skeletons */}
                  <div className="space-y-3 flex-1 overflow-hidden">
                    {[...Array(idx === 2 ? 3 : (idx % 2 === 0 ? 1 : 2))].map((_, cIdx) => (
                      <div
                        key={cIdx}
                        className="bg-white rounded-2xl border border-slate-200/80 p-3.5 shadow-2xs space-y-3"
                      >
                        {/* Urgency Badge Placeholder */}
                        <div className="flex items-center justify-between">
                          <div className="h-4 w-20 bg-slate-200/70 rounded-full" />
                          <div className="h-3 w-10 bg-slate-100 rounded" />
                        </div>

                        {/* Parent and Student Names */}
                        <div className="space-y-1.5">
                          <div className="h-4 w-28 bg-slate-200 rounded" />
                          <div className="h-3 w-20 bg-slate-100 rounded" />
                        </div>

                        {/* Source Tag */}
                        <div className="h-4 w-16 bg-slate-100 rounded-md" />

                        {/* Next Action Box */}
                        <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 space-y-1.5">
                          <div className="h-2.5 w-16 bg-slate-200/70 rounded" />
                          <div className="h-3 w-36 bg-slate-200/90 rounded" />
                        </div>

                        {/* Action Icons Strip */}
                        <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                          <div className="flex gap-1.5">
                            <div className="w-5 h-5 rounded-md bg-slate-100" />
                            <div className="w-5 h-5 rounded-md bg-slate-100" />
                            <div className="w-5 h-5 rounded-md bg-slate-100" />
                          </div>
                          <div className="h-3 w-12 bg-slate-100 rounded" />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200/80 text-[10px] font-black uppercase text-slate-500">
                  <th className="py-3.5 px-4">Family / Student</th>
                  <th className="py-3.5 px-4">Current Stage</th>
                  <th className="py-3.5 px-4">Action Urgency</th>
                  <th className="py-3.5 px-4">Next Required Action</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {[...Array(6)].map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="py-3.5 px-4">
                      <div className="space-y-1.5">
                        <div className="h-4 w-32 bg-slate-200 rounded" />
                        <div className="h-3 w-20 bg-slate-100 rounded" />
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="h-5 w-24 bg-slate-200/80 rounded-full" />
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="h-5 w-20 bg-slate-200/70 rounded-full" />
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="h-4 w-48 bg-slate-100 rounded" />
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex justify-end gap-1.5">
                        <div className="w-7 h-7 rounded-lg bg-slate-100" />
                        <div className="w-7 h-7 rounded-lg bg-slate-100" />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : filteredItems.length === 0 && viewMode === 'table' ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-16 text-center">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto mb-3 text-slate-400">
            <Users className="w-6 h-6" />
          </div>
          <p className="font-bold text-slate-800 text-sm">No families match the selected filters.</p>
          <p className="text-xs text-slate-400 mt-1">Try resetting search, stage, or urgency filters.</p>
        </div>
      ) : viewMode === 'board' ? (
        /* Impressive & Professional Kanban Board - Full Height with Internal Scroll */
        <div
          ref={boardScrollRef}
          className="overflow-x-auto no-scrollbar pb-2 pt-1 -mx-1 px-1 scroll-smooth h-[calc(100vh-140px)] sm:h-[calc(100vh-125px)] lg:h-[calc(100vh-115px)] min-h-[520px] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          <div className="flex gap-3.5 min-w-max items-stretch h-full">
            {orderedColumns.map((col) => {
              const colItems = getColumnItems(col.id);
              const IconComponent = col.icon || Inbox;

              const colWidth = columnWidths[col.id] || DEFAULT_COLUMN_WIDTH;
              const isDropTarget = activeDropColId === col.id && draggedItem && draggedItem.sourceColId !== col.id;
              const isColSwapTarget = activeDropColSwapId === col.id && draggedColId && draggedColId !== col.id;
              const isColBeingDragged = draggedColId === col.id;

              return (
                <div
                  key={col.id}
                  style={{ width: `${colWidth}px` }}
                  onDragOver={(e) => handleDragOver(e, col.id)}
                  onDragLeave={(e) => {
                    if (e.currentTarget.contains(e.relatedTarget)) return;
                    if (activeDropColId === col.id) setActiveDropColId(null);
                    if (activeDropColSwapId === col.id) setActiveDropColSwapId(null);
                  }}
                  onDrop={(e) => handleDrop(e, col.id)}
                  className={`shrink-0 flex flex-col rounded-2xl border shadow-2xs h-full relative overflow-hidden transition-all group/col ${
                    isColBeingDragged
                      ? 'opacity-45 scale-[0.99] border-dashed border-[#1865F2]'
                      : isColSwapTarget
                        ? 'bg-indigo-50/70 border-indigo-500 ring-2 ring-indigo-500/30 shadow-md'
                        : isDropTarget
                          ? 'bg-blue-50/70 border-[#1865F2] ring-2 ring-[#1865F2]/30 shadow-md'
                          : 'bg-slate-50/90 border-slate-200/90'
                  }`}
                >
                  {/* Top Color Accent Cap */}
                  <div className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${col.gradient}`} />

                  {/* Column Header - Pinned at top (Hold & Drag to swap columns) */}
                  <div
                    draggable
                    onDragStart={(e) => handleColDragStart(e, col.id)}
                    onDragEnd={handleColDragEnd}
                    title="Drag column header to reorder or swap"
                    className="flex items-center justify-between pt-2.5 pb-2 px-3 shrink-0 border-b border-slate-200/60 bg-slate-50/90 backdrop-blur-xs cursor-grab active:cursor-grabbing select-none"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <GripVertical className="w-3.5 h-3.5 text-slate-300 group-hover/col:text-slate-400 shrink-0 -ml-1" />
                      <div className={`w-6 h-6 rounded-lg ${col.countBadge} flex items-center justify-center shrink-0`}>
                        <IconComponent className="w-3.5 h-3.5" />
                      </div>
                      <span className="text-[11.5px] font-black tracking-wide text-slate-800 uppercase truncate">
                        {col.title}
                      </span>
                    </div>
                    <span className={`text-[11px] font-black px-2 py-0.5 rounded-full border shadow-2xs ${
                      colItems.length > 0
                        ? 'bg-[#1865F2] text-white border-transparent'
                        : 'bg-white text-slate-500 border-slate-200'
                    }`}>
                      {colItems.length}
                    </span>
                  </div>

                  {/* Column Body / Cards Stack - Scrollable inside */}
                  <div className="flex-1 overflow-y-auto p-2.5 flex flex-col gap-2.5 scrollbar-thin scrollbar-thumb-slate-200 hover:scrollbar-thumb-slate-300">
                    {/* Visual Drop Slot Indicator */}
                    {isDropTarget && (
                      <div className="shrink-0 p-3 rounded-2xl border-2 border-dashed border-[#1865F2] bg-[#1865F2]/10 text-[#1865F2] text-xs font-bold text-center flex items-center justify-center gap-2 animate-pulse">
                        <span className="w-2 h-2 rounded-full bg-[#1865F2]" />
                        <span>Drop to move to {col.title}</span>
                      </div>
                    )}
                    {colItems.length === 0 ? (
                      /* Premium Frosted Empty State & Drop Zone */
                      <div className="flex flex-col gap-2.5 pt-1">
                        <div className="relative group overflow-hidden rounded-2xl border border-slate-200/90 bg-white/85 backdrop-blur-xs p-4 text-center shadow-2xs transition-all hover:bg-white hover:border-slate-300 hover:shadow-xs">
                          {/* Subtle ambient stage glow */}
                          <div className={`absolute -top-8 -right-8 w-24 h-24 rounded-full bg-gradient-to-br ${col.gradient} opacity-15 blur-xl pointer-events-none`} />

                          <div className="relative z-10 flex flex-col items-center">
                            <div className={`w-10 h-10 rounded-2xl ${col.countBadge} flex items-center justify-center shadow-2xs mb-2.5 transition-transform group-hover:scale-105`}>
                              <IconComponent className="w-5 h-5" />
                            </div>

                            <p className="text-xs font-black text-slate-800 tracking-tight">{col.emptyText}</p>
                            <p className="text-[11px] text-slate-400 font-medium leading-relaxed max-w-[200px] mt-0.5">
                              {col.emptySubtext}
                            </p>

                            <div className="mt-3 pt-2.5 border-t border-slate-100/90 w-full flex items-center justify-center gap-1.5 text-[10.5px] font-bold text-slate-400">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                              <span>Queue clear</span>
                            </div>
                          </div>
                        </div>

                        {/* Structured Ghost Card Placeholder */}
                        <div className="rounded-xl border border-dashed border-slate-200/80 p-3.5 flex items-center justify-center gap-2 text-center bg-white/40 text-[11px] text-slate-400/90 font-medium select-none">
                          <span className="w-1.5 h-1.5 rounded-full bg-slate-300" />
                          <span>Incoming leads appear here</span>
                        </div>
                      </div>
                    ) : (
                      colItems.map((item) => renderKanbanCard(item, col))
                    )}
                  </div>

                  {/* Draggable Column Width Resizer (Separate for each column) */}
                  <div
                    onMouseDown={(e) => handleResizeStart(col.id, e)}
                    onDoubleClick={(e) => resetSingleColumnWidth(col.id, e)}
                    title="Drag left/right to adjust this column's width • Double-click to reset"
                    className="absolute right-0 top-0 bottom-0 w-2.5 cursor-col-resize flex items-center justify-center z-30 group/resizer hover:bg-[#1865F2]/10 active:bg-[#1865F2]/20 transition-colors select-none"
                  >
                    <div className="w-1 h-7 rounded-full bg-slate-200/70 opacity-40 group-hover/col:opacity-100 group-hover/resizer:bg-[#1865F2] group-hover/resizer:h-12 group-hover/resizer:w-1.5 transition-all shadow-2xs" />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* Table View */
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden max-h-[calc(100vh-140px)] sm:max-h-[calc(100vh-125px)] lg:max-h-[calc(100vh-115px)] flex flex-col">
          <div className="overflow-x-auto overflow-y-auto flex-1">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50/90 text-[11px] uppercase tracking-wider text-slate-500 border-b border-slate-200 font-bold">
                <tr>
                  <th className="px-4 py-3">Urgency</th>
                  <th className="px-4 py-3">Family & Students</th>
                  <th className="px-4 py-3">Campus</th>
                  <th className="px-4 py-3">Lead Stage</th>
                  <th className="px-4 py-3">Next Required Action</th>
                  <th className="px-4 py-3">Due Date</th>
                  <th className="px-4 py-3">Trial Status</th>
                  <th className="px-4 py-3 text-right">Quick Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredItems.map((item) => {
                  const overdue = getOverdueBadge(item);
                  const studentDisplay = getStudentDisplay(item);

                  return (
                    <tr
                      key={item.parent_id || item.family_id}
                      className={`hover:bg-slate-50/70 transition-colors ${overdue.isOverdue ? 'bg-amber-50/30' : ''}`}
                    >
                      {/* Urgency Badge */}
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="flex flex-col gap-0.5">
                          <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10.5px] font-bold whitespace-nowrap border ${overdue.badgeClass}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${overdue.dotClass}`} />
                            {overdue.label}
                          </span>
                        </div>
                      </td>

                      {/* Family & Student Details */}
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedParentId(item.parent_id);
                            setProfileInitialTab('overview');
                            setProfileOpen(true);
                          }}
                          className="text-left group cursor-pointer"
                        >
                          <span className="font-bold text-sm text-slate-900 group-hover:text-[#1865F2] flex items-center gap-1 transition-colors">
                            {item.parent_name}
                            <ChevronRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 text-[#1865F2] transition" />
                          </span>
                          <span className="text-xs text-slate-500 font-medium block mt-0.5">
                            {studentDisplay || item.student_names || 'Student'}
                          </span>
                        </button>
                      </td>

                      {/* Campus */}
                      <td className="px-4 py-3 whitespace-nowrap text-xs font-semibold text-slate-600">
                        {item.campus_name}
                      </td>

                      {/* Stage Badge */}
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200/60">
                          {item.current_stage}
                        </span>
                      </td>

                      {/* Next Required Action */}
                      <td className="px-4 py-3">
                        {item.next_action_title || item.next_required_action?.title ? (
                          <div className="flex items-center gap-1.5">
                            <span className="font-semibold text-slate-900">
                              {item.next_action_title || item.next_required_action?.title}
                            </span>
                          </div>
                        ) : (
                          <span className="text-slate-400 italic">No pending actions</span>
                        )}
                      </td>

                      {/* Due Date */}
                      <td className="px-4 py-3 whitespace-nowrap">
                        {overdue.dueFormatted ? (
                          <span className={`font-semibold flex items-center gap-1.5 ${
                            overdue.isOverdue ? 'text-amber-700 font-bold' :
                            overdue.status === 'due_today' ? 'text-amber-800 font-bold' :
                            'text-slate-600'
                          }`}>
                            <Clock className="w-3.5 h-3.5" />
                            {overdue.dueFormatted}
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>

                      {/* Trial Status */}
                      <td className="px-4 py-3 whitespace-nowrap">
                        {item.trial_status ? (
                          <div className="space-y-0.5">
                            <span className="font-semibold text-purple-700 block">
                              {item.trial_status}
                            </span>
                            {item.trial_date && (
                              <span className="text-[11px] text-slate-500 flex items-center gap-1 font-medium">
                                <Calendar className="w-3 h-3 text-slate-400" />
                                {item.trial_date}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400">None booked</span>
                        )}
                      </td>

                      {/* Quick Actions */}
                      <td className="px-4 py-3 whitespace-nowrap text-right">
                        <div className="flex items-center justify-end gap-1.5">

                          {/* Pre-trial call if trial booked and call not done */}
                          {item.trial_id && !item.pre_trial_call_completed && (
                            <button
                              type="button"
                              onClick={() => setPreTrialTrial({
                                trial_id: item.trial_id,
                                parent_name: item.parent_name,
                                student_name: studentDisplay || item.student_names,
                                trial_date: item.trial_date,
                                campus_name: item.campus_name
                              })}
                              title="Log Pre-Trial Call"
                              className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50 border border-transparent hover:border-blue-200 transition-colors cursor-pointer"
                            >
                              <PhoneCall className="w-4 h-4" />
                            </button>
                          )}

                          {/* Submit Feedback if trial attended/feedback pending */}
                          {item.trial_id && (item.trial_status === 'Attended' || item.current_stage === 'Trial Feedback Pending') && (
                            <button
                              type="button"
                              onClick={() => setFeedbackTrial({
                                trial_id: item.trial_id,
                                parent_name: item.parent_name,
                                student_name: studentDisplay || item.student_names,
                                trial_date: item.trial_date,
                                campus_name: item.campus_name
                              })}
                              title="Submit Trial Feedback"
                              className="p-1.5 rounded-lg text-purple-600 hover:bg-purple-50 border border-transparent hover:border-purple-200 transition-colors cursor-pointer"
                            >
                              <Star className="w-4 h-4" />
                            </button>
                          )}

                          {/* Book Trial */}
                          <button
                            type="button"
                            onClick={() => setBookingFamily({
                              parent_id: item.parent_id,
                              parent_name: item.parent_name,
                              campus_id: item.campus_id
                            })}
                            title="Book Trial"
                            className="p-1.5 rounded-lg text-amber-600 hover:bg-amber-50 border border-transparent hover:border-amber-200 transition-colors cursor-pointer"
                          >
                            <Calendar className="w-4 h-4" />
                          </button>

                          {/* Delete Lead */}
                          {(item.lead_id || item.parent_id) && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setDeletingLead(item);
                              }}
                              title="Delete Lead"
                              className="p-1.5 rounded-lg text-rose-500 hover:text-rose-700 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}

                          {/* Edit Lead */}
                          <button
                            type="button"
                            onClick={() => setEditingLead(item)}
                            title="Edit Lead Details"
                            className="p-1.5 rounded-lg text-slate-600 hover:text-[#1865F2] hover:bg-blue-50 border border-transparent hover:border-blue-200 transition-colors cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>

                          {/* View Full Profile */}
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedParentId(item.parent_id);
                              setProfileInitialTab('overview');
                              setProfileOpen(true);
                            }}
                            className="text-xs px-2.5 py-1 rounded-xl font-bold bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 hover:border-slate-300 shadow-2xs transition-colors cursor-pointer"
                          >
                            Profile
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modals connected directly to persistent endpoints */}
      {profileOpen && selectedParentId && (
        <FamilyProfileModal
          isOpen={profileOpen}
          onClose={() => setProfileOpen(false)}
          parentId={selectedParentId}
          initialTab={profileInitialTab}
          onUpdated={fetchStatusBoard}
        />
      )}

      {bookingFamily && (
        <TrialBookingModal
          isOpen={!!bookingFamily}
          onClose={() => setBookingFamily(null)}
          family={bookingFamily}
          campuses={campuses}
          onSuccess={fetchStatusBoard}
        />
      )}

      {preTrialTrial && (
        <PreTrialCallModal
          isOpen={!!preTrialTrial}
          onClose={() => setPreTrialTrial(null)}
          trial={preTrialTrial}
          onSuccess={fetchStatusBoard}
        />
      )}

      {feedbackTrial && (
        <TrialFeedbackModal
          isOpen={!!feedbackTrial}
          onClose={() => setFeedbackTrial(null)}
          trial={feedbackTrial}
          onSuccess={fetchStatusBoard}
        />
      )}


      {editingLead && (
        <EditLeadModal
          isOpen={!!editingLead}
          onClose={() => setEditingLead(null)}
          lead={editingLead}
          onSuccess={fetchStatusBoard}
          onOpenProfile={(parentId) => {
            setSelectedParentId(parentId);
            setProfileInitialTab('overview');
            setProfileOpen(true);
          }}
        />
      )}

      {/* Stage Transition Date Selection Modal */}
      <Modal
        open={!!pendingStageMove}
        onClose={() => {
          if (!isMovingStage) setPendingStageMove(null);
        }}
        title="Select Date to Move Stage"
        subtitle={
          pendingStageMove
            ? `${pendingStageMove.item?.parent_name || 'Family'} → ${pendingStageMove.targetCol?.title || ''}`
            : ''
        }
        icon={Calendar}
        size="md"
        zIndex={120}
      >
        {pendingStageMove && (
          <form onSubmit={handleConfirmStageMove} className="space-y-4">
            <div className="flex items-center justify-between gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
              <div className="min-w-0">
                <p className="font-bold text-slate-900 truncate">
                  {pendingStageMove.item?.parent_name || 'Family'}
                </p>
                {pendingStageMove.item?.student_names && (
                  <p className="text-slate-500 truncate mt-0.5">
                    {pendingStageMove.item.student_names}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="px-2 py-1 rounded-lg bg-white border border-slate-200 text-[10px] font-bold text-slate-600">
                  {pendingStageMove.sourceCol?.title || 'Current'}
                </span>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                <span className="px-2 py-1 rounded-lg bg-[#1865F2]/10 border border-[#1865F2]/25 text-[10px] font-bold text-[#1865F2]">
                  {pendingStageMove.targetCol?.title}
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wider block">
                Select Date <span className="text-rose-500">*</span>
              </label>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { label: 'Today', days: 0 },
                  { label: 'Tomorrow', days: 1 },
                  { label: '+3 Days', days: 3 },
                  { label: 'Next Week', days: 7 },
                ].map((preset) => {
                  const d = new Date();
                  d.setDate(d.getDate() + preset.days);
                  const yyyy = d.getFullYear();
                  const mm = String(d.getMonth() + 1).padStart(2, '0');
                  const dd = String(d.getDate()).padStart(2, '0');
                  const isoDate = `${yyyy}-${mm}-${dd}`;
                  const isActive = moveDate === isoDate;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setMoveDate(isoDate)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                        isActive
                          ? 'bg-[#1865F2] text-white border-[#1865F2] shadow-2xs'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
              <input
                type="date"
                required
                value={moveDate}
                onChange={(e) => setMoveDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#1865F2] focus:ring-2 focus:ring-[#1865F2]/10 transition-all"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wider block">
                Note (Optional)
              </label>
              <textarea
                rows={2}
                placeholder="Add a quick note about this move..."
                value={moveNote}
                onChange={(e) => setMoveNote(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-800 focus:outline-none focus:border-[#1865F2] focus:ring-2 focus:ring-[#1865F2]/10 transition-all placeholder:text-slate-400 resize-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
              <button
                type="button"
                disabled={isMovingStage}
                onClick={() => setPendingStageMove(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-600 transition-colors cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!moveDate || isMovingStage}
                className="px-5 py-2 rounded-xl bg-[#1865F2] hover:bg-[#1455cc] text-white text-xs font-bold shadow-sm shadow-[#1865F2]/25 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isMovingStage ? 'Moving...' : 'Confirm & Move'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      <AlertConfirmModal
        open={!!deletingLead}
        title="Delete Lead"
        message={`Are you sure you want to remove "${deletingLead?.parent_name || 'this lead'}" from the Leads board? The parent/student profile will remain intact.`}
        type="confirm"
        confirmText="Delete Lead"
        cancelText="Cancel"
        isDanger
        isLoading={isDeleting}
        onCancel={() => {
          if (!isDeleting) setDeletingLead(null);
        }}
        onConfirm={async () => {
          if (!deletingLead || isDeleting) return;
          setIsDeleting(true);
          try {
            const targetId = deletingLead.lead_id || deletingLead.students?.[0]?.student_id || deletingLead.parent_id;
            if (deletingLead.lead_id) {
              try {
                await api.delete(`/leads/${deletingLead.lead_id}`);
              } catch (delErr) {
                const status = delErr?.response?.status;
                if (status === 404 || status === 405) {
                  await api.patch(`/leads/${deletingLead.lead_id}/archive`);
                } else {
                  throw delErr;
                }
              }
            } else if (targetId) {
              await api.post('/leads/upsert', {
                id: targetId,
                student_id: deletingLead.students?.[0]?.student_id || undefined,
                campus_id: deletingLead.campus_id || undefined,
                parent_name: deletingLead.parent_name || undefined,
                parent_email: deletingLead.parent_email || undefined,
                parent_phone: deletingLead.parent_phone || undefined,
                archived: true,
              });
            }
            setData((prev) => ({
              ...prev,
              items: (prev.items || []).filter((it) => {
                if (deletingLead.lead_id && it.lead_id) return it.lead_id !== deletingLead.lead_id;
                if (deletingLead.parent_id && it.parent_id) return it.parent_id !== deletingLead.parent_id;
                return true;
              }),
            }));
            setDeletingLead(null);
            await fetchStatusBoard();
          } catch (err) {
            const msg = err.response?.data?.detail || err.message || 'Failed to delete lead';
            setError(msg);
            alert(msg);
            setDeletingLead(null);
          } finally {
            setIsDeleting(false);
          }
        }}
      />
    </div>
  );
}
