import { useState, useEffect, useRef, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';

import {
  Search,
  Plus,
  Trash2,
  Filter,
  X,
  CheckCircle,
  XCircle,
} from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import CampusBadge from '../../components/ui/CampusBadge';
import { useDataStore } from '../../store/useDataStore';

import StudentTableView from './components/StudentTableView';
import StudentAddModal from './components/StudentAddModal';
import StudentEnrollModal from './components/StudentEnrollModal';
import noStudentsIllustration from '../../assets/student-no-data.png';


const formatDateRange = (startDateStr, endDateStr) => {
  if (!startDateStr) return '';
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  
  const parseDate = (dStr) => {
    const parts = dStr.split('-');
    return new Date(parts[0], parts[1] - 1, parts[2]);
  };
  
  try {
    const sDate = parseDate(startDateStr);
    if (!endDateStr) {
      return `${months[sDate.getMonth()]} ${sDate.getDate()}, ${sDate.getFullYear()}`;
    }
    const eDate = parseDate(endDateStr);
    
    if (sDate.getFullYear() !== eDate.getFullYear()) {
      return `${months[sDate.getMonth()]} ${sDate.getDate()}, ${sDate.getFullYear()} - ${months[eDate.getMonth()]} ${eDate.getDate()}, ${eDate.getFullYear()}`;
    }
    
    const year = sDate.getFullYear();
    
    if (sDate.getMonth() !== eDate.getMonth()) {
      return `${months[sDate.getMonth()]} ${sDate.getDate()} - ${months[eDate.getMonth()]} ${eDate.getDate()}, ${year}`;
    }
    
    return `${months[sDate.getMonth()]} ${sDate.getDate()} - ${eDate.getDate()}, ${year}`;
  } catch {
    return startDateStr;
  }
};

export default function Students() {
  const { students, camps, parents, campuses, deleteStudent, isFetchingStudents, totalStudents } = useDataStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedClassFilter, setSelectedClassFilter] = useState('all');
  const [showFilterDropdown, setShowFilterDropdown] = useState(false);
  const filterDropdownRef = useRef(null);

  const [searchParams, setSearchParams] = useSearchParams();
  const selectedCampusFilter = searchParams.get('campus') || 'all';
  const selectedStatusFilter = searchParams.get('status') || 'all';
  const selectedProgramFilter = searchParams.get('program') || 'all';
  const activeCampusId = sessionStorage.getItem("activeCampusId") || (selectedCampusFilter !== 'all' ? selectedCampusFilter : '');
  const pageStorageKey = `students_page_${activeCampusId || 'all'}`;

  const [currentPage, setCurrentPage] = useState(() => {
    const urlPage = parseInt(searchParams.get('page') || '', 10);
    if (Number.isInteger(urlPage) && urlPage >= 1) return urlPage;
    try {
      const savedPage = parseInt(sessionStorage.getItem(pageStorageKey) || '', 10);
      if (Number.isInteger(savedPage) && savedPage >= 1) return savedPage;
    } catch {
      // ignore sessionStorage errors
    }
    return 1;
  });
  const limit = 50;

  useEffect(() => {
    try {
      sessionStorage.setItem(pageStorageKey, String(currentPage));
    } catch {
      // ignore sessionStorage errors
    }
    const currentUrlPage = searchParams.get('page');
    const desiredUrlPage = currentPage > 1 ? String(currentPage) : null;
    if (currentUrlPage !== desiredUrlPage) {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        if (desiredUrlPage) {
          next.set('page', desiredUrlPage);
        } else {
          next.delete('page');
        }
        return next;
      }, { replace: true });
    }
  }, [currentPage, pageStorageKey, searchParams, setSearchParams]);

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed === debouncedSearch) return;
    const timer = setTimeout(() => {
      setDebouncedSearch(trimmed);
      setCurrentPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchQuery, debouncedSearch]);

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
    setCurrentPage(1);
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
    setCurrentPage(1);
  };

  const setSelectedProgramFilter = (val) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (val === 'all') {
        next.delete('program');
      } else {
        next.set('program', val);
      }
      return next;
    }, { replace: true });
    setCurrentPage(1);
  };

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (filterDropdownRef.current && !filterDropdownRef.current.contains(event.target)) {
        setShowFilterDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);
  const [notification, setNotification] = useState({
    show: false,
    message: '',
    type: 'success',
  });

  const triggerNotification = (message, type = 'success') => {
    setNotification({ show: true, message, type });
    setTimeout(() => {
      setNotification((prev) => ({ ...prev, show: false }));
    }, 4000);
  };

  const [showModal, setShowModal] = useState(false);
  const [showEnrollModal, setShowEnrollModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const searchInputRef = useRef(null);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === '/') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);
  const [transferState, setTransferState] = useState({
    show: false,
    student: null,
    camp: null,
    enrollmentId: null,
    mode: 'enroll'
  });
  const [confirmDelete, setConfirmDelete] = useState({
    show: false,
    studentId: null,
    studentName: ''
  });

  const handleTransferCamp = (student) => {
    const activeCamp = (student.camps || [])[0] || (camps.find(c => String(c.id || c.camp_id) === String(student.campId || student.camp_id)));
    setTransferState({
      show: true,
      student: student,
      camp: activeCamp || null,
      enrollmentId: student.enrollmentId || student.enrollment_id || null,
      mode: 'transfer'
    });
  };

  const lastFetchParamsRef = useRef('');

  const [isLocalLoading, setIsLocalLoading] = useState(true);

  useEffect(() => {
    const activeCampusId = sessionStorage.getItem("activeCampusId");
    const apiCampusId = activeCampusId 
      ? activeCampusId 
      : (selectedCampusFilter === 'unassigned' ? 'all' : selectedCampusFilter);

    const paramKey = `${selectedStatusFilter}-${apiCampusId}-${currentPage}-${limit}-${debouncedSearch}-${selectedClassFilter}-${selectedProgramFilter}`;
    if (lastFetchParamsRef.current === paramKey) {
      return;
    }
    lastFetchParamsRef.current = paramKey;

    setIsLocalLoading(true);
    useDataStore.getState().fetchStudents(
      selectedStatusFilter,
      apiCampusId,
      currentPage,
      limit,
      debouncedSearch,
      selectedClassFilter,
      selectedProgramFilter
    ).finally(() => {
      setIsLocalLoading(false);
    });
  }, [selectedStatusFilter, selectedCampusFilter, currentPage, debouncedSearch, selectedClassFilter, selectedProgramFilter]);


  const handleCampusFilterChange = (val) => {
    setSelectedCampusFilter(val);
    setSelectedClassFilter('all');
    setShowFilterDropdown(false);
    setCurrentPage(1);
  };

  const filteredStudents = useMemo(() => {
    const getStatusPriority = (s) => {
      const st = s?.enrollmentStatus || 'never_assigned';
      if (st === 'live') return 1;
      if (st === 'future') return 2;
      if (st === 'past_only') return 3;
      return 4;
    };
    return [...(students || [])].sort((a, b) => {
      const pDiff = getStatusPriority(a) - getStatusPriority(b);
      if (pDiff !== 0) return pDiff;
      return String(a.name || '').localeCompare(String(b.name || ''));
    });
  }, [students]);

  const totalPages = Math.ceil(totalStudents / limit);
  const getPageNumbers = () => {
    const pages = [];
    const maxVisiblePages = 5;
    
    if (totalPages <= maxVisiblePages) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      let start = Math.max(1, currentPage - 2);
      let end = Math.min(totalPages, currentPage + 2);
      
      if (currentPage <= 3) {
        end = maxVisiblePages;
      } else if (currentPage >= totalPages - 2) {
        start = totalPages - maxVisiblePages + 1;
      }
      
      for (let i = start; i <= end; i++) {
        pages.push(i);
      }
    }
    return pages;
  };

  const handleEdit = (student) => {
    setEditingStudent(student);
    setShowModal(true);
  };

  const handleDelete = (id, name) => {
    setConfirmDelete({
      show: true,
      studentId: id,
      studentName: name
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-4 h-[calc(100vh-76px)] lg:h-[calc(100vh-28px)] flex flex-col font-sans"
    >
      {/* Toast Notification */}
      <AnimatePresence>
        {notification.show && (
          <motion.div
            initial={{ opacity: 0, y: -50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.9 }}
            className="fixed top-6 left-1/2 -translate-x-1/2 z-[9999] bg-[#102A43] text-white px-6 py-4 rounded-2xl shadow-xl flex items-center gap-3 border border-white/10 max-w-md"
          >
            {notification.type === 'success' ? (
              <CheckCircle className="w-6 h-6 text-emerald-500 shrink-0" />
            ) : (
              <XCircle className="w-6 h-6 text-red-500 shrink-0" />
            )}
            <p className="text-sm font-semibold">{notification.message}</p>
          </motion.div>
        )}
      </AnimatePresence>
      {/* Top Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 shrink-0">
        <div>
          <CampusBadge />
          <div className="flex items-center gap-2.5">
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
              Students <span className="font-bold text-slate-400">({totalStudents})</span>
            </h2>
          </div>
          <p className="text-slate-500 text-xs sm:text-sm mt-1 font-normal">
            View and manage all students in this campus.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0 w-full md:w-auto">
          {/* Search Input */}
          <div className="relative w-full sm:w-[300px]">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#1865F2]/70" />
            <input
              ref={searchInputRef}
              type="text"
              placeholder="Search by name or email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-12 py-2 h-11 bg-white hover:bg-slate-50/50 border border-slate-200/90 focus:bg-white focus:border-[#1865F2] focus:ring-4 focus:ring-[#1865F2]/10 focus:outline-none transition-all text-xs text-slate-800 rounded-xl placeholder-slate-400 shadow-xs"
            />
            <div className="absolute right-3 top-1/2 -translate-y-1/2 hidden sm:flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-slate-100/90 border border-slate-200/60 text-[10px] font-semibold text-slate-400 select-none pointer-events-none">
              <span>⌘</span>
              <span>/</span>
            </div>
          </div>

          {/* Filters Trigger Button */}
          <div className="relative" ref={filterDropdownRef}>
            <button
              type="button"
              onClick={() => setShowFilterDropdown(!showFilterDropdown)}
              className={`h-11 px-4 rounded-xl border font-semibold text-xs transition-all flex items-center justify-center gap-2 cursor-pointer shadow-xs ${
                showFilterDropdown
                  ? 'border-slate-300 bg-slate-100 text-slate-900 shadow-inner'
                  : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200/90'
              }`}
            >
              {showFilterDropdown ? <X className="w-4 h-4" /> : <Filter className="w-4 h-4 text-slate-500" />}
              <span>Filters</span>
              {(selectedCampusFilter !== 'all' || selectedClassFilter !== 'all' || selectedStatusFilter !== 'all' || selectedProgramFilter !== 'all') && (
                <span className="w-2 h-2 rounded-full bg-blue-600 animate-pulse ml-0.5" />
              )}
            </button>

            {/* Floating Filter Dropdown */}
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
                  {(selectedCampusFilter !== 'all' || selectedClassFilter !== 'all' || selectedStatusFilter !== 'all' || selectedProgramFilter !== 'all') && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCampusFilter('all');
                        setSelectedClassFilter('all');
                        setSelectedStatusFilter('all');
                        setSelectedProgramFilter('all');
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
                      { key: 'never_assigned', label: 'Not Enrolled', color: 'bg-rose-500' },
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

                {/* Program Selector */}
                <div className="space-y-2 pt-3 border-t border-slate-100">
                  <span className="text-[9.5px] font-extrabold text-slate-400 uppercase tracking-wider block px-1 mb-2">Program</span>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { key: 'all', label: 'All Programs', color: 'bg-slate-400' },
                      { key: 'camp', label: 'Camp Only', color: 'bg-slate-600' },
                      { key: 'belt', label: 'Belt Only', color: 'bg-[#1865F2]' },
                      { key: 'partnership', label: 'Partnership', color: 'bg-amber-600' },
                      { key: 'both', label: 'Both', color: 'bg-violet-600' },
                      { key: 'not_assigned', label: 'Not Assigned', color: 'bg-slate-300' },
                    ].map((progOpt, index) => {
                      const isSelected = selectedProgramFilter === progOpt.key;
                      return (
                        <button
                          key={progOpt.key}
                          type="button"
                          onClick={() => {
                            setSelectedProgramFilter(progOpt.key);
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
                          <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${progOpt.color}`} />
                          <span className="truncate">{progOpt.label}</span>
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
              setEditingStudent(null);
              setShowModal(true);
            }}
            className="h-11"
          >
            Add Student
          </Button>
        </div>
      </div>

      {/* Main Content Layout */}
      {(isFetchingStudents || isLocalLoading) ? (
        <Card
          className="overflow-hidden border border-[#1865F2]/12 rounded-2xl bg-white"
          style={{ boxShadow: '0 8px 32px rgba(24, 101, 242, 0.08)' }}
        >
          <div className="overflow-auto max-h-[calc(100vh-150px)]">
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 z-10">
                <tr className="border-b border-gray-150/80 text-xs font-bold text-gray-450 uppercase tracking-wider">
                  <th className="py-4 px-6 bg-slate-50">Student</th>
                  <th className="py-4 px-6 bg-slate-50">Parent Name</th>
                  <th className="py-4 px-6 bg-slate-50">Parent Email</th>
                  <th className="py-4 px-6 bg-slate-50">Parent Phone</th>
                  <th className="py-4 px-6 bg-slate-50 text-center">Program & Status</th>
                  <th className="py-4 px-6 bg-slate-50 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {Array.from({ length: 12 }).map((_, i) => (
                  <tr key={i}>
                    <td className="py-4 px-6"><div className="h-4 w-32 bg-slate-200 rounded-md animate-pulse" /></td>
                    <td className="py-4 px-6"><div className="h-4 w-28 bg-slate-200 rounded-md animate-pulse" /></td>
                    <td className="py-4 px-6"><div className="h-4 w-40 bg-slate-100 rounded-md animate-pulse" /></td>
                    <td className="py-4 px-6"><div className="h-4 w-24 bg-slate-100 rounded-md animate-pulse" /></td>
                    <td className="py-4 px-6 text-center"><div className="h-5 w-16 bg-blue-100 rounded-lg animate-pulse mx-auto" /></td>
                    <td className="py-4 px-6 text-right"><div className="h-4 w-12 bg-slate-100 rounded-md animate-pulse ml-auto" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : filteredStudents.length > 0 ? (
        <StudentTableView
          filteredStudents={filteredStudents}
          parents={parents}
          handleEdit={handleEdit}
          handleDelete={handleDelete}
          handleTransferCamp={handleTransferCamp}
          totalStudents={totalStudents}
          currentPage={currentPage}
          setCurrentPage={setCurrentPage}
          totalPages={totalPages}
          limit={limit}
          getPageNumbers={getPageNumbers}
          scrollStorageKey={`students_scroll_${activeCampusId || 'all'}_p${currentPage}`}
        />
      ) : (
        <div className="bg-white rounded-3xl border border-slate-100/90 shadow-[0_4px_30px_-4px_rgba(0,0,0,0.03)] flex-1 min-h-0 overflow-y-auto p-8 sm:p-12 md:p-16 flex flex-col items-center justify-center text-center relative">
          {/* Illustration */}
          <div className="relative mb-6 flex justify-center items-center">
            <img
              src={noStudentsIllustration}
              alt="No students found"
              className="w-72 sm:w-80 md:w-96 max-w-full h-auto object-contain select-none pointer-events-none"
              draggable="false"
            />
          </div>

          {/* Heading */}
          <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mb-2">
            No students found
          </h3>

          {/* Subtitle */}
          <p className="text-slate-500 text-sm sm:text-base max-w-lg mx-auto mb-8 leading-relaxed font-normal">
            We couldn't find any students matching your search or there are no students in this campus yet.
          </p>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 mb-14">
            <button
              type="button"
              onClick={() => {
                setEditingStudent(null);
                setShowModal(true);
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1865F2] hover:bg-blue-600 text-white font-semibold text-sm shadow-md shadow-blue-500/20 active:scale-[0.98] transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Add Student</span>
            </button>
          </div>

          {/* Bottom Quick-Guide / Feature Highlights */}
          <div className="w-full max-w-2xl pt-8 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-6 text-left">
            {/* Search */}
            <div
              onClick={() => searchInputRef.current?.focus()}
              className="flex items-center gap-3.5 p-3 rounded-2xl hover:bg-slate-50/70 transition-all cursor-pointer group"
            >
              <div className="w-12 h-12 rounded-2xl bg-blue-50/90 text-[#1865F2] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <Search className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-slate-900 group-hover:text-[#1865F2] transition-colors">Search</div>
                <div className="text-xs text-slate-500 truncate">Find students by name or email</div>
              </div>
            </div>

            {/* Filter */}
            <div
              onClick={() => setShowFilterDropdown(true)}
              className="flex items-center gap-3.5 p-3 rounded-2xl hover:bg-slate-50/70 transition-all cursor-pointer group"
            >
              <div className="w-12 h-12 rounded-2xl bg-purple-50/90 text-purple-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <Filter className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-slate-900 group-hover:text-purple-600 transition-colors">Filter</div>
                <div className="text-xs text-slate-500 truncate">Use filters to narrow results</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add/Edit Modal component */}
      <StudentAddModal
        showModal={showModal}
        setShowModal={setShowModal}
        editingStudent={editingStudent}
        setEditingStudent={setEditingStudent}
        formatDateRange={formatDateRange}
        campusId={activeCampusId}
        allowEmptyCamps={true}
      />

      {/* Custom Delete Confirmation Modal */}
      <Modal
        open={confirmDelete.show}
        onClose={() => setConfirmDelete({ show: false, studentId: null, studentName: '' })}
        title="Delete Student Profile"
        size="sm"
      >
        <div className="space-y-4 py-2 text-center">
          <div className="w-12 h-12 rounded-full bg-red-50 text-red-500 flex items-center justify-center mx-auto shadow-sm">
            <Trash2 className="w-6 h-6" />
          </div>
          
          <div className="space-y-1.5">
            <h4 className="text-sm font-black text-slate-800">Confirm Account Deletion</h4>
            <p className="text-xs text-slate-505 leading-relaxed max-w-xs mx-auto">
              Are you sure you want to delete <span className="font-bold text-slate-705">"{confirmDelete.studentName}"</span>? This action is permanent and cannot be undone.
            </p>
          </div>

          <div className="flex gap-3 pt-3">
            <Button
              type="button"
              variant="ghost"
              className="flex-1 text-xs py-2"
              onClick={() => setConfirmDelete({ show: false, studentId: null, studentName: '' })}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="accent"
              className="flex-1 bg-red-600 hover:bg-red-700 text-white border-none text-xs py-2"
              onClick={async () => {
                try {
                  await deleteStudent(confirmDelete.studentId);
                  setConfirmDelete({ show: false, studentId: null, studentName: '' });
                } catch (err) {
                  alert(err.message || 'Failed to delete student');
                }
              }}
            >
              Delete
            </Button>
          </div>
        </div>
      </Modal>

      <StudentEnrollModal
        showModal={showEnrollModal || transferState.show}
        setShowModal={(val) => {
          setShowEnrollModal(val);
          if (!val) setTransferState({ show: false, student: null, camp: null, enrollmentId: null, mode: 'enroll' });
        }}
        triggerNotification={triggerNotification}
        initialStudent={transferState.student}
        initialCamp={transferState.camp}
        initialEnrollmentId={transferState.enrollmentId}
        mode={transferState.mode}
      />

    </motion.div>
  );
}
