import { useState, useMemo, useRef, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useSuperAdmin } from './hooks/useSuperAdmin';
import { AlertConfirmModal } from '../../components/ui/AlertConfirmModal';
import UserManagement from './components/UserManagement';
import { ROLES } from '../../types';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Shield, MapPin, Key, EyeOff, Eye, User, Mail, Search, Building2, Filter, X, Check, Tag } from 'lucide-react';
import VersionModal from './components/VersionModal';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { Select } from '../../components/ui/Select';

export default function SuperAdmin() {
  const [campusSearchQuery, setCampusSearchQuery] = useState('');
  const [showVersionModal, setShowVersionModal] = useState(false);
  const [isStrictRoleSwitch, setIsStrictRoleSwitch] = useState(false);
  const [searchParams] = useSearchParams();
  const {
    currentUser,
    deleteUser,
    campuses,
    setEditingUser,
    setSelectedRole,
    triggerToast,
    deleteConfirm,
    setDeleteConfirm,
    isSubmitting,
    setIsSubmitting,
    setFormFields,
    setTouched,
    setShowPassword,
    setShowConfirmPassword,
    setModalError,
    setShowModal,
    filteredUsers,
    showModal,
    showCampusSelectModal,
    setShowCampusSelectModal,
    editingUser,
    selectedRole,
    newCampusName,
    setNewCampusName,
    newCampusZip,
    setNewCampusZip,
    isCreatingCampus,
    setIsCreatingCampus,
    assignedCampusesMap,
    modalError,
    toast,
    touched,
    formFields,
    showPassword,
    showConfirmPassword,
    errors,
    isFormValid,
    handleBlur,
    handleChange,
    register,
    updateUser,
    addCampus,
    fetchCampuses,
    isFetchingUsers,
    searchQuery,
    setSearchQuery,
    roleFilter,
    setRoleFilter,
  } = useSuperAdmin();

  const [showFilterDropdown, setShowFilterDropdown] = useState(false);
  const filterDropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (filterDropdownRef.current && !filterDropdownRef.current.contains(event.target)) {
        setShowFilterDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const activeCampusId = searchParams.get('campusId') || sessionStorage.getItem('activeCampusId');
  const activeCampusName = useMemo(() => {
    if (!activeCampusId || activeCampusId === 'all' || activeCampusId === 'undefined' || activeCampusId === 'null') {
      return '';
    }
    const activeCamp = (campuses || []).find((c) => String(c.id || c.campus_id) === String(activeCampusId));
    if (activeCamp) return activeCamp.campus_name || activeCamp.name || '';
    const storedName = sessionStorage.getItem('activeCampusName');
    if (storedName && storedName.toLowerCase() !== 'all') {
      return storedName;
    }
    return '';
  }, [campuses, activeCampusId]);

  const getRoleBadgeVariant = (role) => {
    switch (role) {
      case ROLES.SUPER_ADMIN:
        return 'danger';
      case ROLES.DIRECTOR:
      case 'director':
      case 'group_admin':
        return 'primary';
      case ROLES.SUB_DIRECTOR:
      case ROLES.ADMIN:
      case 'sub_director':
      case 'admin':
        return 'warning';
      case ROLES.SPECIAL_ADMIN:
      case 'special_admin':
        return 'primary';
      case ROLES.OWNER:
      case 'owner':
        return 'warning';
      case ROLES.TEACHER:
        return 'default';
      case ROLES.PARENT:
        return 'success';
      default:
        return 'secondary';
    }
  };

  const getRoleColor = (role) => {
    switch (role) {
      case ROLES.SUPER_ADMIN:
        return { bg: '#EFF6FF', text: '#1D4ED8' };
      case ROLES.DIRECTOR:
      case 'director':
      case 'group_admin':
        return { bg: '#F3E8FF', text: '#7E22CE' };
      case ROLES.SUB_DIRECTOR:
      case ROLES.ADMIN:
      case 'sub_director':
      case 'admin':
        return { bg: '#CCFBF1', text: '#0F766E' };
      case ROLES.SPECIAL_ADMIN:
      case 'special_admin':
        return { bg: '#F3E8FF', text: '#6B21A8' };
      case ROLES.OWNER:
      case 'owner':
        return { bg: '#FEF3C7', text: '#B45309' };
      case ROLES.TEACHER:
        return { bg: '#E3F2FD', text: '#1565C0' };
      case ROLES.PARENT:
        return { bg: '#E8F5E9', text: '#2E7D32' };
      default:
        return { bg: '#ECEFF1', text: '#37474F' };
    }
  };

  useEffect(() => {
    if (showModal || showCampusSelectModal) {
      if (!campuses || campuses.length === 0) {
        fetchCampuses?.();
      }
    }
  }, [showModal, showCampusSelectModal, campuses, fetchCampuses]);

  const handleEdit = (userToEdit) => {
    setIsStrictRoleSwitch(false);
    setEditingUser(userToEdit);
    setSelectedRole(userToEdit.role);
    const activeCampIds = (campuses || []).map(c => String(c.id || c.campus_id));
    const rawCampIds = userToEdit.campusIds || userToEdit.campus_ids || (userToEdit.campusId || userToEdit.campus_id ? [String(userToEdit.campusId || userToEdit.campus_id)] : []);
    const filteredCampIds = activeCampIds.length > 0 ? rawCampIds.map(String).filter(id => activeCampIds.includes(id)) : rawCampIds.map(String);
    setFormFields({
      name: userToEdit.name,
      email: userToEdit.email,
      password: '',
      confirmPassword: '',
      campusIds: filteredCampIds,
    });
    setTouched({ name: false, email: false, password: false, confirmPassword: false });
    setShowPassword(false);
    setShowConfirmPassword(false);
    setModalError('');
    setShowModal(true);
  };

  const handleRoleSwitch = (userToSwitch) => {
    setIsStrictRoleSwitch(true);
    setEditingUser(userToSwitch);
    setSelectedRole(userToSwitch.role);
    const activeCampIds = (campuses || []).map(c => String(c.id || c.campus_id));
    const rawCampIds = userToSwitch.campusIds || userToSwitch.campus_ids || (userToSwitch.campusId || userToSwitch.campus_id ? [String(userToSwitch.campusId || userToSwitch.campus_id)] : []);
    const filteredCampIds = activeCampIds.length > 0 ? rawCampIds.map(String).filter(id => activeCampIds.includes(id)) : rawCampIds.map(String);
    setFormFields({
      name: userToSwitch.name,
      email: userToSwitch.email,
      password: '',
      confirmPassword: '',
      campusIds: filteredCampIds,
    });
    setTouched({ name: false, email: false, password: false, confirmPassword: false });
    setShowPassword(false);
    setShowConfirmPassword(false);
    setModalError('');
    setShowModal(true);
  };

  const handleDelete = (id, name) => {
    if (id === currentUser.id) {
      triggerToast("You cannot delete your own account.", "error");
      return;
    }
    const targetUser = filteredUsers.find(u => u.id === id);
    if ((currentUser?.role === 'group_admin' || currentUser?.role === 'owner') && targetUser?.role === 'super_admin') {
      triggerToast("Group/Owner admins cannot delete super admin accounts.", "error");
      return;
    }
    setDeleteConfirm({ show: true, id, name });
  };

  return (
    <div className="space-y-4 h-[calc(100vh-76px)] lg:h-[calc(100vh-28px)] flex flex-col font-sans text-slate-800">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 shrink-0">
        <div>
          {activeCampusName && (
            <span className="text-[10px] font-black text-[#1865F2] uppercase tracking-wider block mb-1">
              {activeCampusName}
            </span>
          )}
          <h2 className="text-3xl font-extrabold tracking-tight text-slate-900">
            System Accounts
          </h2>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0 w-full sm:w-auto mt-4 sm:mt-0">
          <div className="relative w-full sm:w-[280px]">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#1865F2]/60" />
            <input
              type="text"
              placeholder="Search accounts..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 h-11 bg-[#1865F2]/5 hover:bg-[#1865F2]/8 border border-[#1865F2]/15 focus:bg-white focus:border-[#1865F2]/40 focus:ring-2 focus:ring-[#1865F2]/5 focus:outline-none transition-all text-xs text-slate-700 rounded-xl placeholder-gray-400"
            />
          </div>
          
          <div className="relative" ref={filterDropdownRef}>
            <Button
              variant="ghost"
              icon={showFilterDropdown ? X : Filter}
              onClick={() => setShowFilterDropdown(!showFilterDropdown)}
              className={`h-11 border transition-all w-full sm:w-[105px] justify-center ${
                showFilterDropdown
                  ? 'border-slate-300 bg-slate-200/80 text-slate-900 shadow-inner'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 shadow-sm'
              }`}
            >
              Filters
            </Button>
            <AnimatePresence>
              {showFilterDropdown && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.95 }}
                  transition={{ duration: 0.2 }}
                  className="absolute right-0 top-full mt-2 w-[220px] bg-white rounded-xl shadow-[0_8px_30px_rgb(0,0,0,0.12)] border border-slate-100 p-2 z-50 origin-top-right"
                >
                  <div className="flex flex-col gap-1">
                    <div className="px-3 py-2 text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                      Filter by Role
                    </div>
                    {(() => {
                      const myRole = (currentUser?.role || '').toLowerCase();
                      const isMySubDirector = myRole === ROLES.SUB_DIRECTOR || myRole === 'sub_director' || myRole === 'admin';
                      const isMyDirector = myRole === ROLES.DIRECTOR || myRole === 'director' || myRole === ROLES.GROUP_ADMIN || myRole === 'group_admin';
                      const filterRoleOptions = isMySubDirector
                        ? [{ id: ROLES.SUB_DIRECTOR, label: 'Sub Director' }]
                        : isMyDirector
                        ? [
                            { id: 'all', label: 'All Roles' },
                            { id: ROLES.DIRECTOR, label: 'Director' },
                            { id: ROLES.SUB_DIRECTOR, label: 'Sub Director' },
                          ]
                        : [
                            { id: 'all', label: 'All Roles' },
                            ...(!(activeCampusId && activeCampusId !== 'all') ? [{ id: ROLES.SUPER_ADMIN, label: 'Super Admin' }] : []),
                            { id: ROLES.OWNER, label: 'Owner' },
                            { id: ROLES.DIRECTOR, label: 'Director' },
                            { id: ROLES.SUB_DIRECTOR, label: 'Sub Director' },
                          ];
                      return filterRoleOptions;
                    })().map(role => (
                      <button
                        key={role.id}
                        onClick={() => {
                          setRoleFilter(role.id);
                          setShowFilterDropdown(false);
                        }}
                        className="flex items-center justify-between px-3 py-2.5 rounded-lg text-sm transition-colors text-left hover:bg-slate-50"
                        style={{
                          backgroundColor: roleFilter === role.id ? '#1865F2' : 'transparent',
                          color: roleFilter === role.id ? 'white' : '#334155'
                        }}
                      >
                        <span className={roleFilter === role.id ? 'font-medium' : ''}>
                          {role.label}
                        </span>
                        {roleFilter === role.id && <Check className="w-4 h-4 text-white" />}
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          {(currentUser?.role === ROLES.SUPER_ADMIN || currentUser?.role === ROLES.SPECIAL_ADMIN || currentUser?.role === 'special_admin') && (
            <Button
              variant="ghost"
              icon={Tag}
              onClick={() => setShowVersionModal(true)}
              className="h-11 border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 shadow-sm shrink-0"
            >
              System Versions
            </Button>
          )}

          <Button
            variant="accent"
            size="md"
            icon={Plus}
            onClick={() => {
              setIsStrictRoleSwitch(false);
              setEditingUser(null);
              setSelectedRole(ROLES.SUB_DIRECTOR);
              const myCampIds = (currentUser?.campusIds || currentUser?.campus_ids || (currentUser?.campusId || currentUser?.campus_id ? [String(currentUser.campusId || currentUser.campus_id)] : [])).map(String).filter(id => id && id !== 'all');
              const sessionCampId = sessionStorage.getItem('activeCampusId');
              const defaultCampIds = sessionCampId && sessionCampId !== 'all' ? [String(sessionCampId)] : (myCampIds.length === 1 ? myCampIds : []);
              setFormFields({ name: '', email: '', password: '', confirmPassword: '', campusIds: defaultCampIds });
              setTouched({ name: false, email: false, password: false, confirmPassword: false });
              setShowPassword(false);
              setShowConfirmPassword(false);
              setModalError('');
              setShowModal(true);
            }}
            className="shadow-sm shadow-[#1865F2]/20 hover:scale-[1.02]"
          >
            New Account
          </Button>
        </div>
      </div>

      <UserManagement
        filteredUsers={filteredUsers}
        currentUser={currentUser}
        campuses={campuses}
        getRoleBadgeVariant={getRoleBadgeVariant}
        getRoleColor={getRoleColor}
        handleEdit={handleEdit}
        handleRoleSwitch={handleRoleSwitch}
        handleDelete={handleDelete}
        ROLES={ROLES}
        isLoading={isFetchingUsers}
      />

      {/* Account Creation / Edit Modal */}
      <Modal
        open={showModal}
        onClose={() => {
          setShowModal(false);
          setEditingUser(null);
          setIsStrictRoleSwitch(false);
          setModalError('');
        }}
        title={isStrictRoleSwitch ? "Switch Account Role" : (editingUser ? "Modify System Account" : "Create New System Account")}
        size="lg"
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setModalError('');
            setIsSubmitting(true);
            try {
              const formData = new FormData(e.target);
              // Use formFields for name/email because disabled inputs are excluded from FormData
              const name = formFields.name || formData.get('name');
              const email = formFields.email || formData.get('email');
              const password = formFields.password || formData.get('password');
              const role = formData.get('role') || selectedRole;
              let campusIds = formFields.campusIds || [];
              if (campusIds.includes("all")) {
                campusIds = campuses.map(c => String(c.id || c.campus_id));
              }
              if (role === ROLES.TEACHER || role === 'teacher') {
                campusIds = campusIds.slice(0, 1);
              }
              let assignedClassIds = formData.getAll('assignedClassIds');
              
              // CRITICAL CORNER CASE FIX: Preserve existing assigned classes if they exist and are not in the form
              if (assignedClassIds.length === 0 && editingUser) {
                assignedClassIds = editingUser.assignedClassIds || editingUser.assigned_class_ids || [];
              }

              const userData = {
                name,
                email,
                role,
                campusIds: (role === ROLES.SUB_DIRECTOR || role === 'sub_director' || role === ROLES.ADMIN || role === 'admin' || role === ROLES.SPECIAL_ADMIN || role === 'special_admin' || role === ROLES.DIRECTOR || role === 'director' || role === ROLES.GROUP_ADMIN || role === 'group_admin' || role === ROLES.OWNER || role === 'owner' || role === ROLES.TEACHER || role === 'teacher') ? campusIds : [],
                assignedClassIds: (role === ROLES.ADMIN || role === ROLES.SPECIAL_ADMIN || role === 'special_admin' || role === ROLES.DIRECTOR || role === 'director' || role === ROLES.GROUP_ADMIN || role === 'group_admin' || role === ROLES.OWNER || role === 'owner' || role === ROLES.SUPER_ADMIN || role === ROLES.TEACHER) ? assignedClassIds : [],
              };
              if (password) {
                userData.password = password;
              }

              let result;
              if (editingUser) {
                result = await updateUser(editingUser.id, userData);
              } else {
                userData.avatar = `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(name)}`;
                result = await register(userData);
              }

              if (result.success) {
                setShowModal(false);
                setEditingUser(null);
                setIsStrictRoleSwitch(false);
                triggerToast(editingUser ? (isStrictRoleSwitch ? `Successfully switched role for "${name}"` : `Successfully updated user "${name}"`) : `Successfully created user "${name}"`, 'success');
              } else {
                setModalError(result.error || (editingUser ? 'Update failed' : 'Registration failed'));
              }
            } catch (err) {
              console.error('Registration/update error:', err);
              setModalError('An unexpected error occurred. Please try again.');
            } finally {
              setIsSubmitting(false);
            }
          }}
          className="space-y-5"
        >
          {/* Modal error display */}
          <AnimatePresence mode="wait">
            {modalError && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="p-3.5 bg-red-50 border border-red-200 rounded-2xl text-red-600 text-xs font-bold flex items-center gap-2"
              >
                <div className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                <span>{modalError}</span>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Full Name"
              name="name"
              placeholder="e.g. Alexander Pierce"
              value={formFields.name}
              onChange={handleChange}
              onBlur={() => handleBlur('name')}
              error={touched.name ? errors.name : ''}
              required
              icon={User}
              disabled={isStrictRoleSwitch}
            />
            <Input
              label="Email Address"
              name="email"
              type="email"
              placeholder="e.g. alex.p@school.com"
              value={formFields.email}
              onChange={handleChange}
              onBlur={() => handleBlur('email')}
              error={touched.email ? errors.email : ''}
              required
              icon={Mail}
              disabled={!!editingUser}
            />
          </div>

          {!isStrictRoleSwitch && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label={editingUser ? "Change Password (optional)" : "Initial Password"}
                name="password"
                type={showPassword ? "text" : "password"}
                placeholder={editingUser ? "Leave blank to keep current" : "********"}
                value={formFields.password}
                onChange={handleChange}
                onBlur={() => handleBlur('password')}
                error={touched.password ? errors.password : ''}
                required={!editingUser}
                icon={Key}
                rightElement={
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="text-slate-400 hover:text-slate-655 focus:outline-none p-1 rounded-lg transition-colors flex items-center justify-center cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                }
              />
              <Input
                label="Confirm Password"
                name="confirmPassword"
                type={showConfirmPassword ? "text" : "password"}
                placeholder="********"
                value={formFields.confirmPassword}
                onChange={handleChange}
                onBlur={() => handleBlur('confirmPassword')}
                error={touched.confirmPassword ? errors.confirmPassword : ''}
                required={!editingUser || !!formFields.password}
                icon={Key}
                rightElement={
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="text-slate-400 hover:text-slate-655 focus:outline-none p-1 rounded-lg transition-colors flex items-center justify-center cursor-pointer"
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                }
              />
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
            <div className="space-y-1.5 w-full">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                Account Privilege Role
              </label>
              <Select
                name="role"
                value={selectedRole}
                onChange={(e) => setSelectedRole(e.target.value)}
                icon={Shield}
                direction="auto"
                portal={true}
                options={(() => {
                  const myRole = (currentUser?.role || '').toLowerCase();
                  if (myRole === ROLES.SUB_DIRECTOR || myRole === 'sub_director' || myRole === 'admin') {
                    return [{ value: ROLES.SUB_DIRECTOR, label: 'Sub Director' }];
                  }
                  if (myRole === ROLES.DIRECTOR || myRole === 'director' || myRole === ROLES.GROUP_ADMIN || myRole === 'group_admin') {
                    return [
                      { value: ROLES.DIRECTOR, label: 'Director' },
                      { value: ROLES.SUB_DIRECTOR, label: 'Sub Director' },
                    ];
                  }
                  if (myRole === ROLES.OWNER || myRole === 'owner') {
                    return [
                      { value: ROLES.OWNER, label: 'Owner' },
                      { value: ROLES.DIRECTOR, label: 'Director' },
                      { value: ROLES.SUB_DIRECTOR, label: 'Sub Director' },
                    ];
                  }
                  return [
                    { value: ROLES.SUPER_ADMIN, label: 'Super Admin' },
                    { value: ROLES.OWNER, label: 'Owner' },
                    { value: ROLES.DIRECTOR, label: 'Director' },
                    { value: ROLES.SUB_DIRECTOR, label: 'Sub Director' },
                  ];
                })()}
                buttonClassName="bg-slate-50/50 hover:bg-white border-slate-200 focus:ring-4 focus:ring-blue-500/10 font-semibold text-slate-800 rounded-xl"
              />
            </div>

            {selectedRole === ROLES.ADMIN || selectedRole === ROLES.TEACHER || selectedRole === 'teacher' || selectedRole === ROLES.DIRECTOR || selectedRole === 'director' || selectedRole === ROLES.GROUP_ADMIN || selectedRole === 'group_admin' || selectedRole === ROLES.OWNER || selectedRole === 'owner' ? (
              <div className="space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Assigned Campus
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#1865F2]">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowCampusSelectModal(true)}
                    className="w-full flex items-center justify-between bg-slate-50/50 hover:bg-white border border-slate-200 hover:border-[#1865F2]/40 rounded-xl pl-10 pr-2 py-2 text-left text-sm font-semibold text-slate-700 transition-all focus:outline-none focus:ring-4 focus:ring-blue-500/10 shadow-2xs cursor-pointer"
                  >
                    <span className={formFields.campusIds && formFields.campusIds.length > 0 ? "text-slate-800 font-extrabold" : "text-slate-400 font-medium"}>
                      {formFields.campusIds && formFields.campusIds.length > 0
                        ? (() => {
                            if (formFields.campusIds.length > 1) {
                              const selectedNames = formFields.campusIds.map(id => {
                                const campus = campuses.find(c => String(c.id || c.campus_id) === String(id));
                                return campus ? (campus.name || campus.campus_name) : '';
                              }).filter(Boolean);
                              return selectedNames.length > 0 ? selectedNames.join(', ') : `${formFields.campusIds.length} Campuses Selected`;
                            }
                            const campus = campuses.find(c => String(c.id || c.campus_id) === String(formFields.campusIds[0]));
                            return campus ? campus.name || campus.campus_name : "1 Campus Selected";
                          })()
                        : "Select Campus..."}
                    </span>
                    <span className="text-xs bg-[#1865F2]/10 hover:bg-[#1865F2]/15 text-[#1865F2] font-black px-2.5 py-1.5 rounded-lg border border-[#1865F2]/10 transition-colors">
                      Manage
                    </span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="h-11 flex items-center pl-1 text-[11px] text-slate-450 italic font-semibold">
                {selectedRole === ROLES.SUPER_ADMIN || selectedRole === ROLES.SPECIAL_ADMIN || selectedRole === 'special_admin' || selectedRole === ROLES.DIRECTOR || selectedRole === 'director' || selectedRole === ROLES.GROUP_ADMIN || selectedRole === 'group_admin'
                  ? "Super Admins have access to all campuses."
                  : "Admins and Teachers have access to assigned campuses."}
              </div>
            )}
          </div>

          {/* Sub-modal: Select Assigned Campuses Popup */}
          <Modal
            open={showCampusSelectModal}
            zIndex={130}
            onClose={() => {
              setShowCampusSelectModal(false);
              setCampusSearchQuery('');
            }}
            title="Select Assigned Campus"
            size="xl"
          >
            <div className="space-y-4 pt-1">
              <p className="text-xs text-slate-500 font-medium leading-relaxed">
                {[ROLES.DIRECTOR, 'director', ROLES.GROUP_ADMIN, 'group_admin', ROLES.SUB_DIRECTOR, 'sub_director', ROLES.ADMIN, 'admin', ROLES.OWNER, 'owner'].includes(selectedRole)
                  ? "Select the campuses you want to assign to this account." 
                  : "Select the campus you want to assign to this account."}
              </p>

              {/* Search Bar Input */}
              <div className="relative w-full">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#1865F2]/60 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search campuses by name or zip..."
                  value={campusSearchQuery}
                  onChange={(e) => setCampusSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200/80 focus:bg-white focus:border-[#1865F2] focus:ring-2 focus:ring-[#1865F2]/10 focus:outline-none transition-all text-xs text-slate-700 rounded-xl placeholder-gray-400 font-medium"
                />
              </div>
              
              {/* Campus List (2-column grid layout for large number of campuses) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[440px] overflow-y-auto bg-slate-50/60 p-3 rounded-2xl border border-slate-150 custom-scrollbar">
                {(() => {
                  const availableCampuses = (currentUser?.role === ROLES.SUPER_ADMIN || currentUser?.role === ROLES.SPECIAL_ADMIN || currentUser?.role === 'special_admin')
                    ? campuses
                    : campuses.filter((c) => {
                        const userCampIds = currentUser?.campusIds || currentUser?.campus_ids || (currentUser?.campusId || currentUser?.campus_id ? [String(currentUser.campusId || currentUser.campus_id)] : []);
                        return userCampIds.map(String).includes(String(c.id || c.campus_id)) || userCampIds.map(String).includes("all");
                      });

                  const filteredCampuses = availableCampuses.filter((c) => {
                    const q = campusSearchQuery.toLowerCase().trim();
                    if (!q) return true;
                    const name = (c.name || c.campus_name || '').toLowerCase();
                    const zip = (c.zip_code || c.zipCode || c.zip || '').toLowerCase();
                    return name.includes(q) || zip.includes(q);
                  });

                  if (filteredCampuses.length === 0) {
                    return (
                      <div className="col-span-full py-12 text-center text-slate-400">
                        <Building2 className="w-8 h-8 mx-auto mb-2 text-slate-300 stroke-[1.5]" />
                        <p className="text-xs font-semibold">No campuses found</p>
                        <p className="text-[11px] text-slate-400 mt-0.5">Try a different search query</p>
                      </div>
                    );
                  }

                  return filteredCampuses.map((c) => {
                    const cid = c.id || c.campus_id;
                    const isChecked = (formFields.campusIds || []).includes(String(cid));
                    const assignedTo = assignedCampusesMap[String(cid)];
                    const isCheckbox = [ROLES.DIRECTOR, 'director', ROLES.GROUP_ADMIN, 'group_admin', ROLES.SUB_DIRECTOR, 'sub_director', ROLES.ADMIN, 'admin', ROLES.OWNER, 'owner'].includes(selectedRole);
                    
                    return (
                      <label 
                        key={cid} 
                        className={`flex items-center gap-3 p-3 rounded-xl border select-none transition-all cursor-pointer ${
                          isChecked 
                            ? 'bg-[#1865F2]/5 border-[#1865F2]/30 shadow-xs' 
                            : 'bg-white border-slate-150 hover:border-slate-200 hover:bg-slate-50/50'
                        }`}
                      >
                        <input
                          type={isCheckbox ? "checkbox" : "radio"}
                          name="campusIds"
                          value={cid}
                          checked={isChecked}
                          onChange={(e) => {
                            if (isCheckbox) {
                              if (e.target.checked) {
                                setFormFields(prev => ({ 
                                  ...prev, 
                                  campusIds: [...(prev.campusIds || []).filter(id => id !== String(cid)), String(cid)] 
                                }));
                              } else {
                                setFormFields(prev => ({ 
                                  ...prev, 
                                  campusIds: (prev.campusIds || []).filter(id => id !== String(cid)) 
                                }));
                              }
                            } else {
                              if (e.target.checked) {
                                setFormFields(prev => ({ ...prev, campusIds: [String(cid)] }));
                              }
                            }
                          }}
                          className={isCheckbox 
                            ? "w-4 h-4 rounded-md border-slate-300 text-[#1865F2] focus:ring-[#1865F2]/20 cursor-pointer transition-all"
                            : "w-4 h-4 border-slate-300 text-[#1865F2] focus:ring-[#1865F2]/20 cursor-pointer transition-all"
                          }
                        />
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <MapPin className="w-3.5 h-3.5 text-[#1865F2] shrink-0" />
                          <span className="text-xs font-bold text-slate-800 truncate">{c.name || c.campus_name}</span>
                          {(c.zip_code || c.zipCode) && (
                            <span className="text-[10px] text-slate-400 font-medium">({c.zip_code || c.zipCode})</span>
                          )}
                        </div>
                        {assignedTo && (
                          <span className="text-[9px] text-amber-700 font-extrabold bg-amber-50 px-2 py-0.5 rounded-lg border border-amber-100/50 shrink-0">
                            {assignedTo}
                          </span>
                        )}
                      </label>
                    );
                  });
                })()}
              </div>

              {currentUser?.role === ROLES.SUPER_ADMIN && (
                <>
                  <div className="text-center text-[9px] font-black text-slate-400 uppercase tracking-widest pt-1">- OR -</div>

                  {/* Create New Campus directly inline inside popup */}
                  <div className="space-y-2 pt-1 border-t border-slate-100">
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest">
                      Create New Campus
                    </label>
                    <div className="space-y-2">
                      <input
                        type="text"
                        placeholder="Campus Name (e.g. West Campus)"
                        value={newCampusName}
                        onChange={(e) => setNewCampusName(e.target.value)}
                        className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs placeholder-slate-400 outline-none focus:bg-white focus:border-[#1865F2] transition-all"
                      />
                      <div className="flex gap-2">
                        <input
                          type="text"
                          placeholder="Zip Code (e.g. 600001)"
                          value={newCampusZip}
                          onChange={(e) => setNewCampusZip(e.target.value)}
                          className="flex-1 px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs placeholder-slate-400 outline-none focus:bg-white focus:border-[#1865F2] transition-all"
                        />
                        <button
                          type="button"
                          disabled={isCreatingCampus || !newCampusName.trim() || !newCampusZip.trim()}
                          onClick={async () => {
                            if (!newCampusName.trim() || !newCampusZip.trim() || isCreatingCampus) return;
                            setIsCreatingCampus(true);
                            try {
                              const created = await addCampus({ 
                                campus_name: newCampusName.trim(), 
                                zip_code: newCampusZip.trim() 
                              });
                              if (created) {
                                const newId = String(created.id || created.campus_id);
                                setFormFields(prev => {
                                  const currentIds = prev.campusIds || [];
                                  return { ...prev, campusIds: [...currentIds, newId] };
                                });
                                setNewCampusName('');
                                setNewCampusZip('');
                              }
                            } catch (err) {
                              console.error(err);
                            } finally {
                              setIsCreatingCampus(false);
                            }
                          }}
                          className="px-4 py-2 bg-[#1865F2] hover:bg-[#1865F2]/90 disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed text-white font-bold text-xs rounded-xl shadow-xs transition-colors shrink-0 flex items-center justify-center gap-1.5 min-w-[96px] cursor-pointer"
                        >
                          {isCreatingCampus ? (
                            <>
                              <svg className="animate-spin h-3.5 w-3.5 text-current" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                              </svg>
                              <span>Adding...</span>
                            </>
                          ) : (
                            'Add Campus'
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </>
              )}

              <div className="flex pt-2">
                <Button
                  type="button"
                  variant="accent"
                  className="w-full"
                  onClick={() => {
                    setShowCampusSelectModal(false);
                    setCampusSearchQuery('');
                  }}
                >
                  Done Selecting
                </Button>
              </div>
            </div>
          </Modal>

          <div className="flex flex-col sm:flex-row gap-3 pt-4">
            <Button
              type="button"
              variant="ghost"
              className="flex-1"
              disabled={isSubmitting}
              onClick={() => {
                setShowModal(false);
                setEditingUser(null);
                setIsStrictRoleSwitch(false);
                setModalError('');
              }}
            >
              Cancel
            </Button>
            <Button 
              type="submit" 
              variant="accent" 
              className="flex-1" 
              disabled={!isFormValid || isSubmitting}
              loading={isSubmitting}
            >
              {isStrictRoleSwitch ? 'Switch Role' : (editingUser ? 'Save Changes' : 'Create Account')}
            </Button>
          </div>
        </form>
      </Modal>

      <AlertConfirmModal
        open={deleteConfirm.show}
        title="Delete Account"
        message={`Are you sure you want to permanently delete the account for "${deleteConfirm.name}"?`}
        type="confirm"
        confirmText="Delete Account"
        cancelText="Cancel"
        onConfirm={async () => {
          setIsSubmitting(true);
          try {
            await deleteUser(deleteConfirm.id);
            setDeleteConfirm({ show: false, id: null, name: '' });
            window.location.reload();
          } catch (err) {
            alert(err.message || 'Failed to delete user.');
          } finally {
            setIsSubmitting(false);
          }
        }}
        onCancel={() => setDeleteConfirm({ show: false, id: null, name: '' })}
        isDanger
        isLoading={isSubmitting}
      />

      {/* Floating In-App Toast Notification */}
      <AnimatePresence>
        {toast.message && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 px-5 py-3.5 rounded-2xl shadow-xl border backdrop-blur-md transition-all duration-300 ${
              toast.type === 'error'
                ? 'bg-red-50/95 border-red-200 text-red-700 shadow-red-100/40'
                : 'bg-emerald-50/95 border-emerald-200 text-emerald-700 shadow-emerald-100/40'
            }`}
          >
            <span className="text-sm font-bold">{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>
      <VersionModal
        open={showVersionModal}
        onClose={() => setShowVersionModal(false)}
        triggerToast={triggerToast}
      />
    </div>
  );
}
export { ROLES };
