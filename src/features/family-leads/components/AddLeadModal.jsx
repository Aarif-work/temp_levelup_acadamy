import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X, Check, User, Phone, Mail, GraduationCap, Calendar,
  Clock, ShieldAlert, Sparkles,
  Info, AlertTriangle, ChevronDown, Zap, Search, Users, Loader2
} from 'lucide-react';
import api from '../../../utils/api';
import { useAuthStore } from '../../../store/useAuthStore';
import { Modal } from '../../../components/ui/Modal';
import { Button } from '../../../components/ui/Button';
import ParentSearchModal from '../../../pages/students/components/ParentSearchModal';

const DAYS_OF_WEEK = [
  { id: 'Mon', label: 'Mon' },
  { id: 'Tue', label: 'Tue' },
  { id: 'Wed', label: 'Wed' },
  { id: 'Thu', label: 'Thu' },
  { id: 'Fri', label: 'Fri' },
  { id: 'Sat', label: 'Sat' },
  { id: 'Sun', label: 'Sun' },
];

const LEAD_STATUS_OPTIONS = [
  { value: 'New Lead', dot: 'bg-blue-500', pill: 'bg-blue-50 text-blue-700 border-blue-200' },
  { value: 'Contacted', dot: 'bg-indigo-500', pill: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  { value: 'Trial Booked', dot: 'bg-violet-500', pill: 'bg-violet-50 text-violet-700 border-violet-200' },
  { value: 'Trial Attended', dot: 'bg-emerald-500', pill: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { value: 'No Show', dot: 'bg-rose-500', pill: 'bg-rose-50 text-rose-700 border-rose-200' },
  { value: 'Follow-up Required', dot: 'bg-amber-500', pill: 'bg-amber-50 text-amber-700 border-amber-200' },
  { value: 'Enrollment Pending', dot: 'bg-cyan-500', pill: 'bg-cyan-50 text-cyan-700 border-cyan-200' },
  { value: 'Enrolled', dot: 'bg-green-600', pill: 'bg-green-50 text-green-700 border-green-200' },
  { value: 'Lost', dot: 'bg-slate-500', pill: 'bg-slate-100 text-slate-700 border-slate-300' },
];

const STAFF_ROLE_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'super_admin', label: 'Super Admin' },
  { id: 'director', label: 'Director' },
  { id: 'sub_director', label: 'Sub Director' },
  { id: 'teacher', label: 'Teacher' },
];

function StaffSearchDropdown({
  label,
  labelClassName = 'text-slate-600',
  inputClassName = 'border-slate-200 hover:border-[#1865F2]/50 focus:border-[#1865F2] focus:ring-[#1865F2]/10',
  activeBgClass = 'bg-blue-50/80',
  activeTextClass = 'text-[#1865F2]',
  inputName,
  value,
  selectedPerson,
  items,
  search,
  setSearch,
  onSelect,
  onClear,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [dropdownRect, setDropdownRect] = useState(null);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleOutsideClick = (event) => {
      const inTrigger = triggerRef.current && triggerRef.current.contains(event.target);
      const inMenu = menuRef.current && menuRef.current.contains(event.target);
      if (!inTrigger && !inMenu) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const updatePosition = () => {
      if (!triggerRef.current) return;
      const rect = triggerRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      const openUpward = spaceBelow < 240 && rect.top > spaceBelow;
      setDropdownRect({
        left: rect.left,
        width: rect.width,
        top: openUpward ? undefined : rect.bottom + 6,
        bottom: openUpward ? (window.innerHeight - rect.top + 6) : undefined,
      });
    };
    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [isOpen]);

  return (
    <div className="space-y-1.5 relative" ref={triggerRef}>
      <div className="flex items-center justify-between gap-2">
        <label className={`text-[11px] font-bold uppercase tracking-wider block ${labelClassName}`}>
          {label}
        </label>
        {value && (
          <button
            type="button"
            onClick={() => {
              onClear();
              setSearch('');
            }}
            className="text-[10.5px] font-bold text-rose-600 hover:text-rose-700 cursor-pointer"
          >
            Clear
          </button>
        )}
      </div>
      <div className="relative">
        <input
          type="search"
          name={inputName}
          id={inputName}
          role="combobox"
          aria-expanded={isOpen}
          aria-autocomplete="list"
          autoComplete="new-password"
          data-lpignore="true"
          data-form-type="other"
          placeholder="Search by name, email, or role..."
          value={isOpen ? search : (selectedPerson ? selectedPerson.name : '')}
          onFocus={() => {
            setSearch('');
            setIsOpen(true);
          }}
          onChange={(e) => {
            setSearch(e.target.value);
            if (!isOpen) setIsOpen(true);
          }}
          className={`w-full pl-3.5 pr-8 py-2.5 rounded-xl border bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 transition-all placeholder:text-slate-400 ${inputClassName}`}
        />
        <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-3 pointer-events-none" />
      </div>

      {isOpen && dropdownRect && typeof document !== 'undefined' && createPortal(
        <motion.div
          ref={menuRef}
          initial={{ opacity: 0, y: 4, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 4, scale: 0.98 }}
          transition={{ duration: 0.12 }}
          style={{
            position: 'fixed',
            left: dropdownRect.left,
            width: dropdownRect.width,
            top: dropdownRect.top,
            bottom: dropdownRect.bottom,
            zIndex: 9999,
          }}
          className="rounded-2xl bg-white border border-slate-200/90 shadow-2xl overflow-hidden"
        >
          <div className="max-h-56 overflow-y-auto divide-y divide-slate-100">
            <button
              type="button"
              onClick={() => {
                onClear();
                setSearch('');
                setIsOpen(false);
              }}
              className={`w-full px-3.5 py-2 text-left text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer ${
                !value ? 'bg-slate-50 text-slate-900' : 'text-slate-500 hover:bg-slate-50'
              }`}
            >
              <span>Unassigned</span>
              {!value && <Check className="w-3.5 h-3.5 text-slate-500" />}
            </button>

            {items.length === 0 ? (
              <div className="px-3.5 py-4 text-center text-xs text-slate-400 font-medium">
                No matching staff found
              </div>
            ) : (
              items.map((person) => {
                const isCurrent = String(value) === String(person.id);
                const roleLabel = person.role ? String(person.role).replace(/_/g, ' ') : '';
                return (
                  <button
                    key={person.id}
                    type="button"
                    onClick={() => {
                      onSelect(person.id);
                      setSearch('');
                      setIsOpen(false);
                    }}
                    className={`w-full px-3.5 py-2 text-left transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                      isCurrent ? activeBgClass : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className={`text-xs font-bold truncate ${isCurrent ? activeTextClass : 'text-slate-800'}`}>
                          {person.name}
                        </span>
                        {roleLabel && (
                          <span className="px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[9.5px] font-bold uppercase tracking-wide shrink-0">
                            {roleLabel}
                          </span>
                        )}
                      </div>
                      {person.email && (
                        <p className="text-[11px] text-slate-500 truncate mt-0.5">
                          {person.email}
                        </p>
                      )}
                    </div>
                    {isCurrent && <Check className={`w-3.5 h-3.5 shrink-0 ${activeTextClass}`} />}
                  </button>
                );
              })
            )}
          </div>
        </motion.div>,
        document.body
      )}
    </div>
  );
}

export default function AddLeadModal({ isOpen, onClose, onSuccess, initialCampusId }) {
  const { user } = useAuthStore();
  const { campusId: urlCampusId } = useParams();
  
  // Resolve active campus from props, URL param, sessionStorage, or user context
  const storedCampusId = typeof window !== 'undefined' ? sessionStorage.getItem('activeCampusId') : null;
  const rawCampus = initialCampusId || urlCampusId || (storedCampusId && storedCampusId !== 'all' ? storedCampusId : null) || user?.campus_id || user?.campusId || '';
  const defaultCampus = rawCampus && rawCampus !== 'all' ? rawCampus : '';

  // Localhost-only detection
  const isLocalhost = typeof window !== 'undefined' && (
    window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1' ||
    window.location.hostname === '0.0.0.0' ||
    Boolean(import.meta.env?.DEV)
  );

  const [formData, setFormData] = useState({
    parentName: '',
    parentPhone: '',
    parentEmail: '',
    studentName: '',
    studentAge: '',
    interestedProgram: 'Belt Program',
    customProgram: '',
    status: 'New Lead',
    leadSource: 'Phone call',
    customLeadSource: '',
    sourceDetails: '',
    campusId: defaultCampus,
    ownerId: '',
    instructorId: '',
    availableDays: [],
    availabilityNote: '',
    internalNotes: '',
    trialDateTime: '',
    followUpDate: '',
  });

  const [metadata, setMetadata] = useState({
    campuses: [],
    owners: [],
    instructors: [],
    leadSources: [
      'Phone call',
      'Walk-in',
      'School Event',
      'Referral',
      'Website',
      'Social Media',
      'Google Search',
      'Community Partner',
      'Camp Alumni',
      'Other'
    ],
    programs: [
      'Camp',
      'Belt Program',
      'Partnership',
      'Free Trial Class',
      'Other'
    ]
  });

  const [existingFamily, setExistingFamily] = useState(null);
  const [isCheckingFamily, setIsCheckingFamily] = useState(false);
  const [showParentSearchModal, setShowParentSearchModal] = useState(false);
  const [selectedExistingParentId, setSelectedExistingParentId] = useState(null);
  const [studentSearch, setStudentSearch] = useState('');
  const [studentOptions, setStudentOptions] = useState([]);
  const [isSearchingStudents, setIsSearchingStudents] = useState(false);
  const [showStudentSearchModal, setShowStudentSearchModal] = useState(false);
  const [selectedExistingStudentId, setSelectedExistingStudentId] = useState(null);
  const [ownerSearch, setOwnerSearch] = useState('');
  const [ownerRoleFilter, setOwnerRoleFilter] = useState('all');
  const [instructorSearch, setInstructorSearch] = useState('');
  const [instructorRoleFilter] = useState('all');
  const [activeStep, setActiveStep] = useState(1); // 1: Family & Lead | 2: Schedule, Trial & Notes
  const [isStatusDropdownOpen, setIsStatusDropdownOpen] = useState(false);
  const statusDropdownRef = useRef(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Human-friendly active campus name for display
  const activeCampusName = useMemo(() => {
    const currentId = formData.campusId || defaultCampus;
    const matching = metadata.campuses.find(c => String(c.campus_id) === String(currentId));
    if (matching?.campus_name) return matching.campus_name;
    const storedName = typeof window !== 'undefined' ? sessionStorage.getItem('activeCampusName') : '';
    if (storedName && storedName.toLowerCase() !== 'all campuses') return storedName;
    return metadata.campuses[0]?.campus_name || '';
  }, [metadata.campuses, formData.campusId, defaultCampus]);

  // Reset form when modal opens
  useEffect(() => {
    if (isOpen) {
      /* eslint-disable react-hooks/set-state-in-effect */
      setFormData({
        parentName: '',
        parentPhone: '',
        parentEmail: '',
        studentName: '',
        studentAge: '',
        interestedProgram: 'Belt Program',
        customProgram: '',
        status: 'New Lead',
        leadSource: 'Phone call',
        customLeadSource: '',
        sourceDetails: '',
        campusId: defaultCampus,
        ownerId: user?.admin_id || '',
        instructorId: '',
        availableDays: [],
        availabilityNote: '',
        internalNotes: '',
        trialDateTime: '',
        followUpDate: '',
      });
      setExistingFamily(null);
      setShowParentSearchModal(false);
      setSelectedExistingParentId(null);
      setStudentSearch('');
      setStudentOptions([]);
      setShowStudentSearchModal(false);
      setSelectedExistingStudentId(null);
      setOwnerSearch('');
      setOwnerRoleFilter('all');
      setInstructorSearch('');
      setActiveStep(1);
      setIsStatusDropdownOpen(false);
      setErrorMessage('');
      /* eslint-enable react-hooks/set-state-in-effect */
    }
  }, [isOpen, defaultCampus, user]);

  useEffect(() => {
    if (!isStatusDropdownOpen) return;
    const handleOutsideClick = (event) => {
      if (statusDropdownRef.current && !statusDropdownRef.current.contains(event.target)) {
        setIsStatusDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [isStatusDropdownOpen]);

  // Load dropdown metadata
  useEffect(() => {
    if (!isOpen) return;
    const fetchMetadata = async () => {
      try {
        const targetCampus = defaultCampus || undefined;
        const resp = await api.get('/leads/form-metadata', {
          params: targetCampus ? { campus_id: targetCampus } : undefined
        });
        if (resp.data) {
          const campuses = resp.data.campuses || [];
          const legacyPrograms = new Set([
            'summer/holiday camp',
            'robotics & hardware',
            'game development & scratch',
            'python & ai',
            'custom trial',
          ]);
          const normalizeOptions = (items, fallbacks, filterSet = null) => {
            const list = [];
            const seen = new Set();
            const addItem = val => {
              if (!val) return;
              const clean = String(val).trim();
              const key = clean.toLowerCase();
              if (!clean || key === 'other' || seen.has(key)) return;
              if (filterSet && filterSet.has(key)) return;
              seen.add(key);
              list.push(clean);
            };
            (fallbacks || []).forEach(addItem);
            (items || []).forEach(addItem);
            list.push('Other');
            return list;
          };

          setMetadata(prev => ({
            ...prev,
            campuses,
            owners: resp.data.owners || [],
            instructors: resp.data.instructors || [],
            leadSources: normalizeOptions(resp.data.lead_sources, prev.leadSources),
            programs: normalizeOptions(
              resp.data.programs,
              ['Camp', 'Belt Program', 'Partnership', 'Free Trial Class'],
              legacyPrograms
            ),
          }));

          // Automatically set and lock active campus
          if (campuses.length > 0) {
            const matching = campuses.find(c => String(c.campus_id) === String(defaultCampus));
            if (matching) {
              setFormData(f => ({ ...f, campusId: matching.campus_id }));
            } else {
              setFormData(f => ({ ...f, campusId: campuses[0].campus_id }));
            }
          }
        }
      } catch (err) {
        console.error('Failed to load lead form metadata:', err);
      }
    };
    fetchMetadata();
  }, [isOpen, defaultCampus]);

  // Localhost-only autofill helper
  const handleAutofill = () => {
    const randomNum = Math.floor(1000 + Math.random() * 9000);
    const targetCampus = formData.campusId || defaultCampus || metadata.campuses[0]?.campus_id || '';
    const targetOwner = formData.ownerId || metadata.owners[0]?.id || user?.admin_id || '';
    const targetInstructor = formData.instructorId || metadata.instructors[0]?.id || '';

    const trialDate = new Date();
    trialDate.setDate(trialDate.getDate() + 2);
    trialDate.setHours(16, 30, 0, 0);
    const tzOffset = trialDate.getTimezoneOffset() * 60000;
    const localIso = new Date(trialDate.getTime() - tzOffset).toISOString().slice(0, 16);

    setFormData(prev => ({
      ...prev,
      parentName: 'Sarah Jenkins',
      parentPhone: `(425) 555-${randomNum}`,
      parentEmail: `sarah.jenkins${randomNum}@example.com`,
      studentName: 'Leo Jenkins',
      studentAge: '9',
      interestedProgram: 'Belt Program',
      customProgram: '',
      status: 'Trial Booked',
      leadSource: 'Phone call',
      customLeadSource: '',
      sourceDetails: 'Eastlake STEM Fair 2026',
      campusId: targetCampus,
      ownerId: targetOwner,
      instructorId: targetInstructor,
      availableDays: ['Mon', 'Wed', 'Fri'],
      availabilityNote: 'Fridays, not before 4 PM',
      followUpDate: '',
      internalNotes: 'Parent called inquiring about Python and robotics. Student attended school coding club.',
      trialDateTime: localIso,
    }));
  };

  const handleSelectExistingParent = (family) => {
    const firstStudent = (family.students || [])[0] || null;
    const firstStudentName = firstStudent
      ? (firstStudent.name || `${firstStudent.first_name || ''} ${firstStudent.last_name || ''}`.trim())
      : '';
    setSelectedExistingParentId(family.parent_id);
    setSelectedExistingStudentId(firstStudent?.student_id || null);
    setShowParentSearchModal(false);
    setFormData(prev => ({
      ...prev,
      parentName: family.parent_name || prev.parentName,
      parentPhone: family.parent_phone || prev.parentPhone,
      parentEmail: family.parent_email || prev.parentEmail,
      studentName: firstStudentName || prev.studentName,
      studentAge: firstStudent && firstStudent.age !== null && firstStudent.age !== undefined
        ? String(firstStudent.age)
        : prev.studentAge,
    }));
    setExistingFamily({
      exists: true,
      parent_id: family.parent_id,
      parent_name: family.parent_name,
      parent_phone: family.parent_phone,
      parent_email: family.parent_email,
      students: (family.students || []).map(s => ({
        student_id: s.student_id,
        name: s.name || `${s.first_name || ''} ${s.last_name || ''}`.trim(),
        age: s.age,
        enrollment_status: 'Existing Student',
      })),
    });
  };

  const handleClearExistingParent = () => {
    setSelectedExistingParentId(null);
    setExistingFamily(null);
    setFormData(prev => ({
      ...prev,
      parentName: '',
      parentPhone: '',
      parentEmail: '',
    }));
  };

  // Search existing students for the "Search Existing Students" modal
  useEffect(() => {
    if (!isOpen || !showStudentSearchModal) return;
    if (!studentSearch.trim() && existingFamily?.students?.length > 0) {
      return;
    }
    let isMounted = true;
    const timer = setTimeout(async () => {
      setIsSearchingStudents(true);
      try {
        const resp = await api.get('/leads/all-families', {
          params: {
            campus_id: formData.campusId || defaultCampus || undefined,
            search: studentSearch.trim() || undefined,
            limit: 30,
          }
        });
        if (isMounted) {
          const flattened = [];
          (resp.data?.families || []).forEach((fam) => {
            (fam.students || []).forEach((st) => {
              flattened.push({
                ...st,
                parent_id: fam.parent_id,
                parent_name: fam.parent_name,
                parent_phone: fam.parent_phone,
                parent_email: fam.parent_email,
                allStudents: fam.students,
              });
            });
          });
          const q = studentSearch.trim().toLowerCase();
          const filtered = q
            ? flattened.filter((s) => (s.name || '').toLowerCase().includes(q) || (s.parent_name || '').toLowerCase().includes(q))
            : flattened;
          setStudentOptions(filtered.slice(0, 30));
        }
      } catch {
        if (isMounted) setStudentOptions([]);
      } finally {
        if (isMounted) setIsSearchingStudents(false);
      }
    }, 300);
    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, [isOpen, showStudentSearchModal, studentSearch, formData.campusId, defaultCampus, existingFamily]);

  const displayedStudentOptions = useMemo(() => {
    if (!studentSearch.trim() && existingFamily?.students?.length > 0) {
      return existingFamily.students.map((st) => ({
        ...st,
        parent_id: existingFamily.parent_id,
        parent_name: existingFamily.parent_name,
        parent_phone: existingFamily.parent_phone,
        parent_email: existingFamily.parent_email,
        allStudents: existingFamily.students,
      }));
    }
    return studentOptions;
  }, [studentSearch, existingFamily, studentOptions]);

  const filterStaffList = useCallback((list, searchStr, roleFilter) => {
    const q = searchStr.trim().toLowerCase();
    return list.filter(person => {
      if (roleFilter !== 'all' && String(person.role || '').toLowerCase() !== roleFilter) {
        return false;
      }
      if (!q) return true;
      return (
        (person.name || '').toLowerCase().includes(q) ||
        (person.email || '').toLowerCase().includes(q) ||
        (person.role || '').toLowerCase().includes(q)
      );
    });
  }, []);

  const selectedOwner = useMemo(() => {
    if (!formData.ownerId) return null;
    return metadata.owners.find(o => String(o.id) === String(formData.ownerId)) || null;
  }, [metadata.owners, formData.ownerId]);

  const filteredOwners = useMemo(
    () => filterStaffList(metadata.owners, ownerSearch, ownerRoleFilter),
    [metadata.owners, ownerSearch, ownerRoleFilter, filterStaffList]
  );

  const selectedInstructor = useMemo(() => {
    if (!formData.instructorId) return null;
    return metadata.instructors.find(i => String(i.id) === String(formData.instructorId)) || null;
  }, [metadata.instructors, formData.instructorId]);

  const filteredInstructors = useMemo(
    () => filterStaffList(metadata.instructors, instructorSearch, instructorRoleFilter),
    [metadata.instructors, instructorSearch, instructorRoleFilter, filterStaffList]
  );

  const handleSelectExistingStudent = (st) => {
    setSelectedExistingStudentId(st.student_id);
    setShowStudentSearchModal(false);
    setStudentSearch('');
    setFormData((prev) => ({
      ...prev,
      studentName: st.name || prev.studentName,
      studentAge: st.age !== null && st.age !== undefined ? String(st.age) : prev.studentAge,
      parentName: st.parent_name || prev.parentName,
      parentPhone: st.parent_phone || prev.parentPhone,
      parentEmail: st.parent_email || prev.parentEmail,
    }));
    if (st.parent_id) {
      setSelectedExistingParentId(st.parent_id);
      setExistingFamily({
        exists: true,
        parent_id: st.parent_id,
        parent_name: st.parent_name,
        parent_phone: st.parent_phone,
        parent_email: st.parent_email,
        students: (st.allStudents || []).map((s) => ({
          student_id: s.student_id,
          name: s.name,
          age: s.age,
          enrollment_status: 'Existing Student',
        })),
      });
    }
  };

  const handleClearExistingStudent = () => {
    setSelectedExistingStudentId(null);
    setFormData((prev) => ({
      ...prev,
      studentName: '',
      studentAge: '',
    }));
  };

  // Live duplicate detection on phone or email
  const checkDuplicateFamily = useCallback(async (phone, email) => {
    const cleanPhone = (phone || '').replace(/[^0-9]/g, '');
    const cleanEmail = (email || '').trim();

    if (cleanPhone.length < 7 && (!cleanEmail || !cleanEmail.includes('@'))) {
      if (!selectedExistingParentId) {
        setExistingFamily(null);
      }
      return;
    }

    setIsCheckingFamily(true);
    try {
      const resp = await api.get('/leads/lookup-family', {
        params: {
          phone: cleanPhone.length >= 7 ? phone : undefined,
          email: cleanEmail.includes('@') ? cleanEmail : undefined
        }
      });
      if (resp.data && resp.data.exists) {
        setExistingFamily(resp.data);
        if (resp.data.parent_id) {
          setSelectedExistingParentId(prev => prev || resp.data.parent_id);
        }
        const firstStudent = (resp.data.students || [])[0] || null;
        if (firstStudent?.student_id) {
          setSelectedExistingStudentId(prev => prev || firstStudent.student_id);
        }
        // Auto-fill any empty parent/student fields automatically from the matched record
        setFormData(prev => ({
          ...prev,
          parentName: prev.parentName.trim() ? prev.parentName : (resp.data.parent_name || ''),
          parentPhone: prev.parentPhone.trim() ? prev.parentPhone : (resp.data.parent_phone || ''),
          parentEmail: prev.parentEmail.trim() ? prev.parentEmail : (resp.data.parent_email || ''),
          studentName: prev.studentName.trim() ? prev.studentName : (firstStudent?.name || ''),
          studentAge: prev.studentAge !== '' ? prev.studentAge : (firstStudent && firstStudent.age !== null && firstStudent.age !== undefined ? String(firstStudent.age) : ''),
        }));
      } else if (!selectedExistingParentId) {
        setExistingFamily(null);
      }
    } catch {
      if (!selectedExistingParentId) {
        setExistingFamily(null);
      }
    } finally {
      setIsCheckingFamily(false);
    }
  }, [selectedExistingParentId]);

  // Debounced check for duplicate
  useEffect(() => {
    const timer = setTimeout(() => {
      checkDuplicateFamily(formData.parentPhone, formData.parentEmail);
    }, 450);
    return () => clearTimeout(timer);
  }, [formData.parentPhone, formData.parentEmail, checkDuplicateFamily]);

  const toggleDay = (dayId) => {
    setFormData(prev => {
      const exists = prev.availableDays.includes(dayId);
      return {
        ...prev,
        availableDays: exists
          ? prev.availableDays.filter(d => d !== dayId)
          : [...prev.availableDays, dayId]
      };
    });
  };

  const isRequiredFieldsFilled = Boolean(
    formData.parentName.trim() &&
    formData.studentName.trim()
  );

  const submitLead = async (skipOptional = false) => {
    setErrorMessage('');

    if (!formData.parentName.trim()) {
      setActiveStep(1);
      setErrorMessage('Parent name is required.');
      return;
    }
    if (!formData.studentName.trim()) {
      setActiveStep(1);
      setErrorMessage('Student name is required.');
      return;
    }
    const effectiveCampusId =
      formData.campusId ||
      defaultCampus ||
      (metadata.campuses && metadata.campuses[0]?.campus_id);

    if (!effectiveCampusId) {
      setErrorMessage('Unable to determine campus location. Please refresh and try again.');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        parent_name: formData.parentName.trim(),
        parent_phone: formData.parentPhone.trim() || null,
        parent_email: formData.parentEmail.trim() || null,
        student_name: formData.studentName.trim(),
        student_age: formData.studentAge ? parseInt(formData.studentAge, 10) : null,
        interested_program:
          formData.interestedProgram === 'Other'
            ? (formData.customProgram.trim() || 'Other')
            : (formData.interestedProgram || null),
        status: formData.status || 'New Lead',
        lead_source:
          formData.leadSource === 'Other'
            ? (formData.customLeadSource.trim() || 'Other')
            : (formData.leadSource || 'Phone call'),
        source_details: formData.sourceDetails.trim() || null,
        campus_id: effectiveCampusId,
        owner_id: formData.ownerId || null,
        instructor_id: skipOptional ? null : (formData.instructorId || null),
        available_days: skipOptional ? [] : formData.availableDays,
        availability_note: skipOptional ? null : (formData.availabilityNote.trim() || null),
        internal_notes: skipOptional ? null : (formData.internalNotes.trim() || null),
        trial_date_time: skipOptional
          ? null
          : (formData.trialDateTime ? new Date(formData.trialDateTime).toISOString() : null),
        reminder_date: skipOptional
          ? null
          : (formData.followUpDate ? new Date(`${formData.followUpDate}T09:00:00`).toISOString() : null),
      };

      await api.post('/leads/create-full', payload);
      if (payload.interested_program && payload.interested_program !== 'Other') {
        setMetadata(prev => {
          const exists = prev.programs.some(p => p.toLowerCase() === payload.interested_program.toLowerCase());
          if (exists) return prev;
          const withoutOther = prev.programs.filter(p => p !== 'Other');
          return { ...prev, programs: [...withoutOther, payload.interested_program, 'Other'] };
        });
      }
      if (payload.lead_source && payload.lead_source !== 'Other') {
        setMetadata(prev => {
          const exists = prev.leadSources.some(s => s.toLowerCase() === payload.lead_source.toLowerCase());
          if (exists) return prev;
          const withoutOther = prev.leadSources.filter(s => s !== 'Other');
          return { ...prev, leadSources: [...withoutOther, payload.lead_source, 'Other'] };
        });
      }
      onSuccess?.();
      onClose();
    } catch (err) {
      console.error('Failed to create lead:', err);
      const detail = err.response?.data?.detail;
      const formattedDetail = Array.isArray(detail)
        ? detail.map(d => (typeof d === 'string' ? d : d?.msg || JSON.stringify(d))).join(', ')
        : (typeof detail === 'object' && detail !== null ? (detail.msg || JSON.stringify(detail)) : detail);
      setErrorMessage(formattedDetail || err.message || 'Failed to create lead. Please check the fields and try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (activeStep !== 2) {
      setActiveStep(2);
      return;
    }
    await submitLead(false);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div key="add-lead-modal-backdrop" className="fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-4 md:p-5 overflow-hidden">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs"
          />

          {/* Modal Container: Balanced height & width with zero empty space */}
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 10 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="relative w-[95vw] sm:w-[92vw] lg:w-[88vw] max-w-[1440px] max-h-[92vh] bg-white rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col border border-slate-200 z-10"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 sm:px-8 py-4.5 border-b border-slate-100 bg-slate-50/70 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#1865F2]/10 text-[#1865F2] flex items-center justify-center font-bold">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2.5">
                    <h2 className="text-base sm:text-lg font-bold text-slate-900">Add a New Lead</h2>
                    {activeCampusName && (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold border border-slate-200">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        {activeCampusName}
                      </span>
                    )}
                    {isLocalhost && (
                      <button
                        type="button"
                        onClick={handleAutofill}
                        title="Localhost Only: Click to auto-fill sample test data"
                        className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 text-[11px] font-bold shadow-2xs transition-all cursor-pointer"
                      >
                        <Zap className="w-3 h-3 text-amber-600 fill-amber-500" />
                        <span>Autofill</span>
                      </button>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Phone call, walk-in, school event, or referral. Intake automatically establishes unified family records.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="w-9 h-9 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* 2-Step Tab Bar + Lead Status */}
            <div className="px-6 sm:px-7 py-2.5 bg-slate-50/80 border-b border-slate-100 flex items-center justify-between flex-wrap gap-3 shrink-0">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveStep(1)}
                  className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    activeStep === 1
                      ? 'bg-white text-[#1865F2] shadow-xs border border-slate-200/80'
                      : 'text-slate-500 hover:text-slate-800 hover:bg-white/60'
                  }`}
                >
                  <span className={`w-5 h-5 rounded-full text-[11px] font-extrabold flex items-center justify-center ${
                    activeStep === 1 ? 'bg-[#1865F2] text-white' : 'bg-slate-200 text-slate-600'
                  }`}>1</span>
                  <span>Family &amp; Lead</span>
                </button>

                <span className="text-slate-300 text-xs">›</span>

                <button
                  type="button"
                  onClick={() => setActiveStep(2)}
                  className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    activeStep === 2
                      ? 'bg-white text-[#1865F2] shadow-xs border border-slate-200/80'
                      : 'text-slate-500 hover:text-slate-800 hover:bg-white/60'
                  }`}
                >
                  <span className={`w-5 h-5 rounded-full text-[11px] font-extrabold flex items-center justify-center ${
                    activeStep === 2 ? 'bg-[#1865F2] text-white' : 'bg-slate-200 text-slate-600'
                  }`}>2</span>
                  <span>Schedule, Trial &amp; Notes</span>
                  <span className="text-[10px] font-semibold text-slate-400">(Optional)</span>
                  {(formData.availableDays.length > 0 || formData.trialDateTime || formData.internalNotes.trim()) && (
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  )}
                </button>
              </div>

              {/* Custom Lead Status Dropdown */}
              <div className="relative" ref={statusDropdownRef}>
                {(() => {
                  const selectedStatus =
                    LEAD_STATUS_OPTIONS.find(opt => opt.value === formData.status) || LEAD_STATUS_OPTIONS[0];
                  return (
                    <>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                          Status
                        </span>
                        <button
                          type="button"
                          onClick={() => setIsStatusDropdownOpen(prev => !prev)}
                          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:border-slate-300 shadow-2xs text-xs font-bold text-slate-800 transition-all cursor-pointer focus:outline-none focus:border-[#1865F2] focus:ring-2 focus:ring-[#1865F2]/10"
                        >
                          <span className={`w-2 h-2 rounded-full ${selectedStatus.dot}`} />
                          <span>{selectedStatus.value}</span>
                          <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${isStatusDropdownOpen ? 'rotate-180' : ''}`} />
                        </button>
                      </div>

                      <AnimatePresence>
                        {isStatusDropdownOpen && (
                          <motion.div
                            initial={{ opacity: 0, y: 6, scale: 0.97 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 4, scale: 0.97 }}
                            transition={{ duration: 0.14 }}
                            className="absolute right-0 mt-2 w-56 rounded-2xl bg-white border border-slate-200/90 shadow-xl py-1.5 z-50"
                          >
                            <div className="px-3 py-1.5 border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                              Select Lead Status
                            </div>
                            <div className="py-1 max-h-64 overflow-y-auto">
                              {LEAD_STATUS_OPTIONS.map(opt => {
                                const isSelected = formData.status === opt.value;
                                return (
                                  <button
                                    key={opt.value}
                                    type="button"
                                    onClick={() => {
                                      setFormData(prev => ({ ...prev, status: opt.value }));
                                      setIsStatusDropdownOpen(false);
                                    }}
                                    className={`w-full px-3 py-2 flex items-center justify-between text-left text-xs font-semibold transition-colors cursor-pointer ${
                                      isSelected
                                        ? 'bg-blue-50/80 text-[#1865F2]'
                                        : 'text-slate-700 hover:bg-slate-50'
                                    }`}
                                  >
                                    <span className="flex items-center gap-2.5">
                                      <span className={`w-2 h-2 rounded-full ${opt.dot}`} />
                                      <span>{opt.value}</span>
                                    </span>
                                    {isSelected && <Check className="w-3.5 h-3.5 text-[#1865F2] stroke-[2.5]" />}
                                  </button>
                                );
                              })}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </>
                  );
                })()}
              </div>
            </div>

            {/* Form Body */}
            <form id="add-lead-form" onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 sm:p-6">
              {/* Error Alert */}
              {errorMessage && (
                <div className="mb-4 p-3.5 rounded-2xl bg-rose-50 border border-rose-200/80 flex items-start gap-3 text-rose-800 text-xs font-semibold">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span className="flex-1">{errorMessage}</span>
                </div>
              )}

              {activeStep === 1 ? (
                <div className="space-y-4">
                  {/* Existing Family Quick Lookup Banner */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-gradient-to-r from-blue-50/75 via-white to-indigo-50/60 border border-blue-200/70 shadow-2xs">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-blue-100/80 border border-blue-200/80 flex items-center justify-center shrink-0 text-[#1865F2]">
                        <Users className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-800 truncate">
                          {selectedExistingParentId || selectedExistingStudentId
                            ? `Linked: ${formData.parentName || 'Existing Family'}${formData.studentName ? ` • ${formData.studentName}` : ''}`
                            : 'Returning Family?'}
                        </p>
                        <p className="text-[11px] text-slate-500 font-medium truncate">
                          {selectedExistingParentId || selectedExistingStudentId
                            ? 'Parent and student details auto-filled from existing records.'
                            : 'Find an existing parent or student to auto-fill both fields.'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {(selectedExistingParentId || selectedExistingStudentId) && (
                        <button
                          type="button"
                          onClick={() => {
                            handleClearExistingParent();
                            handleClearExistingStudent();
                          }}
                          className="px-2.5 py-1.5 rounded-xl text-[11px] font-bold text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition-all cursor-pointer"
                        >
                          Clear
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setShowParentSearchModal(true)}
                        className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#1865F2] hover:bg-[#1455cc] active:scale-[0.98] text-white text-xs font-bold shadow-xs shadow-[#1865F2]/20 transition-all cursor-pointer"
                      >
                        <Search className="w-3.5 h-3.5" />
                        <span>
                          {selectedExistingParentId || selectedExistingStudentId
                            ? 'Change Family'
                            : 'Existing Parent / Student'}
                        </span>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
                  {/* Step 1 Left: Parent Contact */}
                  <div className="bg-slate-50/60 border border-slate-200/80 rounded-2xl p-5 space-y-4 shadow-2xs">
                    <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-200/70">
                      <div className="flex items-center gap-2">
                        <User className="w-4 h-4 text-[#1865F2]" />
                        <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Parent Contact</h3>
                      </div>
                      <div className="flex items-center gap-2">
                        {selectedExistingParentId && (
                          <button
                            type="button"
                            onClick={handleClearExistingParent}
                            className="text-[11px] font-bold text-rose-600 hover:text-rose-700 cursor-pointer"
                          >
                            Clear
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setShowParentSearchModal(true)}
                          className="inline-flex items-center gap-1.5 py-1 px-2.5 rounded-lg bg-white hover:bg-blue-50/80 border border-slate-200 hover:border-[#1865F2]/40 text-[11px] font-bold text-[#1865F2] transition-all cursor-pointer shadow-2xs"
                        >
                          <Search className="w-3 h-3" />
                          <span>Search Existing</span>
                        </button>
                      </div>
                    </div>

                    <div className="space-y-3.5">
                      <div className="space-y-1.5">
                        <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wider block">
                          Parent Full Name <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. Sarah Jenkins"
                          value={formData.parentName}
                          onChange={e => setFormData({ ...formData, parentName: e.target.value })}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#1865F2] focus:ring-2 focus:ring-[#1865F2]/10 transition-all placeholder:text-slate-400"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between">
                            <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wider block">
                              Phone Number
                            </label>
                            {isCheckingFamily && (
                              <span className="text-[10px] text-slate-400 font-medium animate-pulse">Checking…</span>
                            )}
                          </div>
                          <div className="relative">
                            <input
                              type="tel"
                              placeholder="(425) 555-0199"
                              value={formData.parentPhone}
                              onChange={e => setFormData({ ...formData, parentPhone: e.target.value })}
                              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#1865F2] focus:ring-2 focus:ring-[#1865F2]/10 transition-all placeholder:text-slate-400"
                            />
                            <Phone className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-3 pointer-events-none" />
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wider block">
                            Email Address
                          </label>
                          <div className="relative">
                            <input
                              type="email"
                              placeholder="parent@example.com"
                              value={formData.parentEmail}
                              onChange={e => setFormData({ ...formData, parentEmail: e.target.value })}
                              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#1865F2] focus:ring-2 focus:ring-[#1865F2]/10 transition-all placeholder:text-slate-400"
                            />
                            <Mail className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-3 pointer-events-none" />
                          </div>
                        </div>
                      </div>

                      {existingFamily && (
                        <motion.div
                          initial={{ opacity: 0, y: -6 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs space-y-1.5 shadow-2xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 font-bold text-amber-950">
                              <Info className="w-4 h-4 text-amber-600 shrink-0" />
                              <span>Existing Family: <strong>{existingFamily.parent_name}</strong></span>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                const firstStudent = (existingFamily.students || [])[0] || null;
                                if (existingFamily.parent_id) {
                                  setSelectedExistingParentId(existingFamily.parent_id);
                                }
                                if (firstStudent?.student_id) {
                                  setSelectedExistingStudentId(prev => prev || firstStudent.student_id);
                                }
                                setFormData(prev => ({
                                  ...prev,
                                  parentName: existingFamily.parent_name || prev.parentName,
                                  parentPhone: existingFamily.parent_phone || prev.parentPhone,
                                  parentEmail: existingFamily.parent_email || prev.parentEmail,
                                  studentName: prev.studentName.trim() ? prev.studentName : (firstStudent?.name || ''),
                                  studentAge: prev.studentAge !== '' ? prev.studentAge : (firstStudent && firstStudent.age !== null && firstStudent.age !== undefined ? String(firstStudent.age) : ''),
                                }));
                              }}
                              className="text-[11px] font-bold text-amber-900 bg-amber-100 hover:bg-amber-200 px-2 py-0.5 rounded-lg border border-amber-300 shrink-0 cursor-pointer"
                            >
                              Fill Parent
                            </button>
                          </div>
                          {existingFamily.students?.length > 0 && (
                            <div className="flex flex-wrap gap-1.5">
                              {existingFamily.students.map(st => (
                                <button
                                  key={st.student_id}
                                  type="button"
                                  onClick={() => setFormData(prev => ({
                                    ...prev,
                                    studentName: st.name || prev.studentName,
                                    studentAge: st.age !== null && st.age !== undefined ? String(st.age) : prev.studentAge,
                                  }))}
                                  title="Click to fill this student's name and age"
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 font-semibold text-[11px] border border-amber-200 cursor-pointer transition-colors"
                                >
                                  <User className="w-3 h-3 text-amber-700" />
                                  {st.name} {st.age ? `(Age ${st.age})` : ''}
                                </button>
                              ))}
                            </div>
                          )}
                        </motion.div>
                      )}
                    </div>
                  </div>

                  {/* Step 1 Right: Student, Program & Lead Source */}
                  <div className="space-y-4">
                    <div className="bg-slate-50/60 border border-slate-200/80 rounded-2xl p-5 space-y-3.5 shadow-2xs">
                      <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200/70">
                        <div className="flex items-center gap-2">
                          <GraduationCap className="w-4 h-4 text-purple-600" />
                          <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Student &amp; Program</h3>
                        </div>
                        <div className="flex items-center gap-2">
                          {selectedExistingStudentId && (
                            <button
                              type="button"
                              onClick={handleClearExistingStudent}
                              className="text-[11px] font-bold text-rose-600 hover:text-rose-700 cursor-pointer"
                            >
                              Clear
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setShowStudentSearchModal(true)}
                            className="inline-flex items-center gap-1.5 py-1 px-2.5 rounded-lg bg-white hover:bg-purple-50/80 border border-slate-200 hover:border-purple-300 text-[11px] font-bold text-purple-700 transition-all cursor-pointer shadow-2xs"
                          >
                            <Search className="w-3 h-3" />
                            <span>Search Existing</span>
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="sm:col-span-2 space-y-1.5">
                          <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wider block">
                            Student Full Name <span className="text-rose-500">*</span>
                          </label>
                          <input
                            type="text"
                            required
                            placeholder="e.g. Leo Jenkins"
                            value={formData.studentName}
                            onChange={e => setFormData({ ...formData, studentName: e.target.value })}
                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#1865F2] focus:ring-2 focus:ring-[#1865F2]/10 transition-all placeholder:text-slate-400"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wider block">
                            Age
                          </label>
                          <input
                            type="number"
                            min="4"
                            max="19"
                            placeholder="e.g. 9"
                            value={formData.studentAge}
                            onChange={e => setFormData({ ...formData, studentAge: e.target.value })}
                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#1865F2] focus:ring-2 focus:ring-[#1865F2]/10 transition-all placeholder:text-slate-400"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                          <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wider block">
                            Interested Program
                          </label>
                          <div className="relative">
                            <select
                              value={formData.interestedProgram}
                              onChange={e => setFormData({
                                ...formData,
                                interestedProgram: e.target.value,
                                customProgram: e.target.value === 'Other' ? formData.customProgram : ''
                              })}
                              className="w-full appearance-none px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#1865F2] focus:ring-2 focus:ring-[#1865F2]/10 transition-all pr-9 cursor-pointer"
                            >
                              {metadata.programs.map(prog => (
                                <option key={prog} value={prog}>{prog}</option>
                              ))}
                            </select>
                            <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-3 pointer-events-none" />
                          </div>
                          {formData.interestedProgram === 'Other' && (
                            <input
                              type="text"
                              placeholder="Enter program name..."
                              value={formData.customProgram}
                              onChange={e => setFormData({ ...formData, customProgram: e.target.value })}
                              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#1865F2] focus:ring-2 focus:ring-[#1865F2]/10 transition-all placeholder:text-slate-400"
                            />
                          )}
                        </div>

                        <StaffSearchDropdown
                          label="Lead Owner (Sales)"
                          inputName="owner-lookup-filter"
                          value={formData.ownerId}
                          selectedPerson={selectedOwner}
                          items={filteredOwners}
                          search={ownerSearch}
                          setSearch={setOwnerSearch}
                          onSelect={(id) => setFormData(prev => ({ ...prev, ownerId: id }))}
                          onClear={() => setFormData(prev => ({ ...prev, ownerId: '' }))}
                        />
                      </div>
                    </div>

                    {/* Lead Source (Compact) */}
                    <div className="bg-slate-50/60 border border-slate-200/80 rounded-2xl p-4 space-y-3 shadow-2xs">
                      <div className="flex items-center gap-2 pb-2 border-b border-slate-200/70">
                        <Sparkles className="w-4 h-4 text-amber-500" />
                        <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Lead Source</h3>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                          <div className="relative">
                            <select
                              value={formData.leadSource}
                              onChange={e => setFormData({
                                ...formData,
                                leadSource: e.target.value,
                                customLeadSource: e.target.value === 'Other' ? formData.customLeadSource : ''
                              })}
                              className="w-full appearance-none px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#1865F2] focus:ring-2 focus:ring-[#1865F2]/10 transition-all pr-9 cursor-pointer"
                            >
                              {metadata.leadSources.map(src => (
                                <option key={src} value={src}>{src}</option>
                              ))}
                            </select>
                            <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-2.5 pointer-events-none" />
                          </div>
                          {formData.leadSource === 'Other' && (
                            <input
                              type="text"
                              placeholder="Enter lead source..."
                              value={formData.customLeadSource}
                              onChange={e => setFormData({ ...formData, customLeadSource: e.target.value })}
                              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#1865F2] focus:ring-2 focus:ring-[#1865F2]/10 transition-all placeholder:text-slate-400"
                            />
                          )}
                        </div>
                        <input
                          type="text"
                          placeholder="Source details (e.g. STEM Fair, referral…)"
                          value={formData.sourceDetails}
                          onChange={e => setFormData({ ...formData, sourceDetails: e.target.value })}
                          className="w-full self-start px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#1865F2] focus:ring-2 focus:ring-[#1865F2]/10 transition-all placeholder:text-slate-400"
                        />
                      </div>
                    </div>
                  </div>
                </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
                  {/* Step 2 Left: Schedule & Availability + Internal Notes */}
                  <div className="space-y-4">
                    <div className="bg-slate-50/60 border border-slate-200/80 rounded-2xl p-5 space-y-4 shadow-2xs">
                      <div className="flex items-center gap-2 pb-2 border-b border-slate-200/70">
                        <Calendar className="w-4 h-4 text-emerald-600" />
                        <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Schedule &amp; Availability</h3>
                      </div>
                      <div className="space-y-2">
                        <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wider block">
                          Days Consistently Available
                        </label>
                        <div className="flex flex-wrap gap-2">
                          {DAYS_OF_WEEK.map(d => {
                            const isSelected = formData.availableDays.includes(d.id);
                            return (
                              <button
                                key={d.id}
                                type="button"
                                onClick={() => toggleDay(d.id)}
                                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                                  isSelected
                                    ? 'bg-[#1865F2] text-white border-[#1865F2] shadow-sm shadow-[#1865F2]/20'
                                    : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-200'
                                }`}
                              >
                                {d.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wider block">
                          Availability Notes
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Fridays, not before 4:00 PM"
                          value={formData.availabilityNote}
                          onChange={e => setFormData({ ...formData, availabilityNote: e.target.value })}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#1865F2] focus:ring-2 focus:ring-[#1865F2]/10 transition-all placeholder:text-slate-400"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wider block">
                          Follow-up Date (Optional)
                        </label>
                        <input
                          type="date"
                          value={formData.followUpDate}
                          onChange={e => setFormData({ ...formData, followUpDate: e.target.value })}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#1865F2] focus:ring-2 focus:ring-[#1865F2]/10 transition-all cursor-pointer"
                        />
                      </div>
                    </div>

                    <div className="bg-slate-50/60 border border-slate-200/80 rounded-2xl p-5 space-y-3 shadow-2xs">
                      <div className="flex items-center justify-between pb-2 border-b border-slate-200/70">
                        <div className="flex items-center gap-2">
                          <ShieldAlert className="w-4 h-4 text-slate-500" />
                          <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Internal Notes</h3>
                        </div>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-200/70 text-slate-600">Private</span>
                      </div>
                      <textarea
                        rows={3}
                        placeholder="Private staff observations, budget questions, or special requests…"
                        value={formData.internalNotes}
                        onChange={e => setFormData({ ...formData, internalNotes: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-800 focus:outline-none focus:border-[#1865F2] focus:ring-2 focus:ring-[#1865F2]/10 transition-all placeholder:text-slate-400 resize-none"
                      />
                    </div>
                  </div>

                  {/* Step 2 Right: Book Trial Now */}
                  <div className="bg-indigo-50/40 border border-indigo-100 rounded-2xl p-5 space-y-4 shadow-2xs">
                    <div className="flex items-center gap-2 pb-2 border-b border-indigo-200/60">
                      <Clock className="w-4 h-4 text-indigo-600" />
                      <h3 className="text-xs font-bold text-indigo-950 uppercase tracking-wider">Book Trial Now (Optional)</h3>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold text-indigo-900 uppercase tracking-wider block">
                        Trial Date &amp; Time
                      </label>
                      <input
                        type="datetime-local"
                        value={formData.trialDateTime}
                        onChange={e => {
                          const val = e.target.value;
                          setFormData(prev => ({
                            ...prev,
                            trialDateTime: val,
                            status: val && prev.status === 'New Lead'
                              ? 'Trial Booked'
                              : (!val && prev.status === 'Trial Booked' ? 'New Lead' : prev.status)
                          }));
                        }}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-indigo-200 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/10 transition-all cursor-pointer"
                      />
                    </div>

                    <StaffSearchDropdown
                      label="Trial Instructor"
                      labelClassName="text-indigo-900"
                      inputClassName="border-indigo-200 hover:border-indigo-400 focus:border-indigo-600 focus:ring-indigo-600/10"
                      activeBgClass="bg-indigo-50/80"
                      activeTextClass="text-indigo-600"
                      inputName="instructor-lookup-filter"
                      value={formData.instructorId}
                      selectedPerson={selectedInstructor}
                      items={filteredInstructors}
                      search={instructorSearch}
                      setSearch={setInstructorSearch}
                      onSelect={(id) => setFormData(prev => ({ ...prev, instructorId: id }))}
                      onClear={() => setFormData(prev => ({ ...prev, instructorId: '' }))}
                    />

                    <p className="text-[11px] text-indigo-800/80 font-medium leading-relaxed">
                      If a trial date is selected, the trial is automatically scheduled on the campus calendar with a pre-trial confirmation task.
                    </p>
                  </div>
                </div>
              )}
            </form>

            {/* Footer Buttons */}
            <div className="flex items-center justify-between px-6 py-4 border-t border-slate-100 bg-slate-50/70 shrink-0">
              <div>
                {activeStep === 2 && (
                  <button
                    type="button"
                    onClick={() => setActiveStep(1)}
                    className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-xs font-bold text-slate-600 transition-all cursor-pointer"
                  >
                    ← Back to Family &amp; Lead
                  </button>
                )}
              </div>

              <div className="flex items-center gap-3">
                {activeStep === 2 && (
                  <button
                    type="button"
                    onClick={() => submitLead(true)}
                    disabled={isSubmitting || !isRequiredFieldsFilled}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 active:scale-[0.98] text-xs font-bold text-slate-700 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Skip &amp; Add Lead
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  disabled={isSubmitting}
                  className="px-5 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 active:scale-[0.98] text-xs font-bold text-slate-600 transition-all cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
                {activeStep === 1 ? (
                  <button
                    key="next-step-btn"
                    type="button"
                    onClick={() => setActiveStep(2)}
                    className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-[#1865F2] hover:bg-[#1455cc] active:scale-[0.98] text-white text-xs font-bold shadow-md shadow-[#1865F2]/25 transition-all cursor-pointer"
                  >
                    <span>Next: Schedule &amp; Trial →</span>
                  </button>
                ) : (
                  <button
                    key="submit-lead-btn"
                    type="submit"
                    form="add-lead-form"
                    disabled={isSubmitting || !isRequiredFieldsFilled}
                    className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-[#1865F2] hover:bg-[#1455cc] active:scale-[0.98] text-white text-xs font-bold shadow-md shadow-[#1865F2]/25 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isSubmitting ? (
                      <>
                        <svg className="animate-spin h-4 w-4 text-white" viewBox="0 0 24 24" fill="none">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                        </svg>
                        <span>Creating Lead…</span>
                      </>
                    ) : (
                      <>
                        <Check className="w-4 h-4 text-white stroke-[2.5]" />
                        <span>Add Lead</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>

          </motion.div>

          <ParentSearchModal
            showModal={showParentSearchModal}
            setShowModal={setShowParentSearchModal}
            campusId={formData.campusId || defaultCampus}
            onSelectParent={handleSelectExistingParent}
            zIndex={130}
            size="full"
          />

          <Modal
            open={showStudentSearchModal}
            onClose={() => {
              setShowStudentSearchModal(false);
              setStudentSearch('');
            }}
            title="Search Existing Students"
            subtitle="Find an existing student by name or parent name to auto-fill their details."
            icon={Search}
            size="full"
            zIndex={130}
          >
            <div className="space-y-4">
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Search className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type="text"
                  autoComplete="off"
                  className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-xl leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-[#1865F2] focus:border-[#1865F2] sm:text-sm shadow-sm transition-all"
                  placeholder="Search by student name or parent name..."
                  value={studentSearch}
                  onChange={(e) => setStudentSearch(e.target.value)}
                />
                {isSearchingStudents && (
                  <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                    <Loader2 className="h-4 w-4 text-gray-400 animate-spin" />
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {STAFF_ROLE_FILTERS.map(roleOpt => {
                  const isActive = ownerRoleFilter === roleOpt.id;
                  return (
                    <button
                      key={roleOpt.id}
                      type="button"
                      onClick={() => setOwnerRoleFilter(roleOpt.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                        isActive
                          ? 'bg-[#1865F2] text-white border-[#1865F2] shadow-2xs'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {roleOpt.label}
                    </button>
                  );
                })}
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl min-h-[calc(100vh-320px)] max-h-[calc(100vh-320px)] overflow-y-auto p-2 shadow-inner">
                {isSearchingStudents ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 p-1">
                    {[...Array(9)].map((_, idx) => (
                      <div
                        key={idx}
                        className="bg-white border border-slate-200 p-3.5 rounded-xl shadow-sm flex flex-col justify-between gap-3 animate-pulse"
                      >
                        <div className="flex items-start gap-3">
                          <div className="w-10 h-10 rounded-full bg-slate-200/80 shrink-0" />
                          <div className="min-w-0 flex-1 space-y-2 pt-0.5">
                            <div className="h-3.5 w-28 bg-slate-200/90 rounded-md" />
                            <div className="h-2.5 w-14 bg-slate-100 rounded-md" />
                            <div className="h-2.5 w-32 bg-slate-100 rounded-md" />
                          </div>
                        </div>
                        <div className="h-8 w-full bg-slate-100 rounded-lg border border-slate-200/60" />
                      </div>
                    ))}
                  </div>
                ) : displayedStudentOptions.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full text-gray-500 min-h-[300px]">
                    <Users className="w-10 h-10 mb-3 text-slate-300" />
                    <p className="text-sm font-semibold text-slate-600">No students found.</p>
                    <p className="text-xs text-slate-400 mt-1 max-w-sm text-center">
                      Try adjusting your search terms or add a new student directly in the form.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 p-1">
                    {displayedStudentOptions.map((st) => (
                      <div
                        key={st.student_id}
                        className="group bg-white border border-slate-200 p-3.5 rounded-xl shadow-sm hover:shadow-md hover:border-purple-500 hover:ring-1 hover:ring-purple-500/20 transition-all flex flex-col justify-between h-full gap-3"
                      >
                        <div className="flex items-start gap-3">
                          <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-purple-50 to-slate-50 border border-purple-100 flex items-center justify-center shrink-0 shadow-sm">
                            <GraduationCap className="w-5 h-5 text-purple-600" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <h4 className="text-[14px] font-extrabold text-slate-800 truncate leading-snug">
                              {st.name}
                            </h4>
                            {st.age !== null && st.age !== undefined && st.age !== '' && (
                              <div className="text-[11px] text-slate-500 font-medium mt-0.5">
                                Age {st.age}
                              </div>
                            )}
                            {st.parent_name && (
                              <div className="text-[11px] text-slate-500 font-medium truncate mt-0.5">
                                Parent: {st.parent_name}
                              </div>
                            )}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleSelectExistingStudent(st)}
                          className="w-full flex items-center justify-center gap-2 py-1.5 px-4 bg-white border border-slate-200 text-slate-600 text-xs font-bold rounded-lg hover:bg-purple-600 hover:border-purple-600 hover:text-white transition-all shadow-sm cursor-pointer"
                        >
                          Select
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-end pt-4 mt-2 border-t border-slate-100">
              <Button
                variant="ghost"
                onClick={() => {
                  setShowStudentSearchModal(false);
                  setStudentSearch('');
                }}
              >
                Cancel
              </Button>
            </div>
          </Modal>
        </div>
      )}
    </AnimatePresence>
  );
}
