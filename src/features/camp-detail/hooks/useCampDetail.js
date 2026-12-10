import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useDataStore } from "@store/useDataStore";
import { useAuthStore } from "@store/auth/useAuthStore";
import { campDetailApi } from "@features/camp-detail/services/campDetailApi";
import { getLocalDateString } from "@shared/utils/date";

export function useCampDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const {
    camps,
    students,
    teachers,
    parents,
    activities,
    attendance,
    campuses,
    updateCamp,
    deleteCamp,
    addCampus,
    fetchCampuses,
    fetchCamps,
    fetchParents,
    fetchStudents,
    isLoading,
  } = useDataStore();
  const { user: currentUser } = useAuthStore();

  const cls = camps.find((c) => String(c.id) === String(id));

  // ---------- UI state ----------
  const [activeTab, setActiveTab] = useState('attendance');
  const [showEditModal, setShowEditModal] = useState(false);
  const [showCampusModal, setShowCampusModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [isEditingTeacher, setIsEditingTeacher] = useState(false);
  const [selectedTeacherIds, setSelectedTeacherIds] = useState([]);
  const [tempSelectedTeacherIds, setTempSelectedTeacherIds] = useState([]);
  const [showTeacherPopover, setShowTeacherPopover] = useState(false);
  const [teacherSearch, setTeacherSearch] = useState('');
  const [activeRoleTab, setActiveRoleTab] = useState('teacher');

  const userRole = currentUser?.role?.toLowerCase() || '';
  const isSuperOrSpecial =
    userRole === 'super_admin' || userRole === 'special_admin';
  const eligibleTabs = isSuperOrSpecial
    ? ['teacher', 'director', 'admin', 'special_admin', 'super_admin']
    : ['teacher', 'director', 'admin'];

  // ---------- Students state ----------
  const [classStudents, setClassStudents] = useState(() =>
    students.filter(
      (s) =>
        String(s.campId) === String(id) || s.campIds?.includes(String(id))
    )
  );

  const [prevId, setPrevId] = useState(id);
  if (id !== prevId) {
    setPrevId(id);
    setClassStudents(
      students.filter(
        (s) =>
          String(s.campId) === String(id) || s.campIds?.includes(String(id))
      )
    );
  }

  // ---------- Teacher ids sync ----------
  useEffect(() => {
    if (cls) {
      const ids = cls.teacherIds || (cls.teacherId ? [cls.teacherId] : []);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSelectedTeacherIds(ids);
      setTempSelectedTeacherIds(ids);
    }
  }, [cls]);

  // ---------- Student assign state ----------
  const [selectedStudentIds, setSelectedStudentIds] = useState([]);
  const [studentSearchQuery, setStudentSearchQuery] = useState('');

  // ---------- Dialog state ----------
  const [dialogState, setDialogState] = useState({
    open: false,
    title: '',
    message: '',
    type: 'confirm',
    confirmText: 'Confirm',
    cancelText: 'Cancel',
    onConfirm: null,
    isDanger: false,
  });

  // ---------- Data fetching ----------
  useEffect(() => {
    fetchCampuses();
    fetchCamps();
    fetchParents();
    fetchStudents();
  }, [fetchCampuses, fetchCamps, fetchParents, fetchStudents]);

  useEffect(() => {
    if (cls?.id) {
      campDetailApi
        .fetchCampStudents(cls.id)
        .then((mapped) => setClassStudents(mapped))
        .catch((err) =>
          console.error('Failed to fetch camp students:', err)
        );
    }
  }, [cls?.id]);

  // ---------- Handlers ----------
  const handleEnrollMultipleStudents = useCallback(async () => {
    if (selectedStudentIds.length === 0) return;
    try {
      const errors = [];
      await Promise.all(
        selectedStudentIds.map(async (sid) => {
          try {
            await campDetailApi.enrollStudent(sid, id);
          } catch (err) {
            const studentObj = students.find(
              (s) => String(s.id) === String(sid)
            );
            const msg =
              err.response?.data?.detail ||
              err.response?.data?.message ||
              err.message ||
              'Failed to enroll';
            errors.push(`${studentObj?.name || 'Student'}: ${msg}`);
          }
        })
      );

      if (errors.length > 0) {
        alert(`Enrollment Warnings:\n\n${errors.join('\n')}`);
      }

      fetchStudents();
      campDetailApi
        .fetchCampStudents(id)
        .then((mapped) => setClassStudents(mapped));

      setShowAssignModal(false);
      setSelectedStudentIds([]);
      setStudentSearchQuery('');
    } catch (err) {
      alert(err.message || 'An unexpected error occurred during enrollment');
    }
  }, [selectedStudentIds, id, students, fetchStudents]);

  const handleDeleteCamp = useCallback(() => {
    if (!cls) return;
    setDialogState({
      open: true,
      title: 'Delete Camp',
      message: `Are you sure you want to delete camp "${cls.name}"?`,
      type: 'confirm',
      confirmText: 'Delete',
      cancelText: 'Cancel',
      isDanger: true,
      onConfirm: async () => {
        try {
          await deleteCamp(cls.id);
          setDialogState((prev) => ({ ...prev, open: false }));
          navigate('/campus');
        } catch (err) {
          alert(err.message || 'Failed to delete camp');
        }
      },
    });
  }, [cls, deleteCamp, navigate]);

  const handleEditSubmit = useCallback(
    (formData) => {
      updateCamp(cls.id, {
        name: formData.get('name'),
        description: formData.get('description'),
        teacherIds: selectedTeacherIds,
        startTime: formData.get('startTime'),
        endTime: formData.get('endTime'),
        campusId: formData.get('campusId') || null,
        startDate: formData.get('startDate'),
        endDate: formData.get('endDate'),
        weekStartDate: formData.get('weekStartDate'),
      });
      setShowEditModal(false);
    },
    [cls, selectedTeacherIds, updateCamp]
  );

  const handleSaveTeachers = useCallback(async () => {
    if (!cls) return;
    try {
      await updateCamp(cls.id, {
        name: cls.name,
        description: cls.description,
        startDate: cls.startDate,
        endDate: cls.endDate,
        weekStartDate: cls.weekStartDate,
        campusId: cls.campusId,
        startTime: cls.startTime,
        endTime: cls.endTime,
        teacherIds: tempSelectedTeacherIds,
      });
      setIsEditingTeacher(false);
      setShowTeacherPopover(false);
      setTeacherSearch('');
    } catch (err) {
      alert(err.message || 'Failed to update teachers');
    }
  }, [cls, tempSelectedTeacherIds, updateCamp]);

  const handleCreateCampus = useCallback(
    async (formData) => {
      try {
        await addCampus({
          campusName: formData.get('campusName'),
          zipCode: formData.get('zipCode'),
        });
        setShowCampusModal(false);
      } catch (err) {
        alert(err.message || 'Failed to create campus');
      }
    },
    [addCampus]
  );

  // ---------- Derived data ----------
  const assignedTeachers = teachers.filter(
    (t) =>
      cls?.teacherIds?.includes(String(t.id)) ||
      String(t.id) === String(cls?.teacherId)
  );
  const classActivities = activities.filter(
    (a) => a.campId === cls?.id && a.published
  );

  const todayStr = getLocalDateString();
  const isActive = !cls?.endDate || cls.endDate >= todayStr;

  const totalAttendanceLogs = attendance.filter((a) =>
    classStudents.some((s) => s.id === a.studentId)
  );
  const presentLogs = totalAttendanceLogs.filter(
    (a) => a.status === 'present'
  );
  const attendanceRate =
    totalAttendanceLogs.length > 0
      ? Math.round((presentLogs.length / totalAttendanceLogs.length) * 100)
      : null;

  return {
    id,
    cls,
    navigate,
    currentUser,
    isLoading,
    // Teachers
    teachers,
    assignedTeachers,
    selectedTeacherIds,
    setSelectedTeacherIds,
    tempSelectedTeacherIds,
    setTempSelectedTeacherIds,
    isEditingTeacher,
    setIsEditingTeacher,
    showTeacherPopover,
    setShowTeacherPopover,
    teacherSearch,
    setTeacherSearch,
    activeRoleTab,
    setActiveRoleTab,
    eligibleTabs,
    handleSaveTeachers,
    // Students
    students,
    parents,
    classStudents,
    selectedStudentIds,
    setSelectedStudentIds,
    studentSearchQuery,
    setStudentSearchQuery,
    handleEnrollMultipleStudents,
    // Activities
    classActivities,
    // Attendance / Stats
    isActive,
    attendanceRate,
    // Tabs
    activeTab,
    setActiveTab,
    // Modals
    showEditModal,
    setShowEditModal,
    showCampusModal,
    setShowCampusModal,
    showAssignModal,
    setShowAssignModal,
    // Dialog
    dialogState,
    setDialogState,
    // Handlers
    handleDeleteCamp,
    handleEditSubmit,
    handleCreateCampus,
    // Data
    campuses,
    updateCamp,
  };
}
