import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Navigate, useSearchParams, useParams } from 'react-router-dom';
import {
  Plus,
  Trash2,
  Edit,
  BookOpen,
  Search,
  Filter,
  Tent,
  Award,
  MapPin,
  X,
  Users
} from 'lucide-react';

import { Card } from '../../components/ui/Card';
import noCampusImg from '../../assets/no-data.png';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import CampusBadge from '../../components/ui/CampusBadge';
import { useDataStore } from '../../store/useDataStore';
import { useAuthStore } from '../../store/useAuthStore';
import TeacherAddModal from './components/TeacherAddModal';


let lastTeachersFetchTime = 0;
let lastTeachersFetchCampus = null;

export default function Teachers() {
  const { teachers, camps, beltClasses, partnershipClasses, campuses, deleteTeacher, isFetchingTeachers, unassignCampFromTeacher } = useDataStore();
  const { user } = useAuthStore();

  const [showModal, setShowModal] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const { campusId: urlCampusId } = useParams();
  const activeCampusId = urlCampusId || sessionStorage.getItem("activeCampusId");

  const campusMap = useMemo(() => {
    const map = {};
    (campuses || []).forEach(c => {
      const id = String(c.id || c.campus_id);
      map[id] = c.campus_name || c.name || id;
    });
    return map;
  }, [campuses]);
  const [confirmUnassign, setConfirmUnassign] = useState({
    show: false,
    teacherId: null,
    teacherName: '',
    campId: null,
    campName: ''
  });

  const [confirmDelete, setConfirmDelete] = useState({
    show: false,
    teacherId: null,
    teacherName: ''
  });

  const [showFilterDropdown, setShowFilterDropdown] = useState(false);
  const filterDropdownRef = useRef(null);
  const [activePopover, setActivePopover] = useState(null); // { type: 'classes' | 'campuses', id: string }

  const [searchParams, setSearchParams] = useSearchParams();
  const selectedCampusFilter = searchParams.get('campus') || 'all';
  const selectedStatusFilter = searchParams.get('status') || 'all';

  const setSelectedStatusFilter = (val) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (val === 'all') {
        next.delete('status');
      } else {
        next.set('status', val);
      }
      return next;
    }, { replace: true });
  };

  const setSelectedCampusFilter = (val) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (val === 'all') {
        next.delete('campus');
      } else {
        next.set('campus', val);
      }
      return next;
    }, { replace: true });
  };

  const handleCampusFilterChange = (val) => {
    setSelectedCampusFilter(val);
    setShowFilterDropdown(false);
  };

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (filterDropdownRef.current && !filterDropdownRef.current.contains(event.target)) {
        setShowFilterDropdown(false);
      }
      if (!event.target.closest?.('[data-popover-root]')) {
        setActivePopover(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const [hasFetchedOnce, setHasFetchedOnce] = useState(false);
  const [isLocalLoading, setIsLocalLoading] = useState(true);

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    const activeCampusIdForFetch = urlCampusId || sessionStorage.getItem("activeCampusId");
    const apiCampusId = activeCampusIdForFetch 
      ? activeCampusIdForFetch 
      : (selectedCampusFilter === 'unassigned' ? 'all' : selectedCampusFilter);

    const now = Date.now();
    if (apiCampusId === lastTeachersFetchCampus && now - lastTeachersFetchTime < 1500) {
      setIsLocalLoading(false);
      setHasFetchedOnce(true);
      return;
    }
    lastTeachersFetchTime = now;
    lastTeachersFetchCampus = apiCampusId;

    setIsLocalLoading(true);
    
    // Fetch all teachers, campuses, camps, belt classes, and partnership classes in ONE single consolidated API call
    useDataStore.getState().fetchTeachersOverview(apiCampusId)
      .finally(() => {
        setIsLocalLoading(false);
        setHasFetchedOnce(true);
      });
  }, [selectedCampusFilter, urlCampusId]);
  /* eslint-enable react-hooks/set-state-in-effect */


  const getTeacherPriority = useCallback((t, currentCampusId) => {
    let assignedCamps = t.assignedCamps || [];
    let assignedBelts = t.assignedBelts || [];
    let assignedPartnerships = t.assignedPartnerships || t.assigned_partnerships || t.assignedPartners || t.assigned_partners || t.assignedPartnerClasses || t.assigned_partner_classes || [];
    
    if (currentCampusId && currentCampusId !== 'all') {
      assignedCamps = assignedCamps.filter(c => 
        String(c.campus_id || c.campusId) === String(currentCampusId) || 
        (camps || []).some(cls => String(cls.id || cls.camp_id) === String(c.camp_id) && String(cls.campusId || cls.campus_id) === String(currentCampusId))
      );
      assignedBelts = assignedBelts.filter(b => 
        String(b.campus_id || b.campusId) === String(currentCampusId) ||
        (beltClasses || []).some(cls => String(cls.id || cls.class_id) === String(b.class_id) && String(cls.campusId || cls.campus_id) === String(currentCampusId))
      );
      assignedPartnerships = assignedPartnerships.filter(b => 
        String(b.campus_id || b.campusId) === String(currentCampusId) ||
        (partnershipClasses || []).some(cls => String(cls.id || cls.class_id) === String(b.class_id || b.id) && String(cls.campusId || cls.campus_id) === String(currentCampusId))
      );
    }

    const liveCampsCount = assignedCamps.filter(c => c.status === 'active' || c.status === 'live').length;
    const futureCampsCount = assignedCamps.filter(c => c.status === 'future').length;
    const pastCampsCount = assignedCamps.filter(c => c.status === 'past' || c.status === 'completed').length;
    const liveBeltsCount = assignedBelts.filter(c => c.status === 'active' || c.status === 'live').length;
    const futureBeltsCount = assignedBelts.filter(c => c.status === 'future').length;
    const pastBeltsCount = assignedBelts.filter(c => c.status === 'past' || c.status === 'completed').length;
    const livePartnershipsCount = assignedPartnerships.filter(c => c.status === 'active' || c.status === 'live').length;
    const futurePartnershipsCount = assignedPartnerships.filter(c => c.status === 'future').length;
    const pastPartnershipsCount = assignedPartnerships.filter(c => c.status === 'past' || c.status === 'completed').length;
    
    const storeCampsCount = (camps || []).filter(cls => (cls.status === 'active' || cls.status === 'live') && (String(cls.teacherId || cls.teacher_id) === String(t.id) || (cls.teacherIds && cls.teacherIds.map(String).includes(String(t.id))))).length;
    const storeBeltsCount = (beltClasses || []).filter(cls => (cls.status === 'active' || cls.status === 'live') && (String(cls.teacher_id || cls.teacherId) === String(t.id) || (cls.teacherIds && cls.teacherIds.map(String).includes(String(t.id))))).length;
    const storePartnershipsCount = (partnershipClasses || []).filter(cls => (cls.status === 'active' || cls.status === 'live') && (String(cls.teacher_id || cls.teacherId) === String(t.id) || (cls.teacherIds && cls.teacherIds.map(String).includes(String(t.id))))).length;

    if (liveCampsCount > 0 || liveBeltsCount > 0 || livePartnershipsCount > 0 || storeCampsCount > 0 || storeBeltsCount > 0 || storePartnershipsCount > 0) return 1;
    if (futureCampsCount > 0 || futureBeltsCount > 0 || futurePartnershipsCount > 0) return 2;
    if (pastCampsCount > 0 || pastBeltsCount > 0 || pastPartnershipsCount > 0) return 3;
    return 4;
  }, [camps, beltClasses, partnershipClasses]);

  const filteredTeachers = useMemo(() => {
    let list = teachers;
    const currentCampusId = urlCampusId || sessionStorage.getItem("activeCampusId");

    const managedCampusIds = new Set([
      ...(user?.campusIds || []),
      ...(user?.campus_ids || []),
      ...(user?.campusId ? [user.campusId] : []),
      ...(user?.campus_id ? [user.campus_id] : []),
      ...(campuses || []).map(c => String(c.campus_id || c.id))
    ].map(String));

    if (currentCampusId && currentCampusId !== 'all') {
      list = teachers.filter(t => {
        const hasCampusClass = (camps || []).some(cls => 
          String(cls.campusId || cls.campus_id) === String(currentCampusId) && (
            String(cls.teacherId || cls.teacher_id) === String(t.id) || 
            (cls.teacherIds && cls.teacherIds.map(String).includes(String(t.id))) ||
            (cls.teacher_ids && cls.teacher_ids.map(String).includes(String(t.id))) ||
            (cls.teachers && cls.teachers.some(teacher => String(teacher.admin_id || teacher.id) === String(t.id)))
          )
        );
        const hasBeltClass = (beltClasses || []).some(cls =>
          String(cls.campus_id || cls.campusId) === String(currentCampusId) && (
            String(cls.teacher_id) === String(t.id) || 
            (cls.teacher_ids && cls.teacher_ids.map(String).includes(String(t.id))) ||
            (cls.teachers && cls.teachers.some(teacher => String(teacher.admin_id || teacher.id) === String(t.id)))
          )
        );
        const hasPartnershipClass = (partnershipClasses || []).some(cls =>
          String(cls.campus_id || cls.campusId) === String(currentCampusId) && (
            String(cls.teacher_id) === String(t.id) || 
            (cls.teacher_ids && cls.teacher_ids.map(String).includes(String(t.id))) ||
            (cls.teachers && cls.teachers.some(teacher => String(teacher.admin_id || teacher.id) === String(t.id)))
          )
        );
        const hasAssignedCamp = (t.assignedCamps || []).some(c => String(c.campus_id || c.campusId) === String(currentCampusId));
        const hasAssignedBelt = (t.assignedBelts || []).some(b => String(b.campus_id || b.campusId) === String(currentCampusId));
        const hasAssignedPartnership = ((t.assignedPartnerships || t.assigned_partnerships || t.assignedPartners || t.assigned_partners || t.assignedPartnerClasses || t.assigned_partner_classes || [])).some(b => String(b.campus_id || b.campusId) === String(currentCampusId));
        const matchesCampusProp = String(t.campusId || t.campus_id || t.campus_id_prop || '') === String(currentCampusId) ||
                                  (t.campusIds && t.campusIds.map(String).includes(String(currentCampusId))) ||
                                  (t.campus_ids && t.campus_ids.map(String).includes(String(currentCampusId)));
        return hasCampusClass || hasBeltClass || hasPartnershipClass || hasAssignedCamp || hasAssignedBelt || hasAssignedPartnership || matchesCampusProp;
      });
    } else if (user && (user.role === 'admin' || user.role === 'group_admin' || user.role === 'owner')) {
      if (!managedCampusIds.has("all") && managedCampusIds.size > 0) {
        const filtered = teachers.filter(t => {
          const tCampusIds = [
            ...(t.campusIds || []),
            ...(t.campus_ids || []),
            ...(t.campusId ? [t.campusId] : []),
            ...(t.campus_id ? [t.campus_id] : []),
            ...(t.assignedCamps || []).map(c => String(c.campus_id || c.campusId)),
            ...(t.assignedBelts || []).map(b => String(b.campus_id || b.campusId)),
            ...((t.assignedPartnerships || t.assigned_partnerships || t.assignedPartners || t.assigned_partners || t.assignedPartnerClasses || t.assigned_partner_classes || []).map(p => String(p.campus_id || p.campusId)))
          ].map(String);

          const hasDirectMatch = tCampusIds.some(cid => managedCampusIds.has(cid));
          const hasClassInManaged = (camps || []).some(cls =>
            managedCampusIds.has(String(cls.campusId || cls.campus_id)) && (
              String(cls.teacherId || cls.teacher_id) === String(t.id) ||
              (cls.teacherIds && cls.teacherIds.map(String).some(id => String(id) === String(t.id))) ||
              (cls.teachers && cls.teachers.some(teacher => String(teacher.admin_id || teacher.id) === String(t.id)))
            )
          );

          const hasBeltInManaged = (beltClasses || []).some(cls =>
            managedCampusIds.has(String(cls.campusId || cls.campus_id)) && (
              String(cls.teacher_id) === String(t.id) ||
              (cls.teacher_ids && cls.teacher_ids.map(String).some(id => String(id) === String(t.id))) ||
              (cls.teachers && cls.teachers.some(teacher => String(teacher.admin_id || teacher.id) === String(t.id)))
            )
          );

          const hasPartnershipInManaged = (partnershipClasses || []).some(cls =>
            managedCampusIds.has(String(cls.campusId || cls.campus_id)) && (
              String(cls.teacher_id || cls.teacherId) === String(t.id) ||
              (cls.teacher_ids && cls.teacher_ids.map(String).some(id => String(id) === String(t.id))) ||
              (cls.teachers && cls.teachers.some(teacher => String(teacher.admin_id || teacher.id) === String(t.id)))
            )
          );

          return hasDirectMatch || hasClassInManaged || hasBeltInManaged || hasPartnershipInManaged;
        });
        list = filtered;
      }
    }

    return list
      .filter((t) => {
        if (searchQuery) {
          const q = searchQuery.toLowerCase();
          const matchesName = t.name?.toLowerCase().includes(q);
          const matchesEmail = t.email?.toLowerCase().includes(q);
          if (!matchesName && !matchesEmail) return false;
        }

        if (selectedStatusFilter !== 'all') {
          let assignedCamps = t.assignedCamps || [];
          let assignedBelts = t.assignedBelts || [];
          let assignedPartnerships = t.assignedPartnerships || t.assigned_partnerships || t.assignedPartners || t.assigned_partners || t.assignedPartnerClasses || t.assigned_partner_classes || [];
          if (currentCampusId && currentCampusId !== 'all') {
            assignedCamps = assignedCamps.filter(c => String(c.campus_id || c.campusId) === String(currentCampusId));
            assignedBelts = assignedBelts.filter(b => String(b.campus_id || b.campusId) === String(currentCampusId));
            assignedPartnerships = assignedPartnerships.filter(p => String(p.campus_id || p.campusId) === String(currentCampusId));
          }

          const storeCamps = (camps || []).filter(cls => 
            String(cls.teacherId || cls.teacher_id) === String(t.id) || 
            (cls.teacherIds && cls.teacherIds.map(String).includes(String(t.id))) ||
            (cls.teacher_ids && cls.teacher_ids.map(String).includes(String(t.id)))
          ).map(c => ({ status: c.status || 'active' }));

          const storeBelts = (beltClasses || []).filter(cls => 
            String(cls.teacher_id || cls.teacherId) === String(t.id) || 
            (cls.teacherIds && cls.teacherIds.map(String).includes(String(t.id))) ||
            (cls.teacher_ids && cls.teacher_ids.map(String).includes(String(t.id)))
          ).map(b => ({ status: b.status || 'active' }));

          const storePartnerships = (partnershipClasses || []).filter(cls => 
            String(cls.teacher_id || cls.teacherId) === String(t.id) || 
            (cls.teacherIds && cls.teacherIds.map(String).includes(String(t.id))) ||
            (cls.teacher_ids && cls.teacher_ids.map(String).includes(String(t.id)))
          ).map(p => ({ status: p.status || 'active' }));

          const allClasses = [
            ...assignedCamps,
            ...assignedBelts,
            ...assignedPartnerships,
            ...storeCamps,
            ...storeBelts,
            ...storePartnerships
          ];

          const liveCount = allClasses.filter(c => c.status === 'active' || c.status === 'live').length;
          const futureCount = allClasses.filter(c => c.status === 'future').length;
          const pastCount = allClasses.filter(c => c.status === 'past' || c.status === 'completed').length;

          let calculatedStatus = 'never_assigned';
          if (liveCount > 0) calculatedStatus = 'live';
          else if (futureCount > 0) calculatedStatus = 'future';
          else if (pastCount > 0) calculatedStatus = 'past_only';

          if (calculatedStatus !== selectedStatusFilter) return false;
        }

        return true;
      })
      .sort((a, b) => {
        const pA = getTeacherPriority(a, currentCampusId);
        const pB = getTeacherPriority(b, currentCampusId);
        if (pA !== pB) return pA - pB;
        const nameA = a.name || 'Unknown';
        const nameB = b.name || 'Unknown';
        return nameA.localeCompare(nameB);
      });
  }, [teachers, user, searchQuery, camps, beltClasses, partnershipClasses, selectedStatusFilter, campuses, urlCampusId, getTeacherPriority]);

  if (user?.role === 'teacher') {
    return <Navigate to="/dashboard" replace />;
  }

  // Redirect legacy /teachers?tab=schedule to dedicated /schedule page
  if (searchParams.get('tab') === 'schedule') {
    const slug = sessionStorage.getItem("activeCampusNameSlug") || (sessionStorage.getItem("activeCampusName") ? sessionStorage.getItem("activeCampusName").toLowerCase().replace(/[^a-z0-9]+/g, '-') : 'campus');
    const redirectUrl = activeCampusId 
      ? `/${slug}/${activeCampusId}/schedule`
      : '/schedule';
    return <Navigate to={redirectUrl} replace />;
  }

  const handleDelete = (id, name) => {
    setConfirmDelete({
      show: true,
      teacherId: id,
      teacherName: name
    });
  };

  const handleEdit = (teacher) => {
    setEditingTeacher(teacher);
    setShowModal(true);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-4 h-[calc(100vh-76px)] lg:h-[calc(100vh-28px)] flex flex-col font-sans"
    >
      {/* Top Header Section: Title on Left, Controls on Right */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-1 shrink-0">
        <div>
          <CampusBadge />
          <div className="flex items-center flex-wrap gap-3">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
              Teachers Directory
            </h1>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-blue-50/90 text-[#1865F2] border border-blue-200/70 shadow-2xs">
              <Users className="w-3.5 h-3.5" />
              <span>{filteredTeachers.length} {filteredTeachers.length === 1 ? 'Teacher' : 'Teachers'}</span>
            </span>
          </div>
          <p className="text-xs font-semibold text-slate-500 mt-1">
            Manage instructors, class assignments, and campus availability
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0 w-full md:w-auto">
          {/* Search Input */}
          <div className="relative w-full sm:w-[280px] md:w-[320px]">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#1865F2]/60" />
            <input
              type="text"
              placeholder="Search teachers by name or email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 h-11 bg-white hover:bg-slate-50/50 border border-slate-200/90 focus:bg-white focus:border-[#1865F2] focus:ring-4 focus:ring-[#1865F2]/10 focus:outline-none transition-all text-xs text-slate-800 rounded-xl placeholder-slate-400 shadow-xs font-medium"
            />
          </div>

          {/* Floating Filter Dropdown */}
          <div className="relative shrink-0 flex items-center" ref={filterDropdownRef}>
            <button
              type="button"
              onClick={() => setShowFilterDropdown(!showFilterDropdown)}
              className={`h-11 px-4 rounded-xl border font-semibold text-xs transition-all flex items-center justify-center gap-2 cursor-pointer shadow-xs ${
                showFilterDropdown
                  ? 'border-slate-300 bg-slate-100 text-slate-900 shadow-inner'
                  : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200/90'
              }`}
            >
              <Filter className="w-3.5 h-3.5 text-slate-500" />
              <span>{showFilterDropdown ? "Close" : "Filters"}</span>
              {(selectedCampusFilter !== 'all' || selectedStatusFilter !== 'all') && (
                <span className="w-2 h-2 rounded-full bg-blue-600 animate-pulse ml-0.5" />
              )}
            </button>

            <AnimatePresence>
              {showFilterDropdown && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.8, y: -15, filter: "blur(8px)" }}
                  animate={{ opacity: 1, scale: 1, y: 0, filter: "blur(0px)" }}
                  exit={{ opacity: 0, scale: 0.9, y: -10, filter: "blur(4px)" }}
                  transition={{ 
                    type: "spring", 
                    stiffness: 400, 
                    damping: 25,
                    mass: 0.8
                  }}
                  className="absolute right-0 top-[calc(100%+12px)] w-72 sm:w-[300px] bg-white/95 backdrop-blur-xl rounded-3xl shadow-[0_24px_50px_-12px_rgba(15,23,42,0.25)] border border-slate-200/60 p-5 z-50 origin-top-right space-y-4"
                >
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100/80 px-1">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Filter</span>
                    {(selectedCampusFilter !== 'all' || selectedStatusFilter !== 'all') && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedCampusFilter('all');
                          setSelectedStatusFilter('all');
                          setShowFilterDropdown(false);
                        }}
                        className="text-[10px] font-bold text-blue-600 hover:underline cursor-pointer"
                      >
                        Reset
                      </button>
                    )}
                  </div>

                  {/* Status Selector */}
                  <div className="space-y-2">
                    <span className="text-[9.5px] font-extrabold text-slate-400 uppercase tracking-wider block px-1 mb-2">Status</span>
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { key: 'all', label: 'All Statuses', color: 'bg-slate-400' },
                        { key: 'live', label: 'Current', color: 'bg-emerald-500' },
                        { key: 'future', label: 'Future', color: 'bg-blue-500' },
                        { key: 'past_only', label: 'Past Only', color: 'bg-amber-500' },
                        { key: 'never_assigned', label: 'Unassigned', color: 'bg-rose-500' },
                      ].map((statusOpt, index) => {
                        const isSelected = selectedStatusFilter === statusOpt.key;
                        return (
                          <button
                            key={statusOpt.key}
                            type="button"
                            onClick={() => {
                              setSelectedStatusFilter(statusOpt.key);
                              setShowFilterDropdown(false);
                            }}
                            className={`w-full px-2 py-2.5 rounded-xl text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-all duration-150 cursor-pointer border ${
                              index === 0 ? 'col-span-2' : ''
                            } ${
                              isSelected
                                ? 'bg-blue-50/80 text-blue-600 font-bold border-blue-200 shadow-sm shadow-blue-100/50'
                                : 'bg-white hover:bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300 shadow-sm'
                            }`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${statusOpt.color}`} />
                            <span className="truncate">{statusOpt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Campus Selector */}
                  {!activeCampusId && (
                    <div className="space-y-2 pt-3 border-t border-slate-100">
                      <span className="text-[9.5px] font-extrabold text-slate-400 uppercase tracking-wider block px-1 mb-2">Campuses</span>
                      <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto custom-scrollbar p-0.5">
                        <button
                          type="button"
                          onClick={() => handleCampusFilterChange('all')}
                          className={`col-span-2 w-full px-2 py-2.5 rounded-xl text-[11px] font-semibold flex items-center justify-center transition-all duration-150 cursor-pointer border ${
                            selectedCampusFilter === 'all'
                              ? 'bg-blue-50/80 text-blue-600 font-bold border-blue-200 shadow-sm shadow-blue-100/50'
                              : 'bg-white hover:bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300 shadow-sm'
                          }`}
                        >
                          <span className="truncate">All Campuses</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCampusFilterChange('unassigned')}
                          className={`col-span-2 w-full px-2 py-2.5 rounded-xl text-[11px] font-semibold flex items-center justify-center transition-all duration-150 cursor-pointer border ${
                            selectedCampusFilter === 'unassigned'
                              ? 'bg-blue-50/80 text-blue-600 font-bold border-blue-200 shadow-sm shadow-blue-100/50'
                              : 'bg-white hover:bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300 shadow-sm'
                          }`}
                        >
                          <span className="truncate">Unassigned</span>
                        </button>
                        {campuses.map((camp) => {
                          const cid = String(camp.id || camp.campus_id);
                          const name = camp.campus_name || camp.name;
                          const isSelected = String(selectedCampusFilter) === cid;
                          return (
                            <button
                              key={cid}
                              type="button"
                              onClick={() => handleCampusFilterChange(cid)}
                              className={`w-full px-2 py-2.5 rounded-xl text-[11px] font-semibold flex items-center justify-center transition-all duration-150 cursor-pointer border ${
                                isSelected
                                  ? 'bg-blue-50/80 text-blue-600 font-bold border-blue-200 shadow-sm shadow-blue-100/50'
                                  : 'bg-white hover:bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300 shadow-sm'
                              }`}
                            >
                              <span className="truncate">{name}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <Button
            variant="accent"
            icon={Plus}
            onClick={() => {
              setEditingTeacher(null);
              setShowModal(true);
            }}
            className="h-11 px-4 text-xs font-bold rounded-xl shadow-xs shrink-0"
          >
            Add Teacher
          </Button>
        </div>
      </div>

        {/* Table Only View */}
      {/* Redesigned Table Skeleton Loading View */}
      {(isFetchingTeachers || isLocalLoading) ? (
        <Card
          className="overflow-hidden border border-[#1865F2]/12 rounded-2xl bg-white"
          style={{ boxShadow: '0 8px 32px rgba(24, 101, 242, 0.08)' }}
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-150/80 text-xs font-bold text-gray-400 uppercase tracking-wider align-middle bg-slate-50">
                  <th className="py-4 px-6 text-left align-middle w-[20%]">
                    <div className="h-3.5 bg-slate-200/80 rounded-md w-16 animate-shimmer" />
                  </th>
                  <th className="py-4 px-6 text-left align-middle w-[20%]">
                    <div className="h-3.5 bg-slate-200/80 rounded-md w-24 animate-shimmer" />
                  </th>
                  <th className="py-4 px-6 text-left align-middle w-[15%]">
                    <div className="h-3.5 bg-slate-200/80 rounded-md w-20 animate-shimmer" />
                  </th>
                  <th className="py-4 px-6 text-left align-middle w-[25%]">
                    <div className="h-3.5 bg-slate-200/80 rounded-md w-24 animate-shimmer" />
                  </th>
                  <th className="py-4 px-6 text-center align-middle w-[10%]">
                    <div className="h-3.5 bg-slate-200/80 rounded-md w-24 mx-auto animate-shimmer" />
                  </th>
                  <th className="py-4 px-6 text-center align-middle w-[10%]">
                    <div className="h-3.5 bg-slate-200/80 rounded-md w-16 mx-auto animate-shimmer" />
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {[1, 2, 3, 4, 5].map((idx) => (
                  <tr key={idx} className="align-middle">
                    <td className="py-3.5 px-6 text-left align-middle">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-slate-200/70 animate-shimmer shrink-0" />
                        <div className="h-3.5 bg-slate-200/80 rounded-md w-28 animate-shimmer" />
                      </div>
                    </td>
                    <td className="py-3.5 px-6 text-left align-middle">
                      <div className="h-3.5 bg-slate-200/60 rounded-md w-36 animate-shimmer" />
                    </td>
                    <td className="py-3.5 px-6 text-left align-middle">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <div className="h-5 bg-slate-200/60 rounded border border-slate-200/40 w-16 animate-shimmer" />
                        <div className="h-5 bg-slate-200/60 rounded border border-slate-200/40 w-12 animate-shimmer" />
                      </div>
                    </td>
                    <td className="py-3.5 px-6 text-left align-middle">
                      <div className="flex items-center gap-1.5">
                        <div className="h-6 bg-blue-50/70 border border-blue-100/50 rounded-lg w-28 animate-shimmer" />
                        {idx % 2 === 0 && (
                          <div className="h-6 bg-slate-100/80 border border-slate-200/40 rounded-lg w-20 animate-shimmer" />
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-6 text-center align-middle">
                      <div className="h-6 bg-emerald-50/80 border border-emerald-100/60 rounded-lg w-20 mx-auto animate-shimmer" />
                    </td>
                    <td className="py-3.5 px-6 text-center align-middle">
                      <div className="flex items-center justify-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-slate-100 border border-slate-200/50 animate-shimmer" />
                        <div className="w-7 h-7 rounded-lg bg-slate-100 border border-slate-200/50 animate-shimmer" />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : filteredTeachers.length > 0 ? (
        <Card
          className="overflow-hidden border border-[#1865F2]/12 rounded-2xl bg-white flex-1 min-h-0 flex flex-col"
          style={{ boxShadow: '0 8px 32px rgba(24, 101, 242, 0.08)' }}
        >
          <div className="flex-1 min-h-0 overflow-auto custom-scrollbar">
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 z-10 shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
                <tr className="border-b border-gray-150/80 text-xs font-bold text-gray-400 uppercase tracking-wider align-middle">
                  <th className="py-4 px-6 bg-slate-50 text-left align-middle w-[20%]">Name</th>
                  <th className="py-4 px-6 bg-slate-50 text-left align-middle w-[20%]">Email Address</th>
                  <th className="py-4 px-6 bg-slate-50 text-left align-middle w-[15%]">Campuses</th>
                  <th className="py-4 px-6 bg-slate-50 text-left align-middle w-[25%]">Assigned Classes</th>
                  <th className="py-4 px-6 bg-slate-50 text-center align-middle w-[10%]">Assigned Status</th>
                  <th className="py-4 px-6 bg-slate-50 text-center align-middle w-[10%]">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-xs">
                {filteredTeachers.map((t, teacherIndex) => {
                  const currentCampusId = urlCampusId || sessionStorage.getItem("activeCampusId");
                  let assignedCamps = t.assignedCamps || [];
                  let assignedBelts = t.assignedBelts || [];
                  let assignedPartnerships = t.assignedPartnerships || t.assigned_partnerships || t.assignedPartners || t.assigned_partners || t.assignedPartnerClasses || t.assigned_partner_classes || [];
                  if (currentCampusId && currentCampusId !== 'all') {
                    assignedCamps = assignedCamps.filter(c => String(c.campus_id || c.campusId) === String(currentCampusId) || (camps || []).some(cls => String(cls.id || cls.camp_id) === String(c.camp_id) && String(cls.campusId || cls.campus_id) === String(currentCampusId)));
                    assignedBelts = assignedBelts.filter(b => String(b.campus_id || b.campusId) === String(currentCampusId) || (beltClasses || []).some(cls => String(cls.id || cls.class_id) === String(b.class_id) && String(cls.campusId || cls.campus_id) === String(currentCampusId)));
                    assignedPartnerships = assignedPartnerships.filter(p => String(p.campus_id || p.campusId) === String(currentCampusId) || (partnershipClasses || []).some(cls => String(cls.id || cls.class_id) === String(p.class_id || p.id) && String(cls.campusId || cls.campus_id) === String(currentCampusId)));
                  }

                  const todayStr = new Date().toISOString().split('T')[0];

                  const storeCampsForTeacher = (camps || []).filter(cls => 
                    String(cls.teacherId || cls.teacher_id) === String(t.id) || 
                    (cls.teacherIds && cls.teacherIds.map(String).includes(String(t.id))) ||
                    (cls.teacher_ids && cls.teacher_ids.map(String).includes(String(t.id))) ||
                    (cls.teachers && cls.teachers.some(teacher => String(teacher.admin_id || teacher.id) === String(t.id)))
                  ).map(c => {
                    const start = c.startDate || c.start_date || '';
                    const end = c.endDate || c.end_date || '';
                    let campStatus = c.status || 'active';
                    if (start && end) {
                      if (end < todayStr) {
                        campStatus = 'past';
                      } else if (start > todayStr) {
                        campStatus = 'future';
                      } else {
                        campStatus = 'active';
                      }
                    }
                    return {
                      id: c.id || c.camp_id,
                      name: c.name || c.camp_name,
                      startDate: start,
                      endDate: end,
                      status: campStatus,
                      type: 'camp',
                      campusId: c.campusId || c.campus_id || currentCampusId,
                      color: c.color
                    };
                  });

                  const storeBeltsForTeacher = (beltClasses || []).filter(cls => 
                    String(cls.teacher_id || cls.teacherId) === String(t.id) || 
                    (cls.teacherIds && cls.teacherIds.map(String).includes(String(t.id))) ||
                    (cls.teacher_ids && cls.teacher_ids.map(String).includes(String(t.id))) ||
                    (cls.teachers && cls.teachers.some(teacher => String(teacher.admin_id || teacher.id) === String(t.id)))
                  ).map(b => {
                    const start = b.start_date || '';
                    const end = b.end_date || '';
                    let beltStatus = 'active';
                    if (end && end < todayStr) {
                      beltStatus = 'past';
                    } else if (start && start > todayStr) {
                      beltStatus = 'future';
                    } else if (b.status) {
                      beltStatus = b.status;
                    }
                    return {
                      id: b.id || b.class_id,
                      name: b.name || b.class_name,
                      startDate: start,
                      endDate: end,
                      status: beltStatus,
                      type: 'belt',
                      campusId: b.campusId || b.campus_id || currentCampusId,
                      color: b.color || '#1865F2'
                    };
                  });

                  const storePartnershipsForTeacher = (partnershipClasses || []).filter(cls => 
                    String(cls.teacher_id || cls.teacherId) === String(t.id) || 
                    (cls.teacherIds && cls.teacherIds.map(String).includes(String(t.id))) ||
                    (cls.teacher_ids && cls.teacher_ids.map(String).includes(String(t.id))) ||
                    (cls.teachers && cls.teachers.some(teacher => String(teacher.admin_id || teacher.id) === String(t.id)))
                  ).map(p => ({
                    id: p.id || p.class_id,
                    name: p.name || p.class_name || p.partnership_name,
                    startDate: p.start_date,
                    endDate: p.end_date,
                    status: p.status || 'active',
                    type: 'partnership',
                    campusId: p.campusId || p.campus_id || currentCampusId,
                    color: p.color || p.partnershipColor || '#1865F2'
                  }));

                  const rawCombinedClasses = [
                    ...assignedCamps.map(c => {
                      const start = c.start_date || '';
                      const end = c.end_date || '';
                      let campStatus = c.status;
                      if (!campStatus && start && end) {
                        campStatus = end < todayStr ? 'past' : (start > todayStr ? 'future' : 'active');
                      }
                      return {
                        id: c.camp_id || c.id,
                        name: c.camp_name || c.name,
                        startDate: start,
                        endDate: end,
                        status: campStatus,
                        type: 'camp',
                        campusId: c.campus_id || c.campusId || currentCampusId
                      };
                    }),
                    ...assignedBelts.map(b => {
                      const start = b.start_date || '';
                      const end = b.end_date || '';
                      let beltStatus = b.status;
                      if (!beltStatus && start && end) {
                        beltStatus = end < todayStr ? 'past' : (start > todayStr ? 'future' : 'active');
                      }
                      return {
                        id: b.class_id || b.id,
                        name: b.class_name || b.name,
                        startDate: start,
                        endDate: end,
                        status: beltStatus,
                        type: 'belt',
                        campusId: b.campus_id || b.campusId || currentCampusId
                      };
                    }),
                    ...assignedPartnerships.map(p => {
                      const start = p.start_date || '';
                      const end = p.end_date || '';
                      let pStatus = p.status;
                      if (!pStatus && start && end) {
                        pStatus = end < todayStr ? 'past' : (start > todayStr ? 'future' : 'active');
                      }
                      return {
                        id: p.class_id || p.id,
                        name: p.class_name || p.name || p.partnership_name,
                        startDate: start,
                        endDate: end,
                        status: pStatus,
                        type: 'partnership',
                        campusId: p.campus_id || p.campusId || currentCampusId
                      };
                    }),
                    ...storeCampsForTeacher,
                    ...storeBeltsForTeacher,
                    ...storePartnershipsForTeacher
                  ];

                  const uniqueClassesMap = new Map();
                  rawCombinedClasses.forEach(c => {
                    if (c && (c.id || c.name)) {
                      const idKey = String(c.id || c.name);
                      if (!uniqueClassesMap.has(idKey)) {
                        uniqueClassesMap.set(idKey, { ...c });
                      } else {
                        const existing = uniqueClassesMap.get(idKey);
                        // Prefer explicit active status over past
                        const resolvedStatus = (c.status === 'active' || existing.status === 'active')
                          ? 'active'
                          : (c.status || existing.status);
                        uniqueClassesMap.set(idKey, { ...existing, ...c, status: resolvedStatus, type: c.type || existing.type });
                      }
                    }
                  });
                  let teacherClasses = Array.from(uniqueClassesMap.values());
                  
                  if (currentCampusId && currentCampusId !== 'all') {
                    teacherClasses = teacherClasses.filter(c => String(c.campusId) === String(currentCampusId));
                  }

                  // Sort classes: Active first, then Future, then Past
                  teacherClasses.sort((a, b) => {
                    const statusOrder = { 'active': 1, 'live': 1, 'future': 2, 'past': 3, 'completed': 3 };
                    const orderA = statusOrder[a.status] || 4;
                    const orderB = statusOrder[b.status] || 4;
                    return orderA - orderB;
                  });

                  const liveCount = teacherClasses.filter(c => c.status === 'active' || c.status === 'live').length;
                  const futureCount = teacherClasses.filter(c => c.status === 'future').length;
                  const pastCount = teacherClasses.filter(c => c.status === 'past' || c.status === 'completed').length;

                  return (
                    <tr key={t.id} className="hover:bg-gray-50/60 transition-all duration-150 group align-middle">
                      <td className="py-3 px-6 text-left align-middle">
                        <span className="font-semibold text-gray-900 block">
                          {t.name}
                        </span>
                      </td>
                      <td className="py-3 px-6 text-left align-middle text-gray-500 font-medium font-mono text-[11px]">
                        {t.email}
                      </td>
                      <td className="py-3 px-6 text-left align-middle">
                        <div className="flex flex-wrap gap-1">
                          {(() => {
                            const teacherCampuses = [
                              ...(t.campusIds || []),
                              ...(t.campus_ids || []),
                              ...(t.campusId ? [t.campusId] : []),
                              ...(t.campus_id ? [t.campus_id] : []),
                              ...(t.assignedCamps || []).map(c => c.campus_id || c.campusId),
                              ...(t.assignedBelts || []).map(b => b.campus_id || b.campusId),
                              ...(assignedPartnerships || []).map(p => p.campus_id || p.campusId),
                              ...teacherClasses.map(c => c.campusId || c.campus_id)
                            ];
                            const uniqueCampusIds = [...new Set(teacherCampuses.map(String).filter(id => id && id !== 'undefined' && id !== 'null'))];
                            const uniqueCampusNames = uniqueCampusIds.map(id => campusMap[id]).filter(Boolean);
                            
                            if (uniqueCampusNames.length === 0) return <span className="text-gray-400 italic text-[11px]">None</span>;
                            if (uniqueCampusNames.length === 1) return (
                              <span className="px-2 py-1 bg-slate-100 text-slate-700 rounded-md text-[10.5px] font-semibold border border-slate-200 truncate max-w-[120px]" title={uniqueCampusNames[0]}>
                                {uniqueCampusNames[0]}
                              </span>
                            );
                            return (
                                <div className="flex items-center gap-1.5">
                                  <span className="px-2 py-1 bg-slate-100 text-slate-700 rounded-md text-[10.5px] font-semibold border border-slate-200 truncate max-w-[90px]" title={uniqueCampusNames[0]}>
                                    {uniqueCampusNames[0]}
                                  </span>
                                  <div className="relative group/campuses" data-popover-root>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setActivePopover(prev => 
                                          prev?.type === 'campuses' && prev?.id === t.id ? null : { type: 'campuses', id: t.id }
                                        );
                                      }}
                                      className={`px-1.5 py-1 rounded-md text-[10.5px] font-bold border cursor-pointer transition-colors flex items-center justify-center ${
                                        activePopover?.type === 'campuses' && activePopover?.id === t.id
                                          ? 'bg-[#1865F2] text-white border-[#1865F2]'
                                          : 'bg-[#1865F2]/10 hover:bg-[#1865F2]/20 text-[#1865F2] border-[#1865F2]/20'
                                      }`}
                                    >
                                      +{uniqueCampusNames.length - 1}
                                    </button>
                                    {(() => {
                                      const showAbove = teacherIndex >= 3;
                                      const isPinned = activePopover?.type === 'campuses' && activePopover?.id === t.id;
                                      return (
                                        <div
                                          onClick={(e) => e.stopPropagation()}
                                          className={`${
                                            isPinned
                                              ? 'visible opacity-100'
                                              : 'invisible opacity-0 group-hover/campuses:visible group-hover/campuses:opacity-100'
                                          } transition-all duration-200 absolute left-1/2 -translate-x-1/2 z-50 pointer-events-auto w-56 ${
                                            showAbove
                                              ? 'bottom-full mb-2'
                                              : 'top-full mt-2'
                                          }`}
                                        >
                                          {!showAbove && (
                                            <div className="w-2.5 h-2.5 bg-white rotate-45 mx-auto mb-[-5px] border-l border-t border-slate-200/80 relative z-10"></div>
                                          )}
                                          <div className="bg-white text-slate-800 rounded-xl p-3 shadow-2xl border border-slate-200/80 relative">
                                            <div className="flex items-center justify-between pb-2 border-b border-slate-100 mb-2">
                                              <div className="flex items-center gap-1.5">
                                                <MapPin className="w-3.5 h-3.5 text-[#1865F2]" />
                                                <span className="text-[11px] font-bold text-slate-700">
                                                  All Campuses ({uniqueCampusNames.length})
                                                </span>
                                              </div>
                                              {isPinned && (
                                                <button
                                                  type="button"
                                                  onClick={() => setActivePopover(null)}
                                                  className="p-0.5 rounded text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
                                                >
                                                  <X className="w-3 h-3" />
                                                </button>
                                              )}
                                            </div>
                                            <div className="space-y-1 max-h-48 overflow-y-auto custom-scrollbar pr-1">
                                              {uniqueCampusNames.map((campName, idx) => (
                                                <div key={idx} className="flex items-center gap-2 text-[11px] text-slate-600 py-0.5">
                                                  <span className="w-1.5 h-1.5 rounded-full bg-[#1865F2] shrink-0"></span>
                                                  <span className="truncate">{campName}</span>
                                                </div>
                                              ))}
                                            </div>
                                          </div>
                                          {showAbove && (
                                            <div className="w-2.5 h-2.5 bg-white rotate-45 mx-auto -mt-1.5 border-r border-b border-slate-200/80 relative z-10"></div>
                                          )}
                                        </div>
                                      );
                                    })()}
                                  </div>
                                </div>
                              );
                            })()}
                        </div>
                      </td>
                      <td className="py-3 px-6 text-left align-middle">
                        {(() => {
                          if (teacherClasses.length === 0) {
                            return <span className="text-gray-300 italic">No Assigned Classes</span>;
                          }

                          const visibleClasses = teacherClasses.slice(0, 2);
                          const remainingClasses = teacherClasses.slice(2);

                          return (
                            <div className="flex flex-wrap items-center gap-1">
                              {visibleClasses.map((cls) => {
                                const isCamp = cls.type === 'camp';
                                const isPast = cls.status === 'past' || cls.status === 'completed';

                                return (
                                  <span
                                    key={cls.id}
                                    title={`${cls.name} (${isCamp ? 'Camp' : 'Belt Class'})${isPast ? ' - Past' : ''}`}
                                    className={`px-2.5 py-1 text-[10.5px] font-bold rounded-lg border flex items-center gap-1.5 shadow-2xs transition-opacity ${
                                      isPast 
                                        ? 'bg-slate-50 text-slate-500 border-slate-200/80 opacity-70' 
                                        : isCamp
                                          ? 'bg-emerald-50/80 text-emerald-800 border-emerald-200/60'
                                          : 'bg-blue-50/80 text-blue-800 border-blue-200/60'
                                    }`}
                                  >
                                    {isCamp ? (
                                      <Tent className={`w-3.5 h-3.5 shrink-0 ${isPast ? 'text-slate-400' : 'text-emerald-600'}`} />
                                    ) : (
                                      <Award className={`w-3.5 h-3.5 shrink-0 ${isPast ? 'text-slate-400' : 'text-blue-600'}`} />
                                    )}
                                    <span className="truncate max-w-[130px]">{cls.name}</span>
                                    <span className={`text-[8.5px] uppercase tracking-wider font-extrabold px-1.5 py-0.5 rounded shrink-0 ${
                                      isPast 
                                        ? 'bg-slate-200/70 text-slate-500'
                                        : isCamp 
                                          ? 'bg-emerald-100 text-emerald-700' 
                                          : 'bg-blue-100 text-blue-700'
                                    }`}>
                                      {isCamp ? 'Camp' : 'Belt'}
                                    </span>
                                    {isPast && (
                                      <span className="text-[8.5px] uppercase tracking-wider text-slate-400 font-semibold shrink-0">
                                        (Past)
                                      </span>
                                    )}
                                  </span>
                                );
                              })}

                              {remainingClasses.length > 0 && (
                                  <div className="relative group/classes" data-popover-root>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setActivePopover(prev => 
                                          prev?.type === 'classes' && prev?.id === t.id ? null : { type: 'classes', id: t.id }
                                        );
                                      }}
                                      className={`px-2 py-1 rounded-md text-[10.5px] font-bold border cursor-pointer transition-all flex items-center justify-center shadow-2xs ${
                                        activePopover?.type === 'classes' && activePopover?.id === t.id
                                          ? 'bg-[#1865F2] text-white border-[#1865F2]'
                                          : 'bg-[#1865F2]/10 hover:bg-[#1865F2]/20 text-[#1865F2] border-[#1865F2]/20'
                                      }`}
                                    >
                                      +{remainingClasses.length}
                                    </button>
                                    {(() => {
                                      const showAbove = teacherIndex >= 3;
                                      const isPinned = activePopover?.type === 'classes' && activePopover?.id === t.id;
                                      return (
                                        <div
                                          onClick={(e) => e.stopPropagation()}
                                          className={`${
                                            isPinned
                                              ? 'visible opacity-100'
                                              : 'invisible opacity-0 group-hover/classes:visible group-hover/classes:opacity-100'
                                          } transition-all duration-200 absolute right-0 z-50 pointer-events-auto w-76 ${
                                            showAbove
                                              ? 'bottom-full mb-2'
                                              : 'top-full mt-2'
                                          }`}
                                        >
                                          {!showAbove && (
                                            /* Tooltip arrow pointing up */
                                            <div className="w-2.5 h-2.5 bg-white rotate-45 ml-auto mr-4 mb-[-5px] border-l border-t border-slate-200/80 relative z-10"></div>
                                          )}
                                          <div className="bg-white text-slate-800 rounded-xl p-3.5 shadow-2xl border border-slate-200/90 text-left relative">
                                            <div className="flex items-center justify-between pb-2.5 border-b border-slate-150 mb-2.5">
                                              <span className="text-[11.5px] font-bold text-slate-800 flex items-center gap-1.5">
                                                <BookOpen className="w-3.5 h-3.5 text-[#1865F2]" />
                                                Assigned Classes
                                              </span>
                                              <div className="flex items-center gap-1.5">
                                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#1865F2]/10 text-[#1865F2] border border-[#1865F2]/20">
                                                  +{remainingClasses.length} more
                                                </span>
                                                {isPinned && (
                                                  <button
                                                    type="button"
                                                    onClick={() => setActivePopover(null)}
                                                    className="p-1 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
                                                  >
                                                    <X className="w-3.5 h-3.5" />
                                                  </button>
                                                )}
                                              </div>
                                            </div>

                                            <div className="space-y-1.5 max-h-60 overflow-y-auto custom-scrollbar pr-1.5">
                                              {remainingClasses.map((cls) => {
                                                const isCamp = cls.type === 'camp';
                                                const isPast = cls.status === 'past' || cls.status === 'completed';

                                                return (
                                                  <div
                                                    key={cls.id}
                                                    className={`flex items-center justify-between gap-2 p-1.5 rounded-lg text-[11px] border transition-colors ${
                                                      isPast
                                                        ? 'bg-slate-50/80 border-slate-150 text-slate-400 opacity-75'
                                                        : isCamp
                                                          ? 'bg-emerald-50/60 border-emerald-150 text-emerald-900'
                                                          : 'bg-blue-50/60 border-blue-150 text-blue-900'
                                                    }`}
                                                  >
                                                    <div className="flex items-center gap-1.5 min-w-0">
                                                      {isCamp ? (
                                                        <Tent className={`w-3.5 h-3.5 shrink-0 ${isPast ? 'text-slate-400' : 'text-emerald-600'}`} />
                                                      ) : (
                                                        <Award className={`w-3.5 h-3.5 shrink-0 ${isPast ? 'text-slate-400' : 'text-[#1865F2]'}`} />
                                                      )}
                                                      <span className={`truncate font-semibold ${isPast ? 'text-slate-500' : 'text-slate-800'}`}>
                                                        {cls.name}
                                                      </span>
                                                    </div>
                                                    <div className="flex items-center gap-1 shrink-0">
                                                      <span
                                                        className={`text-[8.5px] font-extrabold uppercase px-1.5 py-0.5 rounded ${
                                                          isPast
                                                            ? 'bg-slate-200/70 text-slate-500'
                                                            : isCamp
                                                              ? 'bg-emerald-100 text-emerald-700'
                                                              : 'bg-blue-100 text-blue-700'
                                                        }`}
                                                      >
                                                        {isCamp ? 'Camp' : 'Belt'}
                                                      </span>
                                                      {isPast && (
                                                        <span className="text-[8px] font-bold text-slate-400 uppercase bg-slate-100 px-1 py-0.5 rounded border border-slate-200/60">
                                                          Past
                                                        </span>
                                                      )}
                                                    </div>
                                                  </div>
                                                );
                                              })}
                                            </div>
                                          </div>
                                          {showAbove && (
                                            /* Tooltip arrow pointing down */
                                            <div className="w-2.5 h-2.5 bg-white rotate-45 ml-auto mr-4 -mt-1.5 border-r border-b border-slate-200/80 relative z-10"></div>
                                          )}
                                        </div>
                                      );
                                    })()}
                                  </div>
                              )}
                            </div>
                          );
                        })()}
                      </td>
                      <td className="py-3 px-6 text-center align-middle">
                        <div className="flex items-center justify-center">
                          {liveCount > 0 ? (
                            <span className="px-2.5 py-1 text-[11px] font-black rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-100/50 shadow-2xs uppercase tracking-wider inline-block text-center" title="Current Classes">
                              Current
                            </span>
                          ) : futureCount > 0 ? (
                            <span className="px-2.5 py-1 text-[11px] font-black rounded-lg bg-blue-50 text-blue-700 border border-blue-100/50 shadow-2xs uppercase tracking-wider inline-block text-center" title="Future Classes">
                              Future
                            </span>
                          ) : pastCount > 0 ? (
                            <span className="px-2.5 py-1 text-[11px] font-black rounded-lg bg-slate-100 text-slate-500 border border-slate-200/50 shadow-2xs uppercase tracking-wider inline-block text-center" title="Past Classes">
                              Past
                            </span>
                          ) : (
                            <span className="px-2.5 py-1 text-[11px] font-black rounded-lg bg-red-50 text-red-600 border border-red-100/50 shadow-2xs uppercase tracking-wider inline-block text-center" title="Unassigned Classes">
                              Unassigned
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-3 px-6 text-center align-middle">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleEdit(t);
                            }}
                            className="p-1.5 rounded-lg text-gray-400 hover:text-[#1865F2] hover:bg-slate-100 transition-all cursor-pointer"
                            title="Edit Teacher"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDelete(t.id, t.name);
                            }}
                            className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-all cursor-pointer"
                            title="Delete Teacher"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      ) : null}

        {hasFetchedOnce && !isFetchingTeachers && !isLocalLoading && filteredTeachers.length === 0 && (
          <div className="col-span-full flex-1 flex flex-col">
            <div className="flex-1 min-h-[calc(100vh-215px)] w-full flex flex-col items-center justify-center p-8 sm:p-12 relative overflow-hidden bg-gradient-to-b from-white via-slate-50/70 to-blue-50/30 rounded-3xl border border-slate-200/80 shadow-[0_20px_60px_-15px_rgba(24,101,242,0.06)] text-center my-auto">
              {/* Ambient Glow */}
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[520px] h-[520px] bg-gradient-to-tr from-[#1865F2]/10 via-indigo-400/8 to-cyan-300/10 rounded-full blur-3xl pointer-events-none" />
              <div className="absolute inset-0 bg-[radial-gradient(#1865F2_1px,transparent_1px)] [background-size:24px_24px] opacity-[0.03] pointer-events-none" />

              <div className="relative z-10 max-w-[440px] sm:max-w-[480px] w-full mb-6 flex items-center justify-center">
                <img 
                  src={noCampusImg} 
                  alt="No teachers yet" 
                  className="w-full h-auto max-h-[270px] sm:max-h-[300px] object-contain drop-shadow-[0_16px_32px_rgba(24,101,242,0.12)] pointer-events-none select-none transition-transform duration-300 hover:scale-[1.02]"
                />
              </div>

              <h3 className="relative z-10 text-2xl sm:text-3xl font-extrabold text-slate-900 mb-2.5 tracking-tight">
                No teachers found
              </h3>
              <p className="relative z-10 text-xs sm:text-sm font-medium text-slate-500 max-w-[480px] leading-relaxed mb-8">
                Get started by adding your first teacher. Once added, you can assign them to classes and manage their schedules — all in one place.
              </p>
              <Button
                variant="accent"
                size="lg"
                icon={Plus}
                onClick={() => {
                  setEditingTeacher(null);
                  setShowModal(true);
                }}
                className="relative z-10 !rounded-2xl shadow-xl shadow-[#1865F2]/25 hover:shadow-[#1865F2]/35 hover:-translate-y-0.5 active:translate-y-0 transition-all px-8 py-3.5 text-sm font-bold tracking-wide"
              >
                Add Teacher Profile
              </Button>
            </div>
          </div>
        )}


      <TeacherAddModal
        open={showModal}
        onClose={() => {
          setShowModal(false);
          setEditingTeacher(null);
        }}
        editingTeacher={editingTeacher}
      />

      {/* Custom Delete Confirmation Modal */}
      <Modal
        open={confirmDelete.show}
        onClose={() => setConfirmDelete({ show: false, teacherId: null, teacherName: '' })}
        title="Delete Teacher Profile"
        size="sm"
      >
        <div className="space-y-4 py-2 text-center">
          <div className="w-12 h-12 rounded-full bg-red-50 text-red-500 flex items-center justify-center mx-auto shadow-sm">
            <Trash2 className="w-6 h-6" />
          </div>
          
          <div className="space-y-1.5">
            <h4 className="text-sm font-black text-slate-800">Confirm Account Deletion</h4>
            <p className="text-xs text-slate-500 leading-relaxed max-w-xs mx-auto">
              Are you sure you want to delete <span className="font-bold text-slate-700">"{confirmDelete.teacherName}"</span>? This action is permanent and cannot be undone.
            </p>
          </div>

          <div className="flex gap-3 pt-3">
            <Button
              type="button"
              variant="ghost"
              className="flex-1 text-xs py-2"
              onClick={() => setConfirmDelete({ show: false, teacherId: null, teacherName: '' })}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="accent"
              className="flex-1 bg-red-600 hover:bg-red-700 text-white border-none text-xs py-2"
              disabled={confirmDelete.isDeleting}
              onClick={async () => {
                if (confirmDelete.isDeleting) return;
                setConfirmDelete(prev => ({ ...prev, isDeleting: true }));
                try {
                  await deleteTeacher(confirmDelete.teacherId);
                  setConfirmDelete({ show: false, teacherId: null, teacherName: '', isDeleting: false });
                } catch (err) {
                  if (err.response?.status === 404) {
                    // Already deleted successfully, close modal silently
                    setConfirmDelete({ show: false, teacherId: null, teacherName: '', isDeleting: false });
                  } else {
                    alert(err.message || 'Failed to delete teacher');
                    setConfirmDelete(prev => ({ ...prev, isDeleting: false }));
                  }
                }
              }}
            >
              {confirmDelete.isDeleting ? 'Deleting...' : 'Delete'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Custom Unassign Confirmation Modal */}
      <Modal
        open={confirmUnassign.show}
        onClose={() => setConfirmUnassign({ show: false, teacherId: null, teacherName: '', campId: null, campName: '' })}
        title="Unassign Classes"
        size="sm"
      >
        <div className="space-y-4 py-2 text-center">
          <div className="w-12 h-12 rounded-full bg-blue-50 text-[#1865F2] flex items-center justify-center mx-auto shadow-sm">
            <BookOpen className="w-6 h-6" />
          </div>
          
          <div className="space-y-1.5">
            <h4 className="text-sm font-black text-slate-800">Confirm Class Unassignment</h4>
            <p className="text-xs text-slate-500 leading-relaxed max-w-xs mx-auto">
              Are you sure you want to unassign <span className="font-bold text-slate-700">"{confirmUnassign.campName}"</span> from <span className="font-bold text-slate-700">{confirmUnassign.teacherName}</span>?
            </p>
          </div>

          <div className="flex gap-3 pt-3">
            <Button
              type="button"
              variant="ghost"
              className="flex-1 text-xs py-2"
              onClick={() => setConfirmUnassign({ show: false, teacherId: null, teacherName: '', campId: null, campName: '' })}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="accent"
              className="flex-1 text-xs py-2"
              onClick={async () => {
                try {
                  await unassignCampFromTeacher(confirmUnassign.teacherId, confirmUnassign.campId);
                  setConfirmUnassign({ show: false, teacherId: null, teacherName: '', campId: null, campName: '' });
                } catch (err) {
                  alert(err.message || 'Failed to unassign camp');
                }
              }}
            >
              Unassign
            </Button>
          </div>
        </div>
      </Modal>
    </motion.div>
  );
}
