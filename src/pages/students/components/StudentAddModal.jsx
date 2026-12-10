import { useState, useEffect } from 'react';
import {
  Users,
  Search,
  Mail,
  Phone,
  AlertTriangle,
  UserPlus,
  GraduationCap,
  BookOpen,
  UserCheck,
  Calendar,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { Modal } from '../../../components/ui/Modal';
import ParentSearchModal from './ParentSearchModal';
import { useDataStore } from '../../../store/useDataStore';
import { useAuthStore } from '../../../store/useAuthStore';
import api from '../../../utils/api';

const getDatesInRange = (startDate, endDate) => {
  if (!startDate || !endDate) return [];
  const start = new Date(startDate);
  const end = new Date(endDate);
  if (isNaN(start.getTime()) || isNaN(end.getTime())) return [];
  const dates = [];
  const curr = new Date(start);
  while (curr <= end) {
    dates.push(curr.toISOString().split('T')[0]);
    curr.setDate(curr.getDate() + 1);
  }
  return dates;
};

export default function StudentAddModal({
  showModal,
  setShowModal,
  editingStudent,
  setEditingStudent,
  formatDateRange,
  campusId,
  allowEmptyCamps = true,
  defaultClassId = null,
  defaultBeltId = null,
  onStudentAdded = null,
}) {
  const {
    parents,
    camps,
    campuses,
    addStudent,
    updateStudent,
    addParent,
    updateParent,
    fetchParents,
    fetchCamps,
    beltClasses,
    fetchBeltClasses,
    fetchCampuses,
  } = useDataStore();
  const { user: currentUser } = useAuthStore();
  const isSuperOrSpecialAdmin =
    currentUser?.role === 'super_admin' ||
    currentUser?.role === 'special_admin' ||
    currentUser?.role === 'group_admin' ||
    currentUser?.role === 'owner';
  const isCampRequired = !allowEmptyCamps && !isSuperOrSpecialAdmin;
  const todayStr = new Date().toISOString().split('T')[0];

  const [isSaving, setIsSaving] = useState(false);
  const [dropdownClassSearch, setDropdownClassSearch] = useState('');
  const [dropdownBeltSearch, setDropdownBeltSearch] = useState('');
  const [selectedBeltIds, setSelectedBeltIds] = useState(defaultBeltId ? [defaultBeltId] : []);
  const [isBeltDropdownOpen, setIsBeltDropdownOpen] = useState(false);
  const [selectedClassIds, setSelectedClassIds] = useState(defaultClassId ? [defaultClassId] : []);
  const [isClassDropdownOpen, setIsClassDropdownOpen] = useState(false);
  const [dropdownCampusId, setDropdownCampusId] = useState('');
  const [conflictAlert, setConflictAlert] = useState({ show: false, message: '' });
  const [showCreateParent, setShowCreateParent] = useState(true);
  const [isParentSearchOpen, setIsParentSearchOpen] = useState(false);
  const [selectedParentInfo, setSelectedParentInfo] = useState(null);
  const [fetchedCamps, setFetchedCamps] = useState({});

  const [scheduleOption, setScheduleOption] = useState('all'); // 'all' | 'custom'
  const [selectedSpecificDates, setSelectedSpecificDates] = useState([]);
  const [dateOption, setDateOption] = useState('today'); // 'today' | 'custom'
  const [customDate, setCustomDate] = useState('');

  useEffect(() => {
    selectedClassIds.forEach((cid) => {
      const existsInStore = camps.some(c => String(c.id) === String(cid));
      if (!existsInStore && !fetchedCamps[cid]) {
        api.get(`/camps/${cid}`).then((res) => {
          const camp = res.data;
          if (camp) {
            setFetchedCamps(prev => ({
              ...prev,
              [cid]: {
                id: String(camp.camp_id || camp.id),
                name: camp.camp_name || camp.name,
                campusId: camp.campus_id || camp.campusId,
              }
            }));
          }
        }).catch(() => { });
      }
    });
  }, [selectedClassIds, camps, fetchedCamps]);

  const activeCamp = camps.find(c => String(c.id || c.camp_id) === String(selectedClassIds[0])) || fetchedCamps[selectedClassIds[0]] || null;

  const [formStudentFirstName, setFormStudentFirstName] = useState('');
  const [formStudentLastName, setFormStudentLastName] = useState('');
  const [formStudentAge, setFormStudentAge] = useState('');
  const [formParentFirstName, setFormParentFirstName] = useState('');
  const [formParentLastName, setFormParentLastName] = useState('');
  const [formParentEmail, setFormParentEmail] = useState('');
  const [formParentPhone, setFormParentPhone] = useState('');
  const [formParentFirstName2, setFormParentFirstName2] = useState('');
  const [formParentLastName2, setFormParentLastName2] = useState('');
  const [formParentEmail2, setFormParentEmail2] = useState('');
  const [formParentPhone2, setFormParentPhone2] = useState('');
  const [formParentWorkEmail, setFormParentWorkEmail] = useState('');
  const [formParentWorkEmail2, setFormParentWorkEmail2] = useState('');

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (activeCamp) {
      const campDates = getDatesInRange(
        activeCamp.startDate || activeCamp.start_date || activeCamp.weekStartDate,
        activeCamp.endDate || activeCamp.end_date
      );
      if (campDates.length > 0 && selectedSpecificDates.length === 0) {
        setSelectedSpecificDates(campDates);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeCamp, selectedClassIds]);

  useEffect(() => {
    if (showModal) {
      if (fetchCampuses) {
        fetchCampuses().catch(() => { });
      }
      if (fetchCamps) {
        fetchCamps(undefined, true).catch(() => { });
      }
      if (fetchBeltClasses) {
        fetchBeltClasses(true).catch(() => { });
      }
      if (editingStudent) {
        try {
          const pId = editingStudent.parentId || editingStudent.parent_id || editingStudent.parent?.parent_id || editingStudent.parent?.id;
          const populateParentData = (parentsList) => {
            const emailText = editingStudent.parentEmail || editingStudent.parent_email || editingStudent.guardianEmail || editingStudent.email || '';
            const parent = parentsList.find(p =>
              (pId && (String(p.id) === String(pId) || String(p.parent_id) === String(pId))) ||
              (emailText && (p.email?.toLowerCase() === emailText.toLowerCase() || p.parent_email?.toLowerCase() === emailText.toLowerCase()))
            );
            const pName = (parent?.name || parent?.parent_name || editingStudent.parentName || editingStudent.parent_name || '').trim();
            const pSplit = pName ? pName.split(/\s+/) : [];
            const pFirstName = pSplit.length > 1 ? pSplit.slice(0, -1).join(' ') : pSplit[0] || '';
            const pLastName = pSplit.length > 1 ? pSplit[pSplit.length - 1] : '';

            setFormParentFirstName(pFirstName);
            setFormParentLastName(pLastName);
            setFormParentEmail(parent?.email || parent?.parent_email || emailText || '');
            setFormParentPhone(parent?.phone || parent?.parent_phone || editingStudent.parentPhone || editingStudent.parent_phone || '');

            setFormParentFirstName2(parent ? (parent.parentFirstName2 || parent.parent_first_name_2 || '') : (editingStudent.parentFirstName2 || editingStudent.parent_first_name_2 || ''));
            setFormParentLastName2(parent ? (parent.parentLastName2 || parent.parent_last_name_2 || '') : (editingStudent.parentLastName2 || editingStudent.parent_last_name_2 || ''));
            setFormParentEmail2(parent ? (parent.parentEmail2 || parent.parent_email_2 || '') : (editingStudent.parentEmail2 || editingStudent.parent_email_2 || ''));
            setFormParentPhone2(parent ? (parent.parentPhone2 || parent.parent_phone_2 || '') : (editingStudent.parentPhone2 || editingStudent.parent_phone_2 || ''));
            setFormParentWorkEmail(parent ? (parent.parentWorkEmail || parent.parent_work_email || '') : (editingStudent.parentWorkEmail || editingStudent.parent_work_email || ''));
            setFormParentWorkEmail2(parent ? (parent.parentWorkEmail2 || parent.parent_work_email_2 || '') : (editingStudent.parentWorkEmail2 || editingStudent.parent_work_email_2 || ''));
          };

          const sName = (editingStudent.name || (editingStudent.first_name ? `${editingStudent.first_name || ''} ${editingStudent.last_name || ''}` : '')).trim();
          const sSplit = sName ? sName.split(/\s+/) : [];
          const sFirstName = editingStudent.first_name !== undefined ? editingStudent.first_name : (sSplit.length > 1 ? sSplit.slice(0, -1).join(' ') : sSplit[0] || '');
          const sLastName = editingStudent.last_name !== undefined ? editingStudent.last_name : (sSplit.length > 1 ? sSplit[sSplit.length - 1] : '');
          setFormStudentFirstName(sFirstName || '');
          setFormStudentLastName(sLastName || '');

          setFormStudentAge(editingStudent.age !== undefined && editingStudent.age !== null ? String(editingStudent.age) : '');
          setDropdownCampusId(editingStudent.campusId || editingStudent.campus_id || campusId || '');

          // Populate parent from current parents list first (using fallback if not found)
          populateParentData(parents);

          if (editingStudent.id || editingStudent.student_id) {
            const studentIdToFetch = editingStudent.id || editingStudent.student_id;
            api.get(`/students/${studentIdToFetch}`, { skipGlobalErrorLogging: true }).then((res) => {
              const studentData = res.data;
              if (studentData.first_name !== undefined && studentData.first_name !== null) {
                setFormStudentFirstName(studentData.first_name);
              }
              if (studentData.last_name !== undefined && studentData.last_name !== null) {
                setFormStudentLastName(studentData.last_name);
              }
              if (studentData.age !== undefined && studentData.age !== null) {
                setFormStudentAge(String(studentData.age));
              } else if (studentData.age === null) {
                setFormStudentAge('');
              }

              // Also fallback to parent data from student details API if parent is not loaded yet
              const fetchedParentId = studentData.parent_id || studentData.parentId;
              if (fetchedParentId) {
                api.get(`/parents/${fetchedParentId}`, { skipGlobalErrorLogging: true }).then((pRes) => {
                  const pData = pRes.data;
                  const pName = (pData.parent_name || pData.name || '').trim();
                  const pSplit = pName.split(/\s+/);
                  setFormParentFirstName(pData.parent_first_name || (pSplit.length > 1 ? pSplit.slice(0, -1).join(' ') : pSplit[0] || ''));
                  setFormParentLastName(pData.parent_last_name || (pSplit.length > 1 ? pSplit[pSplit.length - 1] : ''));
                  setFormParentEmail(pData.parent_email || pData.email || '');
                  setFormParentPhone(pData.parent_phone || pData.phone || '');
                  setFormParentFirstName2(pData.parent_first_name_2 || pData.parentFirstName2 || '');
                  setFormParentLastName2(pData.parent_last_name_2 || pData.parentLastName2 || '');
                  setFormParentEmail2(pData.parent_email_2 || pData.parentEmail2 || '');
                  setFormParentPhone2(pData.parent_phone_2 || pData.parentPhone2 || '');
                  setFormParentWorkEmail(pData.parent_work_email || pData.parentWorkEmail || '');
                  setFormParentWorkEmail2(pData.parent_work_email_2 || pData.parentWorkEmail2 || '');
                }).catch(() => { });
              } else {
                if (studentData.parent_name) {
                  const pNameAPI = studentData.parent_name.trim();
                  const pSplitAPI = pNameAPI.split(/\s+/);
                  setFormParentFirstName(pSplitAPI.length > 1 ? pSplitAPI.slice(0, -1).join(' ') : pSplitAPI[0] || '');
                  setFormParentLastName(pSplitAPI.length > 1 ? pSplitAPI[pSplitAPI.length - 1] : '');
                }
                if (studentData.parent_email) setFormParentEmail(studentData.parent_email);
                if (studentData.parent_phone) setFormParentPhone(studentData.parent_phone);
              }
            }).catch(() => { });
          }

          if (pId) {
            api.get(`/parents/${pId}`, { skipGlobalErrorLogging: true }).then((res) => {
              const pData = res.data;
              const pName = (pData.parent_name || pData.name || '').trim();
              const pSplit = pName.split(/\s+/);
              setFormParentFirstName(pData.parent_first_name || (pSplit.length > 1 ? pSplit.slice(0, -1).join(' ') : pSplit[0] || ''));
              setFormParentLastName(pData.parent_last_name || (pSplit.length > 1 ? pSplit[pSplit.length - 1] : ''));
              setFormParentEmail(pData.parent_email || pData.email || '');
              setFormParentPhone(pData.parent_phone || pData.phone || '');

              setFormParentFirstName2(pData.parent_first_name_2 || pData.parentFirstName2 || '');
              setFormParentLastName2(pData.parent_last_name_2 || pData.parentLastName2 || '');
              setFormParentEmail2(pData.parent_email_2 || pData.parentEmail2 || '');
              setFormParentPhone2(pData.parent_phone_2 || pData.parentPhone2 || '');
              setFormParentWorkEmail(pData.parent_work_email || pData.parentWorkEmail || '');
              setFormParentWorkEmail2(pData.parent_work_email_2 || pData.parentWorkEmail2 || '');
            }).catch(() => { });
          }

          // If parent not found in current list, fetch parents then populate
          if (!parents.find(p => String(p.id) === String(pId) || String(p.parent_id) === String(pId)) && fetchParents) {
            fetchParents().then(() => {
              const freshParents = useDataStore.getState().parents;
              populateParentData(freshParents);
            }).catch(() => { });
          }

          // Fetch student's camp enrollments from API
          api.get(`/students/${editingStudent.id}/camps/overview`, { skipGlobalErrorLogging: true }).then((overviewRes) => {
            const campsObj = overviewRes.data?.camps || {};
            const liveIds = (campsObj.live || []).map(c => String(c.camp_id || c.id));
            const futureIds = (campsObj.future || []).map(c => String(c.camp_id || c.id));
            const pastIds = (campsObj.past || []).map(c => String(c.camp_id || c.id));
            const enrolledClassIds = [...liveIds, ...futureIds, ...pastIds];
            setSelectedClassIds(enrolledClassIds);
          }).catch(() => {
            api.get('/enrollments', { skipGlobalErrorLogging: true }).then((enrollRes) => {
              const studentEnrollments = (enrollRes.data || []).filter(
                (e) => String(e.student_id) === String(editingStudent.id)
              );
              const enrolledClassIds = studentEnrollments.map((e) => String(e.camp_id || e.camp_id));
              setSelectedClassIds(enrolledClassIds.length > 0 ? enrolledClassIds : []);
            }).catch(() => {
              // Fallback to stored data
              setSelectedClassIds(editingStudent.campIds || (editingStudent.campId ? [editingStudent.campId] : []));
            });
          });

          // Fetch student's belt enrollments from API using student_id filter
          const studentIdForBelt = String(editingStudent.id || editingStudent.student_id || '');
          api.get('/belt-enrollments', { params: { student_id: studentIdForBelt }, skipGlobalErrorLogging: true }).then((enrollRes) => {
            const studentBeltEnrollments = Array.isArray(enrollRes.data) ? enrollRes.data : [];
            const enrolledBeltIds = studentBeltEnrollments.map((e) => String(e.class_id));
            setSelectedBeltIds(enrolledBeltIds.length > 0 ? enrolledBeltIds : (editingStudent.beltIds || (editingStudent.beltId ? [editingStudent.beltId] : [])));
          }).catch(() => {
            setSelectedBeltIds(editingStudent.beltIds || (editingStudent.beltId ? [editingStudent.beltId] : []));
          });
        } catch (err) {
          console.error('Error populating edit student modal:', err);
        }
      } else {
        setFormStudentFirstName('');
        setFormStudentLastName('');
        setFormStudentAge('');
        setFormParentFirstName('');
        setFormParentLastName('');
        setFormParentEmail('');
        setFormParentPhone('');
        setFormParentFirstName2('');
        setFormParentLastName2('');
        setFormParentEmail2('');
        setFormParentPhone2('');
        setFormParentWorkEmail('');
        setFormParentWorkEmail2('');
        setSelectedClassIds([]);
        setSelectedBeltIds([]);
        // Auto-select campus if provided, or if visible campuses exist
        const userCampIds = currentUser?.campusIds || currentUser?.campus_ids || (currentUser?.campusId || currentUser?.campus_id ? [String(currentUser.campusId || currentUser.campus_id)] : []);
        const visCamps = campuses.filter((camp) => {
          if (currentUser?.role === 'super_admin') return true;
          if ((currentUser?.role === 'special_admin' || currentUser?.role === 'group_admin' || currentUser?.role === 'owner') && (userCampIds.map(String).includes('all') || userCampIds.length === 0)) return true;
          return userCampIds.map(String).includes(String(camp.campus_id || camp.id));
        });
        const defaultCampId = campusId ? String(campusId) : (visCamps.length > 0 ? String(visCamps[0].campus_id || visCamps[0].id) : '');
        setDropdownCampusId(defaultCampId);
      }
      setIsClassDropdownOpen(false);
      setIsBeltDropdownOpen(false);
      setDropdownClassSearch('');
      setDropdownBeltSearch('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showModal, editingStudent, campusId, currentUser]);

  useEffect(() => {
    if (showModal && !editingStudent) {
      setSelectedClassIds(defaultClassId ? [defaultClassId] : []);
      setSelectedBeltIds(defaultBeltId ? [defaultBeltId] : []);
    }
  }, [showModal, editingStudent, defaultClassId, defaultBeltId]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const userCampusIds =
    currentUser?.campusIds ||
    currentUser?.campus_ids ||
    (currentUser?.campusId || currentUser?.campus_id
      ? [String(currentUser.campusId || currentUser.campus_id)]
      : []);

  const isSuperAdmin = currentUser?.role === 'super_admin';
  const isSpecialAdmin = currentUser?.role === 'special_admin' || currentUser?.role === 'group_admin' || currentUser?.role === 'owner';

  const visibleCampuses = campuses.filter((camp) => {
    if (isSuperAdmin) return true;
    if (isSpecialAdmin && (userCampusIds.map(String).includes('all') || userCampusIds.length === 0)) return true;
    return userCampusIds.map(String).includes(String(camp.campus_id || camp.id));
  });

  const activeCampusId = dropdownCampusId || (visibleCampuses[0] ? String(visibleCampuses[0].campus_id || visibleCampuses[0].id) : '');

  const handleClose = () => {
    setShowModal(false);
    setEditingStudent(null);
    setSelectedClassIds([]);
    setSelectedBeltIds([]);
    setIsClassDropdownOpen(false);
    setIsBeltDropdownOpen(false);
    setDropdownCampusId('');
    setDropdownClassSearch('');
    setDropdownBeltSearch('');
    setScheduleOption('all');
    setSelectedSpecificDates([]);
    setDateOption('today');
    setCustomDate('');
    setFormStudentFirstName('');
    setFormStudentLastName('');
    setFormStudentAge('');
    setFormParentFirstName('');
    setFormParentLastName('');
    setFormParentEmail('');
    setFormParentPhone('');
    setFormParentFirstName2('');
    setFormParentLastName2('');
    setFormParentEmail2('');
    setFormParentPhone2('');
    setFormParentWorkEmail('');
    setFormParentWorkEmail2('');
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    if (isSaving) return;
    setIsSaving(true);
    if (isCampRequired && (!selectedClassIds || selectedClassIds.length === 0)) {
      setConflictAlert({ show: true, message: 'You must select at least one camp for the student.' });
      setIsSaving(false);
      return;
    }
    try {
      const formData = new FormData(e.target);
      const studentFirstName = formData.get('studentFirstName');
      const studentLastName = formData.get('studentLastName');
      const studentName = `${studentFirstName} ${studentLastName}`.trim();

      let finalParentId = formData.get('parentId');

      // Handle parent creation inline when enrolling a new student
      if (!editingStudent) {
        if (!showCreateParent && selectedParentInfo) {
          finalParentId = selectedParentInfo.parent_id || selectedParentInfo.id;
        } else {
          const parentFirstName = formData.get('parentFirstName');
          const parentLastName = formData.get('parentLastName');
          const parentName = `${parentFirstName} ${parentLastName}`.trim();
          const parentEmail = (formData.get('parentEmail') || '').trim();
          const parentPhone = formData.get('parentPhone');

          try {
            const parentResult = await addParent({
              name: parentName,
              email: parentEmail || null,
              phone: parentPhone,
              parentFirstName2: formData.get('parentFirstName2'),
              parentLastName2: formData.get('parentLastName2'),
              parentEmail2: formData.get('parentEmail2'),
              parentPhone2: formData.get('parentPhone2'),
              parentWorkEmail: formData.get('parentWorkEmail'),
              parentWorkEmail2: formData.get('parentWorkEmail2'),
            });
            finalParentId = parentResult.parent_id;
          } catch (err) {
            if (parentEmail && (err.response?.status === 400 || err.response?.data?.detail?.includes('registered'))) {
              await useDataStore.getState().fetchParents();
              const refetchedParents = useDataStore.getState().parents;
              const matched = refetchedParents.find(p => p.email && p.email.toLowerCase() === parentEmail.toLowerCase());
              if (matched) {
                finalParentId = matched.id;
              } else {
                setConflictAlert({ show: true, message: err.response?.data?.detail || 'Parent email already registered.' });
                setIsSaving(false);
                return;
              }
            } else {
              setConflictAlert({ show: true, message: 'Failed to add parent: ' + (err.response?.data?.detail || err.message) });
              setIsSaving(false);
              return;
            }
          }
        }
      }

      const placeholderPhoto = editingStudent?.photo || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(studentName)}`;
      const enrollmentDate = editingStudent?.enrollmentDate || new Date().toISOString().split('T')[0];
      const effectiveEnrollmentDate = dateOption === 'custom' && customDate
        ? customDate
        : enrollmentDate;
      const studentAge = formData.get('studentAge');

      const firstClassId = selectedClassIds[0];
      const classObj = camps.find(c => String(c.id) === String(firstClassId));
      const resolvedCampusId = classObj ? String(classObj.campusId || classObj.campus_id) : (dropdownCampusId || campusId || null);

      const studentData = {
        name: studentName,
        firstName: formStudentFirstName.trim(),
        lastName: formStudentLastName.trim(),
        photo: placeholderPhoto,
        campId: selectedClassIds[0] || null,
        campIds: selectedClassIds,
        beltIds: selectedBeltIds,
        parentId: finalParentId,
        enrollmentDate: effectiveEnrollmentDate,
        enrolled_at: dateOption === 'custom' && customDate ? customDate : undefined,
        scheduled_days: scheduleOption === 'custom' ? selectedSpecificDates : (selectedSpecificDates && selectedSpecificDates.length > 0 ? selectedSpecificDates : undefined),
        age: studentAge ? parseInt(studentAge) : null,
        campusId: resolvedCampusId,
      };

      if (editingStudent) {
        const parentFirstName = formData.get('parentFirstName') || '';
        const parentLastName = formData.get('parentLastName') || '';
        const parentName = `${parentFirstName} ${parentLastName}`.trim();
        const parentEmail = (formData.get('parentEmail') || '').trim();
        const parentPhone = formData.get('parentPhone') || '';
        let pIdToUpdate = editingStudent.parentId || editingStudent.parent_id || editingStudent.parent?.parent_id || editingStudent.parent?.id;
        
        if (pIdToUpdate) {
          await updateParent(pIdToUpdate, {
            parent_name: parentName,
            parent_email: parentEmail || null,
            parent_phone: parentPhone,
            parent_first_name_2: formData.get('parentFirstName2') || '',
            parent_last_name_2: formData.get('parentLastName2') || '',
            parent_email_2: formData.get('parentEmail2') || '',
            parent_phone_2: formData.get('parentPhone2') || '',
            parent_work_email: formData.get('parentWorkEmail') || '',
            parent_work_email_2: formData.get('parentWorkEmail2') || '',
          });
        } else if (parentName || parentEmail) {
          try {
            const parentResult = await addParent({
              name: parentName,
              email: parentEmail || null,
              phone: parentPhone,
              parentFirstName2: formData.get('parentFirstName2'),
              parentLastName2: formData.get('parentLastName2'),
              parentEmail2: formData.get('parentEmail2'),
              parentPhone2: formData.get('parentPhone2'),
              parentWorkEmail: formData.get('parentWorkEmail'),
              parentWorkEmail2: formData.get('parentWorkEmail2'),
            });
            studentData.parentId = parentResult.parent_id;
          } catch (pErr) {
            console.warn('Could not add parent on student edit:', pErr);
          }
        }
        await updateStudent(editingStudent.id || editingStudent.student_id, studentData);
      } else {
        const newId = await addStudent(studentData);
        if (onStudentAdded) {
          onStudentAdded(newId);
        }
      }
      handleClose();
    } catch (err) {
      console.error(err);
      let errorMessage = err.response?.data?.detail || err.response?.data?.message || err.message || '';
      if (typeof errorMessage !== 'string') {
        errorMessage = JSON.stringify(errorMessage);
      }
      let friendlyMessage = errorMessage;
      if (errorMessage.includes('already enrolled') || errorMessage.includes('already booked')) {
        const dateMatch = errorMessage.match(/\d{4}-\d{2}-\d{2}/);
        if (dateMatch) {
          const dateStr = dateMatch[0];
          const conflictingClass = camps.find(c => (c.weekStartDate === dateStr || c.startDate === dateStr));
          if (conflictingClass) {
            friendlyMessage = `This student is already assigned to camp "${conflictingClass.name}" in the week of ${dateStr}.`;
          } else {
            friendlyMessage = `This student is already assigned to a camp in the week of ${dateStr}.`;
          }
        }
      }
      setConflictAlert({ show: true, message: friendlyMessage });
    } finally {
      setIsSaving(false);
    }
  };

  const [autoFillCount, setAutoFillCount] = useState(1);

  const handleAutoFill = () => {
    setFormStudentFirstName('Student');
    setFormStudentLastName(String(autoFillCount));
    setFormStudentAge(String(Math.floor(Math.random() * 10) + 5));

    setFormParentFirstName('Parent');
    setFormParentLastName(String(autoFillCount));
    setFormParentEmail(`parent${autoFillCount}@example.com`);
    setFormParentPhone(`+1 (555) 000-${String(autoFillCount).padStart(4, '0')}`);

    setFormParentFirstName2('Secondary');
    setFormParentLastName2(String(autoFillCount));
    setFormParentEmail2(`secondary${autoFillCount}@example.com`);
    setFormParentPhone2(`+1 (555) 111-${String(autoFillCount).padStart(4, '0')}`);
    setFormParentWorkEmail(`parent.work${autoFillCount}@example.com`);
    setFormParentWorkEmail2(`secondary.work${autoFillCount}@example.com`);

    if (camps.length > 0) {
      setSelectedClassIds([String(camps[0].id)]);
    }

    setAutoFillCount(prev => prev + 1);
  };

  return (
    <>
      <Modal
        open={showModal}
        onClose={handleClose}
        title={
          <div className="flex items-center gap-2 flex-wrap">
            <span>{editingStudent ? 'Edit Student Details' : 'Enroll New Student'}</span>
            {(() => {
              const activeCampObj = campuses.find(c => String(c.campus_id || c.id) === String(activeCampusId));
              return activeCampObj ? (
                <span className="text-[10px] bg-slate-100 text-slate-650 border border-slate-200 px-2 py-0.5 rounded-md font-bold uppercase normal-case select-none">
                  {activeCampObj.campus_name || activeCampObj.name}
                </span>
              ) : null;
            })()}
          </div>
        }
        subtitle={editingStudent ? 'Update student and parent information' : 'Fill in student and parent details to complete enrollment'}
        icon={editingStudent ? UserCheck : UserPlus}
        size="3xl"
      >
        <form onSubmit={handleFormSubmit} className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            {/* Left Column: Student Info & Camp Assignments */}
            <div className="bg-slate-50/50 border border-slate-100 rounded-2xl p-5 space-y-5 shadow-[inset_0_1px_2px_rgba(0,0,0,0.02)]">
              {/* Section 1: Student Info */}
              <div className="relative">
                <div className="flex items-center gap-2.5 mb-3.5">
                  <div className="w-7 h-7 rounded-lg bg-[#1865F2]/10 flex items-center justify-center">
                    <GraduationCap className="w-3.5 h-3.5 text-[#1865F2]" />
                  </div>
                  <span className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">Student Information</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <Input
                    label="First Name"
                    name="studentFirstName"
                    placeholder="e.g. Emma"
                    value={formStudentFirstName}
                    onChange={(e) => setFormStudentFirstName(e.target.value)}
                    required
                  />
                  <Input
                    label="Last Name"
                    name="studentLastName"
                    placeholder="e.g. Johnson"
                    value={formStudentLastName}
                    onChange={(e) => setFormStudentLastName(e.target.value)}
                    required
                  />
                  <Input
                    label="Age (Optional)"
                    name="studentAge"
                    type="number"
                    placeholder="e.g. 8"
                    value={formStudentAge}
                    onChange={(e) => setFormStudentAge(e.target.value)}
                  />
                </div>
              </div>

              {/* Section 2: Camp Assignments */}
              <div className="space-y-2.5 relative">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-emerald-500/10 flex items-center justify-center">
                    <BookOpen className="w-3.5 h-3.5 text-emerald-600" />
                  </div>
                  <span className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider flex items-center flex-wrap gap-1">
                    <span>Camp Assignments</span>
                    {isCampRequired ? <span className="text-red-500 ml-1 font-bold text-sm">*</span> : ' (Optional)'}
                  </span>
                </div>

                {/* Trigger Button */}
                <button
                  type="button"
                  onClick={() => setIsClassDropdownOpen(!isClassDropdownOpen)}
                  className="w-full flex items-center justify-between bg-white border border-slate-200 rounded-xl px-4 py-3 text-left text-sm text-gray-750 shadow-[0_1px_3px_rgba(0,0,0,0.04)] hover:border-[#1865F2]/30 hover:shadow-[0_1px_6px_rgba(24,101,242,0.08)] focus:outline-none focus:ring-2 focus:ring-[#1865F2]/20 focus:border-[#1865F2]/40 transition-all duration-200"
                >
                  <div className="flex flex-wrap gap-1 items-center max-w-[90%]">
                    {selectedClassIds.length === 0 ? (
                      <span className="text-gray-400">Select Camps...</span>
                    ) : (
                      selectedClassIds.map((cid) => {
                        const clsObj = camps.find(c => String(c.id) === String(cid)) || fetchedCamps[cid];
                        const campObj = clsObj
                          ? campuses.find(camp => String(camp.campus_id || camp.id) === String(clsObj.campusId || clsObj.campus_id))
                          : null;
                        return clsObj ? (
                          <span key={cid} className="bg-blue-50 text-[#1865F2] text-xs font-bold px-2.5 py-0.5 rounded-lg border border-blue-100 flex items-center gap-1">
                            {clsObj.name || 'Camp'} {campObj && <span className="text-[9px] text-[#1865F2]/75 font-normal">({campObj.campus_name || campObj.name})</span>}
                            <span
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedClassIds(selectedClassIds.filter(id => id !== cid));
                              }}
                              className="hover:bg-blue-100 rounded-full w-3.5 h-3.5 inline-flex items-center justify-center text-[10px] text-[#1865F2] font-black cursor-pointer"
                            >
                              &times;
                            </span>
                          </span>
                        ) : null;
                      })
                    )}
                  </div>
                  <span className="text-gray-400 text-xs shrink-0 select-none">▼</span>
                </button>

                {/* Dropdown Menu */}
                {isClassDropdownOpen && (
                  <>
                    {/* Backdrop overlay to close when clicking outside */}
                    <div className="fixed inset-0 z-10" onClick={() => setIsClassDropdownOpen(false)} />

                    <div className="absolute left-0 right-0 mt-2 z-20 bg-white border border-slate-100 rounded-2xl shadow-xl max-h-72 overflow-y-auto p-4 flex flex-col gap-3.5">
                      {/* Campus Filter Pills Inside Dropdown */}
                      <div className="flex flex-wrap gap-1.5 items-center pb-2 border-b border-slate-100">
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider mr-1.5">Filter Campus:</span>
                        {visibleCampuses.map((camp) => {
                          const campId = String(camp.campus_id || camp.id);
                          const isSelected = String(activeCampusId) === campId;
                          return (
                            <button
                              key={campId}
                              type="button"
                              onClick={() => setDropdownCampusId(campId)}
                              className={`px-3 py-1 rounded-full text-[10px] font-bold transition-all border ${isSelected
                                  ? 'bg-[#1865F2]/10 border-[#1865F2]/25 text-[#1865F2] shadow-2xs'
                                  : 'bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100 shadow-2xs'
                                }`}
                            >
                              {camp.campus_name || camp.name}
                            </button>
                          );
                        })}
                      </div>

                      {/* Search Bar Inside Dropdown */}
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-450" />
                        <input
                          type="text"
                          placeholder="Search camps by name..."
                          value={dropdownClassSearch}
                          onChange={(e) => setDropdownClassSearch(e.target.value)}
                          className="w-full pl-9 pr-3 py-1.5 h-9 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:border-[#1865F2]/45 focus:outline-none transition-all"
                        />
                      </div>

                      {/* Camps Grid */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {camps
                          .filter((c) => String(c.campusId || c.campus_id) === String(activeCampusId) && (!c.endDate || c.endDate >= todayStr || selectedClassIds.includes(String(c.id))))
                          .filter((c) => c.name.toLowerCase().includes(dropdownClassSearch.toLowerCase()))
                          .map((c) => {
                            const isSelected = selectedClassIds.includes(String(c.id));
                            return (
                              <button
                                key={c.id}
                                type="button"
                                onClick={() => {
                                  if (isSelected) {
                                    setSelectedClassIds(selectedClassIds.filter(id => id !== String(c.id)));
                                  } else {
                                    const conflictingId = selectedClassIds.find(id => {
                                      const alreadySelectedClass = camps.find(cls => String(cls.id) === String(id));
                                      return alreadySelectedClass && alreadySelectedClass.weekStartDate === c.weekStartDate;
                                    });
                                    if (conflictingId) {
                                      const conflictingClass = camps.find(cls => String(cls.id) === String(conflictingId));
                                      setConflictAlert({
                                        show: true,
                                        message: `Conflict: "${c.name}" is scheduled for the same week (${c.weekStartDate}) as already selected camp "${conflictingClass?.name || ''}". You can only assign one camp per week. Would you like to force change to "${c.name}"?`,
                                        onForceChange: () => {
                                          setSelectedClassIds([
                                            ...selectedClassIds.filter(id => String(id) !== String(conflictingId)),
                                            String(c.id)
                                          ]);
                                          setConflictAlert({ show: false, message: '', onForceChange: null });
                                        }
                                      });
                                      return;
                                    }
                                    setSelectedClassIds([...selectedClassIds, String(c.id)]);
                                  }
                                }}
                                className={`text-left p-3 rounded-xl border flex items-center justify-between transition-all duration-200 select-none cursor-pointer gap-2 ${isSelected
                                    ? 'border-[#1865F2] bg-blue-50/45 text-blue-750 shadow-xs ring-1 ring-blue-500/10 font-bold'
                                    : 'border-slate-100 bg-white text-slate-700 hover:border-[#1865F2]/30 hover:bg-slate-50/50 font-semibold'
                                  }`}
                              >
                                <div className="flex flex-col min-w-0">
                                  <span className="truncate text-xs font-semibold text-slate-800">{c.name}</span>
                                  <span className="text-[10px] text-gray-400 font-normal mt-0.5">
                                    {formatDateRange(c.startDate || c.weekStartDate, c.endDate)}
                                  </span>
                                </div>
                                {isSelected ? (
                                  <span className="w-4 h-4 bg-[#1865F2] text-white rounded-full flex items-center justify-center text-[9px] font-black shrink-0">✓</span>
                                ) : (
                                  <span className="w-4 h-4 border border-slate-300 rounded-full bg-white shrink-0" />
                                )}
                              </button>
                            );
                          })}
                      </div>
                    </div>
                  </>
                )}

                {/* Camp Schedule & Date Configuration (When camp is selected) */}
                {selectedClassIds.length > 0 && activeCamp && (
                  <div className="mt-3 p-3.5 bg-slate-50/80 border border-slate-200/90 rounded-2xl space-y-3">
                    {/* Header info */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-blue-600" />
                        <span className="text-xs font-bold text-slate-700">
                          Schedule for: <span className="text-blue-700">{activeCamp.name || activeCamp.camp_name}</span>
                        </span>
                      </div>
                      <span className="text-[10px] text-slate-400 font-semibold">
                        {formatDateRange(activeCamp.startDate || activeCamp.start_date || activeCamp.weekStartDate, activeCamp.endDate || activeCamp.end_date)}
                      </span>
                    </div>

                    {/* Schedule Option Toggle */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider">
                          Schedule Attendance
                        </label>
                        {scheduleOption === 'custom' && (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                const allDates = getDatesInRange(
                                  activeCamp.startDate || activeCamp.start_date || activeCamp.weekStartDate,
                                  activeCamp.endDate || activeCamp.end_date
                                );
                                setSelectedSpecificDates(allDates);
                              }}
                              className="text-[10px] font-bold text-[#1865F2] hover:underline cursor-pointer"
                            >
                              Select All
                            </button>
                            <span className="text-slate-300">|</span>
                            <button
                              type="button"
                              onClick={() => setSelectedSpecificDates([])}
                              className="text-[10px] font-bold text-slate-400 hover:text-slate-600 hover:underline cursor-pointer"
                            >
                              Deselect All
                            </button>
                          </div>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setScheduleOption('all')}
                          className={`py-1.5 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${scheduleOption === 'all'
                              ? 'bg-blue-50 border-blue-200 text-blue-700 shadow-2xs'
                              : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                            }`}
                        >
                          Attend All Days
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setScheduleOption('custom');
                            if (selectedSpecificDates.length === 0) {
                              const allDates = getDatesInRange(
                                activeCamp.startDate || activeCamp.start_date || activeCamp.weekStartDate,
                                activeCamp.endDate || activeCamp.end_date
                              );
                              setSelectedSpecificDates(allDates);
                            }
                          }}
                          className={`py-1.5 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${scheduleOption === 'custom'
                              ? 'bg-blue-50 border-blue-200 text-blue-700 shadow-2xs'
                              : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                            }`}
                        >
                          Custom Schedule
                        </button>
                      </div>
                    </div>

                    {/* Custom Specific Dates Selector */}
                    <AnimatePresence initial={false}>
                      {scheduleOption === 'custom' && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.15 }}
                          className="overflow-hidden space-y-1.5"
                        >
                          <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest flex items-center justify-between">
                            <span>Select Days ({selectedSpecificDates.length} selected)</span>
                          </div>
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-36 overflow-y-auto pr-1">
                            {getDatesInRange(
                              activeCamp.startDate || activeCamp.start_date || activeCamp.weekStartDate,
                              activeCamp.endDate || activeCamp.end_date
                            ).map((dateStr) => {
                              const isSelected = selectedSpecificDates.includes(dateStr);
                              const dateObj = new Date(dateStr + 'T00:00:00');
                              const formatted = dateObj.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
                              return (
                                <button
                                  key={dateStr}
                                  type="button"
                                  onClick={() => {
                                    setSelectedSpecificDates((prev) =>
                                      prev.includes(dateStr)
                                        ? prev.filter((d) => d !== dateStr)
                                        : [...prev, dateStr]
                                    );
                                  }}
                                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-all text-left flex items-center justify-between cursor-pointer ${isSelected
                                      ? 'bg-[#1865F2] border-[#1865F2] text-white shadow-2xs'
                                      : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                                    }`}
                                >
                                  <span className="truncate">{formatted}</span>
                                  {isSelected && <span className="text-[10px] font-black shrink-0 ml-1">✓</span>}
                                </button>
                              );
                            })}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* Effective Enrollment Date Option */}
                    <div className="pt-2 border-t border-slate-200/60 space-y-2">
                      <label className="block text-[10px] font-black text-slate-500 tracking-wider uppercase">
                        Effective Start Date
                      </label>
                      <div className="flex items-center gap-4 bg-white border border-slate-200 p-1.5 rounded-xl">
                        <button
                          type="button"
                          onClick={() => setDateOption('today')}
                          className={`flex items-center gap-1.5 cursor-pointer py-1 px-2.5 rounded-lg flex-1 justify-center transition-all ${dateOption === 'today' ? 'bg-slate-100 font-bold text-slate-800' : 'text-slate-500'
                            }`}
                        >
                          <div className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${dateOption === 'today' ? 'border-blue-600' : 'border-slate-300'
                            }`}>
                            {dateOption === 'today' && <div className="w-1.5 h-1.5 rounded-full bg-blue-600" />}
                          </div>
                          <span className="text-[11px]">Today</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDateOption('custom')}
                          className={`flex items-center gap-1.5 cursor-pointer py-1 px-2.5 rounded-lg flex-1 justify-center transition-all ${dateOption === 'custom' ? 'bg-slate-100 font-bold text-slate-800' : 'text-slate-500'
                            }`}
                        >
                          <div className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${dateOption === 'custom' ? 'border-blue-600' : 'border-slate-300'
                            }`}>
                            {dateOption === 'custom' && <div className="w-1.5 h-1.5 rounded-full bg-blue-600" />}
                          </div>
                          <span className="text-[11px]">Custom Date</span>
                        </button>
                      </div>

                      {dateOption === 'custom' && (
                        <div className="pt-1">
                          <Input
                            type="date"
                            value={customDate}
                            onChange={(e) => setCustomDate(e.target.value)}
                            min={activeCamp?.startDate || activeCamp?.start_date}
                            max={activeCamp?.endDate || activeCamp?.end_date}
                          />
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Section 3: Belt Assignments */}
                <div className="space-y-2.5 relative mt-6">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-lg bg-indigo-500/10 flex items-center justify-center">
                      <GraduationCap className="w-3.5 h-3.5 text-indigo-600" />
                    </div>
                    <span className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider flex items-center flex-wrap gap-1">
                      <span>Belt Assignments</span>
                      {isCampRequired ? <span className="text-red-500 ml-1 font-bold text-sm">*</span> : ' (Optional)'}
                    </span>
                  </div>

                  {/* Trigger Button */}
                  <button
                    type="button"
                    onClick={() => setIsBeltDropdownOpen(!isBeltDropdownOpen)}
                    className="w-full flex items-center justify-between bg-white border border-slate-200 rounded-xl px-4 py-3 text-left text-sm text-gray-750 shadow-[0_1px_3px_rgba(0,0,0,0.04)] hover:border-indigo-500/30 hover:shadow-[0_1px_6px_rgba(99,102,241,0.08)] focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500/40 transition-all duration-200"
                  >
                    <div className="flex flex-wrap gap-1 items-center max-w-[90%]">
                      {selectedBeltIds.length === 0 ? (
                        <span className="text-gray-400">Select Belt Classes...</span>
                      ) : (
                        selectedBeltIds.map((bid) => {
                          let beltName = 'Unknown Belt Class';
                          let campusName = '';
                          const cls = (beltClasses || []).find(c => String(c.class_id || c.id) === String(bid));
                          if (cls) {
                            beltName = cls.class_name || cls.name;
                            const campObj = campuses.find(camp => String(camp.campus_id || camp.id) === String(cls.campus_id || cls.campusId));
                            if (campObj) campusName = campObj.campus_name || campObj.name;
                          }
                          return (
                            <span key={bid} className="bg-indigo-50 text-indigo-600 text-xs font-bold px-2.5 py-0.5 rounded-lg border border-indigo-100 flex items-center gap-1">
                              {beltName} {campusName && <span className="text-[9px] text-indigo-600/75 font-normal">({campusName})</span>}
                              <span
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedBeltIds(selectedBeltIds.filter(id => id !== bid));
                                }}
                                className="hover:bg-indigo-100 rounded-full w-3.5 h-3.5 inline-flex items-center justify-center text-[10px] text-indigo-600 font-black cursor-pointer"
                              >
                                &times;
                              </span>
                            </span>
                          );
                        })
                      )}
                    </div>
                    <span className="text-gray-400 text-xs shrink-0 select-none">▼</span>
                  </button>

                  {/* Dropdown Menu */}
                  {isBeltDropdownOpen && (
                    <>
                      {/* Backdrop overlay to close when clicking outside */}
                      <div className="fixed inset-0 z-10" onClick={() => setIsBeltDropdownOpen(false)} />

                      <div className="absolute left-0 right-0 mt-2 z-20 bg-white border border-slate-100 rounded-2xl shadow-xl max-h-72 overflow-y-auto p-4 flex flex-col gap-3.5">
                        {/* Campus Filter Pills Inside Dropdown */}
                        <div className="flex flex-wrap gap-1.5 items-center pb-2 border-b border-slate-100">
                          <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider mr-1.5">Filter Campus:</span>
                          {visibleCampuses.map((camp) => {
                            const campId = String(camp.campus_id || camp.id);
                            const isSelected = String(activeCampusId) === campId;
                            return (
                              <button
                                key={campId}
                                type="button"
                                onClick={() => setDropdownCampusId(campId)}
                                className={`px-3 py-1 rounded-full text-[10px] font-bold transition-all border ${isSelected
                                    ? 'bg-indigo-500/10 border-indigo-500/25 text-indigo-600 shadow-2xs'
                                    : 'bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100 shadow-2xs'
                                  }`}
                              >
                                {camp.campus_name || camp.name}
                              </button>
                            );
                          })}
                        </div>

                        {/* Search Bar Inside Dropdown */}
                        <div className="relative">
                          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-450" />
                          <input
                            type="text"
                            placeholder="Search belt classes by name..."
                            value={dropdownBeltSearch}
                            onChange={(e) => setDropdownBeltSearch(e.target.value)}
                            className="w-full pl-9 pr-3 py-1.5 h-9 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:border-indigo-500/45 focus:outline-none transition-all"
                          />
                        </div>

                        {/* Belts Grid */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {(beltClasses || [])
                            .filter((c) => String(c.campus_id || c.campusId) === String(activeCampusId) && (!c.end_date || !c.endDate || (c.end_date || c.endDate) >= todayStr || selectedBeltIds.includes(String(c.class_id || c.id))))
                            .filter((c) => (c.class_name || c.name)?.toLowerCase().includes(dropdownBeltSearch.toLowerCase()))
                            .map((c) => {
                              const isSelected = selectedBeltIds.includes(String(c.class_id || c.id));
                              return (
                                <button
                                  key={c.class_id || c.id}
                                  type="button"
                                  onClick={() => {
                                    if (isSelected) {
                                      setSelectedBeltIds(selectedBeltIds.filter(id => id !== String(c.class_id || c.id)));
                                    } else {
                                      setSelectedBeltIds([...selectedBeltIds, String(c.class_id || c.id)]);
                                    }
                                  }}
                                  className={`text-left p-3 rounded-xl border flex items-center justify-between transition-all duration-200 select-none cursor-pointer gap-2 ${isSelected
                                      ? 'border-indigo-500 bg-indigo-50/45 text-indigo-700 shadow-xs ring-1 ring-indigo-500/10 font-bold'
                                      : 'border-slate-100 bg-white text-slate-700 hover:border-indigo-500/30 hover:bg-slate-50/50 font-semibold'
                                    }`}
                                >
                                  <div className="flex flex-col min-w-0">
                                    <span className="truncate text-xs font-semibold text-slate-800">{c.class_name || c.name}</span>
                                    <span className="text-[10px] text-gray-400 font-normal mt-0.5">
                                      {formatDateRange(c.start_date || c.startDate, c.end_date || c.endDate)}
                                    </span>
                                  </div>
                                  {isSelected ? (
                                    <span className="w-4 h-4 bg-indigo-600 text-white rounded-full flex items-center justify-center text-[9px] font-black shrink-0">✓</span>
                                  ) : (
                                    <span className="w-4 h-4 border border-slate-300 rounded-full bg-white shrink-0" />
                                  )}
                                </button>
                              );
                            })}
                        </div>
                      </div>
                    </>
                  )}
                </div>

              </div>

              {editingStudent && (
                <input type="hidden" name="parentId" defaultValue={editingStudent.parentId} />
              )}
            </div>

            {/* Right Column: Parent Details */}
            <div className="space-y-4 p-5 bg-gradient-to-br from-slate-50 via-blue-50/20 to-slate-50 border border-slate-200/60 rounded-2xl shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
              {/* Section 3: Parent Details */}
              <div className="space-y-3.5">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-lg bg-violet-500/10 flex items-center justify-center">
                      <Users className="w-3.5 h-3.5 text-violet-600" />
                    </div>
                    <span className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">
                      Primary Parent / Guardian Details
                    </span>
                  </div>
                  {!editingStudent && (
                    <div className="flex bg-slate-100 p-1 rounded-lg">
                      <button
                        type="button"
                        onClick={() => setShowCreateParent(false)}
                        className={`px-3 py-1.5 text-xs font-bold rounded-md transition-all ${!showCreateParent
                            ? 'bg-white text-[#1865F2] shadow-sm'
                            : 'text-slate-500 hover:text-slate-700'
                          }`}
                      >
                        Choose Existing
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowCreateParent(true)}
                        className={`px-3 py-1.5 text-xs font-bold rounded-md transition-all ${showCreateParent
                            ? 'bg-white text-[#1865F2] shadow-sm'
                            : 'text-slate-500 hover:text-slate-700'
                          }`}
                      >
                        Create New
                      </button>
                    </div>
                  )}
                </div>

                {(!editingStudent && !showCreateParent) ? (
                  <div className="col-span-1 sm:col-span-2">
                    {selectedParentInfo ? (
                      <div className="bg-white border border-[#1865F2]/20 rounded-xl p-4 shadow-sm flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center shrink-0">
                            <UserCheck className="w-5 h-5 text-blue-600" />
                          </div>
                          <div>
                            <p className="text-sm font-bold text-slate-800">
                              {selectedParentInfo.parent_name} {selectedParentInfo.parent_first_name_2 ? `& ${selectedParentInfo.parent_first_name_2} ${selectedParentInfo.parent_last_name_2 || ''}` : ''}
                            </p>
                            <div className="flex items-center gap-3 mt-1">
                              {selectedParentInfo.parent_email && (
                                <span className="text-xs text-slate-500 flex items-center gap-1">
                                  <Mail className="w-3 h-3" /> {selectedParentInfo.parent_email}
                                </span>
                              )}
                              {selectedParentInfo.parent_phone && (
                                <span className="text-xs text-slate-500 flex items-center gap-1">
                                  <Phone className="w-3 h-3" /> {selectedParentInfo.parent_phone}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => setIsParentSearchOpen(true)}
                          className="text-xs py-1.5 px-3"
                        >
                          Change Parent
                        </Button>
                      </div>
                    ) : (
                      <div className="bg-slate-50 border border-slate-200 border-dashed rounded-xl p-6 flex flex-col items-center justify-center text-center gap-3">
                        <div className="w-12 h-12 bg-white rounded-full shadow-sm flex items-center justify-center text-slate-400">
                          <Search className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-slate-700">No Parent Selected</p>
                          <p className="text-xs text-slate-500 mt-0.5">Search for an existing parent in the system.</p>
                        </div>
                        <Button
                          type="button"
                          variant="accent"
                          onClick={() => setIsParentSearchOpen(true)}
                          className="mt-2"
                        >
                          Search Existing Parents
                        </Button>
                      </div>
                    )}
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <Input
                        label={editingStudent ? "First Name (Optional)" : "First Name"}
                        name="parentFirstName"
                        placeholder="e.g. Michael"
                        value={formParentFirstName}
                        onChange={(e) => setFormParentFirstName(e.target.value)}
                        required={!editingStudent}
                      />
                      <Input
                        label={editingStudent ? "Last Name (Optional)" : "Last Name"}
                        name="parentLastName"
                        placeholder="e.g. Johnson"
                        value={formParentLastName}
                        onChange={(e) => setFormParentLastName(e.target.value)}
                        required={!editingStudent}
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <Input
                        label="Email Address (Optional)"
                        name="parentEmail"
                        type="email"
                        placeholder="parent@domain.com"
                        value={formParentEmail}
                        onChange={(e) => setFormParentEmail(e.target.value)}
                        icon={Mail}
                      />
                      <Input
                        label="Contact Phone (Optional)"
                        name="parentPhone"
                        type="tel"
                        placeholder="+1 (555) 000-0000"
                        value={formParentPhone}
                        onChange={(e) => setFormParentPhone(e.target.value)}
                        icon={Phone}
                      />
                    </div>
                    <div className="grid grid-cols-1 gap-3.5">
                      <Input
                        label="Work Email Address (Optional)"
                        name="parentWorkEmail"
                        type="email"
                        placeholder="parent.work@domain.com"
                        value={formParentWorkEmail}
                        onChange={(e) => setFormParentWorkEmail(e.target.value)}
                        icon={Mail}
                      />
                    </div>

                    <hr className="border-slate-200/60 my-3" />

                    <div className="flex items-center gap-2.5 mb-1">
                      <div className="w-7 h-7 rounded-lg bg-gray-500/10 flex items-center justify-center">
                        <Users className="w-3.5 h-3.5 text-gray-500" />
                      </div>
                      <span className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">Secondary Contact Details (Optional)</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <Input
                        label="First Name"
                        name="parentFirstName2"
                        placeholder="First name"
                        value={formParentFirstName2}
                        onChange={(e) => setFormParentFirstName2(e.target.value)}
                      />
                      <Input
                        label="Last Name"
                        name="parentLastName2"
                        placeholder="Last name"
                        value={formParentLastName2}
                        onChange={(e) => setFormParentLastName2(e.target.value)}
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <Input
                        label="Email Address"
                        name="parentEmail2"
                        type="email"
                        placeholder="secondary@domain.com"
                        value={formParentEmail2}
                        onChange={(e) => setFormParentEmail2(e.target.value)}
                        icon={Mail}
                      />
                      <Input
                        label="Contact Phone"
                        name="parentPhone2"
                        type="tel"
                        placeholder="+1 (555) 000-0000"
                        value={formParentPhone2}
                        onChange={(e) => setFormParentPhone2(e.target.value)}
                        icon={Phone}
                      />
                    </div>
                    <div className="grid grid-cols-1 gap-3.5">
                      <Input
                        label="Secondary Work Email Address (Optional)"
                        name="parentWorkEmail2"
                        type="email"
                        placeholder="secondary.work@domain.com"
                        value={formParentWorkEmail2}
                        onChange={(e) => setFormParentWorkEmail2(e.target.value)}
                        icon={Mail}
                      />
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-col-reverse sm:flex-row gap-3 pt-5 border-t border-slate-100 justify-end">
            {((import.meta.env.DEV || import.meta.env.MODE === 'testing') && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')) && (
              <Button
                type="button"
                variant="ghost"
                className="mr-auto text-amber-600 hover:text-amber-700 hover:bg-amber-50 border border-amber-250 font-bold"
                onClick={handleAutoFill}
              >
                Auto Fill (Dev)
              </Button>
            )}
            <Button
              type="button"
              variant="ghost"
              className="px-6 py-2.5 text-[12px] font-bold text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-xl"
              onClick={handleClose}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="accent"
              className="px-8 py-2.5"
              loading={isSaving}
              disabled={
                !formStudentFirstName.trim() ||
                !formStudentLastName.trim() ||
                (showCreateParent ? (!formParentFirstName.trim() || !formParentLastName.trim()) : !selectedParentInfo) ||
                !activeCampusId ||
                (isCampRequired && selectedClassIds.length === 0)
              }
            >
              {editingStudent ? 'Save Changes' : 'Confirm Enrollment'}
            </Button>
          </div>
        </form>
      </Modal>

      <ParentSearchModal
        showModal={isParentSearchOpen}
        setShowModal={setIsParentSearchOpen}
        campusId={activeCampusId}
        onSelectParent={(parent) => {
          setSelectedParentInfo(parent);
          setIsParentSearchOpen(false);
          setShowCreateParent(false);
        }}
      />

      {/* Conflict Alert Modal */}
      <Modal
        open={conflictAlert.show}
        onClose={() => setConflictAlert({ show: false, message: '', onForceChange: null })}
        title="Schedule Conflict"
        size="sm"
      >
        <div className="flex flex-col items-center text-center p-2">
          <div className="w-12 h-12 bg-amber-50 text-amber-500 rounded-full flex items-center justify-center mb-4">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <p className="text-sm text-gray-650 font-semibold leading-relaxed mb-6">
            {conflictAlert.message}
          </p>
          <div className="flex flex-col sm:flex-row gap-3 w-full">
            <Button
              variant={conflictAlert.onForceChange ? "outline" : "accent"}
              className="flex-1 text-xs"
              onClick={() => setConflictAlert({ show: false, message: '', onForceChange: null })}
            >
              {conflictAlert.onForceChange ? 'Cancel' : 'Understood'}
            </Button>
            {conflictAlert.onForceChange && (
              <Button
                variant="accent"
                className="flex-1 text-xs bg-red-650 hover:bg-red-700 border-red-650"
                onClick={conflictAlert.onForceChange}
              >
                Force Change
              </Button>
            )}
          </div>
        </div>
      </Modal>
    </>
  );
}
