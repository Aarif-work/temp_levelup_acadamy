/* eslint-disable react-hooks/set-state-in-effect */
import { useState, useEffect, useMemo } from 'react';
import { User, Mail, Key, EyeOff, Eye, BookOpen, School } from 'lucide-react';
import { Modal } from '../../../components/ui/Modal';
import { Input } from '../../../components/ui/Input';
import { Button } from '../../../components/ui/Button';
import { Select } from '../../../components/ui/Select';
import { useDataStore } from '../../../store/useDataStore';
import { useAuthStore } from '../../../store/useAuthStore';
import api from '../../../utils/api';
import { formatDateRange } from '../../../utils/date';

export default function TeacherAddModal({
  open,
  onClose,
  editingTeacher,
}) {
  const { camps, campuses, beltClasses, partnershipClasses, addTeacher, updateTeacher, fetchCampuses, fetchCamps, fetchBeltClasses, fetchPartnershipClasses } = useDataStore();
  const { user } = useAuthStore();

  const [formFields, setFormFields] = useState({ name: '', email: '', password: '', confirmPassword: '', campusId: '' });
  const [touched, setTouched] = useState({ name: false, email: false, password: false, confirmPassword: false, campusId: false });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [modalError, setModalError] = useState(null);
  const [selectedClassIds, setSelectedClassIds] = useState([]);
  const [selectedBeltClassIds, setSelectedBeltClassIds] = useState([]);
  const [selectedPartnershipClassIds, setSelectedPartnershipClassIds] = useState([]);
  const [programType, setProgramType] = useState('belts'); // 'camps' | 'belts' | 'partnerships'
  const [activeCampTab, setActiveClassTab] = useState('live'); // 'live' | 'future'

  useEffect(() => {
    if (open) {
      setProgramType('belts');
      if (editingTeacher) {
        setFormFields({
          name: editingTeacher.name || '',
          email: editingTeacher.email || '',
          password: '',
          confirmPassword: '',
          campusId: editingTeacher.campusId || '',
        });
      } else {
        setFormFields({ name: '', email: '', password: '', confirmPassword: '', campusId: '' });
        setSelectedClassIds([]);
        setSelectedBeltClassIds([]);
        setSelectedPartnershipClassIds([]);
      }
      setTouched({ name: false, email: false, password: false, confirmPassword: false, campusId: false });
      setModalError(null);
      setIsSubmitting(false);
      setShowPassword(false);
      setShowConfirmPassword(false);
    }
  }, [open, editingTeacher]);

  useEffect(() => {
    if (open && editingTeacher && camps) {
      const assignedClassIds = (camps || [])
        .filter(cls => 
          String(cls.teacherId) === String(editingTeacher.id) ||
          (cls.teacherIds && cls.teacherIds.map(String).includes(String(editingTeacher.id))) ||
          (cls.teachers && cls.teachers.some(t => String(t.admin_id) === String(editingTeacher.id)))
        )
        .map(cls => String(cls.id));
      
      // Also fallback to editingTeacher.assignedCamps if camp isn't in current list
      const fallbackIds = (editingTeacher.assignedCamps || []).map(c => String(c.camp_id));
      setSelectedClassIds(Array.from(new Set([...assignedClassIds, ...fallbackIds])));
    }
  }, [open, editingTeacher, camps]);

  useEffect(() => {
    if (open && editingTeacher && beltClasses) {
      const assignedBeltIds = (beltClasses || [])
        .filter(cls => 
          String(cls.teacherId) === String(editingTeacher.id) ||
          (cls.teacherIds && cls.teacherIds.map(String).includes(String(editingTeacher.id))) ||
          (cls.teachers && cls.teachers.some(t => String(t.admin_id) === String(editingTeacher.id)))
        )
        .map(cls => String(cls.id || cls.class_id));
        
      // Also fallback to editingTeacher.assignedBelts
      const fallbackBeltIds = (editingTeacher.assignedBelts || []).map(b => String(b.class_id));
      setSelectedBeltClassIds(Array.from(new Set([...assignedBeltIds, ...fallbackBeltIds])));
    }
  }, [open, editingTeacher, beltClasses]);

  useEffect(() => {
    if (open) {
      if (fetchCampuses) fetchCampuses().catch(() => {});
    }
  }, [open, fetchCampuses]);

  useEffect(() => {
    if (open && editingTeacher && partnershipClasses) {
      const assignedPartnerIds = (partnershipClasses || [])
        .filter((p) => {
          const tIds = p.teacher_ids || (p.teacher_id ? [p.teacher_id] : []);
          const matchesId = tIds.some((id) => String(id) === String(editingTeacher.id));
          const matchesName = p.teacher_name === editingTeacher.name;
          return matchesId || matchesName;
        })
        .map((p) => String(p.class_id || p.id));
      setSelectedPartnershipClassIds(Array.from(new Set(assignedPartnerIds)));
    }
  }, [open, editingTeacher, partnershipClasses]);

  useEffect(() => {
    if (open && fetchCamps) {
      fetchCamps(formFields.campusId, true).catch(() => {});
    }
  }, [open, formFields.campusId, fetchCamps]);

  useEffect(() => {
    if (open && fetchBeltClasses) {
      fetchBeltClasses(formFields.campusId || null).catch(() => {});
    }
    if (open && fetchPartnershipClasses) {
      fetchPartnershipClasses(false, formFields.campusId || null).catch(() => {});
    }
  }, [open, fetchBeltClasses, fetchPartnershipClasses, formFields.campusId]);

  const userCampusIds = useMemo(() => 
    user?.campusIds || 
    user?.campus_ids || 
    (user?.campusId || user?.campus_id ? [String(user.campusId || user.campus_id)] : []), 
    [user]
  );

  const isSuperAdmin = user?.role === 'super_admin';
  const isSpecialAdmin = user?.role === 'special_admin' || user?.role === 'group_admin' || user?.role === 'owner';

  const visibleCampuses = useMemo(() => {
    if (!campuses) return [];
    let list = campuses.filter((camp) => {
      if (isSuperAdmin) return true;
      if (isSpecialAdmin && (userCampusIds.map(String).includes('all') || userCampusIds.length === 0)) return true;
      return userCampusIds.map(String).includes(String(camp.campus_id || camp.id));
    });
    const activeCampusId = sessionStorage.getItem("activeCampusId");
    if (activeCampusId) {
      list = list.filter(camp => String(camp.campus_id || camp.id) === String(activeCampusId));
    }
    return list;
  }, [campuses, isSuperAdmin, isSpecialAdmin, userCampusIds]);

  useEffect(() => {
    if (open && visibleCampuses.length === 1 && !formFields.campusId) {
      const campObj = visibleCampuses[0];
      setFormFields(prev => {
        if (!prev.campusId) {
          return { ...prev, campusId: String(campObj.campus_id || campObj.id) };
        }
        return prev;
      });
    }
  }, [open, visibleCampuses, formFields.campusId]);

  const availableClasses = useMemo(() => {
    if (!user) return [];
    const today = new Date().toISOString().split('T')[0];
    let list = camps || [];

    // Deduplicate camps by ID
    const uniqueMap = new Map();
    list.forEach(cls => {
      if (cls && cls.id) {
        uniqueMap.set(String(cls.id), cls);
      }
    });
    list = Array.from(uniqueMap.values());

    if (user.role === 'admin') {
      const allowedCampusIds = 
        user.campusIds || 
        user.campus_ids || 
        (user.campusId || user.campus_id ? [String(user.campusId || user.campus_id)] : []);
      if (!allowedCampusIds.map(String).includes("all")) {
        list = list.filter(cls => allowedCampusIds.map(String).includes(String(cls.campusId || cls.campus_id)));
      }
    }
    
    // Filter by selected teacher campus if one is chosen
    if (formFields.campusId) {
      list = list.filter(cls => String(cls.campusId || cls.campus_id) === String(formFields.campusId));
    }
    
    // Only show live (active) and future camps (endDate >= today)
    return list.filter(cls => !cls.endDate || cls.endDate >= today);
  }, [camps, user, formFields.campusId]);

  const todayStr = useMemo(() => new Date().toISOString().split('T')[0], []);

  const liveClasses = useMemo(() => {
    return availableClasses.filter(cls => {
      const start = cls.startDate || cls.weekStartDate;
      return !start || start <= todayStr;
    });
  }, [availableClasses, todayStr]);

  const futureClasses = useMemo(() => {
    return availableClasses.filter(cls => {
      const start = cls.startDate || cls.weekStartDate;
      return start && start > todayStr;
    });
  }, [availableClasses, todayStr]);

  const availableBeltClasses = useMemo(() => {
    if (!user) return [];
    let list = beltClasses || [];
    
    // Deduplicate by ID
    const uniqueMap = new Map();
    list.forEach(cls => {
      if (cls && (cls.id || cls.class_id)) {
        uniqueMap.set(String(cls.id || cls.class_id), cls);
      }
    });
    list = Array.from(uniqueMap.values());

    if (user.role === 'admin') {
      const allowedCampusIds = 
        user.campusIds || 
        user.campus_ids || 
        (user.campusId || user.campus_id ? [String(user.campusId || user.campus_id)] : []);
      if (!allowedCampusIds.map(String).includes("all")) {
        list = list.filter(cls => allowedCampusIds.map(String).includes(String(cls.campusId || cls.campus_id)));
      }
    }
    
    // Filter by selected teacher campus if one is chosen
    if (formFields.campusId) {
      list = list.filter(cls => String(cls.campusId || cls.campus_id) === String(formFields.campusId));
    }
    return list;
  }, [beltClasses, user, formFields.campusId]);

  const errors = {};
  
  if (!formFields.name) {
    errors.name = 'Full Name is required';
  } else if (formFields.name.trim().length < 2) {
    errors.name = 'Name must be at least 2 characters';
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!formFields.email) {
    errors.email = 'Email Address is required';
  } else if (!emailRegex.test(formFields.email)) {
    errors.email = 'Enter a valid email address';
  }

  if (!editingTeacher) {
    if (!formFields.password) {
      errors.password = 'Initial Password is required';
    } else if (formFields.password.length < 6) {
      errors.password = 'Password must be at least 6 characters';
    }
    
    if (!formFields.confirmPassword) {
      errors.confirmPassword = 'Confirm Password is required';
    } else if (formFields.password !== formFields.confirmPassword) {
      errors.confirmPassword = 'Passwords do not match';
    }
  } else {
    if (formFields.password) {
      if (formFields.password.length < 6) {
        errors.password = 'Password must be at least 6 characters';
      }
      
      if (!formFields.confirmPassword) {
        errors.confirmPassword = 'Confirm Password is required';
      } else if (formFields.password !== formFields.confirmPassword) {
        errors.confirmPassword = 'Passwords do not match';
      }
    }
  }

  if (!formFields.campusId) {
    errors.campusId = 'Campus Assignment is required';
  }

  // Assignments are now optional
  // if (selectedClassIds.length === 0 && selectedBeltClassIds.length === 0) {
  //   errors.classSelection = 'Assign at least one camp or belt class';
  // }

  const isFormValid = Object.keys(errors).length === 0;

  const handleBlur = (field) => {
    setTouched(prev => ({ ...prev, [field]: true }));
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormFields(prev => ({ ...prev, [name]: value }));
  };

  const campusMap = useMemo(() => {
    const m = {};
    (campuses || []).forEach((c) => {
      m[String(c.campus_id || c.id)] = c.campus_name || c.name;
    });
    return m;
  }, [campuses]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isFormValid || isSubmitting) return;

    setIsSubmitting(true);
    setModalError(null);

    const teacherData = {
      name: formFields.name,
      email: formFields.email,
      password: formFields.password || undefined,
      campusId: formFields.campusId || null,
      assignedClassIds: selectedClassIds,
      assignedBeltClassIds: selectedBeltClassIds,
      assignedPartnershipClassIds: selectedPartnershipClassIds,
    };

    try {
      let savedTeacher;
      if (editingTeacher) {
        savedTeacher = await updateTeacher(editingTeacher.id, teacherData);
      } else {
        savedTeacher = await addTeacher(teacherData);
      }
      const targetTeacherId = savedTeacher?.id || savedTeacher?.admin_id || editingTeacher?.id;
      if (targetTeacherId && selectedPartnershipClassIds.length > 0) {
        await Promise.all(
          selectedPartnershipClassIds.map((pId) =>
            api.put(`/partner/classes/${pId}`, { teacher_id: targetTeacherId }).catch(() => {})
          )
        );
      }
      onClose();
      // Auto-refresh the page as requested
      window.location.reload();
    } catch (err) {
      console.error('Teacher save error:', err);
      const detail = err.response?.data?.detail || err.message || 'An error occurred';
      setModalError(detail);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingTeacher ? 'Edit Teacher Profile' : 'Register New Teacher'}
      subtitle={
        editingTeacher
          ? 'Update credentials and assigned classrooms for this teacher account.'
          : 'Configure credentials and assign classrooms for your new teacher account.'
      }
      icon={User}
      size="xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {modalError && (
          <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl font-medium flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
            <span>{modalError}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* Left Column: Account Credentials */}
          <div className="bg-slate-50/50 border border-slate-100 rounded-2xl p-5 space-y-4 shadow-[inset_0_1px_2px_rgba(0,0,0,0.02)]">
            <div className="flex items-center gap-2.5 pb-2 border-b border-slate-100">
              <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center">
                <User className="w-4 h-4 text-[#1865F2]" />
              </div>
              <div>
                <h4 className="text-xs sm:text-sm font-bold text-slate-800">
                  Account Credentials
                </h4>
                <p className="text-[10px] sm:text-[11px] text-slate-400">
                  Personal and authentication details
                </p>
              </div>
            </div>
            
            {/* Campus Selection Input */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                Assigned Campus <span className="text-red-500">*</span>
              </label>
              {visibleCampuses.length <= 1 ? (
                (() => {
                  const campObj = visibleCampuses[0];
                  return (
                    <div className="flex items-center gap-3 bg-white p-3 rounded-xl border border-slate-150/60 shadow-2xs">
                      <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center shrink-0">
                        <School className="w-4 h-4 text-indigo-650" />
                      </div>
                      <div>
                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-wider leading-none">Campus</p>
                        <p className="text-sm font-semibold text-slate-800 mt-1">{campObj ? (campObj.campus_name || campObj.name) : 'Auto-detected Campus'}</p>
                      </div>
                    </div>
                  );
                })()
              ) : (
                <Select
                  name="campusId"
                  value={formFields.campusId}
                  onChange={(e) => {
                    const val = e.target.value;
                    setFormFields(prev => ({ ...prev, campusId: val }));
                    setSelectedClassIds([]);
                  }}
                  required
                  icon={School}
                  options={[
                    { value: '', label: 'Select Campus...' },
                    ...visibleCampuses.map(camp => ({
                      value: String(camp.campus_id || camp.id),
                      label: camp.campus_name || camp.name
                    }))
                  ]}
                  buttonClassName="bg-white border-slate-200 focus:ring-4 focus:ring-blue-500/10 font-semibold text-slate-800 rounded-xl"
                />
              )}
              {touched.campusId && errors.campusId && (
                <p className="text-xs text-red-500 mt-1 font-semibold">{errors.campusId}</p>
              )}
            </div>

            <Input
              label="Full Name"
              name="name"
              placeholder="e.g. Sarah Mitchell"
              value={formFields.name}
              onChange={handleChange}
              onBlur={() => handleBlur('name')}
              error={touched.name ? errors.name : ''}
              required
              icon={User}
              className="bg-white"
            />
            
            <Input
              label="Email Address"
              name="email"
              type="email"
              placeholder="teacher@school.com"
              value={formFields.email}
              onChange={handleChange}
              onBlur={() => handleBlur('email')}
              error={touched.email ? errors.email : ''}
              required
              icon={Mail}
              className="bg-white"
            />
            
            <Input
              label={editingTeacher ? 'New Password' : 'System Password'}
              name="password"
              type={showPassword ? 'text' : 'password'}
              placeholder={editingTeacher ? '******** (Leave blank to keep current)' : '********'}
              value={formFields.password}
              onChange={handleChange}
              onBlur={() => handleBlur('password')}
              error={touched.password ? errors.password : ''}
              required={!editingTeacher}
              icon={Key}
              className="bg-white"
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
              name="confirmPassword"
              type={showConfirmPassword ? 'text' : 'password'}
              placeholder="********"
              value={formFields.confirmPassword}
              onChange={handleChange}
              onBlur={() => handleBlur('confirmPassword')}
              error={touched.confirmPassword ? errors.confirmPassword : ''}
              required={!editingTeacher || !!formFields.password}
              icon={Key}
              className="bg-white"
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
          </div>

          {/* Right Column: Camp Assignments */}
          <div className="bg-slate-50/50 border border-slate-100 rounded-2xl p-5 space-y-4 shadow-[inset_0_1px_2px_rgba(0,0,0,0.02)]">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center">
                  <BookOpen className="w-4 h-4 text-indigo-650" />
                </div>
                <div>
                  <h4 className="text-xs sm:text-sm font-bold text-slate-800">
                    Class Assignments (Optional)
                  </h4>
                  <p className="text-[10px] sm:text-[11px] text-slate-400">
                    Assign camps or belt classes to this educator
                  </p>
                </div>
              </div>
              <div className="flex flex-col items-end gap-1">
                <span className="text-[10px] text-[#1865F2] font-semibold bg-blue-50 px-2 py-0.5 rounded-full border border-blue-100/50">
                  {selectedClassIds.length + selectedBeltClassIds.length + selectedPartnershipClassIds.length} Selected
                </span>
              </div>
            </div>
            {/* Validation message removed as assignments are now optional */}
            
            
            {/* Top Level Program Selector: Camps vs Belt Classes */}
            <div className="grid grid-cols-2 p-1 bg-slate-200/60 rounded-xl gap-1 border border-slate-200/50">
              <button
                type="button"
                onClick={() => setProgramType('camps')}
                className={`py-2 px-3 text-center text-xs font-bold rounded-lg transition-all duration-200 flex items-center justify-center gap-1.5 ${
                  programType === 'camps'
                    ? 'bg-white text-[#1865F2] shadow-sm ring-1 ring-black/5 font-extrabold'
                    : 'text-slate-500 hover:text-slate-800 hover:bg-white/40 font-semibold'
                }`}
              >
                <span>Camps</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                  programType === 'camps' ? 'bg-[#1865F2]/10 text-[#1865F2]' : 'bg-slate-200 text-slate-600'
                }`}>
                  {liveClasses.length + futureClasses.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setProgramType('belts')}
                className={`py-2 px-3 text-center text-xs font-bold rounded-lg transition-all duration-200 flex items-center justify-center gap-1.5 ${
                  programType === 'belts'
                    ? 'bg-white text-[#1865F2] shadow-sm ring-1 ring-black/5 font-extrabold'
                    : 'text-slate-500 hover:text-slate-800 hover:bg-white/40 font-semibold'
                }`}
              >
                <span>Belt Classes</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                  programType === 'belts' ? 'bg-[#1865F2]/10 text-[#1865F2]' : 'bg-slate-200 text-slate-600'
                }`}>
                  {availableBeltClasses.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setProgramType('partnerships')}
                className={`flex-1 py-1.5 px-3 text-center text-xs font-semibold rounded-lg transition-all duration-150 flex items-center justify-center gap-2 ${
                  programType === 'partnerships'
                    ? 'bg-white text-[#1865F2] shadow-sm ring-1 ring-black/5 font-extrabold'
                    : 'text-slate-500 hover:text-slate-800 hover:bg-white/40 font-semibold'
                }`}
              >
                <span>Partnerships</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                  programType === 'partnerships' ? 'bg-[#1865F2]/10 text-[#1865F2]' : 'bg-slate-200 text-slate-600'
                }`}>
                  {(partnershipClasses || []).filter((p) => !formFields.campusId || String(p.campus_id || p.campusId) === String(formFields.campusId)).length}
                </span>
              </button>
            </div>

            {/* If Camps selected: show Live Camps vs Future Camps sub-tabs */}
            {programType === 'camps' && (
              <div className="flex p-0.5 bg-slate-100 rounded-lg gap-1 border border-slate-200/60">
                <button
                  type="button"
                  onClick={() => setActiveClassTab('live')}
                  className={`flex-1 py-1 px-2.5 text-center text-[11px] font-bold rounded-md transition-all duration-150 flex items-center justify-center gap-1.5 ${
                    activeCampTab === 'live'
                      ? 'bg-white text-[#1865F2] shadow-xs font-extrabold'
                      : 'text-slate-500 hover:text-slate-700 font-medium'
                  }`}
                >
                  <span>Live Camps</span>
                  <span className={`text-[9px] px-1.5 py-0.2 rounded-full font-bold ${
                    activeCampTab === 'live' ? 'bg-[#1865F2]/10 text-[#1865F2]' : 'bg-slate-200 text-slate-600'
                  }`}>
                    {liveClasses.length}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveClassTab('future')}
                  className={`flex-1 py-1 px-2.5 text-center text-[11px] font-bold rounded-md transition-all duration-150 flex items-center justify-center gap-1.5 ${
                    activeCampTab === 'future'
                      ? 'bg-white text-[#1865F2] shadow-xs font-extrabold'
                      : 'text-slate-500 hover:text-slate-700 font-medium'
                  }`}
                >
                  <span>Future Camps</span>
                  <span className={`text-[9px] px-1.5 py-0.2 rounded-full font-bold ${
                    activeCampTab === 'future' ? 'bg-[#1865F2]/10 text-[#1865F2]' : 'bg-slate-200 text-slate-600'
                  }`}>
                    {futureClasses.length}
                  </span>
                </button>
              </div>
            )}

            <div className="max-h-[300px] overflow-y-auto space-y-2 pr-1 custom-scrollbar">
              {(() => {
                const isBelts = programType === 'belts';
                const isPartnerships = programType === 'partnerships';
                const availablePartnershipClasses = (partnershipClasses || []).filter(
                  (p) => !formFields.campusId || String(p.campus_id || p.campusId) === String(formFields.campusId)
                );
                const classesToDisplay = isBelts
                  ? availableBeltClasses
                  : isPartnerships
                  ? availablePartnershipClasses
                  : (activeCampTab === 'live' ? liveClasses : futureClasses);

                if (classesToDisplay.length === 0) {
                  const emptyMsg = isBelts
                    ? 'No belt classes available'
                    : isPartnerships
                    ? 'No partnership classes available'
                    : (activeCampTab === 'live' ? 'No live camps available' : 'No future camps available');
                  return <p className="text-xs text-gray-400 italic py-4 text-center">{emptyMsg}</p>;
                }

                return classesToDisplay.map((cls) => {
                  const idStr = String(cls.class_id || cls.id);
                  const isChecked = isBelts
                    ? selectedBeltClassIds.includes(idStr)
                    : isPartnerships
                    ? selectedPartnershipClassIds.includes(idStr)
                    : selectedClassIds.includes(idStr);
                  return (
                    <label
                      key={idStr}
                      className={`flex items-center justify-between p-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer select-none ${
                        isChecked
                          ? 'bg-blue-50/50 border-[#1865F2]/20 text-[#1865F2]'
                          : 'bg-white border-gray-200 text-slate-600 hover:bg-gray-50/40'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => {
                            if (isBelts) {
                              setSelectedBeltClassIds((prev) => {
                                if (prev.includes(idStr)) return prev.filter((id) => id !== idStr);
                                return [...prev, idStr];
                              });
                            } else if (isPartnerships) {
                              setSelectedPartnershipClassIds((prev) => {
                                if (prev.includes(idStr)) return prev.filter((id) => id !== idStr);
                                return [...prev, idStr];
                              });
                            } else {
                              setSelectedClassIds((prev) => {
                                if (prev.includes(idStr)) return prev.filter((id) => id !== idStr);
                                return [...prev, idStr];
                              });
                            }
                          }}
                          className="rounded border-gray-300 text-[#1865F2] focus:ring-[#1865F2] w-3.5 h-3.5"
                        />
                        <div className="flex flex-col min-w-0">
                          <span className="truncate">{cls.class_name || cls.name}</span>
                          <span className="text-[10px] text-gray-400 font-normal mt-0.5">
                            {formatDateRange(cls.start_date || cls.startDate || cls.weekStartDate, cls.end_date || cls.endDate)}
                          </span>
                        </div>
                      </div>
                      <span className="text-[9px] opacity-60 font-medium px-2 py-0.5 bg-white rounded-md border shrink-0">
                        {campusMap[String(cls.campusId)] || 'General'}
                      </span>
                    </label>
                  );
                });
              })()}
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-slate-100">
          <Button
            type="button"
            variant="ghost"
            className="flex-1 py-3"
            disabled={isSubmitting}
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button 
            type="submit" 
            variant="accent" 
            className="flex-1 py-3"
            disabled={!isFormValid || isSubmitting}
            loading={isSubmitting}
          >
            {editingTeacher ? 'Save Changes' : 'Create Account'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
