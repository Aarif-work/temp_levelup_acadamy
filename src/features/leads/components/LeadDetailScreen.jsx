import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { 
  ArrowLeft, Phone, Mail, User, Clock, Calendar, Check, Copy, 
  History, X, MessageSquarePlus, Award, BookOpen, Users, Sparkles, Trash2, Plus, Pencil,
  Star, Sliders, Shield, PhoneCall, ChevronDown
} from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { useLeadsStore } from '../../../store/leads/useLeadsStore';
import { useAuthStore } from '../../../store/useAuthStore';
import { formatDateRange } from '../../../utils/date';
import api from '../../../utils/api';

import TrialBookingModal from '../../family-leads/components/TrialBookingModal';
import PreTrialCallModal from '../../family-leads/components/PreTrialCallModal';
import TrialFeedbackModal from '../../family-leads/components/TrialFeedbackModal';

const STATUS_OPTIONS = [
  { value: 'Not Contacted', label: 'Not Contacted', dotClass: 'bg-slate-400', selectedClass: 'bg-slate-100 border-slate-300 text-slate-800 ring-2 ring-slate-400/20' },
  { value: 'New Lead', label: 'New Lead', dotClass: 'bg-slate-400', selectedClass: 'bg-slate-100 border-slate-300 text-slate-800 ring-2 ring-slate-400/20' },
  { value: 'Contact Required', label: 'Contact Required', dotClass: 'bg-amber-400', selectedClass: 'bg-amber-50 border-amber-300 text-amber-800 ring-2 ring-amber-400/20' },
  { value: 'Contacted', label: 'Contacted', dotClass: 'bg-blue-500', selectedClass: 'bg-blue-50 border-blue-300 text-blue-800 ring-2 ring-blue-400/20' },
  { value: 'Needs Follow-up', label: 'Needs Follow-up', dotClass: 'bg-orange-500', selectedClass: 'bg-orange-50 border-orange-300 text-orange-800 ring-2 ring-orange-400/20' },
  { value: 'Follow-up Required', label: 'Follow-up Required', dotClass: 'bg-orange-500', selectedClass: 'bg-orange-50 border-orange-300 text-orange-800 ring-2 ring-orange-400/20' },
  { value: 'No Answer', label: 'No Answer', dotClass: 'bg-red-500', selectedClass: 'bg-red-50 border-red-300 text-red-800 ring-2 ring-red-400/20' },
  { value: 'Trial Booked', label: 'Trial Booked', dotClass: 'bg-purple-500', selectedClass: 'bg-purple-50 border-purple-300 text-purple-800 ring-2 ring-purple-400/20' },
  { value: 'Trial Attended', label: 'Trial Attended', dotClass: 'bg-indigo-500', selectedClass: 'bg-indigo-50 border-indigo-300 text-indigo-800 ring-2 ring-indigo-400/20' },
  { value: 'Trial Feedback Pending', label: 'Feedback Pending', dotClass: 'bg-fuchsia-500', selectedClass: 'bg-fuchsia-50 border-fuchsia-300 text-fuchsia-800 ring-2 ring-fuchsia-400/20' },
  { value: 'Enrollment Recommended', label: 'Enroll Recommended', dotClass: 'bg-cyan-500', selectedClass: 'bg-cyan-50 border-cyan-300 text-cyan-800 ring-2 ring-cyan-400/20' },
  { value: 'Enrollment Pending', label: 'Enroll Pending', dotClass: 'bg-teal-500', selectedClass: 'bg-teal-50 border-teal-300 text-teal-800 ring-2 ring-teal-400/20' },
  { value: 'Enrolled', label: 'Enrolled', dotClass: 'bg-emerald-500', selectedClass: 'bg-emerald-50 border-emerald-300 text-emerald-800 ring-2 ring-emerald-400/20' },
  { value: 'Inactive', label: 'Inactive', dotClass: 'bg-gray-400', selectedClass: 'bg-gray-100 border-gray-300 text-gray-700 ring-2 ring-gray-400/20' },
  { value: 'Dead Lead', label: 'Dead Lead', dotClass: 'bg-zinc-600', selectedClass: 'bg-zinc-100 border-zinc-400 text-zinc-900 ring-2 ring-zinc-500/20' },
];

const getStatusBadgeStyle = (status) => {
  switch (status) {
    case 'Not Contacted':
    case 'New Lead': return 'bg-slate-100 text-slate-800 border-slate-300';
    case 'Contact Required': return 'bg-amber-50 text-amber-900 border-amber-300';
    case 'Needs Follow-up':
    case 'Follow-up Required': return 'bg-orange-50 text-orange-900 border-orange-300';
    case 'No Answer': return 'bg-rose-50 text-rose-800 border-rose-300';
    case 'Contacted': return 'bg-blue-50 text-blue-800 border-blue-300';
    case 'Trial Booked': return 'bg-purple-50 text-purple-800 border-purple-300';
    case 'Trial Attended': return 'bg-indigo-50 text-indigo-800 border-indigo-300';
    case 'Trial Feedback Pending': return 'bg-fuchsia-50 text-fuchsia-800 border-fuchsia-300';
    case 'Enrollment Recommended': return 'bg-cyan-50 text-cyan-800 border-cyan-300';
    case 'Enrollment Pending': return 'bg-teal-50 text-teal-800 border-teal-300';
    case 'Enrolled': return 'bg-emerald-50 text-emerald-800 border-emerald-300';
    case 'Inactive': return 'bg-gray-100 text-gray-700 border-gray-300';
    case 'Dead Lead': return 'bg-zinc-100 text-zinc-800 border-zinc-400';
    default: return 'bg-slate-100 text-slate-800 border-slate-300';
  }
};

const getStatusDotColor = (status) => {
  switch (status) {
    case 'Not Contacted':
    case 'New Lead': return 'bg-slate-500';
    case 'Contact Required': return 'bg-amber-500';
    case 'Needs Follow-up':
    case 'Follow-up Required': return 'bg-orange-500';
    case 'No Answer': return 'bg-rose-500';
    case 'Contacted': return 'bg-blue-500';
    case 'Trial Booked': return 'bg-purple-500';
    case 'Trial Attended': return 'bg-indigo-500';
    case 'Trial Feedback Pending': return 'bg-fuchsia-500';
    case 'Enrollment Recommended': return 'bg-cyan-500';
    case 'Enrollment Pending': return 'bg-teal-500';
    case 'Enrolled': return 'bg-emerald-500';
    case 'Inactive': return 'bg-gray-400';
    case 'Dead Lead': return 'bg-zinc-600';
    default: return 'bg-slate-400';
  }
};

const getBeltColorBadgeStyle = (beltColor = '') => {
  const color = beltColor.toLowerCase();
  if (color.includes('white')) return 'bg-slate-100 text-slate-800 border-slate-300';
  if (color.includes('yellow')) return 'bg-yellow-100 text-yellow-800 border-yellow-300';
  if (color.includes('orange')) return 'bg-orange-100 text-orange-800 border-orange-300';
  if (color.includes('green')) return 'bg-emerald-100 text-emerald-800 border-emerald-300';
  if (color.includes('blue')) return 'bg-blue-100 text-blue-800 border-blue-300';
  if (color.includes('purple')) return 'bg-purple-100 text-purple-800 border-purple-300';
  if (color.includes('red')) return 'bg-rose-100 text-rose-800 border-rose-300';
  if (color.includes('brown')) return 'bg-amber-800 text-amber-50 border-amber-900';
  if (color.includes('black')) return 'bg-slate-900 text-white border-slate-700';
  return 'bg-indigo-100 text-indigo-800 border-indigo-200';
};

const mapCampToClass = (camp) => ({
  id: String(camp.id || camp.enrollment_id || camp.camp_id || ''),
  campId: String(camp.camp_id || camp.id || ''),
  studentId: camp.student_id || camp.studentId || null,
  studentName: camp.student_name || camp.studentName || '',
  studentAge: camp.student_age || camp.studentAge || camp.age || null,
  name: camp.camp_name || camp.name || 'Camp',
  description: camp.camp_description || camp.class_description || '',
  startTime: camp.start_time || '09:00',
  endTime: camp.end_time || '17:00',
  startDate: camp.start_date || camp.startDate || '',
  endDate: camp.end_date || camp.endDate || '',
  weekStartDate: camp.week_start_date || camp.weekStartDate || '',
  campusId: camp.campus_id ? String(camp.campus_id) : '',
  color: '#1865F2',
  bestStudent: Boolean(camp.best_student || camp.is_top_student || camp.bestStudent || camp.isTopStudent),
  isTopStudent: Boolean(camp.is_top_student || camp.isTopStudent),
  bestTitle: camp.best_title || camp.bestTitle || (camp.is_top_student ? 'Top Performer' : 'Best Student'),
  badges: Array.isArray(camp.badges) ? camp.badges : [],
  teacherComment: camp.teacher_comment || camp.teacherComment || camp.comments || ''
});

const formatDateTime = (dateStr) => {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return null;
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit'
  });
};

export function LeadDetailSkeleton({ onBack }) {
  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-24 mt-2 font-sans animate-pulse">
      {/* 1. Unified Top Navigation & Contact Header Skeleton */}
      <div className="bg-white border border-slate-200/90 rounded-2xl shadow-2xs p-3.5 sm:p-4 flex flex-col lg:flex-row items-stretch lg:items-center gap-4">
        {/* Left: Back Button + Primary Contact */}
        <div className="flex items-center gap-3.5 flex-1 min-w-0">
          <button 
            type="button"
            onClick={onBack}
            className="w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center rounded-xl bg-slate-100 border border-slate-200/80 text-slate-400 shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <div className="min-w-0 flex-1 space-y-2">
            {/* Name + Status + Primary Badge */}
            <div className="flex items-center gap-2 flex-wrap">
              <div className="h-6 w-44 bg-slate-200 rounded-lg" />
              <div className="h-4 w-12 bg-slate-100 rounded" />
              <div className="h-5 w-28 bg-amber-100/80 rounded-full" />
              <div className="h-5 w-16 bg-slate-100 rounded-md" />
            </div>

            {/* Students Row */}
            <div className="flex items-center gap-2 flex-wrap">
              <div className="h-4 w-16 bg-slate-200 rounded" />
              <div className="h-5 w-28 bg-blue-100/70 rounded-md" />
              <div className="h-5 w-28 bg-blue-100/70 rounded-md" />
            </div>

            {/* Contact Chips */}
            <div className="flex items-center gap-2 flex-wrap">
              <div className="h-7 w-36 bg-slate-100 rounded-lg border border-slate-200/60" />
              <div className="h-7 w-48 bg-slate-100 rounded-lg border border-slate-200/60" />
            </div>
          </div>
        </div>

        {/* Divider */}
        <div className="hidden lg:block w-px self-stretch bg-slate-200 my-0.5" />
        <div className="block lg:hidden h-px w-full bg-slate-200/80" />

        {/* Right: Secondary Contact */}
        <div className="flex items-center gap-3.5 flex-1 min-w-0">
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
              <div className="h-6 w-36 bg-slate-200 rounded-lg" />
              <div className="h-4 w-12 bg-slate-100 rounded" />
              <div className="h-5 w-20 bg-slate-100 rounded-md" />
            </div>
            <div className="h-3.5 w-44 bg-slate-100 rounded" />
            <div className="flex items-center gap-2 flex-wrap">
              <div className="h-7 w-36 bg-slate-100 rounded-lg border border-slate-200/60" />
              <div className="h-7 w-24 bg-slate-100 rounded-lg border border-slate-200/60" />
            </div>
          </div>
        </div>
      </div>

      {/* Main 2-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Outreach History Skeleton */}
        <div className="lg:col-span-5 space-y-6">
          <div className="border border-slate-150 bg-white shadow-2xs rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-blue-50 border border-blue-100 shrink-0" />
                <div className="h-4 w-32 bg-slate-200 rounded" />
              </div>
              <div className="h-8 w-28 bg-blue-100 rounded-xl" />
            </div>

            {/* Timeline Spine and Cards */}
            <div className="relative pl-7 py-2 space-y-4">
              <div className="absolute left-[13px] top-3 bottom-4 w-0.5 bg-slate-200/80 rounded-full" />
              {[1, 2].map((i) => (
                <div key={i} className="relative">
                  <div className="absolute -left-[27px] top-2 w-5 h-5 rounded-full bg-blue-200 border-2 border-white shadow-xs" />
                  <div className="rounded-xl p-3.5 space-y-2.5 border border-slate-200/80 bg-slate-50/50">
                    <div className="flex items-center justify-between">
                      <div className="h-5 w-28 bg-amber-100 rounded-full" />
                      <div className="h-3.5 w-24 bg-slate-200 rounded" />
                    </div>
                    <div className="h-3.5 w-36 bg-slate-200 rounded" />
                    <div className="h-10 w-full bg-slate-200/60 rounded-lg" />
                    <div className="h-5 w-40 bg-amber-50 rounded-md" />
                  </div>
                </div>
              ))}
              {/* Milestone card */}
              <div className="relative pt-1">
                <div className="absolute -left-[27px] top-2.5 w-5 h-5 rounded-full bg-emerald-200 border-2 border-white shadow-xs" />
                <div className="h-9 w-full bg-slate-100 rounded-xl border border-slate-200/70" />
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Assigned Programs Skeleton */}
        <div className="lg:col-span-7 space-y-6">
          {/* Card 1: Assigned Belts */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-purple-50 shrink-0" />
              <div className="h-4 w-44 bg-slate-200 rounded" />
            </div>
            <div className="bg-white border border-slate-150 rounded-2xl p-4 space-y-3 shadow-2xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <div className="h-3.5 w-16 bg-slate-200 rounded" />
                <div className="h-3.5 w-24 bg-slate-200 rounded" />
                <div className="h-3.5 w-20 bg-slate-200 rounded" />
                <div className="h-3.5 w-28 bg-slate-200 rounded" />
                <div className="h-3.5 w-14 bg-slate-200 rounded ml-auto" />
              </div>
              {[1, 2].map((i) => (
                <div key={i} className="flex items-center justify-between py-2.5 border-b border-slate-50 last:border-b-0">
                  <div className="h-4 w-20 bg-slate-100 rounded" />
                  <div className="h-4 w-28 bg-slate-100 rounded" />
                  <div className="h-4 w-20 bg-purple-50 rounded" />
                  <div className="h-4 w-28 bg-slate-100 rounded" />
                  <div className="h-5 w-16 bg-emerald-50 rounded-full ml-auto" />
                </div>
              ))}
            </div>
          </div>

          {/* Card 2: Assigned Camps */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-blue-50 shrink-0" />
              <div className="h-4 w-40 bg-slate-200 rounded" />
            </div>
            <div className="bg-white border border-slate-150 rounded-2xl p-4 space-y-3 shadow-2xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <div className="h-3.5 w-16 bg-slate-200 rounded" />
                <div className="h-3.5 w-32 bg-slate-200 rounded" />
                <div className="h-3.5 w-28 bg-slate-200 rounded" />
                <div className="h-3.5 w-16 bg-slate-200 rounded ml-auto" />
              </div>
              {[1, 2].map((i) => (
                <div key={i} className="flex items-center justify-between py-2.5 border-b border-slate-50 last:border-b-0">
                  <div className="h-4 w-24 bg-blue-50 rounded" />
                  <div className="h-4 w-32 bg-slate-100 rounded" />
                  <div className="h-4 w-28 bg-slate-100 rounded" />
                  <div className="h-5 w-16 bg-emerald-50 rounded-full ml-auto" />
                </div>
              ))}
            </div>
          </div>

          {/* Card 3: Assigned Partnership Classes */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-indigo-50 shrink-0" />
              <div className="h-4 w-52 bg-slate-200 rounded" />
            </div>
            <div className="bg-white border border-slate-150 rounded-2xl p-4 space-y-3 shadow-2xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <div className="h-3.5 w-16 bg-slate-200 rounded" />
                <div className="h-3.5 w-32 bg-slate-200 rounded" />
                <div className="h-3.5 w-24 bg-slate-200 rounded" />
                <div className="h-3.5 w-28 bg-slate-200 rounded" />
                <div className="h-3.5 w-16 bg-slate-200 rounded ml-auto" />
              </div>
              {[1, 2].map((i) => (
                <div key={i} className="flex items-center justify-between py-2.5 border-b border-slate-50 last:border-b-0">
                  <div className="h-4 w-20 bg-slate-100 rounded" />
                  <div className="h-4 w-28 bg-slate-100 rounded" />
                  <div className="h-4 w-24 bg-indigo-50 rounded" />
                  <div className="h-4 w-28 bg-slate-100 rounded" />
                  <div className="h-5 w-16 bg-emerald-50 rounded-full ml-auto" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LeadDetailScreen({ lead, onBack, isLoadingLeads = false }) {
  const { upsertLead } = useLeadsStore();
  const { user } = useAuthStore();

  const [isFloatingOpen, setIsFloatingOpen] = useState(false);
  const [editingLogId, setEditingLogId] = useState(null);
  const popupRef = useRef(null);

  // Program Enrollment States
  const [beltEnrollments, setBeltEnrollments] = useState([]);
  const [campsOverview, setCampsOverview] = useState({ live: [], future: [], past: [] });
  const [partnershipClasses, setPartnershipClasses] = useState([]);
  const [isLoadingPrograms, setIsLoadingPrograms] = useState(true);

  // Complete Outreach History Timeline State
  const [outreachHistory, setOutreachHistory] = useState([]);
  const [previousNote, setPreviousNote] = useState('');

  const studentId = lead?.student_id || (lead?.id && !String(lead.id).startsWith('lead-') ? lead.id : null);

  // Family Lead & Trial Management States
  const [trials, setTrials] = useState([]);
  const [availability, setAvailability] = useState(null);
  const [internalNotes, setInternalNotes] = useState([]);
  const [communications, setCommunications] = useState([]);
  const [resolvedParentId, setResolvedParentId] = useState(lead?.parent_id || null);

  // Sub-modal states
  const [isTrialBookingOpen, setIsTrialBookingOpen] = useState(false);
  const [isPreTrialCallOpen, setIsPreTrialCallOpen] = useState(false);
  const [isTrialFeedbackOpen, setIsTrialFeedbackOpen] = useState(false);
  const [selectedTrialForAction, setSelectedTrialForAction] = useState(null);

  // Internal Note form state
  const [newInternalNote, setNewInternalNote] = useState('');
  const [internalNoteCategory, setInternalNoteCategory] = useState('General');
  const [isSavingNote, setIsSavingNote] = useState(false);

  // Availability form state
  const [isEditingAvail, setIsEditingAvail] = useState(false);
  const [availDays, setAvailDays] = useState([]);
  const [availTimeRanges, setAvailTimeRanges] = useState('');
  const [availPreferredSlots, setAvailPreferredSlots] = useState('');
  const [availConstraints, setAvailConstraints] = useState('');
  const [availNotes, setAvailNotes] = useState('');
  const [isSavingAvail, setIsSavingAvail] = useState(false);

  const [leadMeta, setLeadMeta] = useState({
    createdAt: lead?.created_at || lead?.createdAt || null,
    updatedAt: lead?.updated_at || lead?.updatedAt || null,
    updatedByName: lead?.updated_by_name || lead?.updatedByName || null
  });

  useEffect(() => {
    if (!isFloatingOpen) return;
    const handleClickOutside = (event) => {
      if (popupRef.current && !popupRef.current.contains(event.target)) {
        const toggleBtn = document.getElementById('floating-fab-toggle');
        if (toggleBtn && toggleBtn.contains(event.target)) return;
        setIsFloatingOpen(false);
        setEditingLogId(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isFloatingOpen]);

  const [formData, setFormData] = useState({
    studentName: '',
    studentAge: '',
    parentName: '',
    parentEmail: '',
    parentPhone: '',
    status: 'Not Contacted',
    notes: '',
    reminderDate: '',
    contactedAt: ''
  });

  const [includeTimeInTags, setIncludeTimeInTags] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [copiedItem, setCopiedItem] = useState(null);
  const [secondaryContact, setSecondaryContact] = useState({
    name: '',
    email: '',
    phone: ''
  });

  // Sync Form Data and Meta from Lead
  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    if (lead) {
      setLeadMeta({
        createdAt: lead.created_at || lead.createdAt || null,
        updatedAt: lead.updated_at || lead.updatedAt || null,
        updatedByName: lead.updated_by_name || lead.updatedByName || null
      });
      if (lead.notes) {
        setPreviousNote(lead.notes);
      }
      if (lead.outreach_history && Array.isArray(lead.outreach_history)) {
        setOutreachHistory(lead.outreach_history);
      } else if (lead.notes || lead.status !== 'Not Contacted' || lead.updated_at || lead.updatedAt) {
        setOutreachHistory([{
          log_id: `init-${lead.id || 'lead'}`,
          status: lead.status || 'Not Contacted',
          notes: lead.notes || '',
          reminder_date: lead.reminder_date || lead.reminderDate,
          contacted_at: lead.updated_at || lead.updatedAt || lead.created_at || lead.createdAt || new Date().toISOString(),
          updated_by_name: lead.updated_by_name || lead.updatedByName || null
        }]);
      }
      setFormData({
        studentName: lead.student_name || lead.studentName || '',
        studentAge: lead.student_age || lead.studentAge || '',
        parentName: lead.parent_name || lead.parentName || '',
        parentEmail: lead.parent_email || lead.parentEmail || '',
        parentPhone: lead.parent_phone || lead.parentPhone || '',
        status: lead.status || 'Not Contacted',
        notes: '', // Fresh note for next outreach log
        reminderDate: (lead.reminder_date || lead.reminderDate) 
          ? new Date(lead.reminder_date || lead.reminderDate).toISOString().slice(0, 16) 
          : '',
        contactedAt: new Date().toISOString().slice(0, 16)
      });
      const secName = lead.secondary_name 
        || lead.secondaryName
        || lead.parent_name_2
        || lead.parentName2
        || lead.secondary_parent_name
        || `${lead.parent_first_name_2 || lead.parentFirstName2 || ''} ${lead.parent_last_name_2 || lead.parentLastName2 || ''}`.trim()
        || '';
      const secEmail = lead.secondary_email || lead.secondaryEmail || lead.parent_email_2 || lead.parentEmail2 || '';
      const secPhone = lead.secondary_phone || lead.secondaryPhone || lead.parent_phone_2 || lead.parentPhone2 || '';
      setSecondaryContact({
        name: secName,
        email: secEmail,
        phone: secPhone
      });
    }
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [lead]);

  const [siblings, setSiblings] = useState([]);
  const [selectedFilter, setSelectedFilter] = useState('all');

  // Fetch everything in ONE single API call to avoid multiple requests
  const fetchFullOverview = useCallback(async () => {
    const targetId = lead?.student_id || lead?.lead_id || lead?.id;
    if (!targetId) {
      setIsLoadingPrograms(false);
      return;
    }

      setIsLoadingPrograms(true);
      try {
        let data = null;
        try {
          const res = await api.get(`/leads/${targetId}/overview`, { skipGlobalErrorLogging: true });
          if (res?.data) data = res.data;
        } catch {
          try {
            const res = await api.get(`/students/${targetId}/profile-overview`, { skipGlobalErrorLogging: true });
            if (res?.data) data = res.data;
          } catch {
            data = null;
          }
        }

        // Fallback for live/remote API where /overview is not yet deployed
        if (!data) {
          const studentIds = (lead?.allStudentIds && lead.allStudentIds.length > 0)
            ? lead.allStudentIds
            : [targetId];

          const studentNames = (lead?.allStudentNames && lead.allStudentNames.length > 0)
            ? lead.allStudentNames
            : [lead?.student_name || lead?.studentName || 'Student'];

          const campsPromises = studentIds.map(sId => 
            api.get(`/students/${sId}/camps/overview`, { skipGlobalErrorLogging: true }).catch(() => null)
          );
          const beltPromises = studentIds.map(sId => 
            api.get('/belt-enrollments', { params: { student_id: sId }, skipGlobalErrorLogging: true }).catch(() => null)
          );

          const [campsResponses, beltResponses] = await Promise.all([
            Promise.all(campsPromises),
            Promise.all(beltPromises)
          ]);

          const combinedLive = [];
          const combinedFuture = [];
          const combinedPast = [];
          const combinedBelts = [];
          const sibs = [];

          campsResponses.forEach((cRes, idx) => {
            const sId = studentIds[idx];
            const cData = cRes?.data;
            const firstName = cData?.first_name || studentNames[idx] || 'Student';
            const lastName = cData?.last_name || '';
            const fullName = `${firstName} ${lastName}`.trim() || studentNames[idx] || 'Student';
            const sAge = (cData?.age !== undefined && cData?.age !== null) ? cData.age : null;

            sibs.push({
              student_id: sId,
              first_name: firstName,
              last_name: lastName,
              name: fullName,
              age: sAge,
              is_current: idx === 0
            });

            const rawC = cData?.camps || {};
            (rawC.live || []).forEach(camp => {
              combinedLive.push({ ...camp, student_id: sId, student_name: fullName });
            });
            (rawC.future || []).forEach(camp => {
              combinedFuture.push({ ...camp, student_id: sId, student_name: fullName });
            });
            (rawC.past || []).forEach(camp => {
              combinedPast.push({ ...camp, student_id: sId, student_name: fullName });
            });
          });

          beltResponses.forEach((bRes, idx) => {
            const sId = studentIds[idx];
            const fullName = sibs[idx]?.name || 'Student';
            const bList = Array.isArray(bRes?.data) ? bRes.data : [];
            bList.forEach(be => {
              combinedBelts.push({ ...be, student_id: sId, student_name: fullName });
            });
          });

          // Check for camp achievements / Best Student badges
          const allCampsList = [...combinedLive, ...combinedFuture, ...combinedPast];
          const uniqueCampIds = [...new Set(allCampsList.map(c => c.camp_id).filter(Boolean))];

          const weeklyReportsRes = await Promise.all(
            uniqueCampIds.map(cId => 
              api.get(`/weekly-reports/camp/${cId}`, { skipGlobalErrorLogging: true }).catch(() => null)
            )
          );

          const commentsByCamp = {};
          const commentPromises = [];

          weeklyReportsRes.forEach((wrRes, idx) => {
            const wr = wrRes?.data;
            if (wr?.weekly_report_id) {
              const cId = uniqueCampIds[idx];
              commentPromises.push(
                api.get(`/weekly-reports/${wr.weekly_report_id}/comments`, { skipGlobalErrorLogging: true })
                  .then(cmRes => {
                    commentsByCamp[cId] = cmRes?.data || [];
                  })
                  .catch(() => {
                    commentsByCamp[cId] = [];
                  })
              );
            }
          });

          if (commentPromises.length > 0) {
            await Promise.all(commentPromises);
          }

          const enrichCamp = (c) => {
            const coms = commentsByCamp[c.camp_id] || [];
            const studentCom = coms.find(cm => cm.student_id === c.student_id);
            const isTop = Boolean(studentCom?.is_top_student);
            const badges = [studentCom?.category_1, studentCom?.category_2, studentCom?.category_3]
              .map(b => b?.trim())
              .filter(Boolean);
            const hasStarPerformer = badges.includes('Star Performer');
            const commentText = studentCom?.comments?.trim() || '';
            const hasBestMention = isTop || hasStarPerformer || /best\s+student|top\s+performer|star\s+performer/i.test(commentText);

            return {
              ...c,
              best_student: hasBestMention,
              is_top_student: isTop,
              best_title: isTop ? 'Top Performer' : (hasStarPerformer ? 'Star Performer' : (hasBestMention ? 'Best Student' : null)),
              badges,
              teacher_comment: commentText
            };
          };

          const firstParent = campsResponses.find(r => r?.data?.parent)?.data?.parent;

          data = {
            student: {
              name: sibs.map(s => s.name).join(', ') || lead?.student_name || lead?.studentName || ''
            },
            siblings: sibs,
            parent: {
              name: firstParent?.parent_name || lead?.parent_name || lead?.parentName || '',
              email: firstParent?.parent_email || lead?.parent_email || lead?.parentEmail || '',
              phone: firstParent?.parent_phone || lead?.parent_phone || lead?.parentPhone || '',
              secondary_name: firstParent?.secondary_name || `${firstParent?.parent_first_name_2 || ''} ${firstParent?.parent_last_name_2 || ''}`.trim() || lead?.secondary_name || '',
              secondary_email: firstParent?.secondary_email || firstParent?.parent_email_2 || lead?.secondary_email || lead?.parent_email_2 || '',
              secondary_phone: firstParent?.secondary_phone || firstParent?.parent_phone_2 || lead?.secondary_phone || lead?.parent_phone_2 || ''
            },
            lead: {
              status: lead?.status || 'Not Contacted',
              notes: lead?.notes || '',
              reminder_date: lead?.reminder_date || lead?.reminderDate
            },
            camps: {
              live: combinedLive.map(enrichCamp),
              future: combinedFuture.map(enrichCamp),
              past: combinedPast.map(enrichCamp)
            },
            belt_enrollments: combinedBelts,
            partnership_classes: []
          };
        }

        if (!data) return;

        // 1. Siblings (family members sharing this parent)
        const sibList = data.siblings || [];
        setSiblings(sibList);
        setSelectedFilter('all');

        const familyStudentNames = (sibList.length > 1)
          ? sibList.map(s => s.name).join(', ')
          : (data.student?.name || lead?.student_name || lead?.studentName || '');

        const familyStudentAges = (sibList.length > 0)
          ? sibList.map(s => s.age).filter(a => a !== undefined && a !== null && a !== '').join(', ')
          : (data.student?.age || lead?.student_age || lead?.studentAge || '');

        // 2. Lead metadata sync (latest contact timestamp and contacted by person)
        if (data.lead) {
          setLeadMeta({
            createdAt: data.lead.created_at || lead?.created_at || lead?.createdAt || null,
            updatedAt: data.lead.updated_at || lead?.updated_at || lead?.updatedAt || null,
            updatedByName: data.lead.updated_by_name || lead?.updated_by_name || lead?.updatedByName || null
          });
          if (data.lead.notes) {
            setPreviousNote(data.lead.notes);
          }
        }

        // 3. Complete Outreach History Timeline Sync
        if (Array.isArray(data.outreach_history) && data.outreach_history.length > 0) {
          setOutreachHistory(data.outreach_history);
          if (data.outreach_history[0]?.notes) {
            setPreviousNote(data.outreach_history[0].notes);
          }
        } else if (data.lead && (data.lead.notes || data.lead.status !== 'Not Contacted' || data.lead.updated_at)) {
          setOutreachHistory([{
            log_id: `init-${data.lead.lead_id || 'lead'}`,
            status: data.lead.status || 'Not Contacted',
            notes: data.lead.notes || '',
            reminder_date: data.lead.reminder_date,
            contacted_at: data.lead.updated_at || data.lead.created_at || new Date().toISOString(),
            updated_by_name: data.lead.updated_by_name || null
          }]);
        }

        // 4. Parent details & form data sync
        setFormData(prev => ({
          ...prev,
          studentName: familyStudentNames || prev.studentName || '',
          studentAge: familyStudentAges || prev.studentAge || '',
          parentName: data.parent?.name || prev.parentName || lead?.parent_name || lead?.parentName || '',
          parentEmail: data.parent?.email || prev.parentEmail || lead?.parent_email || lead?.parentEmail || '',
          parentPhone: data.parent?.phone || prev.parentPhone || lead?.parent_phone || lead?.parentPhone || '',
          status: data.lead?.status || prev.status || lead?.status || 'Not Contacted',
          notes: '', // Fresh note for next outreach log
          reminderDate: (data.lead?.reminder_date || lead?.reminder_date || lead?.reminderDate)
            ? new Date(data.lead?.reminder_date || lead?.reminder_date || lead?.reminderDate).toISOString().slice(0, 16)
            : prev.reminderDate,
          contactedAt: new Date().toISOString().slice(0, 16)
        }));

        if (data.parent) {
          const secName = data.parent.secondary_name 
            || data.parent.secondaryName
            || data.parent.parent_name_2
            || data.parent.parentName2
            || data.parent.secondary_parent_name
            || `${data.parent.parent_first_name_2 || data.parent.parentFirstName2 || ''} ${data.parent.parent_last_name_2 || data.parent.parentLastName2 || ''}`.trim()
            || lead?.secondary_name
            || lead?.parent_name_2
            || '';
          const secEmail = data.parent.secondary_email || data.parent.secondaryEmail || data.parent.parent_email_2 || data.parent.parentEmail2 || lead?.secondary_email || lead?.parent_email_2 || '';
          const secPhone = data.parent.secondary_phone || data.parent.secondaryPhone || data.parent.parent_phone_2 || data.parent.parentPhone2 || lead?.secondary_phone || lead?.parent_phone_2 || '';
          setSecondaryContact({
            name: secName,
            email: secEmail,
            phone: secPhone
          });
        }

        // 5. Camps overview
        const rawCamps = data.camps || { live: [], future: [], past: [] };
        setCampsOverview({
          live: (rawCamps.live || []).map(mapCampToClass),
          future: (rawCamps.future || []).map(mapCampToClass),
          past: (rawCamps.past || []).map(mapCampToClass)
        });

        // 6. Belt enrollments
        setBeltEnrollments(data.belt_enrollments || []);

        // 7. Partnership classes
        setPartnershipClasses(data.partnership_classes || []);

        // 8. Trials, Availability, Internal Notes, Communications
        if (data.trials) setTrials(data.trials);
        if (data.availability) {
          setAvailability(data.availability);
          setAvailDays(data.availability.available_days || []);
          setAvailTimeRanges(data.availability.time_ranges || '');
          setAvailPreferredSlots(data.availability.preferred_time_slots || '');
          setAvailConstraints(data.availability.scheduling_constraints || '');
          setAvailNotes(data.availability.additional_notes || '');
        }
        if (data.internal_notes) setInternalNotes(data.internal_notes);
        if (data.communications) setCommunications(data.communications);
        const pId = data.parent?.parent_id || lead?.parent_id;
        if (pId) setResolvedParentId(pId);

      } catch (err) {
        console.error('Error fetching unified student overview:', err);
      } finally {
        setIsLoadingPrograms(false);
      }
  }, [lead]);

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    fetchFullOverview();
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [fetchFullOverview]);

  const handleSaveInternalNote = async (e) => {
    e.preventDefault();
    const pId = resolvedParentId || lead?.parent_id;
    if (!newInternalNote.trim() || !pId) {
      if (!pId) alert('No associated parent record found for saving internal note.');
      return;
    }

    setIsSavingNote(true);
    try {
      const resp = await api.post(`/family-leads/parents/${pId}/notes`, {
        category: internalNoteCategory,
        content: newInternalNote.trim(),
        student_id: studentId || undefined
      });
      setInternalNotes(prev => [resp.data, ...prev]);
      setNewInternalNote('');
    } catch (err) {
      console.error('Failed to save internal note:', err);
      alert('Could not save note: ' + (err.response?.data?.detail || err.message));
    } finally {
      setIsSavingNote(false);
    }
  };

  const handleSaveAvailability = async (e) => {
    e.preventDefault();
    const pId = resolvedParentId || lead?.parent_id;
    if (!pId) {
      alert('No parent record associated with this lead to store availability.');
      return;
    }

    setIsSavingAvail(true);
    try {
      const resp = await api.post(`/family-leads/parents/${pId}/availability`, {
        available_days: availDays,
        time_ranges: availTimeRanges,
        preferred_time_slots: availPreferredSlots,
        scheduling_constraints: availConstraints,
        additional_notes: availNotes
      });
      setAvailability(resp.data);
      setIsEditingAvail(false);
    } catch (err) {
      console.error('Failed to save availability:', err);
      alert('Could not save availability: ' + (err.response?.data?.detail || err.message));
    } finally {
      setIsSavingAvail(false);
    }
  };

  const handleMarkAttendance = async (trialId, status) => {
    try {
      await api.patch(`/trials/${trialId}/attendance`, { status });
      fetchFullOverview();
    } catch (err) {
      console.error('Failed to mark trial attendance:', err);
      alert('Could not mark attendance: ' + (err.response?.data?.detail || err.message));
    }
  };

  const toggleAvailDay = (day) => {
    setAvailDays(prev => 
      prev.includes(day) ? prev.filter(d => d !== day) : [...prev, day]
    );
  };

  const handleQuickStatusChange = async (newStatus) => {
    setFormData(prev => ({ ...prev, status: newStatus }));
    try {
      const payload = {
        id: lead?.id,
        lead_id: lead?.lead_id,
        student_id: studentId || undefined,
        campus_id: lead?.campus_id || lead?.campusId,
        status: newStatus,
        updated_at: new Date().toISOString()
      };
      await upsertLead(payload);
      const pId = resolvedParentId || lead?.parent_id;
      if (pId) {
        api.patch(`/family-leads/parents/${pId}/stage`, { lead_stage: newStatus }).catch(() => {});
      }
      fetchFullOverview();
    } catch (err) {
      console.error('Failed to quick-change status:', err);
    }
  };

  const familyObj = useMemo(() => ({
    parent_id: resolvedParentId || lead?.parent_id || lead?.id,
    campus_id: lead?.campus_id || lead?.campusId,
    parent_name: formData.parentName || lead?.parent_name || lead?.parentName,
    parent_email: formData.parentEmail || lead?.parent_email || lead?.parentEmail,
    parent_phone: formData.parentPhone || lead?.parent_phone || lead?.parentPhone,
    students: siblings.length > 0
      ? siblings.map(s => ({ student_id: s.student_id, name: s.name, first_name: s.first_name }))
      : [{ student_id: studentId, name: formData.studentName || 'Student', first_name: formData.studentName || 'Student' }]
  }), [resolvedParentId, lead, formData, siblings, studentId]);

  const handleCopy = async (text, type) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedItem(type);
      setTimeout(() => setCopiedItem(null), 2000);
    } catch (e) {
      console.error('Failed to copy', e);
    }
  };

  const handleEditLog = (item) => {
    if (!item) return;
    setEditingLogId(item.log_id);
    setFormData(prev => ({
      ...prev,
      status: item.status || 'Not Contacted',
      notes: item.notes || '',
      reminderDate: item.reminder_date ? new Date(item.reminder_date).toISOString().slice(0, 16) : '',
      contactedAt: item.contacted_at ? new Date(item.contacted_at).toISOString().slice(0, 16) : new Date().toISOString().slice(0, 16)
    }));
    setIsFloatingOpen(true);
  };

  const handleDeleteLog = async (logId) => {
    if (!logId) return;
    if (String(logId).startsWith('init-') || String(logId).startsWith('log-') || String(logId).startsWith('temp-')) {
      setOutreachHistory(prev => prev.filter(item => item.log_id !== logId));
      return;
    }
    if (!window.confirm('Delete this outreach log entry from history?')) return;
    try {
      await api.delete(`/leads/outreach-logs/${logId}`);
      setOutreachHistory(prev => prev.filter(item => item.log_id !== logId));
    } catch (err) {
      console.error('Failed to delete outreach log:', err);
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const contactTimeIso = formData.contactedAt
        ? new Date(formData.contactedAt).toISOString()
        : new Date().toISOString();

      const reminderIso = formData.reminderDate ? new Date(formData.reminderDate).toISOString() : null;

      // 1. If editing an existing stored outreach log in the database
      if (editingLogId && !String(editingLogId).startsWith('init-') && !String(editingLogId).startsWith('log-') && !String(editingLogId).startsWith('temp-')) {
        const payload = {
          status: formData.status,
          notes: formData.notes.trim(),
          reminder_date: reminderIso,
          contacted_at: contactTimeIso
        };

        let updatedEntry = null;
        try {
          const res = await api.put(`/leads/outreach-logs/${editingLogId}`, payload);
          if (res?.data) updatedEntry = res.data;
        } catch (err) {
          console.error('Failed to update outreach log via API:', err);
        }

        const finalEntry = updatedEntry || {
          log_id: editingLogId,
          ...payload,
          updated_by_name: user?.admin_name || user?.name || 'Staff'
        };

        setOutreachHistory(prev => prev.map(l => (l.log_id === editingLogId ? { ...l, ...finalEntry } : l)));

        // If this entry was the most recent, synchronize meta and previous note
        if (outreachHistory[0]?.log_id === editingLogId) {
          setLeadMeta(prev => ({
            ...prev,
            updatedAt: contactTimeIso,
            updatedByName: finalEntry.updated_by_name || prev.updatedByName
          }));
          if (formData.notes.trim()) {
            setPreviousNote(formData.notes.trim());
          }
        }

        setEditingLogId(null);
        setIsFloatingOpen(false);
        return;
      }

      // 2. Otherwise, creating a new interaction log / lead overview update
      const noteToSave = formData.notes.trim() || previousNote || '';

      const payload = {
        id: lead?.id,
        lead_id: lead?.lead_id,
        student_id: studentId || undefined,
        campus_id: lead?.campus_id || lead?.campusId,
        student_name: formData.studentName || lead?.student_name || lead?.studentName,
        parent_name: formData.parentName || lead?.parent_name || lead?.parentName,
        parent_email: formData.parentEmail || lead?.parent_email || lead?.parentEmail,
        parent_phone: formData.parentPhone || lead?.parent_phone || lead?.parentPhone,
        status: formData.status,
        notes: noteToSave,
        reminder_date: reminderIso,
        archived: Boolean(lead?.archived),
        updated_at: contactTimeIso
      };

      const saved = await upsertLead(payload);
      if (saved) {
        if (Array.isArray(saved.outreach_history) && saved.outreach_history.length > 0) {
          setOutreachHistory(saved.outreach_history);
        } else {
          const newEntry = {
            log_id: `log-${Date.now()}`,
            status: payload.status,
            notes: noteToSave,
            reminder_date: payload.reminder_date,
            contacted_at: contactTimeIso,
            updated_by_name: saved.updated_by_name || user?.admin_name || user?.name || 'Staff'
          };
          setOutreachHistory(prev => [newEntry, ...prev]);
        }

        if (noteToSave) {
          setPreviousNote(noteToSave);
        }

        setLeadMeta({
          createdAt: saved.created_at || leadMeta.createdAt,
          updatedAt: saved.updated_at || contactTimeIso,
          updatedByName: saved.updated_by_name || user?.admin_name || user?.name || 'Staff'
        });

        setFormData(prev => ({
          ...prev,
          status: saved.status || prev.status,
          notes: '', // Fresh note for next outreach log
          reminderDate: saved.reminder_date ? new Date(saved.reminder_date).toISOString().slice(0, 16) : '',
          contactedAt: new Date().toISOString().slice(0, 16)
        }));
      }
      setEditingLogId(null);
      setIsFloatingOpen(false);
    } catch (err) {
      console.error('Failed to save engagement details:', err);
    } finally {
      setIsSaving(false);
    }
  };

  const displayedBeltEnrollments = useMemo(() => {
    if (selectedFilter === 'all') return beltEnrollments;
    return beltEnrollments.filter(b => b.student_id === selectedFilter);
  }, [beltEnrollments, selectedFilter]);

  const allAssignedCamps = useMemo(() => {
    const list = [
      ...campsOverview.live.map(c => ({ ...c, statusType: 'active' })),
      ...campsOverview.future.map(c => ({ ...c, statusType: 'upcoming' })),
      ...campsOverview.past.map(c => ({ ...c, statusType: 'completed' }))
    ];
    if (selectedFilter === 'all') return list;
    return list.filter(c => c.studentId === selectedFilter);
  }, [campsOverview.live, campsOverview.future, campsOverview.past, selectedFilter]);

  const displayedPartnershipClasses = useMemo(() => {
    if (selectedFilter === 'all') return partnershipClasses;
    return partnershipClasses.filter(p => p.student_id === selectedFilter);
  }, [partnershipClasses, selectedFilter]);

  const displayStudents = useMemo(() => {
    if (siblings && siblings.length > 0) {
      return siblings.map((sib, sIdx) => {
        let age = (sib.age !== undefined && sib.age !== null && sib.age !== '') ? sib.age : null;
        if (age === null) {
          const rawAge = formData.studentAge || lead?.student_age || lead?.studentAge;
          if (rawAge) {
            const parts = String(rawAge).split(',').map(s => s.trim()).filter(Boolean);
            age = parts[sIdx] || (parts.length === 1 && siblings.length === 1 ? parts[0] : null);
          }
        }
        return {
          id: sib.student_id || `sib-${sIdx}`,
          name: sib.name || 'Student',
          age: age
        };
      });
    }

    const rawNames = formData.studentName || lead?.student_name || lead?.studentName || '';
    const nameParts = rawNames.split(',').map(s => s.trim()).filter(Boolean);
    const rawAges = formData.studentAge || lead?.student_age || lead?.studentAge || '';
    const ageParts = String(rawAges).split(',').map(s => s.trim()).filter(Boolean);

    if (nameParts.length > 0) {
      return nameParts.map((name, idx) => ({
        id: `name-${idx}`,
        name,
        age: ageParts[idx] || (ageParts.length === 1 && nameParts.length === 1 ? ageParts[0] : null)
      }));
    }

    return [{
      id: 'default',
      name: 'Student Profile',
      age: ageParts[0] || null
    }];
  }, [siblings, formData.studentName, formData.studentAge, lead]);

  if (!lead) return null;

  const hasBasicLeadInfo = Boolean(
    formData.parentName || 
    formData.studentName || 
    lead?.parent_name || 
    lead?.parentName || 
    lead?.student_name || 
    lead?.studentName
  );

  if ((isLoadingLeads && !hasBasicLeadInfo) || (!hasBasicLeadInfo && isLoadingPrograms)) {
    return <LeadDetailSkeleton onBack={onBack} />;
  }

  const hasContactActivity = Boolean(
    outreachHistory.length > 0 ||
    leadMeta.updatedAt || 
    lead?.updated_at || 
    lead?.updatedAt || 
    leadMeta.updatedByName ||
    formData.status !== 'Not Contacted' || 
    previousNote ||
    formData.notes
  );

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-24 mt-2 font-sans">
      {/* Unified Top Navigation & Contact Header */}
      <div className="bg-white border border-slate-200/90 rounded-2xl shadow-2xs hover:border-slate-300 transition-all p-3.5 sm:p-4 flex flex-col lg:flex-row items-stretch lg:items-center gap-4">
        
        {/* Left: Back Button + Primary Contact */}
        <div className="flex items-center gap-3.5 flex-1 min-w-0">
          <button 
            onClick={onBack}
            className="w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200/80 text-slate-600 hover:text-slate-900 transition-all shrink-0 cursor-pointer shadow-2xs group self-center"
            title="Back to Parent Leads"
          >
            <ArrowLeft className="w-5 h-5 group-hover:-translate-x-0.5 transition-transform" />
          </button>

          <div className="min-w-0 flex-1 space-y-1.5">
            {/* Name + Status + Primary Badge */}
            <div className="flex items-center gap-2 flex-wrap min-w-0">
              <span className="text-base sm:text-lg font-extrabold text-slate-900 truncate" title={formData.parentName || formData.studentName || 'Parent Lead'}>
                {formData.parentName || 'Parent Lead'}
              </span>
              <span className="text-xs font-semibold text-slate-400">
                (Parent)
              </span>
              <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] sm:text-[11px] font-black uppercase tracking-wider border shadow-2xs ${getStatusBadgeStyle(formData.status)}`}>
                <span className={`w-2 h-2 rounded-full shrink-0 ${getStatusDotColor(formData.status)}`} />
                <span>{formData.status}</span>
              </span>
              <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-bold uppercase tracking-wider border border-slate-200/90 shadow-2xs">
                Primary
              </span>
            </div>

            {/* Student(s) with Age Row */}
            <div className="flex items-center gap-1.5 flex-wrap text-xs">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                Student{displayStudents && displayStudents.length > 1 ? 's' : ''}:
              </span>
              {displayStudents && displayStudents.length > 0 ? (
                displayStudents.map((st, idx) => (
                  <span key={st.id || idx} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-50/80 text-blue-700 font-bold border border-blue-200/80 text-xs shadow-2xs">
                    <span>{st.name}</span>
                    {st.age !== null && st.age !== undefined && st.age !== '' && (
                      <span className="text-[10px] font-semibold text-blue-600/80">({st.age} yrs)</span>
                    )}
                  </span>
                ))
              ) : (
                <span className="font-semibold text-slate-700">
                  {formData.studentName || 'Student'}
                </span>
              )}
            </div>

            {/* Contact Chips Row: Phone & Email */}
            <div className="flex items-center gap-2 flex-wrap text-xs">
              {/* Phone */}
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200/90 transition-colors shadow-2xs group">
                <Phone className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-600 shrink-0" />
                {formData.parentPhone ? (
                  <a href={`tel:${formData.parentPhone}`} className="font-semibold text-slate-800 hover:text-slate-900 transition-colors">
                    {formData.parentPhone}
                  </a>
                ) : (
                  <span className="text-slate-400 font-normal">No Phone</span>
                )}
                {formData.parentPhone && (
                  <button
                    type="button"
                    onClick={() => handleCopy(formData.parentPhone, 'phone')}
                    className="text-slate-300 hover:text-slate-600 p-0.5 transition-colors cursor-pointer ml-0.5"
                    title="Copy phone"
                  >
                    {copiedItem === 'phone' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                )}
              </div>

              {/* Email */}
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200/90 transition-colors shadow-2xs group">
                <Mail className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-600 shrink-0" />
                {formData.parentEmail ? (
                  <a href={`mailto:${formData.parentEmail}`} className="font-semibold text-slate-800 hover:text-slate-900 transition-colors truncate max-w-[200px]" title={formData.parentEmail}>
                    {formData.parentEmail}
                  </a>
                ) : (
                  <span className="text-slate-400 font-normal">No Email</span>
                )}
                {formData.parentEmail && (
                  <button
                    type="button"
                    onClick={() => handleCopy(formData.parentEmail, 'email')}
                    className="text-slate-300 hover:text-slate-600 p-0.5 transition-colors cursor-pointer ml-0.5"
                    title="Copy email"
                  >
                    {copiedItem === 'email' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Divider: Vertical on desktop, Horizontal on mobile */}
        <div className="hidden lg:block w-px self-stretch bg-slate-200 my-0.5" />
        <div className="block lg:hidden h-px w-full bg-slate-200/80" />

        {/* Right: Secondary Contact */}
        <div className="flex items-center gap-3.5 flex-1 min-w-0">
          <div className="min-w-0 flex-1 space-y-1.5">
            {/* Top Row: Name + Parent Label + Badge */}
            <div className="flex items-center gap-2 flex-wrap min-w-0">
              {secondaryContact.name ? (
                <>
                  <span className="text-base sm:text-lg font-extrabold text-slate-900 truncate" title={secondaryContact.name}>
                    {secondaryContact.name}
                  </span>
                  <span className="text-xs font-semibold text-slate-400">
                    (Parent)
                  </span>
                </>
              ) : (
                <span className="text-sm sm:text-base font-semibold text-slate-400 italic">
                  No Secondary Parent
                </span>
              )}
              <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-bold uppercase tracking-wider border border-slate-200/90 shadow-2xs">
                Secondary
              </span>
            </div>

            {/* Subtitle / Role */}
            <div className="text-[11px] font-semibold text-slate-400 flex items-center gap-1.5">
              <span>{secondaryContact.name ? 'Secondary Parent / Guardian' : 'Secondary Contact Not Available'}</span>
            </div>

            {/* Contact Chips Row: Phone & Email */}
            <div className="flex items-center gap-2 flex-wrap text-xs">
              {/* Phone */}
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200/90 transition-colors shadow-2xs group">
                <Phone className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-600 shrink-0" />
                {secondaryContact.phone ? (
                  <a href={`tel:${secondaryContact.phone}`} className="font-semibold text-slate-800 hover:text-slate-900 transition-colors">
                    {secondaryContact.phone}
                  </a>
                ) : (
                  <span className="text-slate-400 font-normal">No Phone</span>
                )}
                {secondaryContact.phone && (
                  <button
                    type="button"
                    onClick={() => handleCopy(secondaryContact.phone, 'sec-phone')}
                    className="text-slate-300 hover:text-slate-600 p-0.5 transition-colors cursor-pointer ml-0.5"
                    title="Copy secondary phone"
                  >
                    {copiedItem === 'sec-phone' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                )}
              </div>

              {/* Email */}
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200/90 transition-colors shadow-2xs group">
                <Mail className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-600 shrink-0" />
                {secondaryContact.email ? (
                  <a href={`mailto:${secondaryContact.email}`} className="font-semibold text-slate-800 hover:text-slate-900 transition-colors truncate max-w-[200px]" title={secondaryContact.email}>
                    {secondaryContact.email}
                  </a>
                ) : (
                  <span className="text-slate-400 font-normal">No Email</span>
                )}
                {secondaryContact.email && (
                  <button
                    type="button"
                    onClick={() => handleCopy(secondaryContact.email, 'sec-email')}
                    className="text-slate-300 hover:text-slate-600 p-0.5 transition-colors cursor-pointer ml-0.5"
                    title="Copy secondary email"
                  >
                    {copiedItem === 'sec-email' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Lead Pipeline & Quick Action Ribbon */}
      <div className="bg-white border border-slate-150 rounded-2xl p-4 shadow-2xs flex flex-wrap items-center justify-between gap-4">
        {/* Left: Stage selector with status indicator */}
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-black uppercase tracking-wider text-slate-400">Pipeline Stage:</span>
            <div className="relative inline-flex items-center">
              <span className={`w-2.5 h-2.5 rounded-full absolute left-3 pointer-events-none ${getStatusDotColor(formData.status)}`} />
              <select
                value={formData.status}
                onChange={(e) => handleQuickStatusChange(e.target.value)}
                className="pl-8 pr-8 py-1.5 text-xs font-bold rounded-xl bg-slate-50 border border-slate-200 text-slate-800 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-[#1865F2]/20 focus:border-[#1865F2] cursor-pointer appearance-none"
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 pointer-events-none" />
            </div>
          </div>

          <div className="hidden sm:block h-5 w-px bg-slate-200" />

          {/* Quick Metrics / Status Tags */}
          <div className="flex items-center gap-2">
            {trials.length > 0 && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
                <Sparkles className="w-3 h-3 text-purple-500" />
                {trials.length} {trials.length === 1 ? 'Trial' : 'Trials'}
              </span>
            )}
            {availability?.available_days?.length > 0 && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <Clock className="w-3 h-3 text-emerald-600" />
                {availability.available_days.length} Days Avail
              </span>
            )}
            {internalNotes.length > 0 && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                <Shield className="w-3 h-3 text-slate-500" />
                {internalNotes.length} Staff Notes
              </span>
            )}
          </div>
        </div>

        {/* Right: Quick Action Buttons */}
        <div className="flex items-center gap-2 flex-wrap ml-auto">
          <button
            type="button"
            onClick={() => setIsTrialBookingOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-white bg-purple-600 hover:bg-purple-700 shadow-xs hover:shadow active:scale-95 transition-all cursor-pointer"
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Book Trial Class</span>
          </button>

          <button
            type="button"
            onClick={() => setIsEditingAvail(prev => !prev)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 shadow-2xs active:scale-95 transition-all cursor-pointer"
          >
            <Sliders className="w-3.5 h-3.5 text-slate-500" />
            <span>Availability</span>
          </button>
        </div>
      </div>

      {/* Main 2-Column Responsive Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column: Outreach History (Slightly wider for optimal readability) */}
        <div className="lg:col-span-5 space-y-6">

          {/* 3. Parent Outreach & Activity Timeline Card */}
          <Card className="border border-slate-150 bg-white shadow-2xs rounded-2xl p-5 space-y-4">
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-blue-50/90 border border-blue-100 flex items-center justify-center text-[#1865F2] shadow-2xs shrink-0">
                  <History className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-800 text-xs uppercase tracking-wider flex items-center gap-2">
                    Outreach History
                    {outreachHistory.length > 0 && (
                      <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200">
                        {outreachHistory.length} {outreachHistory.length === 1 ? 'event' : 'events'}
                      </span>
                    )}
                  </h4>
                  <p className="text-[10px] text-slate-400 font-medium">Activity timeline & contact attempts</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setEditingLogId(null);
                  setFormData(prev => ({
                    ...prev,
                    notes: '', // Fresh note for new entry
                    contactedAt: new Date().toISOString().slice(0, 16)
                  }));
                  setIsFloatingOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-white bg-[#1865F2] hover:bg-blue-600 shadow-xs hover:shadow-sm active:scale-95 transition-all cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Log Outreach</span>
              </button>
            </div>

            {isLoadingPrograms && outreachHistory.length === 0 ? (
              <div className="relative pl-7 py-2 space-y-4 max-h-[520px] overflow-hidden pr-2 animate-pulse">
                <div className="absolute left-[13px] top-3 bottom-4 w-0.5 bg-slate-200/80 rounded-full" />
                {[1, 2].map((i) => (
                  <div key={i} className="relative">
                    <div className="absolute -left-[27px] top-2 w-5 h-5 rounded-full bg-blue-200 border-2 border-white shadow-xs" />
                    <div className="rounded-xl p-3.5 space-y-2.5 border border-slate-200/80 bg-slate-50/50">
                      <div className="flex items-center justify-between">
                        <div className="h-5 w-24 bg-amber-100 rounded-full" />
                        <div className="h-3.5 w-20 bg-slate-200 rounded" />
                      </div>
                      <div className="h-3.5 w-32 bg-slate-200 rounded" />
                      <div className="h-10 w-full bg-slate-200/60 rounded-lg" />
                    </div>
                  </div>
                ))}
              </div>
            ) : hasContactActivity ? (
              <div className="relative pl-7 py-1 space-y-3.5 max-h-[520px] overflow-y-auto pr-2">
                {/* Continuous Vertical Timeline Spine Line */}
                <div className="absolute left-[13px] top-3 bottom-4 w-0.5 bg-slate-200/80 rounded-full pointer-events-none" />

                {outreachHistory.length > 0 ? (
                  outreachHistory.map((item, idx) => {
                    const isLatest = idx === 0;
                    return (
                      <div key={item.log_id || `log-${idx}`} className="relative group">
                        {/* Timeline Node Badge on spine */}
                        <div className={`absolute -left-[27px] top-2 w-5 h-5 rounded-full flex items-center justify-center border-2 shadow-xs z-10 transition-transform group-hover:scale-110 ${
                          isLatest 
                            ? 'bg-blue-500 border-white text-white ring-4 ring-blue-500/15' 
                            : 'bg-white border-slate-300 text-slate-400'
                        }`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${isLatest ? 'bg-white' : 'bg-slate-400'}`} />
                        </div>

                        {/* Event Content Card */}
                        <div className={`rounded-xl p-3.5 space-y-2 transition-all border ${
                          isLatest 
                            ? 'bg-blue-50/20 hover:bg-blue-50/30 border-blue-200/80 shadow-2xs' 
                            : 'bg-white hover:bg-slate-50/70 border-slate-200/70 shadow-2xs'
                        }`}>
                          {/* Card Header: Status + Badge + Date + Delete */}
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border shadow-2xs ${getStatusBadgeStyle(item.status)}`}>
                                <span className={`w-1.5 h-1.5 rounded-full ${getStatusDotColor(item.status)}`} />
                                <span>{item.status}</span>
                              </span>
                              {isLatest && (
                                <span className="text-[9px] font-bold text-[#1865F2] bg-blue-50 px-1.5 py-0.5 rounded border border-blue-200/60 uppercase tracking-wider">
                                  Latest
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-1">
                              <span className="text-[11px] font-medium text-slate-400">
                                {formatDateTime(item.contacted_at) || 'Recent'}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleEditLog(item)}
                                className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-[#1865F2] p-1 rounded-md hover:bg-slate-100 transition-all cursor-pointer"
                                title="Edit this entry"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteLog(item.log_id)}
                                className="opacity-0 group-hover:opacity-100 text-slate-300 hover:text-rose-500 p-1 rounded-md hover:bg-slate-100 transition-all cursor-pointer"
                                title="Delete entry"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          {/* Staff attribution */}
                          {item.updated_by_name && (
                            <div className="flex items-center gap-1.5 text-xs text-slate-500">
                              <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              <span>
                                Contacted by <strong className="text-slate-700 font-semibold">{item.updated_by_name}</strong>
                              </span>
                            </div>
                          )}

                          {/* Note body */}
                          {item.notes && (
                            <div className="text-xs text-slate-700 font-normal leading-relaxed bg-slate-50/80 rounded-lg p-2.5 border border-slate-200/60 whitespace-pre-line">
                              {item.notes}
                            </div>
                          )}

                          {/* Follow-up reminder */}
                          {item.reminder_date && (
                            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-700 bg-amber-50/80 border border-amber-200/70 rounded-md px-2 py-0.5 w-fit">
                              <Calendar className="w-3 h-3 text-amber-500" />
                              <span>Follow-up: {formatDateTime(item.reminder_date)}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })
                ) : (
                  /* Fallback if outreachHistory array is empty but lead has updated activity */
                  <div className="relative group">
                    <div className="absolute -left-[27px] top-2 w-5 h-5 rounded-full flex items-center justify-center border-2 border-white shadow-xs z-10 bg-blue-500 text-white ring-4 ring-blue-500/15">
                      <span className="w-1.5 h-1.5 rounded-full bg-white" />
                    </div>
                    <div className="rounded-xl p-3.5 space-y-2 border bg-blue-50/20 border-blue-200/80 shadow-2xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border shadow-2xs ${getStatusBadgeStyle(formData.status)}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${getStatusDotColor(formData.status)}`} />
                          <span>{formData.status}</span>
                        </span>
                        <span className="text-[11px] font-medium text-slate-400">
                          {formatDateTime(leadMeta.updatedAt || lead?.updated_at || lead?.updatedAt) || formatDateTime(leadMeta.createdAt || lead?.created_at || lead?.createdAt) || 'Recent'}
                        </span>
                      </div>
                      {leadMeta.updatedByName && (
                        <div className="flex items-center gap-1.5 text-xs text-slate-500">
                          <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>
                            Contacted by <strong className="text-slate-700 font-semibold">{leadMeta.updatedByName}</strong>
                          </span>
                        </div>
                      )}
                      {(formData.notes || previousNote) && (
                        <div className="text-xs text-slate-700 font-normal leading-relaxed bg-slate-50/80 rounded-lg p-2.5 border border-slate-200/60 whitespace-pre-line">
                          {formData.notes || previousNote}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Lead Created Milestone */}
                <div className="relative group pt-1">
                  <div className="absolute -left-[27px] top-2.5 w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center border-2 border-white shadow-xs ring-4 ring-emerald-500/15 z-10">
                    <Sparkles className="w-2.5 h-2.5" />
                  </div>
                  <div className="flex items-center justify-between text-xs py-2 px-3 rounded-xl bg-slate-50/80 border border-slate-200/70 text-slate-600">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-slate-700">Lead Record Added</span>
                    </div>
                    <span className="text-[11px] font-medium text-slate-400">
                      {formatDateTime(leadMeta.createdAt || lead?.created_at || lead?.createdAt) || 'Ingested'}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="py-8 text-center text-slate-400 space-y-2">
                <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 mx-auto">
                  <Clock className="w-5 h-5" />
                </div>
                <p className="text-xs font-bold text-slate-600">No Outreach Logged Yet</p>
                <p className="text-[11px] text-slate-400 max-w-[220px] mx-auto">
                  Tap '+ Log Outreach' to record interactions, phone calls, and notes.
                </p>
              </div>
            )}
          </Card>

          {/* Confidential Staff Internal Notes Card */}
          <Card className="border border-slate-150 bg-white shadow-2xs rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600 shadow-2xs shrink-0">
                  <Shield className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-800 text-xs uppercase tracking-wider flex items-center gap-2">
                    Staff Internal Notes
                    {internalNotes.length > 0 && (
                      <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200">
                        {internalNotes.length}
                      </span>
                    )}
                  </h4>
                  <p className="text-[10px] text-amber-700 font-medium">Confidential • Never visible to parents</p>
                </div>
              </div>
            </div>

            {/* Note Entry Form */}
            <form onSubmit={handleSaveInternalNote} className="space-y-2.5">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold text-slate-500 shrink-0">Category:</span>
                <select
                  value={internalNoteCategory}
                  onChange={(e) => setInternalNoteCategory(e.target.value)}
                  className="px-2.5 py-1 text-xs font-bold rounded-lg bg-slate-50 border border-slate-200 text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-500"
                >
                  <option value="General">General</option>
                  <option value="Call">Call Log</option>
                  <option value="Trial Observation">Trial Observation</option>
                  <option value="Enrollment">Enrollment</option>
                  <option value="Financial">Financial / Pricing</option>
                </select>
              </div>

              <textarea
                rows={2}
                value={newInternalNote}
                onChange={(e) => setNewInternalNote(e.target.value)}
                placeholder="Type confidential internal note..."
                className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1865F2]/20 focus:border-[#1865F2] resize-none"
              />

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={isSavingNote || !newInternalNote.trim()}
                  className="px-3.5 py-1.5 rounded-xl text-xs font-bold text-white bg-slate-800 hover:bg-slate-900 disabled:opacity-50 transition-all cursor-pointer shadow-2xs active:scale-95"
                >
                  {isSavingNote ? 'Saving...' : 'Add Confidential Note'}
                </button>
              </div>
            </form>

            {/* Notes List */}
            {internalNotes.length === 0 ? (
              <p className="text-center py-4 text-xs text-slate-400">
                No internal notes recorded yet.
              </p>
            ) : (
              <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-1">
                {internalNotes.map((note) => {
                  let badgeStyle = 'bg-slate-100 text-slate-700 border-slate-200';
                  if (note.category === 'Call') badgeStyle = 'bg-blue-50 text-blue-700 border-blue-200';
                  else if (note.category === 'Trial Observation') badgeStyle = 'bg-purple-50 text-purple-700 border-purple-200';
                  else if (note.category === 'Enrollment') badgeStyle = 'bg-emerald-50 text-emerald-700 border-emerald-200';
                  else if (note.category === 'Financial') badgeStyle = 'bg-amber-50 text-amber-700 border-amber-200';

                  return (
                    <div key={note.note_id || note.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${badgeStyle}`}>
                          {note.category || 'General'}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {formatDateTime(note.created_at || note.createdAt)}
                        </span>
                      </div>
                      <p className="text-slate-800 font-medium whitespace-pre-wrap leading-relaxed">
                        {note.content}
                      </p>
                      {note.author_name && (
                        <p className="text-[10px] text-slate-400 font-semibold text-right">
                          — {note.author_name}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </Card>

          {/* Email Communications History Card */}
          <Card className="border border-slate-150 bg-white shadow-2xs rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-[#1865F2] shadow-2xs shrink-0">
                  <Mail className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-800 text-xs uppercase tracking-wider flex items-center gap-2">
                    Email Communications
                    {communications.length > 0 && (
                      <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200">
                        {communications.length}
                      </span>
                    )}
                  </h4>
                  <p className="text-[10px] text-slate-400 font-medium">Outgoing emails & deliverability</p>
                </div>
              </div>

            </div>

            {communications.length === 0 ? (
              <p className="text-center py-4 text-xs text-slate-400">
                No emails recorded for this lead yet.
              </p>
            ) : (
              <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-1">
                {communications.map((comm) => (
                  <div key={comm.communication_id || comm.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 space-y-1 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-800 truncate max-w-[200px]" title={comm.subject}>
                        {comm.subject}
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200">
                        {comm.status || 'Sent'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-slate-400">
                      <span>Template: {comm.template_type?.replace(/_/g, ' ') || 'Custom'}</span>
                      <span>{formatDateTime(comm.sent_at || comm.created_at)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* Right Column: Assigned Belt Classes, Assigned Camps, and Assigned Partnerships */}
        <div className="lg:col-span-7 space-y-6">

          {/* Trial Classes & Structured Evaluations */}
          <div className="space-y-3">
            <div className="flex items-center justify-between px-1.5">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-purple-600" />
                <h4 className="font-black text-slate-700 text-xs uppercase tracking-wider">
                  Trial Classes & Structured Evaluations {trials.length > 0 && `(${trials.length})`}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setIsTrialBookingOpen(true)}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-purple-600 hover:text-purple-700 bg-purple-50 hover:bg-purple-100 border border-purple-200 px-2.5 py-1 rounded-lg transition-all shadow-2xs active:scale-95 cursor-pointer"
              >
                <Plus className="w-3 h-3" />
                <span>Book Trial</span>
              </button>
            </div>

            {trials.length === 0 ? (
              <div className="bg-white border border-slate-150 rounded-2xl p-6 text-center shadow-2xs space-y-3">
                <div className="w-10 h-10 rounded-full bg-purple-50 border border-purple-100 flex items-center justify-center text-purple-600 mx-auto">
                  <Calendar className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-bold text-slate-700">No Trial Class Scheduled Yet</p>
                  <p className="text-[11px] text-slate-400 max-w-sm mx-auto">
                    Schedule a free trial class for this student to trigger the automated 3-day pre-trial reminder call task and calendar invite.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsTrialBookingOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white bg-purple-600 hover:bg-purple-700 shadow-xs transition-all active:scale-95 cursor-pointer"
                >
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Schedule Free Trial Class</span>
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {trials.map((t) => {
                  const preCall = t.pre_trial_call;
                  const feedback = t.feedback;
                  const isPreCallDone = Boolean(preCall?.completed);
                  const isFeedbackDone = Boolean(feedback?.overall_rating || feedback?.id);

                  let statusBadgeClass = 'bg-amber-50 text-amber-800 border-amber-200';
                  if (t.status === 'Attended') statusBadgeClass = 'bg-emerald-50 text-emerald-800 border-emerald-200';
                  else if (t.status === 'No-Show') statusBadgeClass = 'bg-rose-50 text-rose-800 border-rose-200';
                  else if (t.status === 'Cancelled') statusBadgeClass = 'bg-slate-100 text-slate-600 border-slate-200';

                  return (
                    <div key={t.trial_id || t.id} className="bg-white border border-slate-150 rounded-2xl p-5 shadow-2xs space-y-4">
                      {/* Top Row: Program, Date, Status */}
                      <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
                        <div>
                          <div className="flex items-center gap-2">
                            <h5 className="font-bold text-slate-900 text-sm">
                              {t.program_name || 'Belt Program Trial'}
                            </h5>
                            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black border uppercase tracking-wider ${statusBadgeClass}`}>
                              {t.status || 'Scheduled'}
                            </span>
                          </div>
                          <div className="flex items-center gap-3 text-xs text-slate-500 font-medium mt-1">
                            <span className="flex items-center gap-1">
                              <Calendar className="w-3.5 h-3.5 text-slate-400" />
                              {t.trial_date}
                            </span>
                            {(t.start_time || t.end_time) && (
                              <span className="flex items-center gap-1">
                                <Clock className="w-3.5 h-3.5 text-slate-400" />
                                {t.start_time} - {t.end_time}
                              </span>
                            )}
                            {t.instructor_name && (
                              <span className="flex items-center gap-1">
                                <User className="w-3.5 h-3.5 text-slate-400" />
                                {t.instructor_name}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Attendance Toggle Buttons if Scheduled */}
                        {t.status === 'Scheduled' && (
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleMarkAttendance(t.trial_id, 'Attended')}
                              className="px-2.5 py-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors cursor-pointer"
                            >
                              Mark Attended
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMarkAttendance(t.trial_id, 'No-Show')}
                              className="px-2.5 py-1 text-[11px] font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors cursor-pointer"
                            >
                              No-Show
                            </button>
                          </div>
                        )}
                      </div>

                      {/* 3-Day Pre-Trial Prep Call Block */}
                      <div className="rounded-xl p-3.5 bg-slate-50/70 border border-slate-200/80 space-y-2">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <PhoneCall className={`w-4 h-4 ${isPreCallDone ? 'text-emerald-600' : 'text-amber-500'}`} />
                            <span className="text-xs font-bold text-slate-800">
                              3-Day Pre-Trial Prep Call
                            </span>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                              isPreCallDone 
                                ? 'bg-emerald-100 text-emerald-800 border-emerald-200' 
                                : 'bg-amber-100 text-amber-800 border-amber-200'
                            }`}>
                              {isPreCallDone ? '✓ Completed' : 'Pending Call'}
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              setSelectedTrialForAction(t);
                              setIsPreTrialCallOpen(true);
                            }}
                            className="text-xs font-bold text-[#1865F2] hover:underline cursor-pointer"
                          >
                            {isPreCallDone ? 'Edit / View Call' : '+ Log Pre-Trial Call'}
                          </button>
                        </div>

                        {isPreCallDone && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs pt-1">
                            <div>
                              <span className="text-slate-400 font-medium">Interests: </span>
                              <span className="text-slate-700 font-semibold">{preCall.student_interests || 'N/A'}</span>
                            </div>
                            <div>
                              <span className="text-slate-400 font-medium">Experience: </span>
                              <span className="text-slate-700 font-semibold">{preCall.prior_coding_experience || 'None'}</span>
                            </div>
                            {preCall.parent_learning_goals && (
                              <div className="sm:col-span-2">
                                <span className="text-slate-400 font-medium">Goals: </span>
                                <span className="text-slate-700">{preCall.parent_learning_goals}</span>
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Post-Trial Evaluation & Feedback Block */}
                      <div className="rounded-xl p-3.5 bg-slate-50/70 border border-slate-200/80 space-y-2">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Award className={`w-4 h-4 ${isFeedbackDone ? 'text-purple-600' : 'text-slate-400'}`} />
                            <span className="text-xs font-bold text-slate-800">
                              Post-Trial Evaluation & Feedback
                            </span>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                              isFeedbackDone 
                                ? 'bg-purple-100 text-purple-800 border-purple-200' 
                                : 'bg-slate-100 text-slate-600 border-slate-200'
                            }`}>
                              {isFeedbackDone ? '✓ Evaluated' : 'Evaluation Pending'}
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              setSelectedTrialForAction(t);
                              setIsTrialFeedbackOpen(true);
                            }}
                            className="text-xs font-bold text-purple-600 hover:underline cursor-pointer"
                          >
                            {isFeedbackDone ? 'Edit Feedback' : '+ Evaluate Trial'}
                          </button>
                        </div>

                        {isFeedbackDone ? (
                          <div className="space-y-2 pt-1 text-xs">
                            <div className="flex items-center gap-3">
                              <div className="flex items-center text-amber-500">
                                {[1, 2, 3, 4, 5].map((star) => (
                                  <Star
                                    key={star}
                                    className={`w-3.5 h-3.5 ${star <= (feedback.overall_rating || 5) ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`}
                                  />
                                ))}
                                <span className="ml-1 text-[11px] font-bold text-slate-700">({feedback.overall_rating || 5}/5)</span>
                              </div>
                              <span className="text-slate-400">•</span>
                              <span className="font-semibold text-slate-700">
                                Fit: <span className="text-purple-700">{feedback.best_class_fit || 'Junior Belt'}</span>
                              </span>
                              <span className="text-slate-400">•</span>
                              <span className="font-semibold text-slate-700">
                                Outcome: <span className="text-emerald-700">{feedback.outcome || 'Recommend enrollment'}</span>
                              </span>
                            </div>

                            {feedback.trial_summary && (
                              <p className="text-slate-600 italic bg-white p-2.5 rounded-lg border border-slate-200/60 text-[11px]">
                                "{feedback.trial_summary}"
                              </p>
                            )}
                          </div>
                        ) : (
                          <p className="text-[11px] text-slate-400">
                            Instructor has not logged post-trial evaluation yet. Tap '+ Evaluate Trial' after the class to record rating and best class fit.
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Family Availability & Scheduling Constraints */}
          <div className="space-y-3">
            <div className="flex items-center justify-between px-1.5">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-emerald-600" />
                <h4 className="font-black text-slate-700 text-xs uppercase tracking-wider">
                  Family Availability & Scheduling Constraints
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setIsEditingAvail(prev => !prev)}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-600 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-lg transition-all shadow-2xs active:scale-95 cursor-pointer"
              >
                <Pencil className="w-3 h-3" />
                <span>{isEditingAvail ? 'Close Editor' : 'Edit Availability'}</span>
              </button>
            </div>

            <div className="bg-white border border-slate-150 rounded-2xl p-5 shadow-2xs space-y-4">
              {isEditingAvail ? (
                <form onSubmit={handleSaveAvailability} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-2">
                      Available Days of the Week:
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map((day) => {
                        const isSelected = availDays.includes(day);
                        return (
                          <button
                            key={day}
                            type="button"
                            onClick={() => toggleAvailDay(day)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                              isSelected
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-300 ring-2 ring-emerald-400/20 shadow-2xs'
                                : 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            {day.slice(0, 3)}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Preferred Time Slots:
                      </label>
                      <input
                        type="text"
                        value={availPreferredSlots}
                        onChange={(e) => setAvailPreferredSlots(e.target.value)}
                        placeholder="e.g. 4:30 PM - 6:30 PM, Saturdays 10 AM"
                        className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1865F2]/20 focus:border-[#1865F2]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Scheduling Conflicts / Constraints:
                      </label>
                      <input
                        type="text"
                        value={availConstraints}
                        onChange={(e) => setAvailConstraints(e.target.value)}
                        placeholder="e.g. Soccer on Wednesdays, Gymnastics on Fri"
                        className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1865F2]/20 focus:border-[#1865F2]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Additional Notes:
                    </label>
                    <textarea
                      rows={2}
                      value={availNotes}
                      onChange={(e) => setAvailNotes(e.target.value)}
                      placeholder="e.g. Prefers Bothell campus if Saturday, Sammamish if weekday"
                      className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1865F2]/20 focus:border-[#1865F2] resize-none"
                    />
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => setIsEditingAvail(false)}
                      className="px-3 py-1.5 text-xs font-bold text-slate-500 hover:text-slate-800"
                    >
                      Cancel
                    </button>
                    <Button
                      type="submit"
                      variant="primary"
                      disabled={isSavingAvail}
                      className="px-4 py-1.5 text-xs font-bold"
                    >
                      {isSavingAvail ? 'Saving...' : 'Save Availability'}
                    </Button>
                  </div>
                </form>
              ) : (
                <div className="space-y-3">
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block mb-2">Available Days</span>
                    <div className="flex flex-wrap gap-1.5">
                      {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map((day) => {
                        const isAvailable = (availability?.available_days || availDays || []).includes(day);
                        return (
                          <span
                            key={day}
                            className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${
                              isAvailable
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                : 'bg-slate-50 text-slate-300 border-slate-200/50'
                            }`}
                          >
                            {day.slice(0, 3)}
                          </span>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-1">
                    <div className="rounded-xl p-3 bg-slate-50/80 border border-slate-200/70">
                      <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">Preferred Slots</span>
                      <p className="font-semibold text-slate-800 mt-0.5">
                        {availability?.preferred_time_slots || availPreferredSlots || 'Not specified'}
                      </p>
                    </div>
                    <div className="rounded-xl p-3 bg-slate-50/80 border border-slate-200/70">
                      <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">Constraints / Conflicts</span>
                      <p className="font-semibold text-slate-800 mt-0.5">
                        {availability?.scheduling_constraints || availConstraints || 'None noted'}
                      </p>
                    </div>
                  </div>

                  {(availability?.additional_notes || availNotes) && (
                    <div className="rounded-xl p-3 bg-slate-50/80 border border-slate-200/70 text-xs">
                      <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">Scheduling Notes</span>
                      <p className="font-medium text-slate-700 mt-0.5">
                        {availability?.additional_notes || availNotes}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* 1. Assigned Belt Classes Section (Exact match to Screenshot 1 & 2) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between px-1.5">
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-purple-600" />
                <h4 className="font-black text-slate-700 text-xs uppercase tracking-wider">
                  Assigned Belt Classes {displayedBeltEnrollments.length > 0 && `(${displayedBeltEnrollments.length})`}
                </h4>
              </div>
            </div>

            <div className="bg-white border border-slate-150 rounded-2xl overflow-hidden shadow-2xs">
              {isLoadingPrograms ? (
                <div className="p-4 space-y-3 animate-pulse">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                    <div className="h-3 w-16 bg-slate-200 rounded" />
                    <div className="h-3 w-24 bg-slate-200 rounded" />
                    <div className="h-3 w-20 bg-slate-200 rounded" />
                    <div className="h-3 w-28 bg-slate-200 rounded" />
                    <div className="h-3 w-14 bg-slate-200 rounded ml-auto" />
                  </div>
                  {[1, 2].map((i) => (
                    <div key={i} className="flex items-center justify-between py-2.5 border-b border-slate-50 last:border-b-0">
                      <div className="h-4 w-20 bg-slate-100 rounded" />
                      <div className="h-4 w-28 bg-slate-100 rounded" />
                      <div className="h-4 w-20 bg-purple-50 rounded" />
                      <div className="h-4 w-28 bg-slate-100 rounded" />
                      <div className="h-5 w-16 bg-emerald-50 rounded-full ml-auto" />
                    </div>
                  ))}
                </div>
              ) : displayedBeltEnrollments.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50/50">
                        {siblings.length > 1 && (
                          <th className="py-3 px-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">Student</th>
                        )}
                        <th className="py-3 px-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">Belt Class</th>
                        <th className="py-3 px-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">Belt Level</th>
                        <th className="py-3 px-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">Weekly Schedule</th>
                        <th className="py-3 px-4 text-[10px] font-black text-slate-400 uppercase tracking-wider text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {displayedBeltEnrollments.map((enrollment, bIdx) => {
                        const bClass = enrollment.belt_class || {};
                        const beltColor = bClass.belt_color || 'Belt';
                        const className = bClass.class_name || 'Belt Class';
                        const classDay = bClass.class_day || '';
                        const timeRange = bClass.start_time && bClass.end_time ? `${bClass.start_time} - ${bClass.end_time}` : '';
                        const isClassActive = enrollment.status === 'active' || bClass.is_active;

                        return (
                          <tr key={`${enrollment.enrollment_id || enrollment.class_id || 'belt'}_${enrollment.student_id || ''}_${bIdx}`} className="hover:bg-purple-50/30 transition-colors group">
                            {siblings.length > 1 && (
                              <td className="py-4 px-4 align-middle">
                                {(() => {
                                  const match = displayStudents.find(s => 
                                    (enrollment.student_id && s.id === enrollment.student_id) || 
                                    (s.name && enrollment.student_name && s.name.toLowerCase() === enrollment.student_name.toLowerCase())
                                  );
                                  const studentAge = enrollment.student_age || match?.age;
                                  return (
                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold bg-blue-50 text-blue-700 border border-blue-100 shadow-2xs whitespace-nowrap">
                                      <User className="w-3.5 h-3.5 text-blue-500" />
                                      <span>{enrollment.student_name || 'Student'}</span>
                                      {studentAge !== undefined && studentAge !== null && studentAge !== '' && (
                                        <span className="text-[10px] font-normal text-blue-600/80">({studentAge} yrs)</span>
                                      )}
                                    </span>
                                  );
                                })()}
                              </td>
                            )}
                            <td className="py-4 px-4 align-middle">
                              <div className="min-w-0">
                                <p className="text-sm font-bold text-slate-800 leading-tight truncate">{className}</p>
                                {enrollment.enrolled_at && (
                                  <p className="text-[10px] text-slate-400 mt-0.5 font-medium">
                                    Enrolled: {new Date(enrollment.enrolled_at).toLocaleDateString()}
                                  </p>
                                )}
                              </div>
                            </td>
                            <td className="py-4 px-4 align-middle">
                              <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-black uppercase tracking-wider border shadow-2xs ${getBeltColorBadgeStyle(beltColor)}`}>
                                <Award className="w-3.5 h-3.5" />
                                {beltColor.toUpperCase()}
                              </span>
                            </td>
                            <td className="py-4 px-4 align-middle">
                              <div className="text-xs text-slate-600 font-semibold space-y-0.5">
                                {classDay && (
                                  <div className="flex items-center gap-1.5 text-slate-700 font-bold">
                                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                                    <span>{classDay}</span>
                                  </div>
                                )}
                                {timeRange && (
                                  <div className="flex items-center gap-1.5 text-slate-500">
                                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                                    <span>{timeRange}</span>
                                  </div>
                                )}
                              </div>
                            </td>
                            <td className="py-4 px-4 align-middle text-right">
                              <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider shadow-2xs border ${
                                isClassActive
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200/60'
                                  : 'bg-slate-50 text-slate-500 border-slate-200'
                              }`}>
                                <span className={`w-1.5 h-1.5 rounded-full ${isClassActive ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`} />
                                {enrollment.status ? enrollment.status.toUpperCase() : isClassActive ? 'ACTIVE' : 'INACTIVE'}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="text-center py-6 px-4 bg-slate-50/40">
                  <Award className="w-8 h-8 text-slate-300 mx-auto mb-1.5" />
                  <p className="text-xs font-bold text-slate-500">No Belt Classes Assigned</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {siblings.length > 1
                      ? 'No belt program classes found for the selected students.'
                      : 'This student is currently not enrolled in any belt program classes.'}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* 2. Assigned Camps Section (Unified Single Table) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between px-1.5">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[#1865F2]" />
                <h4 className="font-black text-slate-700 text-xs uppercase tracking-wider">
                  Assigned Camps {allAssignedCamps.length > 0 && `(${allAssignedCamps.length})`}
                </h4>
              </div>
            </div>

            <div className="bg-white border border-slate-150 rounded-2xl overflow-hidden shadow-2xs">
              {isLoadingPrograms ? (
                <div className="p-4 space-y-3 animate-pulse">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                    <div className="h-3 w-16 bg-slate-200 rounded" />
                    <div className="h-3 w-32 bg-slate-200 rounded" />
                    <div className="h-3 w-28 bg-slate-200 rounded" />
                    <div className="h-3 w-16 bg-slate-200 rounded ml-auto" />
                  </div>
                  {[1, 2].map((i) => (
                    <div key={i} className="flex items-center justify-between py-2.5 border-b border-slate-50 last:border-b-0">
                      <div className="h-4 w-24 bg-blue-50 rounded" />
                      <div className="h-4 w-32 bg-slate-100 rounded" />
                      <div className="h-4 w-28 bg-slate-100 rounded" />
                      <div className="h-5 w-16 bg-emerald-50 rounded-full ml-auto" />
                    </div>
                  ))}
                </div>
              ) : allAssignedCamps.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50/50">
                        {siblings.length > 1 && (
                          <th className="py-3 px-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">Student</th>
                        )}
                        <th className="py-3 px-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">Camp Assignment</th>
                        <th className="py-3 px-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">Duration Schedule</th>
                        <th className="py-3 px-4 text-[10px] font-black text-slate-400 uppercase tracking-wider text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {allAssignedCamps.map((sClass, sIdx) => {
                        const status = sClass.statusType;
                        return (
                          <tr key={`${sClass.id || sClass.campId || 'camp'}_${sClass.studentId || sClass.student_id || ''}_${sIdx}`} className="hover:bg-slate-50/50 transition-colors group">
                            {siblings.length > 1 && (
                              <td className="py-4 px-4 align-middle">
                                {(() => {
                                  const match = displayStudents.find(s => 
                                    (sClass.studentId && s.id === sClass.studentId) || 
                                    (s.name && sClass.studentName && s.name.toLowerCase() === sClass.studentName.toLowerCase())
                                  );
                                  const studentAge = sClass.studentAge || match?.age;
                                  return (
                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold bg-blue-50 text-blue-700 border border-blue-100 shadow-2xs whitespace-nowrap">
                                      <User className="w-3.5 h-3.5 text-blue-500" />
                                      <span>{sClass.studentName || 'Student'}</span>
                                      {studentAge !== undefined && studentAge !== null && studentAge !== '' && (
                                        <span className="text-[10px] font-normal text-blue-600/80">({studentAge} yrs)</span>
                                      )}
                                    </span>
                                  );
                                })()}
                              </td>
                            )}
                            <td className="py-4 px-4 align-middle">
                              <div className="min-w-0 space-y-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <p className="text-sm font-bold text-slate-800 leading-tight">{sClass.name}</p>
                                  {sClass.bestStudent && (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-gradient-to-r from-amber-100 via-amber-200 to-amber-100 text-amber-900 border border-amber-300 shadow-2xs">
                                      <Sparkles className="w-3 h-3 text-amber-600 fill-amber-500 animate-pulse" />
                                      {sClass.bestTitle || 'Best Student'}
                                    </span>
                                  )}
                                </div>

                                {sClass.badges && sClass.badges.length > 0 && (
                                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                                    {sClass.badges.map((badge, bIdx) => (
                                      <span
                                        key={bIdx}
                                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200/80 shadow-2xs"
                                      >
                                        <Award className="w-3 h-3 text-amber-500" />
                                        {badge}
                                      </span>
                                    ))}
                                  </div>
                                )}

                                {sClass.teacherComment && (
                                  <p className="text-[11px] text-slate-600 font-medium italic mt-1 bg-slate-50/80 p-2 rounded-lg border border-slate-150 line-clamp-2">
                                    <span className="font-bold text-amber-600 not-italic mr-1">Quote:</span>
                                    "{sClass.teacherComment}"
                                  </p>
                                )}
                              </div>
                            </td>
                            <td className="py-4 px-4 align-middle text-xs text-slate-600 font-semibold">
                              {formatDateRange(sClass.startDate || sClass.weekStartDate, sClass.endDate)}
                            </td>
                            <td className="py-4 px-4 align-middle text-right">
                              {status === 'active' ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider shadow-2xs border bg-emerald-50 text-emerald-700 border-emerald-200/60">
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                  ACTIVE
                                </span>
                              ) : status === 'upcoming' ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider shadow-2xs border bg-amber-50 text-amber-700 border-amber-200/60">
                                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                                  UPCOMING
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider shadow-2xs border bg-slate-100 text-slate-600 border-slate-200">
                                  <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                                  COMPLETED
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="text-center py-6 px-4 bg-slate-50/40">
                  <BookOpen className="w-8 h-8 text-slate-300 mx-auto mb-1.5" />
                  <p className="text-xs font-bold text-slate-500">No Camps Assigned</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {siblings.length > 1
                      ? 'No camp sessions found for the selected students.'
                      : "This student hasn't been assigned to any camp sessions yet."}
                  </p>
                  {displayedBeltEnrollments.length > 0 && (
                    <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 bg-purple-50 border border-purple-100 rounded-xl text-purple-700 text-xs font-bold shadow-2xs">
                      <Award className="w-3.5 h-3.5 text-purple-600" />
                      <span>Active enrollment found in Belt Program shown above</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* 3. Assigned Partnership Classes Section */}
          <div className="space-y-3">
            <div className="flex items-center justify-between px-1.5">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-indigo-600" />
                <h4 className="font-black text-slate-700 text-xs uppercase tracking-wider">
                  Assigned Partnership Classes {displayedPartnershipClasses.length > 0 && `(${displayedPartnershipClasses.length})`}
                </h4>
              </div>
            </div>

            <div className="bg-white border border-slate-150 rounded-2xl overflow-hidden shadow-2xs">
              {isLoadingPrograms ? (
                <div className="p-4 space-y-3 animate-pulse">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                    <div className="h-3 w-16 bg-slate-200 rounded" />
                    <div className="h-3 w-32 bg-slate-200 rounded" />
                    <div className="h-3 w-24 bg-slate-200 rounded" />
                    <div className="h-3 w-28 bg-slate-200 rounded" />
                    <div className="h-3 w-16 bg-slate-200 rounded ml-auto" />
                  </div>
                  {[1, 2].map((i) => (
                    <div key={i} className="flex items-center justify-between py-2.5 border-b border-slate-50 last:border-b-0">
                      <div className="h-4 w-20 bg-slate-100 rounded" />
                      <div className="h-4 w-28 bg-slate-100 rounded" />
                      <div className="h-4 w-24 bg-indigo-50 rounded" />
                      <div className="h-4 w-28 bg-slate-100 rounded" />
                      <div className="h-5 w-16 bg-emerald-50 rounded-full ml-auto" />
                    </div>
                  ))}
                </div>
              ) : displayedPartnershipClasses.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50/50">
                        {siblings.length > 1 && (
                          <th className="py-3 px-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">Student</th>
                        )}
                        <th className="py-3 px-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">Partnership / School</th>
                        <th className="py-3 px-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">Class Name</th>
                        <th className="py-3 px-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">Weekly Schedule</th>
                        <th className="py-3 px-4 text-[10px] font-black text-slate-400 uppercase tracking-wider text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {displayedPartnershipClasses.map((pClass, pIdx) => {
                        const schoolName = pClass.school_name || pClass.partner_school_name || 'Partner School';
                        const className = pClass.class_name || 'Partnership Class';
                        const classDay = pClass.class_day || '';
                        const timeRange = pClass.start_time && pClass.end_time ? `${pClass.start_time} - ${pClass.end_time}` : '';
                        const isClassActive = pClass.is_active !== false;

                        return (
                          <tr key={`${pClass.enrollment_id || pClass.class_id || pClass.id || 'partner'}_${pClass.student_id || ''}_${pIdx}`} className="hover:bg-indigo-50/30 transition-colors group">
                            {siblings.length > 1 && (
                              <td className="py-4 px-4 align-middle">
                                {(() => {
                                  const match = displayStudents.find(s => 
                                    (pClass.student_id && s.id === pClass.student_id) || 
                                    (s.name && pClass.student_name && s.name.toLowerCase() === pClass.student_name.toLowerCase())
                                  );
                                  const partnerAge = pClass.student_age || match?.age;
                                  return (
                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-100 shadow-2xs whitespace-nowrap">
                                      <User className="w-3.5 h-3.5 text-indigo-500" />
                                      <span>{pClass.student_name || 'Student'}</span>
                                      {partnerAge !== undefined && partnerAge !== null && partnerAge !== '' && (
                                        <span className="text-[10px] font-normal text-indigo-600/80">({partnerAge} yrs)</span>
                                      )}
                                    </span>
                                  );
                                })()}
                              </td>
                            )}
                            <td className="py-4 px-4 align-middle">
                              <div className="min-w-0">
                                <p className="text-sm font-bold text-slate-800 leading-tight truncate">{schoolName}</p>
                                {pClass.start_date && (
                                  <p className="text-[10px] text-slate-400 mt-0.5 font-medium">
                                    {formatDateRange(pClass.start_date, pClass.end_date)}
                                  </p>
                                )}
                              </div>
                            </td>
                            <td className="py-4 px-4 align-middle text-xs font-bold text-slate-700">
                              {className}
                            </td>
                            <td className="py-4 px-4 align-middle">
                              <div className="text-xs text-slate-600 font-semibold space-y-0.5">
                                {classDay && (
                                  <div className="flex items-center gap-1.5 text-slate-700 font-bold">
                                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                                    <span>{classDay}</span>
                                  </div>
                                )}
                                {timeRange && (
                                  <div className="flex items-center gap-1.5 text-slate-500">
                                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                                    <span>{timeRange}</span>
                                  </div>
                                )}
                              </div>
                            </td>
                            <td className="py-4 px-4 align-middle text-right">
                              <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider shadow-2xs border ${
                                isClassActive
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200/60'
                                  : 'bg-slate-50 text-slate-500 border-slate-200'
                              }`}>
                                <span className={`w-1.5 h-1.5 rounded-full ${isClassActive ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`} />
                                {isClassActive ? 'ACTIVE' : 'COMPLETED'}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="text-center py-6 px-4 bg-slate-50/40">
                  <Users className="w-8 h-8 text-slate-300 mx-auto mb-1.5" />
                  <p className="text-xs font-bold text-slate-500">No Partnership Classes Assigned</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {siblings.length > 1
                      ? 'No school partnership programs found for the selected students.'
                      : 'This student is currently not enrolled in any school partnership programs.'}
                  </p>
                </div>
              )}
            </div>
          </div>

        </div>
      </div>

      {/* Persistent Bottom Floating Action Button (FAB) */}
      <div className="fixed bottom-7 right-7 z-40">
        <button
          id="floating-fab-toggle"
          type="button"
          onClick={() => setIsFloatingOpen(prev => !prev)}
          className="relative group w-14 h-14 rounded-full bg-gradient-to-tr from-[#1865F2] via-[#216cfb] to-[#3b82f6] text-white flex items-center justify-center shadow-[0_10px_25px_-4px_rgba(24,101,242,0.5),0_4px_12px_rgba(24,101,242,0.3)] hover:shadow-[0_16px_36px_-4px_rgba(24,101,242,0.65),0_8px_16px_rgba(24,101,242,0.35)] hover:scale-110 active:scale-95 transition-all duration-200 ease-out cursor-pointer border border-white/25 ring-4 ring-blue-500/10"
          title="Log Interaction & Status"
          aria-label="Log Interaction & Status"
        >
          {/* Micro-animated Icon */}
          <MessageSquarePlus className="w-6 h-6 transition-transform duration-200 group-hover:rotate-12 group-hover:scale-110" />

          {/* Note Pending Indicator */}
          {formData.notes && (
            <span className="absolute -top-0.5 -right-0.5 flex h-3.5 w-3.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-amber-400 border-2 border-white shadow-xs" />
            </span>
          )}

          {/* Floating Tooltip Pill on Hover */}
          <span className="absolute right-full mr-3.5 px-3 py-1.5 rounded-xl bg-slate-900/90 backdrop-blur-md text-white text-[11px] font-bold whitespace-nowrap opacity-0 group-hover:opacity-100 translate-x-2 group-hover:translate-x-0 transition-all duration-200 pointer-events-none shadow-xl border border-white/10 flex items-center gap-1.5">
            Log Interaction & Status
          </span>
        </button>
      </div>

      {/* Floating Drawer Popover (Non-blocking, background remains visible) */}
      {isFloatingOpen && (
        <div 
          ref={popupRef}
          className="fixed bottom-7 right-7 z-50 w-[calc(100vw-2rem)] sm:w-[540px] max-h-[85vh] overflow-y-auto bg-white rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.18)] border border-slate-200/90 p-6 space-y-5 animate-in fade-in slide-in-from-bottom-6 duration-200 ring-1 ring-slate-900/5"
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <span className={`w-2.5 h-2.5 rounded-full ${editingLogId ? 'bg-amber-500' : 'bg-[#1865F2]'}`} />
              <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider">
                {editingLogId ? 'Edit Outreach Record' : 'Log Interaction & Update Status'}
              </h3>
              {outreachHistory.length > 0 && !editingLogId && (
                <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200">
                  {outreachHistory.length} recorded
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              {formData.notes && (
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, notes: '' })}
                  className="text-[11px] font-bold text-slate-400 hover:text-red-600 transition-colors cursor-pointer"
                >
                  Clear Note
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setIsFloatingOpen(false);
                  setEditingLogId(null);
                }}
                className="w-7 h-7 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center transition-colors cursor-pointer"
                title="Close drawer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* 1. Status Selector */}
          <div className="space-y-1.5">
            <label className="text-[10px] font-black uppercase tracking-wider text-slate-400">
              Engagement Status
            </label>
            <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100/70 rounded-xl border border-slate-200/60">
              {STATUS_OPTIONS.map((opt) => {
                const isSelected = formData.status === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setFormData({ ...formData, status: opt.value })}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      isSelected
                        ? `${opt.selectedClass} shadow-xs`
                        : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                    }`}
                  >
                    <span className={`w-2 h-2 rounded-full ${opt.dotClass} ${isSelected ? 'ring-2 ring-offset-1 ring-slate-400/30' : ''}`} />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Contact / Interaction Time */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Clock className="w-3 h-3 text-[#1865F2]" />
                Interaction / Contact Time
              </label>
              {formData.contactedAt && (
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, contactedAt: '' })}
                  className="text-[10px] font-bold text-slate-400 hover:text-blue-600 transition-colors cursor-pointer"
                >
                  Reset to Current Time
                </button>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2 p-2 rounded-xl bg-slate-50 border border-slate-200/70">
              <input
                type="datetime-local"
                value={formData.contactedAt || (isFloatingOpen ? new Date().toISOString().slice(0, 16) : '')}
                onChange={e => setFormData({ ...formData, contactedAt: e.target.value })}
                className="px-2.5 py-1 text-xs font-bold text-slate-700 bg-white border border-slate-200 rounded-lg shadow-2xs focus:outline-none focus:border-[#1865F2]"
              />
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, contactedAt: new Date().toISOString().slice(0, 16) })}
                  className="text-[11px] font-bold text-slate-600 hover:text-slate-900 bg-white hover:bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-lg transition-colors shadow-2xs cursor-pointer"
                >
                  Now
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const d = new Date();
                    d.setMinutes(d.getMinutes() - 15);
                    setFormData({ ...formData, contactedAt: d.toISOString().slice(0, 16) });
                  }}
                  className="text-[11px] font-bold text-slate-600 hover:text-slate-900 bg-white hover:bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-lg transition-colors shadow-2xs cursor-pointer"
                >
                  -15m
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const d = new Date();
                    d.setHours(d.getHours() - 1);
                    setFormData({ ...formData, contactedAt: d.toISOString().slice(0, 16) });
                  }}
                  className="text-[11px] font-bold text-slate-600 hover:text-slate-900 bg-white hover:bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-lg transition-colors shadow-2xs cursor-pointer"
                >
                  -1h
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const d = new Date();
                    d.setDate(d.getDate() - 1);
                    setFormData({ ...formData, contactedAt: d.toISOString().slice(0, 16) });
                  }}
                  className="text-[11px] font-bold text-slate-600 hover:text-slate-900 bg-white hover:bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-lg transition-colors shadow-2xs cursor-pointer"
                >
                  Yesterday
                </button>
              </div>
            </div>
          </div>

          {/* 3. Follow-up Reminder */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Calendar className="w-3 h-3 text-[#1865F2]" />
                Follow-up Reminder
              </label>
              {formData.reminderDate && (
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, reminderDate: '' })}
                  className="text-[10px] font-bold text-slate-400 hover:text-red-500 transition-colors cursor-pointer"
                >
                  Remove reminder
                </button>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2 p-2 rounded-xl bg-slate-50 border border-slate-200/70">
              <input
                type="datetime-local"
                value={formData.reminderDate}
                onChange={e => setFormData({ ...formData, reminderDate: e.target.value })}
                className="px-2.5 py-1 text-xs font-bold text-slate-700 bg-white border border-slate-200 rounded-lg shadow-2xs focus:outline-none focus:border-[#1865F2]"
              />
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => {
                    const d = new Date();
                    d.setHours(d.getHours() + 2);
                    setFormData({ ...formData, reminderDate: d.toISOString().slice(0, 16) });
                  }}
                  className="text-[11px] font-bold text-slate-600 hover:text-slate-900 bg-white hover:bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-lg transition-colors shadow-2xs cursor-pointer"
                >
                  +2h
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const d = new Date();
                    d.setHours(15, 0, 0, 0);
                    setFormData({ ...formData, reminderDate: d.toISOString().slice(0, 16) });
                  }}
                  className="text-[11px] font-bold text-slate-600 hover:text-slate-900 bg-white hover:bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-lg transition-colors shadow-2xs cursor-pointer"
                >
                  Today 3 PM
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const d = new Date();
                    d.setHours(17, 0, 0, 0);
                    setFormData({ ...formData, reminderDate: d.toISOString().slice(0, 16) });
                  }}
                  className="text-[11px] font-bold text-slate-600 hover:text-slate-900 bg-white hover:bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-lg transition-colors shadow-2xs cursor-pointer"
                >
                  Today 5 PM
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const d = new Date();
                    d.setDate(d.getDate() + 1);
                    d.setHours(10, 0, 0, 0);
                    setFormData({ ...formData, reminderDate: d.toISOString().slice(0, 16) });
                  }}
                  className="text-[11px] font-bold text-slate-600 hover:text-slate-900 bg-white hover:bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-lg transition-colors shadow-2xs cursor-pointer"
                >
                  Tomorrow 10 AM
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const d = new Date();
                    d.setDate(d.getDate() + 7);
                    d.setHours(14, 0, 0, 0);
                    setFormData({ ...formData, reminderDate: d.toISOString().slice(0, 16) });
                  }}
                  className="text-[11px] font-bold text-slate-600 hover:text-slate-900 bg-white hover:bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-lg transition-colors shadow-2xs cursor-pointer"
                >
                  Next Week
                </button>
              </div>
            </div>
          </div>

          {/* 4. Previous Outreach Reference (if available) */}
          {previousNote && (
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-xs text-slate-600 flex items-start justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                  <History className="w-3 h-3 text-[#1865F2]" />
                  <span>Previous Interaction Note</span>
                  {leadMeta.updatedAt && (
                    <span className="text-slate-400 font-normal">({formatDateTime(leadMeta.updatedAt)})</span>
                  )}
                </div>
                <p className="italic text-slate-700 font-medium leading-relaxed whitespace-pre-line max-h-16 overflow-y-auto">
                  "{previousNote}"
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const cur = formData.notes.trim();
                  const updated = cur ? `${cur}\n${previousNote}` : previousNote;
                  setFormData({ ...formData, notes: updated });
                }}
                className="text-[10px] font-bold text-[#1865F2] hover:text-blue-700 bg-white hover:bg-blue-50 border border-blue-200 px-2 py-1 rounded-lg shrink-0 transition-colors shadow-2xs cursor-pointer"
                title="Copy previous note into current note"
              >
                Copy to note
              </button>
            </div>
          )}

          {/* 5. Interaction Notes & Time Mention Quick Tags */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Clock className="w-3 h-3 text-[#1865F2]" />
                Call Log & Interaction Notes
              </label>
              <div className="flex items-center gap-3">
                <label className="inline-flex items-center gap-1.5 text-[10px] text-slate-500 font-semibold cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={includeTimeInTags}
                    onChange={e => setIncludeTimeInTags(e.target.checked)}
                    className="rounded text-[#1865F2] focus:ring-[#1865F2] w-3 h-3 cursor-pointer"
                  />
                  <span>Include time</span>
                </label>
                <span className="text-[11px] text-slate-400 font-medium">
                  {formData.notes ? `${formData.notes.length} chars` : 'Tap tags to log quickly'}
                </span>
              </div>
            </div>

            {/* Quick Short Tags Bar with Time Mention */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mr-0.5">
                Tap to add:
              </span>
              <button
                type="button"
                onClick={() => {
                  const nowStr = new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
                  const current = formData.notes.trim();
                  const updated = current ? `${current}\n• [${nowStr}] ` : `• [${nowStr}] `;
                  setFormData({ ...formData, notes: updated });
                }}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-[#1865F2] bg-blue-50/90 hover:bg-blue-100 hover:border-blue-300 border border-blue-200 px-2.5 py-1 rounded-lg transition-all shadow-2xs active:scale-95 cursor-pointer"
                title="Mention current time in note"
              >
                <Clock className="w-3 h-3 text-[#1865F2]" />
                <span>+ Time ({new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })})</span>
              </button>
              {[
                { tag: 'Left voicemail', label: 'Voicemail' },
                { tag: 'Sent follow-up email', label: 'Email' },
                { tag: 'Parent requested callback', label: 'Callback' },
                { tag: 'Discussed coding curriculum', label: 'Curriculum' },
                { tag: 'Interested in camp', label: 'Summer Camp' },
                { tag: 'Enrolled in program', label: 'Enrolled' },
              ].map(({ tag, label }) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => {
                    const timePrefix = includeTimeInTags
                      ? `[${new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}] `
                      : '';
                    const fullTag = `${timePrefix}${tag}`;
                    const current = formData.notes.trim();
                    const updated = current ? `${current}\n• ${fullTag}` : `• ${fullTag}`;
                    setFormData({ ...formData, notes: updated });
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-600 bg-slate-50 hover:bg-blue-50 hover:text-[#1865F2] hover:border-blue-200 border border-slate-200/80 px-2.5 py-1 rounded-lg transition-all shadow-2xs active:scale-95 cursor-pointer"
                >
                  <span className="text-blue-500 font-black">+</span>
                  <span>{label}</span>
                </button>
              ))}
            </div>

            {/* Textarea */}
            <textarea
              rows={4}
              value={formData.notes}
              onChange={e => setFormData({ ...formData, notes: e.target.value })}
              placeholder="Type note or tap quick tags above..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50/50 border border-slate-200 text-xs font-medium text-slate-800 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-[#1865F2] focus:ring-2 focus:ring-[#1865F2]/10 transition-all resize-none leading-relaxed"
            />
          </div>

          {/* Footer with Close and Save */}
          <div className="pt-3 flex items-center justify-between border-t border-slate-100">
            <button
              type="button"
              onClick={() => {
                setIsFloatingOpen(false);
                setEditingLogId(null);
              }}
              className="px-4 py-2 text-xs font-bold text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            
            <Button
              variant="primary"
              onClick={handleSave}
              disabled={isSaving}
              className="px-7 h-10 text-xs font-bold shadow-sm"
            >
              {isSaving ? 'Saving...' : (editingLogId ? 'Update Record' : 'Save Details')}
            </Button>
          </div>
        </div>
      )}

      {/* Submodals for Family Lead Management */}
      {isTrialBookingOpen && (
        <TrialBookingModal
          isOpen={isTrialBookingOpen}
          onClose={() => setIsTrialBookingOpen(false)}
          family={familyObj}
          onSuccess={fetchFullOverview}
        />
      )}

      {isPreTrialCallOpen && selectedTrialForAction && (
        <PreTrialCallModal
          isOpen={isPreTrialCallOpen}
          onClose={() => {
            setIsPreTrialCallOpen(false);
            setSelectedTrialForAction(null);
          }}
          trial={selectedTrialForAction}
          onSuccess={fetchFullOverview}
        />
      )}

      {isTrialFeedbackOpen && selectedTrialForAction && (
        <TrialFeedbackModal
          isOpen={isTrialFeedbackOpen}
          onClose={() => {
            setIsTrialFeedbackOpen(false);
            setSelectedTrialForAction(null);
          }}
          trial={selectedTrialForAction}
          onSuccess={fetchFullOverview}
        />
      )}
    </div>
  );
}
