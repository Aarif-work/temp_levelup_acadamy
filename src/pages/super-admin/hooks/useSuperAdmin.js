import { useState, useEffect, useMemo, useCallback } from 'react';
import { useAuthStore } from '../../../store/useAuthStore';
import { useDataStore } from '../../../store/useDataStore';
import { ROLES } from '../../../types';

let lastAdminsFetchTime = 0;

export function useSuperAdmin() {
  const { user: currentUser, users, isFetchingUsers, register, updateUser, deleteUser } = useAuthStore();
  const { camps, campuses, addCampus, fetchCampuses } = useDataStore();
  const [showModal, setShowModal] = useState(false);
  const [showCampusSelectModal, setShowCampusSelectModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [selectedRole, setSelectedRole] = useState(ROLES.ADMIN);
  const [newCampusName, setNewCampusName] = useState('');
  const [newCampusZip, setNewCampusZip] = useState('');
  const [isCreatingCampus, setIsCreatingCampus] = useState(false);

  const assignedCampusesMap = useMemo(() => {
    const map = {};
    users.forEach((u) => {
      if (editingUser && String(u.id) === String(editingUser.id)) return;
      if (u.role === ROLES.ADMIN || u.role === 'admin') {
        const cids = u.campusIds || u.campus_ids || (u.campusId || u.campus_id ? [String(u.campusId || u.campus_id)] : []);
        cids.forEach((cid) => {
          map[String(cid)] = u.name || u.email;
        });
      }
    });
    return map;
  }, [users, editingUser]);

  const [modalError, setModalError] = useState('');
  const [toast, setToast] = useState({ message: '', type: 'success' });
  const [deleteConfirm, setDeleteConfirm] = useState({ show: false, id: null, name: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formFields, setFormFields] = useState({ name: '', email: '', password: '', confirmPassword: '', campusIds: [] });
  const [touched, setTouched] = useState({ name: false, email: false, password: false, confirmPassword: false });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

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

  if (!editingUser) {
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

  const isFormValid = Object.keys(errors).length === 0;

  const handleBlur = (field) => {
    setTouched(prev => ({ ...prev, [field]: true }));
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormFields(prev => ({ ...prev, [name]: value }));
  };

  const [isLocalLoading, setIsLocalLoading] = useState(!users || users.length === 0);

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    const now = Date.now();
    if (now - lastAdminsFetchTime < 1500) {
      setIsLocalLoading(false);
      return;
    }
    lastAdminsFetchTime = now;
    setIsLocalLoading(true);
    useAuthStore.getState().fetchUsers(undefined, true).finally(() => {
      setIsLocalLoading(false);
    });
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  const searchCampusId = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('campusId') : null;
  const activeCampusId = searchCampusId || sessionStorage.getItem("activeCampusId");

  const filteredUsers = useMemo(() => {
    return users
      .filter((u) => u.role === ROLES.SUPER_ADMIN || u.role === ROLES.ADMIN || u.role === ROLES.SPECIAL_ADMIN || u.role === 'special_admin' || u.role === ROLES.GROUP_ADMIN || u.role === 'group_admin' || u.role === ROLES.OWNER || u.role === 'owner')
      .filter((u) => {
        const myRole = (currentUser?.role || '').toLowerCase();
        const targetRole = (u.role || '').toLowerCase();
        const isTargetSuper = targetRole === ROLES.SUPER_ADMIN || targetRole === 'super_admin' || targetRole === ROLES.SPECIAL_ADMIN || targetRole === 'special_admin';
        const isTargetOwner = targetRole === ROLES.OWNER || targetRole === 'owner';
        const isTargetDirector = targetRole === ROLES.DIRECTOR || targetRole === 'director' || targetRole === ROLES.GROUP_ADMIN || targetRole === 'group_admin';
        const isTargetSubDirector = targetRole === ROLES.SUB_DIRECTOR || targetRole === 'sub_director' || targetRole === 'admin';

        // Super Admin: see all system accounts (Super Admin, Owner, Director, Sub Director)
        if (myRole === 'super_admin') {
          // full access
        }
        // Special Admin (literal): hide Super Admin
        else if (myRole === 'special_admin') {
          if (targetRole === 'super_admin') return false;
        }
        // Sub Director: only see Sub Director accounts
        else if (myRole === ROLES.SUB_DIRECTOR || myRole === 'sub_director' || myRole === 'admin') {
          if (!isTargetSubDirector) return false;
        }
        // Director: only see Director & Sub Director accounts
        else if (myRole === ROLES.DIRECTOR || myRole === 'director' || myRole === ROLES.GROUP_ADMIN || myRole === 'group_admin') {
          if (!isTargetDirector && !isTargetSubDirector) return false;
        }
        // Owner: hide Super Admin accounts
        else if (myRole === ROLES.OWNER || myRole === 'owner') {
          if (isTargetSuper) return false;
        }
        // Keep unused variable check happy
        void isTargetOwner;
        if (activeCampusId && activeCampusId !== 'all') {
          const isFullAccessSuperAdmin =
            u.role === ROLES.SUPER_ADMIN ||
            u.role === 'super_admin' ||
            u.role === ROLES.SPECIAL_ADMIN ||
            u.role === 'special_admin';

          if (isFullAccessSuperAdmin) {
            return false;
          }
          const uCampusIds = (u.campusIds || u.campus_ids || (u.campusId || u.campus_id ? [String(u.campusId || u.campus_id)] : [])).map(String);
          if (uCampusIds.length === 0 || uCampusIds.includes("all")) return true;
          return uCampusIds.includes(String(activeCampusId));
        }
        if (currentUser?.role === ROLES.ADMIN || currentUser?.role === ROLES.GROUP_ADMIN || currentUser?.role === 'group_admin' || currentUser?.role === ROLES.OWNER || currentUser?.role === 'owner') {
          const myCampusIds = (currentUser.campusIds || currentUser.campus_ids || (currentUser.campusId || currentUser.campus_id ? [String(currentUser.campusId || currentUser.campus_id)] : [])).map(String);
          const uCampusIds = (u.campusIds || u.campus_ids || (u.campusId || u.campus_id ? [String(u.campusId || u.campus_id)] : [])).map(String);
          if (myCampusIds.includes("all")) return true;
          if (uCampusIds.includes("all")) return true;
          const hasIntersection = uCampusIds.some(cid => myCampusIds.includes(cid));
          if (!hasIntersection && u.id !== currentUser.id) return false;
        }
        return true;
      })
      .filter((u) => {
        if (roleFilter !== 'all') {
          return u.role === roleFilter || (u.role === 'special_admin' && roleFilter === ROLES.SPECIAL_ADMIN) || (u.role === 'group_admin' && roleFilter === ROLES.GROUP_ADMIN) || (u.role === 'owner' && roleFilter === ROLES.OWNER);
        }
        return true;
      })
      .filter((u) => {
        const q = (searchQuery || '').toLowerCase();
        if (!q) return true;
        const name = (u.name || '').toLowerCase();
        const email = (u.email || '').toLowerCase();
        const role = (u.role || '').toLowerCase();
        return name.includes(q) || email.includes(q) || role.includes(q);
      });
  }, [users, currentUser, activeCampusId, searchQuery, roleFilter]);

  const triggerToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast({ message: '', type: 'success' });
    }, 3500);
  }, []);

  return {
    currentUser,
    users,
    register,
    updateUser,
    deleteUser,
    camps,
    campuses,
    fetchCampuses,
    addCampus,
    showModal,
    setShowModal,
    showCampusSelectModal,
    setShowCampusSelectModal,
    editingUser,
    setEditingUser,
    searchQuery,
    setSearchQuery,
    roleFilter,
    setRoleFilter,
    selectedRole,
    setSelectedRole,
    newCampusName,
    setNewCampusName,
    newCampusZip,
    setNewCampusZip,
    isCreatingCampus,
    setIsCreatingCampus,
    assignedCampusesMap,
    modalError,
    setModalError,
    toast,
    setToast,
    triggerToast,
    deleteConfirm,
    setDeleteConfirm,
    isSubmitting,
    setIsSubmitting,
    formFields,
    setFormFields,
    touched,
    setTouched,
    showPassword,
    setShowPassword,
    showConfirmPassword,
    setShowConfirmPassword,
    errors,
    isFormValid,
    handleBlur,
    handleChange,
    filteredUsers,
    isFetchingUsers: isFetchingUsers || isLocalLoading,
  };
}
