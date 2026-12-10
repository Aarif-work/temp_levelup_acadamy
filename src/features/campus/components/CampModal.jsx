import { useState, useEffect } from 'react';
import { BookOpen, Users, ChevronDown, Search, User, Mail, Key, EyeOff, Eye } from 'lucide-react';
import { Modal } from '../../../components/ui/Modal';
import { Input } from '../../../components/ui/Input';
import { Textarea } from '../../../components/ui/Textarea';
import { Select } from '../../../components/ui/Select';
import { Button } from '../../../components/ui/Button';
import { useDataStore } from '../../../store/useDataStore';
import { useAuthStore } from '../../../store/useAuthStore';

export default function CampModal({
  open,
  onClose,
  editingCamp,
  onOpenCampusModal,
  autoOpenTeacherSelect,
  defaultCampusId,
  onSuccess,
}) {
  const { camps, campuses, teachers, addCamp, updateCamp, addTeacher, fetchCampusDetails, fetchTeachers } = useDataStore();
  const { user: currentUser, users, fetchUsers } = useAuthStore();

  const [classNameVal, setClassNameVal] = useState('');
  const [campCampusId, setCampCampusId] = useState('');
  const [campStartDate, setCampStartDate] = useState('');
  const [campEndDate, setCampEndDate] = useState('');
  const [classWeekStartDate, setClassWeekStartDate] = useState('');
  const [campDescription, setCampDescription] = useState('');
  const [campStartTime, setCampStartTime] = useState('');
  const [campEndTime, setCampEndTime] = useState('');

  const [teacherSearch, setTeacherSearch] = useState('');
  const [selectedTeacherIds, setSelectedTeacherIds] = useState([]);
  const [showTeacherPopover, setShowTeacherPopover] = useState(false);
  const [tempSelectedTeacherIds, setTempSelectedTeacherIds] = useState([]);
  const [activeRoleTab, setActiveRoleTab] = useState('teacher');

  const userRole = currentUser?.role?.toLowerCase() || '';
  const isSuperOrSpecial = userRole === 'super_admin' || userRole === 'special_admin';
  const eligibleTabs = isSuperOrSpecial
    ? ["teacher", "director", "admin", "special_admin", "super_admin"]
    : ["teacher", "director", "admin"];

  // New teacher creation sub-modal states
  const [showAddTeacherModal, setShowAddTeacherModal] = useState(false);
  const [newTeacherName, setNewTeacherName] = useState('');
  const [newTeacherEmail, setNewTeacherEmail] = useState('');
  const [newTeacherPassword, setNewTeacherPassword] = useState('');
  const [newTeacherConfirmPassword, setNewTeacherConfirmPassword] = useState('');
  const [addTeacherError, setAddTeacherError] = useState(null);
  const [isSavingNewTeacher, setIsSavingNewTeacher] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const formatDateForInput = (dateVal) => {
    if (!dateVal) return '';
    if (typeof dateVal === 'string') {
      // 1. If it's already YYYY-MM-DD
      if (/^\d{4}-\d{2}-\d{2}$/.test(dateVal)) {
        return dateVal;
      }
      // 2. If it's a full ISO string (contains T)
      if (dateVal.includes('T')) {
        return dateVal.split('T')[0];
      }
      // 3. Handle MM/DD/YYYY or MM-DD-YYYY
      const separator = dateVal.includes('/') ? '/' : (dateVal.includes('-') && dateVal.split('-').length === 3 ? '-' : null);
      if (separator) {
        const parts = dateVal.split(separator);
        if (parts.length === 3) {
          // If first part is YYYY
          if (parts[0].length === 4) return `${parts[0]}-${parts[1].padStart(2, '0')}-${parts[2].padStart(2, '0')}`;
          
          let [m, d, y] = parts;
          if (m.length === 1) m = '0' + m;
          if (d.length === 1) d = '0' + d;
          if (y.length === 4) return `${y}-${m}-${d}`;
        }
      }
    }
    // Parse using Date as fallback
    const d = new Date(dateVal);
    if (!isNaN(d.getTime())) {
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    }
    return '';
  };

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (open) {
      if (editingCamp) {
        setClassNameVal(editingCamp.name || editingCamp.camp_name || editingCamp.camp_name || '');
        const campusId = editingCamp.campusId || editingCamp.campus_id || defaultCampusId;
        setCampCampusId(campusId ? String(campusId) : '');
        
        const rawStart = editingCamp.startDate || editingCamp.start_date || editingCamp.weekStartDate || editingCamp.week_start_date;
        const rawEnd = editingCamp.endDate || editingCamp.end_date;
        const rawWeekStart = editingCamp.weekStartDate || editingCamp.week_start_date;
        const todayStr = new Date().toISOString().split('T')[0];

        setCampStartDate(formatDateForInput(rawStart) || todayStr);
        setCampEndDate(formatDateForInput(rawEnd) || todayStr);
        setClassWeekStartDate(formatDateForInput(rawWeekStart) || todayStr);

        setCampDescription(editingCamp.description || editingCamp.class_description || editingCamp.camp_description || '');
        setCampStartTime(editingCamp.startTime || editingCamp.start_time || '');
        setCampEndTime(editingCamp.endTime || editingCamp.end_time || '');
        const ids = editingCamp.teacherIds || editingCamp.teacher_ids || (editingCamp.teacherId || editingCamp.teacher_id ? [String(editingCamp.teacherId || editingCamp.teacher_id)] : []);
        setSelectedTeacherIds(ids.map(String));
        setTempSelectedTeacherIds(ids.map(String));
      } else {
        setClassNameVal('');
        const activeCampusId = defaultCampusId || sessionStorage.getItem('activeCampusId') || (campuses.length === 1 ? (campuses[0].campus_id || campuses[0].id) : (campuses[0]?.campus_id || campuses[0]?.id || ''));
        setCampCampusId(activeCampusId ? String(activeCampusId) : '');
        const todayStr = new Date().toISOString().split('T')[0];
        setCampStartDate(todayStr);
        setCampEndDate(todayStr);
        setClassWeekStartDate(todayStr);
        setCampDescription('');
        setCampStartTime('09:00');
        setCampEndTime('16:00');
        setSelectedTeacherIds([]);
        setTempSelectedTeacherIds([]);
      }
      if (fetchTeachers) {
        fetchTeachers().catch(() => {});
      }
      if (fetchUsers) {
        fetchUsers(undefined, true).catch(() => {});
      }
      setTeacherSearch('');
      setShowTeacherPopover(autoOpenTeacherSelect || false);
      setShowAddTeacherModal(false);
      setNewTeacherName('');
      setNewTeacherEmail('');
      setNewTeacherPassword('');
      setNewTeacherConfirmPassword('');
      setAddTeacherError(null);
      setIsSavingNewTeacher(false);
      setShowPassword(false);
      setShowConfirmPassword(false);
    }
  }, [open, editingCamp, autoOpenTeacherSelect, defaultCampusId, campuses, fetchTeachers, fetchUsers]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const classColors = [
      '#102A43',
      '#1E3A8A',
      '#1865F2',
      '#10B981',
      '#8B5CF6',
      '#EC4899',
      '#F59E0B',
      '#06B6D4',
    ];
    const activeCampCampusId = campCampusId || defaultCampusId || sessionStorage.getItem('activeCampusId') || (campuses && campuses.length > 0 ? (campuses[0].campus_id || campuses[0].id) : null);
    const classData = {
      name: classNameVal,
      description: campDescription,
      teacherIds: selectedTeacherIds,
      startTime: campStartTime,
      endTime: campEndTime,
      campusId: activeCampCampusId ? String(activeCampCampusId) : null,
      startDate: campStartDate,
      endDate: campEndDate,
      weekStartDate: classWeekStartDate,
      color: editingCamp ? editingCamp.color : classColors[camps.length % classColors.length],
    };
    try {
      setLoading(true);
      if (editingCamp) {
        await updateCamp(editingCamp.id || editingCamp.camp_id, classData);
      } else {
        await addCamp(classData);
      }
      const activeCampusId = activeCampCampusId;
      if (activeCampusId && fetchCampusDetails) {
        await fetchCampusDetails(activeCampusId);
      }
      if (onSuccess) {
        onSuccess();
      }
      onClose();
    } catch (err) {
      alert(
        err.response?.data?.detail ||
          err.message ||
          'Failed to save camp'
      );
    } finally {
      setLoading(false);
    }
  };

  const isFormValid =
    classNameVal.trim() !== '' &&
    (campCampusId !== '' || defaultCampusId || sessionStorage.getItem('activeCampusId') || (campuses && campuses.length > 0)) &&
    campStartDate !== '' &&
    campEndDate !== '' &&
    classWeekStartDate !== '' &&
    campStartTime !== '' &&
    campEndTime !== '';

  const handleAutoFill = () => {
    setClassNameVal('Test Camp ' + Math.floor(Math.random() * 1000));
    if (defaultCampusId) {
      setCampCampusId(String(defaultCampusId));
    } else if (campuses.length > 0) {
      setCampCampusId(String(campuses[0].campus_id || campuses[0].id));
    } else {
      setCampCampusId('1');
    }
    const today = new Date().toISOString().split('T')[0];
    const nextMonth = new Date();
    nextMonth.setMonth(nextMonth.getMonth() + 1);
    const nextMonthStr = nextMonth.toISOString().split('T')[0];
    setCampStartDate(today);
    setCampEndDate(nextMonthStr);
    setClassWeekStartDate(today);
    setCampDescription('This is an auto-generated test camp description.');
    setCampStartTime('09:00');
    setCampEndTime('17:00');
  };

  return (
    <>
      <Modal
        open={open}
      onClose={onClose}
      title={
        <span className="flex items-center gap-2.5 flex-wrap">
          <span>{editingCamp ? 'Edit Camp' : 'Create New Camp'}</span>
          {defaultCampusId && (() => {
            const campus = campuses.find(c => String(c.campus_id || c.id) === String(defaultCampusId));
            const campusName = campus?.campus_name || campus?.name || '';
            return campusName ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-blue-50 text-[#1865F2] text-[10px] font-black rounded-lg border border-blue-100 uppercase tracking-wide">
                ≡ƒôì {campusName}
              </span>
            ) : null;
          })()}
        </span>
      }
      icon={BookOpen}
      size="3xl"
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* Left Column: Camp Info */}
          <div className="bg-slate-50/50 border border-slate-100 rounded-2xl p-5 space-y-5 shadow-[inset_0_1px_2px_rgba(0,0,0,0.02)]">
            <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
              <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center">
                <BookOpen className="w-4.5 h-4.5 text-[#1865F2]" />
              </div>
              <div>
                <h4 className="text-xs sm:text-sm font-bold text-slate-800">
                  Camp Information
                </h4>
                <p className="text-[10px] sm:text-[11px] text-slate-400">
                  Specify name, location, and term dates
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <Input
                label="Camp Name"
                name="name"
                placeholder="e.g., Kindergarten A"
                icon={BookOpen}
                value={classNameVal}
                onChange={(e) => setClassNameVal(e.target.value)}
                required
              />

              <div className="flex flex-col sm:flex-row sm:items-end gap-2">
                <div className="flex-1">
                  <Select
                    label={
                      <span className="flex items-center text-[12px] font-semibold text-slate-600 tracking-tight">
                        Campus <span className="text-red-500 ml-0.5 font-bold">*</span>
                      </span>
                    }
                    name="campusId"
                    value={campCampusId}
                    onChange={(e) => setCampCampusId(e.target.value)}
                    disabled={!!defaultCampusId}
                    options={[
                      { value: '', label: 'Select Campus' },
                      ...(currentUser?.role === 'super_admin' || currentUser?.role === 'special_admin'
                        ? campuses
                        : campuses.filter((c) => {
                            const campusIds =
                              currentUser?.campusIds ||
                              currentUser?.campus_ids ||
                              (currentUser?.campusId || currentUser?.campus_id
                                ? [String(currentUser.campusId || currentUser.campus_id)]
                                : []);
                            return campusIds.includes(String(c.campus_id || c.id)) || 
                                   String(c.campus_id || c.id) === String(defaultCampusId) || 
                                   String(c.campus_id || c.id) === String(campCampusId);
                          })
                      ).map((c) => ({
                        value: String(c.campus_id || c.id),
                        label: `${c.campus_name} (${c.zip_code})`,
                      })),
                    ]}
                    required
                  />
                </div>
                {currentUser?.role === 'super_admin' && !defaultCampusId && (
                  <Button
                    type="button"
                    variant="ghost"
                    icon={Plus}
                    className="px-3.5 shrink-0 h-10 mb-0.5 border border-dashed border-slate-300 hover:border-[#1865F2] hover:text-[#1865F2] hover:bg-[#1865F2]/5 transition-all duration-200 whitespace-nowrap"
                    onClick={() => {
                      if (onOpenCampusModal) {
                        onOpenCampusModal((newCampusId) => {
                          setCampCampusId(newCampusId);
                        });
                      }
                    }}
                  >
                    Campus
                  </Button>
                )}
              </div>

              <div className="pt-2">
                <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2.5">
                  Camp Timeline
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input type="hidden" name="weekStartDate" value={classWeekStartDate} />
                  <Input
                    label="Start Date"
                    name="startDate"
                    type="date"
                    value={campStartDate}
                    onChange={(e) => {
                      const newDate = e.target.value;
                      setCampStartDate(newDate);
                      setClassWeekStartDate(newDate);
                    }}
                    required
                  />
                  <Input
                    label="End Date"
                    name="endDate"
                    type="date"
                    value={campEndDate}
                    onChange={(e) => setCampEndDate(e.target.value)}
                    required
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Schedule & Instructor */}
          <div className="bg-slate-50/50 border border-slate-100 rounded-2xl p-5 space-y-5 shadow-[inset_0_1px_2px_rgba(0,0,0,0.02)]">
            <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
              <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center">
                <Users className="w-4.5 h-4.5 text-indigo-600" />
              </div>
              <div>
                <h4 className="text-xs sm:text-sm font-bold text-slate-800">
                  Instructor & Schedule
                </h4>
                <p className="text-[10px] sm:text-[11px] text-slate-400">
                  Camp description, assignments, and hours
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <Textarea
                label="Description (Optional)"
                name="description"
                placeholder="Provide a brief description of the camp's goals or curriculum..."
                rows={3}
                value={campDescription}
                onChange={(e) => setCampDescription(e.target.value)}
              />

              <div className="relative">
                <span className="block text-[12px] font-semibold text-slate-600 mb-1.5 tracking-tight">
                  Teacher Choose / Create
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setTempSelectedTeacherIds([...selectedTeacherIds]);
                    setShowTeacherPopover(true);
                  }}
                  className="w-full flex items-center justify-between px-3.5 py-2.5 h-11 bg-[#1865F2]/5 hover:bg-[#1865F2]/8 border border-[#1865F2]/15 focus:border-[#1865F2]/40 rounded-xl focus:outline-none transition-all text-xs text-slate-700 text-left font-semibold"
                >
                  <span className="truncate pr-4">
                    {(() => {
                      const allAvailableUsers = [...teachers];
                      (users || []).forEach(u => {
                        if (!allAvailableUsers.some(t => String(t.id) === String(u.id))) {
                          allAvailableUsers.push({
                            id: String(u.id),
                            name: u.name,
                            email: u.email,
                            role: u.role,
                            campusIds: u.campusIds || u.campus_ids || [],
                          });
                        }
                      });
                      return selectedTeacherIds.length > 0
                        ? allAvailableUsers
                            .filter((t) => selectedTeacherIds.includes(t.id))
                            .map((t) => t.name)
                            .join(', ')
                        : 'Choose or Create Teacher';
                    })()}
                  </span>
                  <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                </button>

                <Modal
                  open={showTeacherPopover}
                  onClose={() => setShowTeacherPopover(false)}
                  title="Assign Teachers"
                  subtitle="Search and select one or more teachers to assign to this camp."
                  size="md"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2">
                      <span className="text-xs font-black text-slate-800 uppercase tracking-wider">
                        Available Teachers
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowAddTeacherModal(true)}
                        className="text-[10px] font-black text-[#1865F2] hover:text-[#1865F2]/80 uppercase tracking-wider cursor-pointer"
                      >
                        + Create New Teacher
                      </button>
                    </div>

                    <div className="relative">
                      <Search className="w-4 h-4 text-slate-450 absolute left-3 top-3" />
                      <input
                        type="text"
                        placeholder="Search teachers by name..."
                        value={teacherSearch}
                        onChange={(e) => setTeacherSearch(e.target.value)}
                        className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-150 rounded-xl text-xs font-semibold placeholder-slate-450 focus:outline-none focus:bg-white focus:border-[#1865F2] transition-all"
                      />
                    </div>

                    {/* Role tabs */}
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-1 custom-scrollbar">
                      {eligibleTabs.map((roleKey) => {
                        const label = {
                          teacher: "Teachers",
                          director: "Directors",
                          group_admin: "Directors",
                          sub_director: "Sub Directors",
                          admin: "Sub Directors",
                          special_admin: "Special Admins",
                          super_admin: "Super Admins",
                        }[roleKey] || roleKey;
                        const isActive = activeRoleTab === roleKey;
                        return (
                          <button
                            key={roleKey}
                            type="button"
                            onClick={() => setActiveRoleTab(roleKey)}
                            className={`px-2.5 py-1 text-[10px] font-bold rounded-lg transition-all shrink-0 cursor-pointer ${
                              isActive
                                ? "bg-[#1865F2] text-white"
                                : "bg-slate-100 hover:bg-slate-200 text-slate-600"
                            }`}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>

                    <div className="max-h-[220px] overflow-y-auto space-y-1.5 pr-1 text-left border border-slate-100 rounded-xl p-2.5 bg-slate-50/50">
                      {(() => {
                        const allAvailableUsers = [...teachers];
                        (users || []).forEach(u => {
                          if (!allAvailableUsers.some(t => String(t.id) === String(u.id))) {
                            allAvailableUsers.push({
                              id: String(u.id),
                              name: u.name,
                              email: u.email,
                              role: u.role,
                              campusIds: u.campusIds || u.campus_ids || [],
                            });
                          }
                        });
                        const campusTeachers = allAvailableUsers.filter((t) => {
                          if (!campCampusId) return true;
                          const tCampusIds = t.campusIds || t.campus_ids || (t.campusId || t.campus_id ? [String(t.campusId || t.campus_id)] : []);
                          return tCampusIds.includes(String(campCampusId));
                        });
                        const filtered = campusTeachers.filter((t) =>
                          t.name.toLowerCase().includes(teacherSearch.toLowerCase()) &&
                          (activeRoleTab === 'director' ? ['director', 'group_admin'].includes((t.role || '').toLowerCase()) : (t.role?.toLowerCase() || 'teacher') === activeRoleTab)
                        );
                        if (filtered.length === 0) {
                          return (
                            <p className="text-center py-6 text-xs text-slate-400 font-semibold italic">
                              No users found in this category for this campus
                            </p>
                          );
                        }
                        return filtered.map((t) => {
                          const isChecked = tempSelectedTeacherIds.includes(t.id);
                          return (
                            <label
                              key={t.id}
                              className="flex items-center justify-between gap-3 px-3 py-2 hover:bg-white border border-transparent hover:border-slate-150 rounded-xl cursor-pointer text-xs font-semibold text-slate-700 transition-all"
                            >
                              <div className="flex items-center gap-3">
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={() => {
                                    setTempSelectedTeacherIds((prev) =>
                                      isChecked
                                        ? prev.filter((id) => id !== t.id)
                                        : [...prev, t.id]
                                    );
                                  }}
                                  className="w-4 h-4 text-[#1865F2] border-slate-300 rounded focus:ring-[#1865F2]"
                                />
                                <span>{t.name}</span>
                              </div>
                              <span className="text-[9px] font-extrabold text-slate-400 bg-slate-200/80 px-1.5 py-0.5 rounded uppercase tracking-wide">
                                {t.role || 'teacher'}
                              </span>
                            </label>
                          );
                        });
                      })()}
                    </div>

                    <div className="flex gap-3 border-t border-slate-100 pt-3">
                      <Button
                        type="button"
                        size="md"
                        variant="ghost"
                        className="flex-1 text-xs h-10 rounded-xl font-bold text-slate-500"
                        onClick={() => {
                          setTeacherSearch('');
                          setShowTeacherPopover(false);
                        }}
                      >
                        Cancel
                      </Button>
                      <Button
                        type="button"
                        size="md"
                        variant="primary"
                        className="flex-1 text-xs h-10 rounded-full font-bold"
                        onClick={() => {
                          setSelectedTeacherIds(tempSelectedTeacherIds);
                          setTeacherSearch('');
                          setShowTeacherPopover(false);
                        }}
                      >
                        Save Assignments
                      </Button>
                    </div>
                  </div>
                </Modal>
              </div>

              <div className="pt-2">
                <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2.5">
                  Camp Timings
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Start Time"
                    name="startTime"
                    type="time"
                    value={campStartTime}
                    onChange={(e) => setCampStartTime(e.target.value)}
                    required
                  />
                  <Input
                    label="End Time"
                    name="endTime"
                    type="time"
                    value={campEndTime}
                    onChange={(e) => setCampEndTime(e.target.value)}
                    required
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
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
            className="px-5 hover:bg-slate-100 transition-colors"
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="accent"
            loading={loading}
            disabled={!isFormValid}
            icon={editingCamp ? undefined : Plus}
            className="px-8 h-11"
          >
            {loading ? 'Saving...' : (editingCamp ? 'Save Changes' : 'Create Camp')}
          </Button>
        </div>
      </form>
    </Modal>

    {/* Register New Teacher Sub-Modal */}
    <Modal
      open={showAddTeacherModal}
      onClose={() => setShowAddTeacherModal(false)}
      title="Register New Teacher"
      subtitle="Create a new teacher account and assign them to this campus"
      icon={Users}
      size="md"
    >
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (newTeacherPassword !== newTeacherConfirmPassword) {
            setAddTeacherError("Passwords do not match");
            return;
          }
          if (newTeacherPassword.length < 6) {
            setAddTeacherError("Password must be at least 6 characters");
            return;
          }
          setIsSavingNewTeacher(true);
          setAddTeacherError(null);
          try {
            await addTeacher({
              name: newTeacherName,
              email: newTeacherEmail,
              password: newTeacherPassword,
              campusId: campCampusId || null,
            });

            // Fetch the newly updated list of teachers
            const updatedTeachers = useDataStore.getState().teachers;
            const newTeacherObj = updatedTeachers.find(
              (t) => t.email.toLowerCase() === newTeacherEmail.toLowerCase()
            );

            if (newTeacherObj) {
              setTempSelectedTeacherIds((prev) => [...prev, String(newTeacherObj.id)]);
              setSelectedTeacherIds((prev) => [...prev, String(newTeacherObj.id)]);
            }

            setShowAddTeacherModal(false);
            setNewTeacherName('');
            setNewTeacherEmail('');
            setNewTeacherPassword('');
            setNewTeacherConfirmPassword('');
          } catch (err) {
            setAddTeacherError(
              err.response?.data?.detail || err.message || "Failed to register teacher"
            );
          } finally {
            setIsSavingNewTeacher(false);
          }
        }}
        className="space-y-4 text-left"
      >
        {addTeacherError && (
          <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl font-medium">
            {addTeacherError}
          </div>
        )}

        <Input
          label="Full Name"
          placeholder="e.g. Sarah Mitchell"
          value={newTeacherName}
          onChange={(e) => setNewTeacherName(e.target.value)}
          required
          icon={User}
        />

        <Input
          label="Email Address"
          type="email"
          placeholder="teacher@school.com"
          value={newTeacherEmail}
          onChange={(e) => setNewTeacherEmail(e.target.value)}
          required
          icon={Mail}
        />

        <Input
          label="Password"
          type={showPassword ? 'text' : 'password'}
          placeholder="********"
          value={newTeacherPassword}
          onChange={(e) => setNewTeacherPassword(e.target.value)}
          required
          icon={Key}
          rightElement={
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="text-slate-400 hover:text-slate-600 focus:outline-none p-1 rounded-lg transition-colors flex items-center justify-center mr-1"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          }
        />

        <Input
          label="Confirm Password"
          type={showConfirmPassword ? 'text' : 'password'}
          placeholder="********"
          value={newTeacherConfirmPassword}
          onChange={(e) => setNewTeacherConfirmPassword(e.target.value)}
          required
          icon={Key}
          rightElement={
            <button
              type="button"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              className="text-slate-400 hover:text-slate-600 focus:outline-none p-1 rounded-lg transition-colors flex items-center justify-center mr-1"
            >
              {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          }
        />

        <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
          <Button
            type="button"
            variant="ghost"
            onClick={() => setShowAddTeacherModal(false)}
            disabled={isSavingNewTeacher}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="accent"
            loading={isSavingNewTeacher}
            disabled={
              isSavingNewTeacher ||
              !newTeacherName.trim() ||
              !newTeacherEmail.trim() ||
              !newTeacherPassword ||
              !newTeacherConfirmPassword ||
              newTeacherPassword !== newTeacherConfirmPassword ||
              newTeacherPassword.length < 6
            }
          >
            Register & Assign
          </Button>
        </div>
      </form>
    </Modal>
  </>
  );
}

// Add mock helper for Plus icon since it is inside a Button text label in super admin section
function Plus(props) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="mr-1"
      {...props}
    >
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  );
}
