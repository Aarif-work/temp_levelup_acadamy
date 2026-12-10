/* eslint-disable */
import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search, Plus, Loader2, ChevronDown, Filter,
  LayoutGrid, List, Edit2, Trash2, CalendarDays,
  Clock, GraduationCap, School, MoreVertical, Users, Calendar, ArrowRight, BarChart2,
  CheckCircle2, XCircle, RotateCcw
} from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import noDataImg from '../../../assets/no-data.png';
import api from '../../../utils/api';
import { partnershipService } from '../services/partnershipApi';
import { Select } from '../../../components/ui/Select';
import { Modal } from '../../../components/ui/Modal';
import { Input } from '../../../components/ui/Input';
import { Button } from '../../../components/ui/Button';
import { useDataStore } from '../../../store/useDataStore';
import { AlertConfirmModal } from '../../../components/ui/AlertConfirmModal';
import { useAuthStore } from '../../../store/useAuthStore';
import CampusBadge from '../../../components/ui/CampusBadge';

// ─── helpers ────────────────────────────────────────────────────────────────

const formatDateUS = (dateStr) => {
  if (!dateStr) return '';
  const clean = String(dateStr).split('T')[0];
  const parts = clean.split('-');
  if (parts.length === 3) {
    return `${parts[1]}/${parts[2]}/${parts[0]}`;
  }
  return dateStr;
};

const formatTimeAMPM = (time24) => {
  if (!time24) return '';
  const parts = String(time24).split(':');
  if (parts.length < 2) return time24;
  let h = parseInt(parts[0], 10);
  const min = parts[1];
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${h}:${min} ${ampm}`;
};

const resolveLogoUrl = (rawUrl) => {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('data:') || trimmed.startsWith('blob:')) return trimmed;
  const apiBase = (api?.defaults?.baseURL || '').replace(/\/+$/, '');
  if (trimmed.startsWith('/')) {
    return apiBase ? `${apiBase}${trimmed}` : trimmed;
  }
  if (trimmed.startsWith('http://test-api.levelUpskools.com') || trimmed.startsWith('http://aws-api.levelUpskools.com')) {
    return trimmed.replace(/^http:\/\//, 'https://');
  }
  if ((trimmed.startsWith('http://localhost') || trimmed.startsWith('http://127.0.0.1')) && apiBase && !apiBase.includes('localhost') && !apiBase.includes('127.0.0.1')) {
    try {
      const parsed = new URL(trimmed);
      return `${apiBase}${parsed.pathname}${parsed.search}`;
    } catch {
      return trimmed;
    }
  }
  return trimmed;
};

const SchoolLogo = ({ logoUrl, schoolName, size = 'md' }) => {
  const [failedUrl, setFailedUrl] = useState(null);
  const resolvedUrl = resolveLogoUrl(logoUrl);

  if (resolvedUrl && failedUrl !== resolvedUrl) {
    const heights = { sm: 'h-8', md: 'h-10', lg: 'h-14' };
    const hCls = heights[size] || heights.md;
    return (
      <img
        src={resolvedUrl}
        alt={schoolName || 'School'}
        onError={() => setFailedUrl(resolvedUrl)}
        className={`${hCls} w-auto object-contain shrink-0`}
      />
    );
  }
  
  const sizes = { sm: 'w-8 h-8 text-xs', md: 'w-10 h-10 text-sm', lg: 'w-14 h-14 text-base' };
  const cls = sizes[size] || sizes.md;
  const initials = (schoolName || 'S').split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();
  return (
    <div className={`${cls} rounded-xl bg-[#1865F2]/10 flex items-center justify-center font-black text-[#1865F2] border border-[#1865F2]/10 shrink-0`}>
      {initials}
    </div>
  );
};

// ─── main component ──────────────────────────────────────────────────────────

export default function PartnershipList() {
  const navigate = useNavigate();
  const { user, fetchUsers } = useAuthStore();
  const { campusId, campusName } = useParams();

  const isTeacher = user?.role === 'teacher';
  const userRole = user?.role?.toLowerCase() || '';
  const isSuperOrSpecial = userRole === 'super_admin' || userRole === 'special_admin';
  const eligibleTabs = isSuperOrSpecial
    ? ['teacher', 'director', 'admin', 'special_admin', 'super_admin']
    : ['teacher', 'director', 'admin'];

  const _campusName = campusName || sessionStorage.getItem('activeCampusNameSlug') || 'campus';
  const campusPrefix = `/${_campusName}/${campusId}`;

  const {
    campuses, fetchCampuses,
    partnerships: storeSchools, fetchPartnerships,
    teachers, fetchTeachers,
  } = useDataStore();

  // ── derived campus ID ──────────────────────────────────────────────────────
  const actualCampusId = useMemo(() => {
    if (!campusId) return '';
    const found = campuses.find(c => {
      const slug = (c.name || '').toLowerCase().replace(/\s+/g, '-');
      return slug === campusId || String(c.id) === String(campusId);
    });
    return found ? String(found.id) : campusId;
  }, [campusId, campuses]);

  // ── staff lookup ───────────────────────────────────────────────────────────
  const storeUsers = useAuthStore.getState().users || [];
  const allStaffRaw = [...(teachers || []), ...storeUsers];
  const allStaff = Array.from(
    new Map(
      allStaffRaw.map(item => {
        const role = item.role || item.admin_role || 'Teacher';
        const id = item.id || item.admin_id;
        return [id, {
          id,
          name: item.name || item.admin_name || item.email || '',
          role: String(role).replace(/_/g, ' '),
          rawRole: String(role).toLowerCase(),
        }];
      })
    ).values()
  );

  const resolveTeacherNames = (ids) => {
    if (!ids || ids.length === 0) return [];
    return ids.map(id => {
      const s = allStaff.find(x => String(x.id) === String(id));
      return s ? s.name : null;
    }).filter(Boolean);
  };

  // ── list state ─────────────────────────────────────────────────────────────
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSchoolFilter, setSelectedSchoolFilter] = useState('All');
  const [selectedTeacherFilter, setSelectedTeacherFilter] = useState('All');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState('all');
  const [isSchoolFilterOpen, setIsSchoolFilterOpen] = useState(false);
  const [isTeacherFilterOpen, setIsTeacherFilterOpen] = useState(false);
  const [deleteDialog, setDeleteDialog] = useState({ open: false, classObj: null });

  // ── modal state ────────────────────────────────────────────────────────────
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingClassId, setEditingClassId] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [validationErrors, setValidationErrors] = useState({});

  // ── create / edit school inline ───────────────────────────────────────────
  const [isAddingNewSchool, setIsAddingNewSchool] = useState(false);
  const [editingSchoolId, setEditingSchoolId] = useState(null);
  const [newSchool, setNewSchool] = useState({
    school_name: '', address: '', contact_person_name: '',
    contact_phone: '', contact_email: '', logo_url: '', logoFile: null
  });
  const [isCreatingSchool, setIsCreatingSchool] = useState(false);

  // ── new class form ─────────────────────────────────────────────────────────
  const emptyClass = {
    partner_school_id: '',
    class_name: '',
    class_day: '',
    start_time: '17:00',
    end_time: '19:00',
    current_chapter_id: '',
    current_lesson_id: '',
    start_date: '',
    end_date: '',
    is_active: true,
    is_completed: false,
    status: 'active',
    teacher_ids: [],
  };
  const [newClass, setNewClass] = useState(emptyClass);

  // ── chapters / lessons ─────────────────────────────────────────────────────
  const [chapters, setChapters] = useState([]);
  const [lessons, setLessons] = useState([]);
  const [loadingChapters, setLoadingChapters] = useState(false);
  const [loadingLessons, setLoadingLessons] = useState(false);

  // ── teacher picker ─────────────────────────────────────────────────────────
  const [showTeacherModal, setShowTeacherModal] = useState(false);
  const [tempTeacherIds, setTempTeacherIds] = useState([]);
  const [teacherSearch, setTeacherSearch] = useState('');
  const [activeRoleTab, setActiveRoleTab] = useState('teacher');

  const allSchoolsList = useMemo(() => {
    const list = [...storeSchools];
    classes.forEach(c => {
      if (c.partner_school_id && !list.some(s => String(s.id) === String(c.partner_school_id))) {
        list.push({
          id: c.partner_school_id,
          name: c.school_name || 'Unknown School',
          logo_url: c.logo_url || null,
          is_active: true,
        });
      }
    });
    return list;
  }, [storeSchools, classes]);

  // ─────────────────────────────────────────────────────────────────────────
  const loadClasses = async () => {
    setLoading(true);
    try {
      const params = {};
      if (actualCampusId && actualCampusId !== 'all') {
        params.campus_id = actualCampusId;
      }
      const res = await partnershipService.getClassesOverview(params);
      const raw = Array.isArray(res.data) ? res.data : [];
      const mapped = raw.map(c => {
        const tIds = c.teachers ? c.teachers.map(t => t.admin_id) : (c.teacher_ids || (c.teacher_id ? [c.teacher_id] : []));
        const tNames = c.teachers ? c.teachers.map(t => t.admin_name) : (c.teacher_names || (c.teacher_name ? [c.teacher_name] : []));
        const schoolId = c.partner_school_id || c.school_id || c.partnership_id || c.school?.partner_school_id || c.school?.id || '';
        const schoolName = c.school_name || c.partner_school_name || c.partnership_name || c.partner_name || c.school?.school_name || c.school?.name || '';
        const stdCount = c.students_count ?? c.student_count ?? c.active_students ?? c.studentsCount ?? c.total_students ?? c.enrolled_count ?? (Array.isArray(c.students) ? c.students.length : (typeof c.students === 'number' ? c.students : 0)) ?? 0;
        const isCompleted = c.is_completed === true || c.isCompleted === true || c.status === 'completed';
        const status = c.status || (isCompleted ? 'completed' : (c.is_active === false ? 'inactive' : 'active'));

        return {
          // preserve all original fields
          ...c,
          // normalised access keys
          id: c.class_id || c.id,
          class_id: c.class_id || c.id,
          partner_school_id: schoolId,
          campus_id: c.campus_id,
          class_name: c.class_name || '',
          school_name: schoolName,
          logo_url: c.logo_url || c.partner_school_logo || c.school_logo || c.school?.logo_url || null,
          class_day: c.class_day || '',
          start_time: c.start_time || '',
          end_time: c.end_time || '',
          status,
          is_completed: isCompleted,
          isCompleted,
          is_active: status === 'active',
          teacher_ids: tIds,
          teacher_names: tNames,
          students_count: Number(stdCount) || 0,
          current_chapter_id: c.current_chapter_id || null,
          current_lesson_id: c.current_lesson_id || null,
        };
      });

      if (isTeacher) {
        try {
          const counts = await Promise.all(
            mapped.map(async (cls) => {
              if (cls.students_count > 0) return cls.students_count;
              try {
                const sRes = await api.get(`/teacher/partner-classes/${cls.id}/students`, { skipGlobalErrorLogging: true });
                const sData = Array.isArray(sRes.data) ? sRes.data : (sRes.data?.students || []);
                return sData.length;
              } catch {
                return 0;
              }
            })
          );
          mapped.forEach((cls, idx) => {
            if (counts[idx] > 0) {
              cls.students_count = counts[idx];
            }
          });
        } catch (_) {}
      }

      setClasses(mapped);
    } catch (err) {
      console.error('Failed to load partnership classes:', err);
      setClasses([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (campusName) sessionStorage.setItem('activeCampusNameSlug', campusName);
    loadClasses();
  }, [campusId, actualCampusId]);

  // Lazy-load auxiliary modal data only when user opens the Create / Edit Class modal
  useEffect(() => {
    if (isModalOpen) {
      if (fetchPartnerships) fetchPartnerships(false, actualCampusId);
      if (!isTeacher) {
        if (fetchTeachers) fetchTeachers(actualCampusId);
        if (fetchUsers) fetchUsers().catch(() => {});
      }
      if (campuses.length === 0 && fetchCampuses) fetchCampuses();
    }
  }, [isModalOpen, actualCampusId, isTeacher, campuses.length, fetchCampuses, fetchPartnerships, fetchTeachers, fetchUsers]);

  // ── load chapters when school selected ────────────────────────────────────
  useEffect(() => {
    if (newClass.partner_school_id) {
      setLoadingChapters(true);
      partnershipService.getChapters()
        .then(res => setChapters(Array.isArray(res.data) ? res.data : []))
        .catch(() => setChapters([]))
        .finally(() => setLoadingChapters(false));
    } else {
      setChapters([]);
      setLessons([]);
    }
  }, [newClass.partner_school_id]);

  // ── load lessons when chapter selected ────────────────────────────────────
  useEffect(() => {
    if (newClass.current_chapter_id) {
      setLoadingLessons(true);
      partnershipService.getLessons(newClass.current_chapter_id)
        .then(res => setLessons(Array.isArray(res.data) ? res.data : []))
        .catch(() => setLessons([]))
        .finally(() => setLoadingLessons(false));
    } else {
      setLessons([]);
    }
  }, [newClass.current_chapter_id]);

  // ─────────────────────────────────────────────────────────────────────────
  // SCHOOL RESOLUTION (match class → school for logo)
  // ─────────────────────────────────────────────────────────────────────────

  const getSchool = (cls) => {
    // First try the class itself (if API already embeds logo_url)
    if (cls.logo_url) return { logo_url: cls.logo_url, school_name: cls.school_name };
    // Then look in the combined schools list
    const found = allSchoolsList.find(s => String(s.id) === String(cls.partner_school_id));
    return found || { logo_url: null, school_name: cls.school_name || '' };
  };

  // ─────────────────────────────────────────────────────────────────────────
  // FILTER
  // ─────────────────────────────────────────────────────────────────────────

  const filteredClasses = useMemo(() => {
    return classes.filter(cls => {
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        (cls.class_name || '').toLowerCase().includes(q) ||
        (cls.school_name || '').toLowerCase().includes(q) ||
        resolveTeacherNames(cls.teacher_ids).some(n => n.toLowerCase().includes(q));

      const matchesSchool =
        selectedSchoolFilter === 'All' ||
        String(cls.partner_school_id) === String(selectedSchoolFilter);

      const matchesTeacher =
        selectedTeacherFilter === 'All' ||
        (cls.teacher_ids || []).map(String).includes(String(selectedTeacherFilter));

      const matchesStatus =
        selectedStatusFilter === 'all' ||
        (selectedStatusFilter === 'active' && (cls.status === 'active' || (!cls.is_completed && cls.is_active !== false))) ||
        (selectedStatusFilter === 'completed' && (cls.status === 'completed' || cls.is_completed === true)) ||
        (selectedStatusFilter === 'inactive' && (cls.status === 'inactive' || cls.is_active === false));

      return matchesSearch && matchesSchool && matchesTeacher && matchesStatus;
    });
  }, [classes, searchQuery, selectedSchoolFilter, selectedTeacherFilter, selectedStatusFilter, allStaff]);

  // ─────────────────────────────────────────────────────────────────────────
  // CREATE SCHOOL
  // ─────────────────────────────────────────────────────────────────────────

  const handleCreateSchool = async () => {
    if (!newSchool.school_name.trim()) return;
    setIsCreatingSchool(true);
    try {
      const payload = {
        campus_id: actualCampusId,
        school_name: newSchool.school_name.trim(),
        address: newSchool.address.trim() || undefined,
        contact_person_name: newSchool.contact_person_name.trim() || undefined,
        contact_phone: newSchool.contact_phone.trim() || undefined,
        contact_email: newSchool.contact_email.trim() || undefined,
        logo_url: newSchool.logo_url?.trim() || undefined,
        is_active: true,
      };
      
      let schoolId = editingSchoolId;
      if (editingSchoolId) {
        await api.put(`/partner/schools/${editingSchoolId}`, payload);
      } else {
        const res = await partnershipService.createSchool(payload);
        schoolId = res.data?.partner_school_id || res.data?.id;
      }

      if (schoolId && newSchool.logoFile) {
        try {
          await partnershipService.uploadSchoolLogo(schoolId, newSchool.logoFile);
        } catch (uploadErr) {
          console.error('Failed to upload school logo:', uploadErr);
        }
      }

      // Refresh schools list
      await fetchPartnerships(false, actualCampusId);
      if (schoolId) {
        setNewClass(prev => ({ ...prev, partner_school_id: String(schoolId) }));
      }
      setIsAddingNewSchool(false);
      setEditingSchoolId(null);
      setNewSchool({ school_name: '', address: '', contact_person_name: '', contact_phone: '', contact_email: '', logo_url: '', logoFile: null });
    } catch (err) {
      console.error('Failed to save school:', err);
      alert('Failed to save school. Check console for details.');
    } finally {
      setIsCreatingSchool(false);
    }
  };

  const openEditSchool = (school) => {
    setEditingSchoolId(school.id);
    setNewSchool({
      school_name: school.name || school.school_name || '',
      address: school.address || '',
      contact_person_name: school.contact_person_name || school.contact_person || '',
      contact_phone: school.contact_phone || '',
      contact_email: school.contact_email || school.email || '',
      logo_url: school.logo_url || '',
      logoFile: null,
    });
    setIsAddingNewSchool(true);
  };

  // ─────────────────────────────────────────────────────────────────────────
  // CREATE / EDIT CLASS
  // ─────────────────────────────────────────────────────────────────────────

  const handleSubmitClass = async (e) => {
    e.preventDefault();
    setValidationErrors({});
    setIsSubmitting(true);

    // Basic validation
    if (!newClass.partner_school_id) {
      alert('Please select a school, or finish creating your new school first.');
      setIsSubmitting(false);
      return;
    }
    if (newClass.start_time && newClass.end_time && newClass.start_time >= newClass.end_time) {
      setValidationErrors({ end_time: 'End time must be after start time.' });
      setIsSubmitting(false);
      return;
    }

    try {
      const payload = {
        partner_school_id: newClass.partner_school_id || undefined,
        campus_id: actualCampusId,
        class_name: newClass.class_name,
        class_day: newClass.class_day || undefined,
        start_time: newClass.start_time || undefined,
        end_time: newClass.end_time || undefined,
        current_chapter_id: newClass.current_chapter_id || undefined,
        current_lesson_id: newClass.current_lesson_id || undefined,
        start_date: newClass.start_date || undefined,
        end_date: newClass.end_date || undefined,
        is_active: newClass.is_active !== false,
        status: newClass.status || (newClass.is_completed ? 'completed' : (newClass.is_active !== false ? 'active' : 'inactive')),
        is_completed: Boolean(newClass.is_completed),
        teacher_ids: newClass.teacher_ids && newClass.teacher_ids.length > 0 ? newClass.teacher_ids : undefined,
      };

      if (editingClassId) {
        await partnershipService.updateClass(editingClassId, payload);
      } else {
        await partnershipService.createClass(payload);
      }

      await loadClasses();
      closeModal();
    } catch (err) {
      console.error('Failed to save class:', err);
      alert('Failed to save class. Check console for details.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // ─────────────────────────────────────────────────────────────────────────
  // EDIT / DELETE
  // ─────────────────────────────────────────────────────────────────────────

  const openEditModal = (cls) => {
    setEditingClassId(cls.id);
    setNewClass({
      partner_school_id: cls.partner_school_id || '',
      class_name: cls.class_name || '',
      class_day: cls.class_day || '',
      start_time: cls.start_time ? cls.start_time.substring(0, 5) : '17:00',
      end_time: cls.end_time ? cls.end_time.substring(0, 5) : '19:00',
      current_chapter_id: cls.current_chapter_id || '',
      current_lesson_id: cls.current_lesson_id || '',
      start_date: cls.start_date || '',
      end_date: cls.end_date || '',
      is_active: cls.is_active !== false,
      status: cls.status || (cls.is_completed ? 'completed' : 'active'),
      is_completed: Boolean(cls.is_completed || cls.isCompleted),
      teacher_ids: cls.teacher_ids || [],
    });
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingClassId(null);
    setNewClass(emptyClass);
    setIsAddingNewSchool(false);
    setEditingSchoolId(null);
    setNewSchool({ school_name: '', address: '', contact_person_name: '', contact_phone: '', contact_email: '', logo_url: '', logoFile: null });
    setChapters([]);
    setLessons([]);
    setValidationErrors({});
  };

  const handleToggleClassStatus = async (cls, targetStatus) => {
    const isCompleted = targetStatus ? targetStatus === 'completed' : !(cls.is_completed || cls.status === 'completed');
    const newStatus = targetStatus || (isCompleted ? 'completed' : 'active');
    try {
      await partnershipService.updateClassStatus(cls.id, {
        status: newStatus,
        is_completed: isCompleted,
      });
      setClasses(prev => prev.map(c =>
        c.id === cls.id
          ? {
              ...c,
              status: newStatus,
              is_completed: isCompleted,
              isCompleted,
              is_active: newStatus !== 'inactive'
            }
          : c
      ));
    } catch (err) {
      console.error('Failed to update class status:', err);
      alert('Failed to update class status.');
    }
  };

  const handleDeleteClass = (cls) => {
    setDeleteDialog({ open: true, classObj: cls });
  };

  const executeDelete = async () => {
    const cls = deleteDialog.classObj;
    if (!cls) return;
    try {
      await api.delete(`/partner/classes/${cls.id}`);
      setClasses(prev => prev.filter(c => c.id !== cls.id));
      setDeleteDialog({ open: false, classObj: null });
    } catch (err) {
      console.error('Failed to delete class:', err);
      alert('Failed to delete class.');
    }
  };

  // ─────────────────────────────────────────────────────────────────────────
  // RENDER — CLASS CARD
  // ─────────────────────────────────────────────────────────────────────────

  const renderCard = (cls) => {
    const school = getSchool(cls);
    let teacherNames = resolveTeacherNames(cls.teacher_ids);
    if (teacherNames.length === 0 && cls.teacher_names?.length > 0) teacherNames = cls.teacher_names;
    const schedule = [
      cls.class_day,
      cls.start_time ? `${formatTimeAMPM(cls.start_time)}${cls.end_time ? ' – ' + formatTimeAMPM(cls.end_time) : ''}` : '',
    ].filter(Boolean).join(' · ');

    const startDateFormatted = formatDateUS(cls.start_date);
    const endDateFormatted = formatDateUS(cls.end_date);

    return (
      <motion.div
        key={cls.id}
        layout
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95 }}
        transition={{ duration: 0.22 }}
        onClick={() => {
          sessionStorage.setItem('activeCampName', cls.class_name);
          sessionStorage.setItem('activeCampId', cls.id);
          navigate(`${campusPrefix}/partnerships/${cls.partner_school_id || 'school'}/classes/${cls.id}/reports`);
        }}
        className="relative bg-white border border-slate-200/90 rounded-2xl shadow-xs hover:shadow-md hover:border-[#1865F2]/40 transition-all duration-300 cursor-pointer group flex flex-col p-5 gap-3.5"
      >
        {/* School header & Status Badge */}
        <div className="flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <SchoolLogo logoUrl={school.logo_url} schoolName={school.school_name || cls.school_name} size="sm" />
            <span className="text-[11px] font-black uppercase tracking-wide text-[#1865F2] leading-tight line-clamp-2">
              {school.school_name || cls.school_name || 'Unknown School'}
            </span>
          </div>
          {cls.is_completed || cls.status === 'completed' ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200/80 shrink-0">
              <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Completed
            </span>
          ) : cls.status === 'inactive' || cls.is_active === false ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-slate-100 text-slate-500 border border-slate-200 shrink-0">
              <XCircle className="w-3 h-3 text-slate-400" /> Inactive
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-blue-50 text-[#1865F2] border border-blue-200/60 shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-[#1865F2] animate-pulse" /> Active
            </span>
          )}
        </div>

        {/* Class name */}
        <h4 className="text-[15px] font-black text-slate-800 group-hover:text-[#1865F2] transition-colors leading-tight line-clamp-2">
          {cls.class_name}
        </h4>

        {/* Schedule */}
        {schedule && (
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#1865F2]">
            <Clock className="w-3.5 h-3.5 shrink-0 text-[#1865F2]/70" />
            <span>{schedule}</span>
          </div>
        )}

        {/* Teachers */}
        <div className="text-[11px] text-slate-500">
          <span className="font-semibold">Teacher: </span>
          {teacherNames.length > 0
            ? <span className="font-bold text-slate-700">{teacherNames.join(', ')}</span>
            : <span className="text-red-400 font-bold">Unassigned</span>
          }
        </div>

        {/* Students count */}
        <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
          <Users className="w-3.5 h-3.5 shrink-0 text-slate-400" />
          <span><strong className="text-slate-700 font-extrabold">{cls.students_count || 0}</strong> active students</span>
        </div>

        {/* Dates Footer */}
        {(startDateFormatted || endDateFormatted) && (
          <div className="flex items-center gap-1.5 text-[10px] text-slate-400 font-medium">
            <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span>{startDateFormatted || 'TBD'}{endDateFormatted ? ` - ${endDateFormatted}` : ''}</span>
          </div>
        )}

        {/* Actions */}
        {!isTeacher && (
          <div className="absolute right-3 top-3 z-20">
            <button
              type="button"
              onClick={e => { e.preventDefault(); e.stopPropagation(); }}
              className="peer p-1 rounded-md transition-all opacity-0 group-hover:opacity-100 focus:opacity-100 text-slate-400 hover:text-[#1865F2]"
            >
              <MoreVertical className="w-4 h-4" />
            </button>
            <div className="absolute top-full right-0 mt-1 hidden peer-focus:flex hover:flex flex-col bg-white rounded-xl shadow-lg border border-slate-200 py-1 min-w-[140px] z-30">
              <button
                type="button"
                onClick={e => { e.preventDefault(); e.stopPropagation(); openEditModal(cls); }}
                className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-slate-600 hover:text-[#1865F2] hover:bg-blue-50 transition-colors w-full text-left"
              >
                <Edit2 className="w-3.5 h-3.5" /> Edit Class
              </button>
              {cls.is_completed || cls.status === 'completed' ? (
                <button
                  type="button"
                  onClick={e => { e.preventDefault(); e.stopPropagation(); handleToggleClassStatus(cls, 'active'); }}
                  className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-blue-600 hover:bg-blue-50 transition-colors w-full text-left"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Mark Active
                </button>
              ) : (
                <button
                  type="button"
                  onClick={e => { e.preventDefault(); e.stopPropagation(); handleToggleClassStatus(cls, 'completed'); }}
                  className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-emerald-600 hover:bg-emerald-50 transition-colors w-full text-left"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" /> Mark Completed
                </button>
              )}
              <button
                type="button"
                onClick={e => { e.preventDefault(); e.stopPropagation(); handleDeleteClass(cls); }}
                className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-red-500 hover:bg-red-50 transition-colors w-full text-left"
              >
                <Trash2 className="w-3.5 h-3.5" /> Delete
              </button>
            </div>
          </div>
        )}
      </motion.div>
    );
  };

  // ─────────────────────────────────────────────────────────────────────────
  // RENDER — SKELETON
  // ─────────────────────────────────────────────────────────────────────────

  const renderSkeleton = () => (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 animate-pulse">
      {[...Array(6)].map((_, i) => (
        <div key={i} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-slate-200" />
            <div className="h-3 w-28 bg-slate-200 rounded-full" />
          </div>
          <div className="h-4 w-3/4 bg-slate-300 rounded" />
          <div className="h-3 w-1/2 bg-slate-200 rounded-full" />
          <div className="h-3 w-2/3 bg-slate-200 rounded-full" />
          <div className="h-4 w-full bg-slate-100 rounded" />
        </div>
      ))}
    </div>
  );

  // ─────────────────────────────────────────────────────────────────────────
  // PAGE RENDER
  // ─────────────────────────────────────────────────────────────────────────

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-4 flex flex-col flex-1 p-1 font-sans"
    >
      <div className="w-full">
        {/* ── Header ──────────────────────────────────────────────────── */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2.5 border-b border-slate-100/60 mb-3">
          <div>
            <CampusBadge />
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Partnership Classes</h1>
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
            <div className="relative w-full sm:w-[260px]">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#1865F2]/60" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search classes..."
                className="w-full pl-9 pr-3 py-1.5 h-11 bg-[#1865F2]/5 hover:bg-[#1865F2]/8 border border-[#1865F2]/15 focus:bg-white focus:border-[#1865F2]/40 focus:ring-2 focus:ring-[#1865F2]/5 focus:outline-none transition-all text-xs text-slate-700 rounded-xl placeholder-gray-400 font-medium"
              />
            </div>
            {!isTeacher && (
              <Button
                variant="accent"
                icon={Plus}
                onClick={() => setIsModalOpen(true)}
                className="h-11 px-4 text-xs font-bold rounded-xl shadow-xs shrink-0"
              >
                Create Class
              </Button>
            )}
          </div>
        </div>

        {/* ── Filters row ───────────────────────────────────────────── */}
        <div className="mb-4 flex flex-wrap items-center gap-3">
          {/* School filter */}
          <div className="relative z-20">
            <button
              onClick={() => { setIsSchoolFilterOpen(v => !v); }}
              className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-black text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-all shadow-sm"
            >
              <School className="w-4 h-4 text-slate-400" />
              {selectedSchoolFilter === 'All'
                ? 'All Schools'
                : allSchoolsList.find(s => String(s.id) === String(selectedSchoolFilter))?.name || 'School'}
              <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${isSchoolFilterOpen ? 'rotate-180' : ''}`} />
            </button>
            <AnimatePresence>
              {isSchoolFilterOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setIsSchoolFilterOpen(false)} />
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.95 }}
                    transition={{ duration: 0.13 }}
                    className="absolute left-0 mt-2 w-60 bg-white rounded-xl shadow-xl border border-slate-100 py-2 z-20 max-h-60 overflow-y-auto"
                  >
                    <button
                      onClick={() => { setSelectedSchoolFilter('All'); setIsSchoolFilterOpen(false); }}
                      className={`w-full text-left px-4 py-2.5 text-sm font-bold flex items-center gap-3 hover:bg-slate-50 transition-colors ${selectedSchoolFilter === 'All' ? 'text-[#1865F2] bg-[#1865F2]/5' : 'text-slate-700'}`}
                    >
                      All Schools
                    </button>
                    {allSchoolsList.map(s => (
                      <button
                        key={s.id}
                        onClick={() => { setSelectedSchoolFilter(String(s.id)); setIsSchoolFilterOpen(false); }}
                        className={`w-full text-left px-4 py-2.5 text-sm font-bold flex items-center gap-3 hover:bg-slate-50 transition-colors ${String(selectedSchoolFilter) === String(s.id) ? 'text-[#1865F2] bg-[#1865F2]/5' : 'text-slate-600'}`}
                      >
                        <SchoolLogo logoUrl={s.logo_url} schoolName={s.name} size="sm" />
                        <span className="truncate">{s.name}</span>
                      </button>
                    ))}
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>

          {/* Status filter tabs */}
          <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200/60">
            {['all', 'active', 'completed', 'inactive'].map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setSelectedStatusFilter(status)}
                className={`px-3 py-1 text-xs font-bold rounded-lg transition-all capitalize ${
                  selectedStatusFilter === status
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        {/* ── Results count ─────────────────────────────────────────── */}
        {!loading && (
          <p className="text-xs text-slate-500 font-medium mb-4">
            Showing <span className="font-bold text-slate-700">{filteredClasses.length}</span> of{' '}
            <span className="font-bold text-slate-700">{classes.length}</span> classes
          </p>
        )}

        {/* ── Content ───────────────────────────────────────────────── */}
        {loading ? renderSkeleton() : filteredClasses.length === 0 ? (
          <div className="w-full min-h-[calc(100vh-185px)] bg-white rounded-3xl sm:rounded-[36px] border border-slate-200/80 shadow-xs flex flex-col items-center justify-between p-6 sm:p-8 lg:p-9 text-center relative overflow-hidden animate-in fade-in duration-200 mb-2">
            {/* Ambient background decoration */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[520px] h-[520px] bg-gradient-to-tr from-[#1865F2]/5 via-indigo-400/5 to-cyan-300/5 rounded-full blur-3xl pointer-events-none" />

            {/* Center Main Content */}
            <div className="relative z-10 w-full flex flex-col items-center justify-center my-auto py-2">
              {/* Illustration Image */}
              <div className="w-full max-w-[320px] sm:max-w-[380px] mb-4 sm:mb-5 flex items-center justify-center">
                <img 
                  src={noDataImg} 
                  alt="No partnership classes" 
                  className="w-full h-auto max-h-[160px] sm:max-h-[185px] lg:max-h-[210px] object-contain pointer-events-none select-none drop-shadow-xs transition-transform duration-300 hover:scale-[1.02]"
                />
              </div>

              {/* Title */}
              <h3 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-slate-900 mb-2 tracking-tight">
                {searchQuery || selectedSchoolFilter !== 'All' || selectedTeacherFilter !== 'All'
                  ? "No Classes Matching Filters"
                  : "No Partnership Classes Yet"}
              </h3>

              {/* Subtitle / Description */}
              <p className="text-xs sm:text-sm text-slate-500 max-w-lg mx-auto mb-6 leading-relaxed font-normal">
                {searchQuery || selectedSchoolFilter !== 'All' || selectedTeacherFilter !== 'All' ? (
                  "We couldn't find any partnership classes matching your filters. Try a different keyword or reset filters."
                ) : (
                  <>
                    There are currently no active partnership classes running in this campus.<br className="hidden sm:inline" />
                    Get started by creating your first partnership class to collaborate with partner schools.
                  </>
                )}
              </p>

              {/* Action button */}
              {!isTeacher && (
                <button
                  type="button"
                  onClick={() => setIsModalOpen(true)}
                  className="inline-flex items-center gap-2 px-6 sm:px-7 py-3 rounded-2xl bg-[#1865F2] hover:bg-blue-600 active:scale-[0.98] text-white font-bold text-xs sm:text-sm shadow-lg shadow-blue-500/25 hover:shadow-blue-500/35 transition-all cursor-pointer"
                >
                  <Plus className="w-4 h-4 stroke-[2.5]" />
                  Create Partnership Class
                </button>
              )}
            </div>

            {/* Bottom Feature Highlights Section */}
            <div className="relative z-10 w-full flex flex-col items-center shrink-0">
              <div className="w-full max-w-3xl border-t border-slate-100/90 mb-4 sm:mb-5" />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 sm:gap-8 w-full max-w-3xl text-left">
                <div className="flex items-center gap-3.5">
                  <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-blue-50/80 border border-blue-100 flex items-center justify-center text-[#1865F2] shrink-0 shadow-2xs">
                    <Calendar className="w-5 h-5 text-[#1865F2]" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-xs sm:text-sm font-bold text-slate-900 leading-snug truncate">Set Schedule</h4>
                    <p className="text-[11px] sm:text-xs text-slate-400 font-medium truncate">Configure dates and timings</p>
                  </div>
                </div>

                <div className="flex items-center gap-3.5">
                  <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-blue-50/80 border border-blue-100 flex items-center justify-center text-[#1865F2] shrink-0 shadow-2xs">
                    <Users className="w-5 h-5 text-[#1865F2]" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-xs sm:text-sm font-bold text-slate-900 leading-snug truncate">Add Students</h4>
                    <p className="text-[11px] sm:text-xs text-slate-400 font-medium truncate">Enroll and manage participants</p>
                  </div>
                </div>

                <div className="flex items-center gap-3.5">
                  <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-blue-50/80 border border-blue-100 flex items-center justify-center text-[#1865F2] shrink-0 shadow-2xs">
                    <BarChart2 className="w-5 h-5 text-[#1865F2]" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-xs sm:text-sm font-bold text-slate-900 leading-snug truncate">Track Progress</h4>
                    <p className="text-[11px] sm:text-xs text-slate-400 font-medium truncate">Monitor attendance & reports</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            <AnimatePresence mode="popLayout">
              {filteredClasses.map(cls => renderCard(cls))}
            </AnimatePresence>
          </div>
        )}

        {/* ─────────────────────────────────────────────────────────── */}
        {/* CREATE / EDIT CLASS MODAL                                  */}
        {/* ─────────────────────────────────────────────────────────── */}
        <Modal
          open={isModalOpen}
          onClose={closeModal}
          title={editingClassId ? 'Edit Partnership Class' : 'Create Partnership Class'}
          icon={CalendarDays}
          size="xl"
        >
          <form onSubmit={handleSubmitClass} className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* LEFT: Class info */}
              <div className="bg-slate-50/50 border border-slate-100 rounded-2xl p-5 space-y-5">
                <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
                  <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center">
                    <GraduationCap className="w-4 h-4 text-indigo-600" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-800">Class Information</h4>
                    <p className="text-[11px] text-slate-400">School, class name, and teacher</p>
                  </div>
                </div>

                {/* School selector */}
                <div>
                  <label className="block text-[12px] font-semibold text-slate-600 mb-1.5">
                    School <span className="text-red-500">*</span>
                  </label>
                  {isAddingNewSchool ? (
                    <div className="space-y-3 bg-blue-50/50 border border-blue-100 rounded-xl p-4">
                      <p className="text-xs font-black text-[#1865F2] uppercase tracking-wide">
                        {editingSchoolId ? 'Edit School' : 'New School'}
                      </p>
                      <Input
                        label="School Name"
                        type="text"
                        value={newSchool.school_name}
                        onChange={e => setNewSchool(p => ({ ...p, school_name: e.target.value }))}
                        placeholder="e.g. ABC Matriculation School"
                        required
                      />
                      <Input
                        label="Address"
                        type="text"
                        value={newSchool.address}
                        onChange={e => setNewSchool(p => ({ ...p, address: e.target.value }))}
                        placeholder="School address"
                      />
                      <div className="grid grid-cols-2 gap-3">
                        <Input
                          label="Contact Person"
                          type="text"
                          value={newSchool.contact_person_name}
                          onChange={e => setNewSchool(p => ({ ...p, contact_person_name: e.target.value }))}
                          placeholder="Name"
                        />
                        <Input
                          label="Contact Phone"
                          type="text"
                          value={newSchool.contact_phone}
                          onChange={e => setNewSchool(p => ({ ...p, contact_phone: e.target.value }))}
                          placeholder="+1 555 000 0000"
                        />
                      </div>
                      <Input
                        label="Contact Email"
                        type="email"
                        value={newSchool.contact_email}
                        onChange={e => setNewSchool(p => ({ ...p, contact_email: e.target.value }))}
                        placeholder="contact@school.com"
                      />
                      <div>
                        <label className="block text-[12px] font-semibold text-slate-600 mb-1.5">School Logo Image</label>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={e => {
                            if (e.target.files && e.target.files[0]) {
                              setNewSchool(p => ({ ...p, logoFile: e.target.files[0] }));
                            }
                          }}
                          className="w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-[#1865F2]/10 file:text-[#1865F2] hover:file:bg-[#1865F2]/20 cursor-pointer"
                        />
                      </div>
                      <div className="flex gap-2 pt-1">
                        <Button
                          type="button"
                          variant="ghost"
                          className="flex-1 text-xs h-9"
                          onClick={() => { setIsAddingNewSchool(false); setEditingSchoolId(null); setNewSchool({ school_name: '', address: '', contact_person_name: '', contact_phone: '', contact_email: '', logo_url: '', logoFile: null }); }}
                        >
                          Cancel
                        </Button>
                        <Button
                          type="button"
                          variant="primary"
                          className="flex-1 text-xs h-9"
                          disabled={isCreatingSchool || !newSchool.school_name.trim()}
                          onClick={handleCreateSchool}
                          icon={isCreatingSchool ? Loader2 : (editingSchoolId ? Edit2 : Plus)}
                        >
                          {isCreatingSchool ? 'Saving...' : (editingSchoolId ? 'Save School' : 'Create School')}
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex gap-2">
                      <Select
                        value={newClass.partner_school_id}
                        onChange={e => setNewClass(p => ({ ...p, partner_school_id: e.target.value, current_chapter_id: '', current_lesson_id: '' }))}
                        placeholder="Select a school..."
                        options={storeSchools.filter(s => s.is_active !== false).map(s => ({ value: s.id, label: s.name }))}
                        searchable
                        className="flex-1"
                      />
                      {newClass.partner_school_id && (
                        <button
                          type="button"
                          onClick={() => {
                            const found = storeSchools.find(s => String(s.id) === String(newClass.partner_school_id));
                            if (found) openEditSchool(found);
                          }}
                          className="shrink-0 h-11 px-3 text-xs font-black text-slate-600 border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors flex items-center gap-1.5"
                          title="Edit selected school"
                        >
                          <Edit2 className="w-3.5 h-3.5" /> Edit
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => { setEditingSchoolId(null); setNewSchool({ school_name: '', address: '', contact_person_name: '', contact_phone: '', contact_email: '', logo_url: '', logoFile: null }); setIsAddingNewSchool(true); }}
                        className="shrink-0 h-11 px-3 text-xs font-black text-[#1865F2] border border-[#1865F2]/30 rounded-xl hover:bg-[#1865F2]/5 transition-colors"
                        title="Add new school"
                      >
                        + New
                      </button>
                    </div>
                  )}
                </div>

                {/* Class name */}
                <Input
                  label="Class Name"
                  type="text"
                  required
                  placeholder="e.g. Grade 6-A"
                  value={newClass.class_name}
                  onChange={e => setNewClass(p => ({ ...p, class_name: e.target.value }))}
                />

                {/* Teacher picker */}
                <div>
                  <label className="block text-[12px] font-semibold text-slate-600 mb-1.5">Teacher(s)</label>
                  <button
                    type="button"
                    onClick={() => { setTempTeacherIds([...(newClass.teacher_ids || [])]); setShowTeacherModal(true); }}
                    className="w-full flex items-center justify-between px-3.5 py-2.5 h-11 bg-[#1865F2]/5 border border-[#1865F2]/15 hover:border-[#1865F2]/30 rounded-xl text-left transition-colors text-xs text-slate-700 font-semibold"
                  >
                    <span className="truncate pr-2">
                      {newClass.teacher_ids && newClass.teacher_ids.length > 0
                        ? allStaff.filter(t => (newClass.teacher_ids || []).includes(t.id)).map(t => t.name).join(', ')
                        : 'Select teacher(s)...'}
                    </span>
                    <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                  </button>
                </div>
              </div>

              {/* RIGHT: Schedule */}
              <div className="bg-slate-50/50 border border-slate-100 rounded-2xl p-5 space-y-5">
                <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
                  <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center">
                    <Clock className="w-4 h-4 text-[#1865F2]" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-800">Schedule</h4>
                    <p className="text-[11px] text-slate-400">Day, times and dates</p>
                  </div>
                </div>

                <Select
                  label="Day"
                  value={newClass.class_day}
                  onChange={e => setNewClass(p => ({ ...p, class_day: e.target.value }))}
                  options={[
                    { value: '', label: 'Select Day' },
                    ...['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map(d => ({ value: d, label: d })),
                  ]}
                  required
                />

                <div className="grid grid-cols-2 gap-4">
                  <Input
                    label="Start Time"
                    type="time"
                    required
                    value={newClass.start_time}
                    onChange={e => setNewClass(p => ({ ...p, start_time: e.target.value }))}
                  />
                  <Input
                    label="End Time"
                    type="time"
                    required
                    value={newClass.end_time}
                    onChange={e => { setValidationErrors({}); setNewClass(p => ({ ...p, end_time: e.target.value })); }}
                    error={validationErrors.end_time}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <Input
                    label="Start Date"
                    type="date"
                    value={newClass.start_date}
                    onChange={e => setNewClass(p => ({ ...p, start_date: e.target.value }))}
                  />
                  <Input
                    label="End Date"
                    type="date"
                    value={newClass.end_date}
                    onChange={e => setNewClass(p => ({ ...p, end_date: e.target.value }))}
                  />
                </div>

                {/* Status Selection */}
                <div className="pt-1 space-y-2">
                  <label className="text-[12px] font-semibold text-slate-700 block">Class Status</label>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { id: 'active', label: 'Active', isCompleted: false, isActive: true },
                      { id: 'completed', label: 'Completed', isCompleted: true, isActive: true },
                    ].map(st => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => setNewClass(p => ({
                          ...p,
                          status: st.id,
                          is_completed: st.isCompleted,
                          is_active: st.isActive
                        }))}
                        className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all text-center ${
                          (newClass.status === st.id || (!newClass.status && ((st.id === 'completed' && newClass.is_completed) || (st.id === 'inactive' && newClass.is_active === false) || (st.id === 'active' && !newClass.is_completed && newClass.is_active !== false))))
                            ? st.id === 'completed'
                              ? 'bg-emerald-50 border-emerald-300 text-emerald-700 shadow-xs'
                              : st.id === 'inactive'
                                ? 'bg-slate-100 border-slate-300 text-slate-700 shadow-xs'
                                : 'bg-[#1865F2]/10 border-[#1865F2]/30 text-[#1865F2] shadow-xs'
                            : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                        }`}
                      >
                        {st.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Footer buttons */}
            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
              <Button type="button" variant="ghost" onClick={closeModal} className="px-5">
                Cancel
              </Button>
              <Button
                type="submit"
                variant="accent"
                disabled={isSubmitting || !newClass.class_name || !newClass.class_day || !newClass.start_time || !newClass.end_time || !newClass.partner_school_id || isAddingNewSchool}
                className="px-8 h-11"
                icon={isSubmitting ? Loader2 : (editingClassId ? Edit2 : Plus)}
              >
                {isSubmitting ? 'Saving...' : editingClassId ? 'Save Changes' : 'Create Class'}
              </Button>
            </div>
          </form>
        </Modal>

        {/* ── Teacher picker modal ───────────────────────────────── */}
        <Modal
          open={showTeacherModal}
          onClose={() => setShowTeacherModal(false)}
          title="Assign Teachers"
          subtitle="Select one or more teachers for this class."
          size="md"
        >
          <div className="space-y-4">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                placeholder="Search teachers..."
                value={teacherSearch}
                onChange={e => setTeacherSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:bg-white focus:border-[#1865F2] transition-all"
              />
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {eligibleTabs.map(role => {
                const label = { teacher: 'Teachers', director: 'Directors', group_admin: 'Directors', sub_director: 'Sub Directors', admin: 'Sub Directors', special_admin: 'Special Admins', super_admin: 'Super Admins' }[role] || role;
                return (
                  <button
                    key={role}
                    type="button"
                    onClick={() => setActiveRoleTab(role)}
                    className={`px-2.5 py-1 text-[10px] font-bold rounded-lg transition-all shrink-0 ${activeRoleTab === role ? 'bg-[#1865F2] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
            <div className="max-h-[240px] overflow-y-auto space-y-1.5 border border-slate-100 rounded-xl p-2.5 bg-slate-50/50">
              {(() => {
                const filtered = allStaff.filter(t =>
                  t.name.toLowerCase().includes(teacherSearch.toLowerCase()) &&
                  (activeRoleTab === 'director' ? (t.rawRole === 'director' || t.rawRole === 'group_admin') : t.rawRole === activeRoleTab)
                );
                if (filtered.length === 0) return <p className="text-center py-6 text-xs text-slate-400 italic">No users found</p>;
                return filtered.map(t => {
                  const isChecked = tempTeacherIds.includes(t.id);
                  return (
                    <label key={t.id} className="flex items-center justify-between gap-3 px-3 py-2 hover:bg-white border border-transparent hover:border-slate-200 rounded-xl cursor-pointer text-xs font-semibold text-slate-700 transition-all">
                      <div className="flex items-center gap-3">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => setTempTeacherIds(prev => isChecked ? prev.filter(id => id !== t.id) : [...prev, t.id])}
                          className="w-4 h-4 text-[#1865F2] border-slate-300 rounded focus:ring-[#1865F2]"
                        />
                        <span>{t.name}</span>
                      </div>
                      <span className="text-[9px] font-extrabold text-slate-400 bg-slate-200/80 px-1.5 py-0.5 rounded uppercase tracking-wide">{t.role}</span>
                    </label>
                  );
                });
              })()}
            </div>
            <div className="flex gap-3 border-t border-slate-100 pt-3">
              <Button type="button" variant="ghost" className="flex-1 text-xs h-10" onClick={() => { setTeacherSearch(''); setShowTeacherModal(false); }}>Cancel</Button>
              <Button
                type="button"
                variant="primary"
                className="flex-1 text-xs h-10 rounded-full"
                onClick={() => { setNewClass(p => ({ ...p, teacher_ids: tempTeacherIds })); setTeacherSearch(''); setShowTeacherModal(false); }}
              >
                Save ({tempTeacherIds.length})
              </Button>
            </div>
          </div>
        </Modal>

        {/* ── Delete confirm ────────────────────────────────────── */}
        <AlertConfirmModal
          open={deleteDialog.open}
          title="Delete Partnership Class"
          message={`Are you sure you want to delete "${deleteDialog.classObj?.class_name}"? This action cannot be undone.`}
          type="confirm"
          confirmText="Delete Class"
          cancelText="Cancel"
          isDanger={true}
          onConfirm={executeDelete}
          onCancel={() => setDeleteDialog({ open: false, classObj: null })}
        />
      </div>
    </motion.div>
  );
}
